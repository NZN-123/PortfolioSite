import { Float32BufferAttribute, MathUtils, Matrix4, Vector3 } from 'three';
import type { Object3D, SkinnedMesh } from 'three';

type FingerFrame = {
  middle: Vector3;
  tip: Vector3;
  middleAxis: Vector3;
  tipAxis: Vector3;
  across: Vector3;
  dorsal: Vector3;
  length: number;
  width: number;
  offset: number;
};

export function addHandSurfaceCoordinates(mesh: SkinnedMesh, hand: Object3D) {
  const { geometry, skeleton } = mesh;
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const joints = geometry.getAttribute('skinIndex');
  const weights = geometry.getAttribute('skinWeight');
  // The nail-facing side of this glTF rig is local -Y on both mirrors.
  // Keep this direction in bind space so the masks follow finger flexion.
  const dorsal = new Vector3(0, -1, 0).applyQuaternion(hand.quaternion);
  const toBindSpace = new Matrix4().copy(mesh.bindMatrix).invert();
  // The loader sanitizes animated node names and suffixes the mirrored rig.
  // The original glTF label is the stable key within each hand's skeleton.
  const names = skeleton.bones.map(bone => typeof bone.userData.name === 'string' ? bone.userData.name : bone.name);
  const bindBones = new Map(names.map((name, index) => [
    name,
    skeleton.boneInverses[index].clone().invert().premultiply(toBindSpace),
  ]));
  const bonePosition = (name: string) => new Vector3().setFromMatrixPosition(bindBones.get(name)!);
  const fingers: FingerFrame[] = Array.from({ length: 5 }, (_, index) => {
    const digit = index + 1;
    const middle = bindBones.get(`finger${digit}-2.L`)!;
    const tip = bindBones.get(`finger${digit}-3.L`)!;
    const tipAxis = new Vector3(0, 1, 0).transformDirection(tip);
    const across = tipAxis.clone().cross(dorsal).normalize();
    return {
      middle: new Vector3().setFromMatrixPosition(middle),
      tip: new Vector3().setFromMatrixPosition(tip),
      middleAxis: new Vector3(0, 1, 0).transformDirection(middle),
      tipAxis,
      across,
      dorsal: across.clone().cross(tipAxis).normalize(),
      length: 0,
      width: 0.005,
      offset: 0,
    };
  });

  const tags = names.map(name => {
    const digit = /^(?:finger|metacarpal)([1-5])/.exec(name);
    const tint = name.includes('-3.') ? 1 : name.includes('-2.') ? 0.28 : 0;
    return { finger: digit ? Number(digit[1]) - 1 : -1, tint };
  });
  const digitAt = new Int8Array(positions.count).fill(-1);
  const tipTint = new Float32Array(positions.count);
  const point = new Vector3();
  const normal = new Vector3();
  const relative = new Vector3();

  for (let vertex = 0; vertex < positions.count; vertex += 1) {
    let strongest = 0;
    for (let influence = 0; influence < joints.itemSize; influence += 1) {
      const tag = tags[joints.getComponent(vertex, influence)];
      const weight = weights.getComponent(vertex, influence);
      tipTint[vertex] += tag.tint * weight;
      if (weight <= strongest) continue;
      strongest = weight;
      digitAt[vertex] = tag.finger;
    }
    const finger = fingers[digitAt[vertex]];
    if (!finger) continue;
    point.fromBufferAttribute(positions, vertex);
    relative.subVectors(point, finger.tip);
    finger.length = Math.max(finger.length, relative.dot(finger.tipAxis));
  }

  // Fit the nail to each distal phalanx. Use its measured silhouette so the
  // thumb, index and little finger retain different widths.
  const sides = fingers.map(() => ({ left: Infinity, right: -Infinity }));
  for (let vertex = 0; vertex < positions.count; vertex += 1) {
    const digit = digitAt[vertex];
    const finger = fingers[digit];
    if (!finger) continue;
    point.fromBufferAttribute(positions, vertex);
    relative.subVectors(point, finger.tip);
    const axial = relative.dot(finger.tipAxis) / finger.length;
    if (axial < 0.36 || axial > 0.83) continue;
    const lateral = relative.dot(finger.across);
    sides[digit].left = Math.min(lateral, sides[digit].left);
    sides[digit].right = Math.max(lateral, sides[digit].right);
  }
  fingers.forEach((finger, digit) => {
    const { left, right } = sides[digit];
    if (!Number.isFinite(left + right)) return;
    finger.width = Math.max(0.003, (right - left) * 0.5);
    finger.offset = (right + left) * 0.5;
  });

  const wrist = bonePosition('wrist.L');
  const alongPalm = bonePosition('finger3-1.L').sub(wrist);
  const palmLength = alongPalm.length();
  alongPalm.normalize();
  const acrossPalm = bonePosition('finger2-1.L').sub(bonePosition('finger5-1.L'));
  const palmWidth = acrossPalm.length() * 0.8;
  acrossPalm.addScaledVector(alongPalm, -acrossPalm.dot(alongPalm)).normalize();
  const knuckles = fingers.slice(1).map((finger, index) => {
    const joint = bonePosition(`finger${index + 2}-1.L`).sub(wrist);
    return {
      x: joint.dot(acrossPalm) / palmWidth,
      y: joint.dot(alongPalm) / palmLength,
      width: MathUtils.clamp(0.73 * finger.width / palmWidth, 0.10, 0.20),
      length: MathUtils.clamp(0.94 * finger.width / palmLength, 0.083, 0.13),
      height: 1 - 0.13 * Math.abs(index - 1),
    };
  });
  const nails = new Float32Array(positions.count * 4);
  const jointsOnSkin = new Float32Array(positions.count * 4);
  const palms = new Float32Array(positions.count * 3);
  const backRelief = new Float32Array(positions.count * 2);
  for (let vertex = 0; vertex < positions.count; vertex += 1) {
    point.fromBufferAttribute(positions, vertex);
    normal.fromBufferAttribute(normals, vertex);
    relative.subVectors(point, wrist);
    const palmX = relative.dot(acrossPalm) / palmWidth;
    const palmY = relative.dot(alongPalm) / palmLength;
    palms.set([palmX, palmY, normal.dot(dorsal)], vertex * 3);

    // Locate the rounded knuckles and dorsal tendons in bind space so the
    // relief follows the mesh as the fingers flex.
    let knuckleRelief = 0;
    let tendonRelief = 0;
    for (const joint of knuckles) {
      const acrossJoint = (palmX - joint.x) / joint.width;
      const alongJoint = (palmY - joint.y + 0.035) / joint.length;
      knuckleRelief += joint.height * Math.exp(-(acrossJoint ** 2 + alongJoint ** 2));

      const progress = MathUtils.clamp((palmY - 0.10) / (joint.y - 0.10), 0, 1);
      const tendonX = joint.x * MathUtils.lerp(0.36, 0.96, progress);
      const tendonWidth = joint.width * MathUtils.lerp(0.64, 0.47, progress);
      const acrossTendon = (palmX - tendonX) / tendonWidth;
      const taper = MathUtils.smoothstep(progress, 0.12, 0.37) * (1 - MathUtils.smoothstep(progress, 0.72, 0.98));
      tendonRelief += joint.height * taper * Math.exp(-(acrossTendon ** 2));
    }
    backRelief.set([knuckleRelief, tendonRelief], vertex * 2);

    const finger = fingers[digitAt[vertex]];
    if (!finger) {
      nails.set([8, -5, 0, 0], vertex * 4);
      jointsOnSkin.set([30, 30, 8, 0], vertex * 4);
      continue;
    }
    relative.subVectors(point, finger.tip);
    const side = relative.dot(finger.across) - finger.offset;
    nails.set([
      side / (finger.width * 0.77),
      relative.dot(finger.tipAxis) / Math.max(0.008, finger.length),
      normal.dot(finger.dorsal),
      tipTint[vertex],
    ], vertex * 4);
    const distal = 1000 * relative.dot(finger.tipAxis);
    relative.subVectors(point, finger.middle);
    jointsOnSkin.set([
      1000 * relative.dot(finger.middleAxis),
      distal,
      side / (finger.width * 1.38),
      normal.dot(finger.dorsal),
    ], vertex * 4);
  }
  geometry.setAttribute('handNail', new Float32BufferAttribute(nails, 4));
  geometry.setAttribute('handCrease', new Float32BufferAttribute(jointsOnSkin, 4));
  geometry.setAttribute('handPalm', new Float32BufferAttribute(palms, 3));
  geometry.setAttribute('handBackRelief', new Float32BufferAttribute(backRelief, 2));
}
