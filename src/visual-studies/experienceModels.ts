import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type ExperienceSubject = 'work' | 'awards' | 'certificates' | 'education';
export type Experience3DStyle = 'studio' | 'toy';

type Position = [number, number, number];
type Materials = ReturnType<typeof createMaterials>;

const colors = {
  studio: {
    work: ['#a8ada1', '#f1f0e9', '#4a5147'],
    awards: ['#afb3a5', '#e8e8dd', '#555e4e'],
    certificates: ['#c5c6bc', '#f2f0e7', '#495047'],
    education: ['#a2a795', '#eeede4', '#4b5447'],
  },
  toy: {
    work: ['#619bce', '#fbf1df', '#346893'],
    awards: ['#e7a34f', '#fff0ce', '#b9674d'],
    certificates: ['#73b29a', '#fff2dd', '#397c6a'],
    education: ['#a68fda', '#faf1dc', '#6d50a8'],
  },
};

function createMaterials(kind: ExperienceSubject, toy: boolean, grain: THREE.Texture) {
  const [body, highlight, accent] = colors[toy ? 'toy' : 'studio'][kind];
  const common: THREE.MeshPhysicalMaterialParameters = toy
    ? { roughness: .68, metalness: 0, clearcoat: .025, bumpMap: grain, bumpScale: .011, envMapIntensity: .37 }
    : { roughness: .73, metalness: 0, clearcoat: 0, envMapIntensity: .38 };

  return {
    body: new THREE.MeshPhysicalMaterial({
      ...common, color: body,
    }),
    highlight: new THREE.MeshPhysicalMaterial({ ...common, color: highlight, roughness: toy ? .66 : .78 }),
    accent: new THREE.MeshPhysicalMaterial({ ...common, color: accent }),
  };
}

function addMesh(group: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material, position: Position) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  group.add(mesh);
  return mesh;
}

function box(group: THREE.Group, material: THREE.Material, size: Position, position: Position, radius: number) {
  return addMesh(group, new RoundedBoxGeometry(...size, 4, radius), material, position);
}

function extrude(shape: THREE.Shape, depth: number, bevel: number) {
  const core = Math.max(.004, depth - bevel * 2);
  return new THREE.ExtrudeGeometry(shape, {
    depth: core,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 10,
    steps: 1,
  }).translate(0, 0, -core / 2);
}

function plate(group: THREE.Group, material: THREE.Material, size: Position, position: Position, radius: number) {
  const [width, height, depth] = size;
  const bevel = Math.min(depth * .34, radius * .46);
  const x = width / 2 - bevel;
  const y = height / 2 - bevel;
  const r = Math.min(radius - bevel, x, y);
  const shape = new THREE.Shape();
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r);
  shape.quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y);
  shape.quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r);
  shape.quadraticCurveTo(-x, -y, -x + r, -y);
  return addMesh(group, extrude(shape, depth, bevel), material, position);
}

function line(group: THREE.Group, material: THREE.Material, a: Position, b: Position, thickness: number) {
  const start = new THREE.Vector3(...a);
  const end = new THREE.Vector3(...b);
  const vector = end.clone().sub(start);
  const center = start.lerp(end, .5);
  const stroke = box(group, material, [vector.length(), thickness, thickness],
    [center.x, center.y, center.z], thickness * .46);
  stroke.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), vector.normalize());
}

function disc(group: THREE.Group, material: THREE.Material, radius: number, depth: number, position: Position) {
  const geometry = new THREE.CylinderGeometry(radius, radius, depth, 48);
  geometry.rotateX(Math.PI / 2);
  return addMesh(group, geometry, material, position);
}

function createToyWork(group: THREE.Group, material: Materials) {
  const radius = .27;
  const back = plate(group, material.body, [1.93, 1.42, .32], [-.35, .30, -.20], radius);
  back.rotation.z = .18;
  const screen = new THREE.Group();
  screen.position.set(.08, -.10, .16);
  screen.rotation.z = -.1;
  group.add(screen);
  plate(screen, material.body, [2.03, 1.47, .27], [0, 0, 0], radius);
  plate(screen, material.highlight, [1.76, 1.18, .08], [0, -.01, .15], radius * .76);
  plate(screen, material.body, [.58, .55, .055], [-.50, -.13, .19], radius * .55);
  line(screen, material.accent, [.01, .15, .21], [.47, .15, .21], .095);
  line(screen, material.accent, [.01, -.09, .21], [.30, -.09, .21], .082);
  const cursor = new THREE.Shape();
  cursor.moveTo(-.29, .56);
  cursor.quadraticCurveTo(-.32, .64, -.25, .59);
  cursor.lineTo(.48, .04);
  cursor.quadraticCurveTo(.56, -.02, .46, -.06);
  cursor.lineTo(.23, -.11);
  cursor.lineTo(.35, -.38);
  cursor.lineTo(.14, -.47);
  cursor.lineTo(.00, -.19);
  cursor.lineTo(-.19, -.34);
  cursor.quadraticCurveTo(-.25, -.40, -.25, -.31);
  cursor.closePath();
  const pointer = addMesh(group, extrude(cursor, .26, .061), material.accent, [.91, -.42, .49]);
  pointer.rotation.z = -.05;
}

function createToyAward(group: THREE.Group, material: Materials) {
  const profile = new THREE.SplineCurve([
    new THREE.Vector2(0, -.44), new THREE.Vector2(.17, -.44), new THREE.Vector2(.21, -.29),
    new THREE.Vector2(.30, -.22), new THREE.Vector2(.52, -.04), new THREE.Vector2(.63, .27),
    new THREE.Vector2(.68, .61), new THREE.Vector2(.67, .67), new THREE.Vector2(.58, .66),
    new THREE.Vector2(.55, .52), new THREE.Vector2(.44, .24), new THREE.Vector2(.26, .08),
    new THREE.Vector2(0, .02),
  ]).getPoints(48).map(point => new THREE.Vector2(Math.max(0, point.x), point.y));
  addMesh(group, new THREE.LatheGeometry(profile, 64), material.body, [0, .21, 0]);
  const rim = new THREE.TorusGeometry(.624, .07, 12, 64);
  rim.rotateX(Math.PI / 2);
  addMesh(group, rim, material.highlight, [0, .871, 0]);

  for (const side of [-1, 1]) {
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * .59, .70, 0), new THREE.Vector3(side * .92, .72, 0),
      new THREE.Vector3(side * 1.02, .47, 0), new THREE.Vector3(side * .84, .18, 0),
      new THREE.Vector3(side * .37, .12, 0),
    ]);
    addMesh(group, new THREE.TubeGeometry(path, 24, .112, 10), material.body, [0, 0, 0]);
  }
  box(group, material.accent, [1.02, .30, .73], [0, -.73, 0], .135);
  box(group, material.highlight, [.74, .16, .62], [0, -.51, 0], .075);
  box(group, material.body, [.39, .25, .40], [0, -.32, 0], .119);
  const shape = new THREE.Shape();
  for (let index = 0; index < 10; index++) {
    const angle = Math.PI * (.5 + index / 5);
    const radius = index % 2 === 0 ? .23 : .107;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  addMesh(group, extrude(shape, .078, .019), material.highlight, [0, .43, .60]);
}

function createToyCertificate(group: THREE.Group, material: Materials) {
  const radius = .27;
  const sleeve = plate(group, material.body, [1.53, 1.98, .31], [-.16, .08, -.09], radius);
  sleeve.rotation.z = .15;
  plate(group, material.highlight, [1.65, 2.02, .26], [.05, .04, .10], radius);
  line(group, material.body, [-.52, .58, .26], [.37, .58, .26], .14);
  line(group, material.body, [-.52, .31, .25], [.21, .31, .25], .085);
  line(group, material.accent, [.55, -.55, .33], [.44, -1.01, .33], .23);
  line(group, material.accent, [.62, -.55, .33], [.78, -.98, .33], .23);
  disc(group, material.accent, .39, .16, [.58, -.51, .42]);
  disc(group, material.body, .32, .13, [.58, -.51, .50]);
  line(group, material.highlight, [.44, -.51, .584], [.54, -.60, .584], .065);
  line(group, material.highlight, [.54, -.60, .584], [.73, -.40, .584], .065);
}

function createToyEducation(group: THREE.Group, material: Materials) {
  const books = [
    { y: -.53, width: 1.90, tilt: -.11, cover: material.accent },
    { y: -.18, width: 1.74, tilt: .12, cover: material.body },
  ];
  for (const { y, width, tilt, cover } of books) {
    const book = new THREE.Group();
    book.position.y = y;
    book.rotation.y = tilt;
    group.add(book);
    box(book, cover, [width, .36, 1.14], [0, 0, 0], .14);
    box(book, material.highlight, [width - .27, .22, 1.08], [.10, 0, .09], .105);
  }

  for (const side of [-1, 1]) {
    const page = new THREE.Group();
    page.position.set(side * .445, .28, .065);
    page.rotation.z = side * .23;
    group.add(page);
    box(page, material.body, [.96, .16, 1.20], [0, -.06, 0], .078);
    box(page, material.highlight, [.86, .23, 1.06], [0, .055, .02], .109);
    line(page, material.body, [-.23, .177, -.23], [.24, .177, -.23], .045);
    line(page, material.body, [-.23, .177, -.05], [.16, .177, -.05], .04);
  }
}

function ease(progress: number, start = 0, end = 1) {
  const value = THREE.MathUtils.clamp((progress - start) / (end - start), 0, 1);
  return value * value * (3 - 2 * value);
}

function createStudioWork(group: THREE.Group, material: Materials) {
  plate(group, material.body, [2.13, 1.51, .105], [0, 0, -.025], .143);
  plate(group, material.highlight, [2.04, 1.42, .029], [0, 0, .030], .112);

  for (const x of [-.854, -.753, -.652]) disc(group, material.accent, .021, .009, [x, .540, .047]);
  line(group, material.body, [-.930, .414, .048], [.930, .414, .048], .017);
  plate(group, material.body, [.62, .55, .030], [.415, -.109, .056], .058);
  const tile = new THREE.Group();
  group.add(tile);
  plate(tile, material.accent, [.61, .55, .035], [0, 0, 0], .058);
  line(tile, material.highlight, [-.174, .136, .020], [.051, .136, .020], .023);
  const cursor = new THREE.Shape();
  cursor.moveTo(-.047, .102);
  cursor.lineTo(.127, -.018);
  cursor.lineTo(.059, -.034);
  cursor.lineTo(.086, -.101);
  cursor.lineTo(.047, -.119);
  cursor.lineTo(.016, -.052);
  cursor.lineTo(-.047, -.099);
  cursor.closePath();
  const pointer = addMesh(group, extrude(cursor, .020, .004), material.accent, [.63, -.48, .096]);
  const guide = box(group, material.body, [1.42, .016, .012], [-.01, .198, .066], .006);

  return (progress: number) => {
    const moving = ease(progress, .19, .91);
    tile.position.set(-.23 - moving * .218, -.24 + moving * .131, .071);
    tile.rotation.z = -.10 * (1 - moving);
    pointer.position.set(.63 - .84 * ease(progress, 0, .84), -.48 + moving * .035, .096);
    guide.scale.x = Math.sin(Math.PI * ease(progress, .45, 1));
    guide.visible = progress > .45 && progress < 1;
  };
}

function createStudioAward(group: THREE.Group, material: Materials) {
  const ribbon = new THREE.Shape();
  ribbon.moveTo(-.53, .86);
  ribbon.lineTo(-.20, .86);
  ribbon.lineTo(0, .41);
  ribbon.lineTo(.20, .86);
  ribbon.lineTo(.53, .86);
  ribbon.lineTo(.18, .17);
  ribbon.lineTo(-.18, .17);
  ribbon.closePath();
  const band = addMesh(group, extrude(ribbon, .062, .028), material.accent, [0, .09, -.015]);

  const medal = new THREE.Group();
  group.add(medal);
  disc(medal, material.body, .538, .126, [0, -.35, 0]);
  disc(medal, material.highlight, .492, .038, [0, -.35, .067]);
  const ring = new THREE.TorusGeometry(.384, .010, 12, 60);
  addMesh(medal, ring, material.body, [0, -.35, .089]);
  const star = new THREE.Shape();
  for (let index = 0; index < 10; index++) {
    const angle = Math.PI * (.5 + index / 5);
    const radius = index % 2 === 0 ? .190 : .091;
    if (index === 0) star.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    else star.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  star.closePath();
  addMesh(medal, extrude(star, .023, .008), material.accent, [0, -.35, .093]);

  return (progress: number) => {
    const unfurl = ease(progress, 0, .65);
    const settle = ease(progress, .14, .96);
    band.scale.y = .83 + .44 * unfurl;
    band.position.y = .09 - .34 * unfurl;
    medal.position.y = .13 - .24 * settle;
    medal.rotation.x = -.15 * Math.sin(Math.PI * settle);
  };
}

function createStudioCertificate(group: THREE.Group, material: Materials) {
  plate(group, material.body, [1.57, 2.09, .085], [0, 0, -.026], .106);
  plate(group, material.highlight, [1.48, 1.99, .042], [0, 0, .026], .080);
  line(group, material.accent, [-.48, .61, .051], [.14, .61, .051], .044);
  line(group, material.body, [-.48, .410, .051], [.46, .410, .051], .025);
  line(group, material.body, [-.48, .273, .051], [.28, .273, .051], .025);
  line(group, material.body, [-.48, -.615, .051], [.02, -.615, .051], .017);
  disc(group, material.body, .150, .029, [.434, -.544, .059]);
  line(group, material.highlight, [.380, -.541, .078], [.417, -.581, .078], .023);
  line(group, material.highlight, [.417, -.581, .078], [.489, -.494, .078], .023);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-.474, -.540, .062), new THREE.Vector3(-.351, -.378, .062),
    new THREE.Vector3(-.288, -.407, .062), new THREE.Vector3(-.394, -.557, .062),
    new THREE.Vector3(-.228, -.475, .062), new THREE.Vector3(-.161, -.515, .062),
    new THREE.Vector3(-.057, -.470, .062), new THREE.Vector3(.026, -.480, .062),
  ]);
  const segments = 64;
  const sides = 7;
  const signature = new THREE.TubeGeometry(curve, segments, .012, sides);
  addMesh(group, signature, material.accent, [0, 0, 0]);
  const tip = disc(group, material.accent, .021, .012, [0, 0, 0]);

  return (progress: number) => {
    const writing = ease(progress, .06, .90);
    signature.setDrawRange(0, Math.floor(segments * writing) * sides * 6);
    tip.visible = writing > 0 && writing < 1;
    if (tip.visible) curve.getPointAt(writing, tip.position);
  };
}

function createStudioEducation(group: THREE.Group, material: Materials) {
  const book = new THREE.Group();
  group.add(book);
  plate(book, material.accent, [1.35, 1.74, .080], [0, 0, -.122], .072);
  plate(book, material.highlight, [1.28, 1.64, .166], [.019, 0, -.014], .055);
  for (const y of [.370, .239, .109, -.023]) {
    line(book, material.body, [-.41, y, .075], [.44, y, .075], .024);
  }
  line(book, material.accent, [-.41, .558, .075], [.12, .558, .075], .037);
  box(book, material.accent, [.10, 1.72, .25], [-.64, 0, -.014], .039);

  const cover = new THREE.Group();
  cover.position.set(-.645, 0, .105);
  book.add(cover);
  plate(cover, material.body, [1.33, 1.74, .073], [.645, 0, .026], .072);
  plate(cover, material.highlight, [1.21, 1.60, .023], [.645, 0, -.018], .056);
  plate(cover, material.highlight, [.55, .175, .020], [.68, .345, .069], .024);
  line(cover, material.accent, [.49, .345, .081], [.87, .345, .081], .025);

  return (progress: number) => {
    const opening = ease(progress, 0, .96);
    cover.rotation.y = -2.93 * opening;
    book.position.x = .606 * opening;
  };
}

const toyModels = { work: createToyWork, awards: createToyAward, certificates: createToyCertificate, education: createToyEducation };
const studioModels = { work: createStudioWork, awards: createStudioAward, certificates: createStudioCertificate, education: createStudioEducation };

export function createExperienceModel(kind: ExperienceSubject, style: Experience3DStyle, grain: THREE.Texture) {
  const toy = style === 'toy';
  const sculpture = new THREE.Group();
  const materials = createMaterials(kind, toy, grain);
  if (toy) toyModels[kind](sculpture, materials);
  const pose = toy ? undefined : studioModels[kind](sculpture, materials);
  pose?.(0);
  const bounds = new THREE.Box3().setFromObject(sculpture);
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const maxSize = toy ? 2.37 : kind === 'education' ? 1.86 : 2.18;
  const scale = maxSize / Math.max(size.x, size.y, size.z);
  sculpture.scale.setScalar(scale);
  sculpture.position.copy(center.multiplyScalar(-scale));
  const model = new THREE.Group();
  model.add(sculpture);
  return { model, bottom: bounds.min.y * scale + sculpture.position.y, materials, pose };
}
