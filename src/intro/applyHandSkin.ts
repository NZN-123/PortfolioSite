import { MeshStandardMaterial, SkinnedMesh } from 'three';
import type { Object3D } from 'three';
import { addHandSurfaceCoordinates } from './handSurfaceCoordinates';

const skinFragment = /* glsl */ `
  varying vec3 vHandRestPosition;
  varying vec4 vHandNail;
  varying vec4 vHandCrease;
  varying vec3 vHandPalm;
  varying vec2 vHandBackRelief;

  float handHash(vec3 cell) {
    vec3 seed = fract(cell * 0.1031);
    seed += dot(seed, seed.yzx + 33.33);
    return fract((seed.x + seed.y) * seed.z);
  }

  float handNoise(vec3 point) {
    vec3 cell = floor(point);
    vec3 weight = fract(point);
    weight = weight * weight * (3.0 - 2.0 * weight);
    vec4 nearCorners = vec4(
      handHash(cell),
      handHash(cell + vec3(1.0, 0.0, 0.0)),
      handHash(cell + vec3(0.0, 1.0, 0.0)),
      handHash(cell + vec3(1.0, 1.0, 0.0))
    );
    vec4 farCorners = vec4(
      handHash(cell + vec3(0.0, 0.0, 1.0)),
      handHash(cell + vec3(1.0, 0.0, 1.0)),
      handHash(cell + vec3(0.0, 1.0, 1.0)),
      handHash(cell + vec3(1.0, 1.0, 1.0))
    );
    vec4 corners = mix(nearCorners, farCorners, weight.z);
    return mix(mix(corners.x, corners.y, weight.x), mix(corners.z, corners.w, weight.x), weight.y);
  }

  float handLine(float distance, float width) {
    float scaled = distance / width;
    return exp(-scaled * scaled);
  }

  float detailWindow(float value, vec4 edges) {
    return smoothstep(edges.x, edges.y, value) * (1.0 - smoothstep(edges.z, edges.w, value));
  }

  float fingerFold(float axial, float across, float palmSide) {
    float bend = axial + 0.92 * across * across - 0.27 * across;
    float acrossFade = 1.0 - smoothstep(0.69, 1.20, abs(across));
    return acrossFade * mix(0.59, 1.0, palmSide)
      * (handLine(bend, 0.78) + 0.40 * handLine(bend - 1.65, 0.62));
  }

  vec2 palmFolds(vec2 p) {
    float x = p.x;
    float y = p.y;
    float variation = handNoise(vec3(p * vec2(9.0, 12.0), 2.5)) - 0.5;
    float heartShape = 0.82 + 0.055 * x - 0.15 * x * x + 0.020 * variation;
    float headShape = 0.62 + 0.22 * x + 0.050 * x * x + 0.030 * variation;
    float arc = y - 0.45;
    float lifeShape = 0.19 + 2.85 * arc * arc + 0.20 * arc + 0.025 * variation;
    float heart = handLine(y - heartShape, 0.010 + 0.005 * variation)
      * smoothstep(-0.89, -0.65, x) * (1.0 - smoothstep(0.22, 0.52, x));
    float head = handLine(y - headShape, 0.011 + 0.005 * variation)
      * smoothstep(-0.63, -0.42, x) * (1.0 - smoothstep(0.57, 0.81, x));
    float life = handLine(x - lifeShape, 0.019 + 0.008 * variation)
      * smoothstep(0.16, 0.36, y) * (1.0 - smoothstep(0.63, 0.83, y));
    float primary = min(1.09, heart * 0.76 + head + life * 0.90);
    float thumbFold = handLine(x - lifeShape - 0.16 - 0.28 * (y - 0.35), 0.013)
      * detailWindow(y, vec4(0.23, 0.34, 0.49, 0.58));
    float headBranch = handLine(y - headShape + 0.060 + 0.11 * x, 0.0075)
      * detailWindow(x, vec4(-0.61, -0.44, -0.19, 0.08));
    float littleFold = handLine(y - 0.66 - 0.24 * (x + 0.71) - 0.013 * variation, 0.0085)
      * detailWindow(x, vec4(-0.86, -0.74, -0.58, -0.37));
    float indexFold = handLine(y - 0.88 - 0.12 * (x - 0.49) + 0.012 * variation, 0.0065)
      * detailWindow(x, vec4(0.29, 0.41, 0.55, 0.71));
    float secondary = 0.80 * thumbFold + headBranch + 0.66 * littleFold + 0.64 * indexFold;
    return vec2(primary, secondary) * smoothstep(0.13, 0.23, y) * (0.88 + 0.34 * variation);
  }

  vec2 dorsalVeins(vec2 p) {
    float y = p.y;
    float wobble = 0.076 * (handNoise(vec3(vec2(y * 7.0, y * 2.5), 8.4)) - 0.5);
    float trunk = -0.12 + 0.13 * sin(4.4 * (y + 0.15)) + 0.085 * y + wobble;
    float radial = trunk + 0.58 * smoothstep(0.17, 0.88, y) - 0.11 * sin(3.7 * max(0.0, y - 0.17));
    float ulnar = trunk - 0.60 * smoothstep(0.39, 1.01, y) + 0.05 * sin(10.0 * max(0.0, y - 0.52));
    float fineBranch = ulnar - 0.17 * smoothstep(0.53, 0.89, y);
    float wristSide = trunk - 0.34 * (1.0 - smoothstep(-0.69, 0.20, y));
    float taper = 1.0 - smoothstep(0.37, 0.98, y);
    float trunkWindow = detailWindow(y, vec4(-0.80, -0.47, 0.63, 0.96));
    float radialWindow = detailWindow(y, vec4(0.14, 0.30, 0.78, 0.99));
    float ulnarWindow = detailWindow(y, vec4(0.37, 0.54, 0.91, 1.05));
    float wristWindow = detailWindow(y, vec4(-0.68, -0.39, 0.07, 0.26));
    float thin = handLine(p.x - trunk, 0.030 + 0.027 * taper) * trunkWindow
      + 0.58 * handLine(p.x - radial, 0.022 + 0.022 * taper) * radialWindow
      + 0.51 * handLine(p.x - ulnar, 0.025) * ulnarWindow
      + 0.19 * handLine(p.x - fineBranch, 0.017) * detailWindow(y, vec4(0.526, 0.60, 0.71, 0.88))
      + 0.34 * handLine(p.x - wristSide, 0.045) * wristWindow;
    float halo = handLine(p.x - trunk, 0.079 + 0.022 * taper) * trunkWindow
      + 0.52 * handLine(p.x - radial, 0.072) * radialWindow
      + 0.38 * handLine(p.x - ulnar, 0.058) * ulnarWindow;
    return min(vec2(1.0), vec2(thin, halo));
  }
`;

export function applyHandSkin(model: Object3D) {
  const painted = new Set<MeshStandardMaterial>();
  for (const hand of model.children) hand.traverse(object => {
    if (!(object instanceof SkinnedMesh)) return;
    addHandSurfaceCoordinates(object, hand);
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (!(material instanceof MeshStandardMaterial) || painted.has(material)) continue;
      painted.add(material);
      material.name = 'Cloud study — detailed skin';
      material.color.set('#bd8b76');
      material.roughness = 0.67;
      material.onBeforeCompile = shader => {
        // The GLB has no UVs. Sampling the undeformed mesh pins the grain to
        // the surface while the bones move the fingers and wrist.
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', /* glsl */ `
            #include <common>
            attribute vec4 handNail;
            attribute vec4 handCrease;
            attribute vec3 handPalm;
            attribute vec2 handBackRelief;
            varying vec3 vHandRestPosition;
            varying vec4 vHandNail;
            varying vec4 vHandCrease;
            varying vec3 vHandPalm;
            varying vec2 vHandBackRelief;
          `)
          .replace('#include <begin_vertex>', /* glsl */ `
            #include <begin_vertex>
            vHandRestPosition = position;
            vHandNail = handNail;
            vHandCrease = handCrease;
            vHandPalm = handPalm;
            vHandBackRelief = handBackRelief;
          `);
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>\n${skinFragment}`)
          .replace('#include <color_fragment>', /* glsl */ `
            #include <color_fragment>
            vec3 skin = vHandRestPosition;
            float pigment = handNoise(skin * 23.0) - 0.5;
            float colorDetail = handNoise(skin * 91.0 + 11.0) - 0.5;
            vec3 porePosition = skin * 735.0 + 47.0;
            float pixelWidth = max(length(dFdx(porePosition)), length(dFdy(porePosition)));
            float poreVisibility = 1.0 - smoothstep(0.45, 1.35, pixelWidth);
            float pores = smoothstep(0.57, 0.90, handNoise(porePosition));
            float lines = handNoise(skin * vec3(290.0, 610.0, 400.0) + 5.0);
            vec3 warmth = smoothstep(0.05, 0.95, vHandNail.w) * vec3(0.085, -0.065, -0.10);

            float nailX = vHandNail.x;
            float nailY = vHandNail.y;
            float nailShape = pow(abs(nailX), 2.7) + pow(abs((nailY - 0.655) / 0.337), 2.8);
            float nailFacing = smoothstep(0.27, 0.61, vHandNail.z);
            float nailPlate = (1.0 - smoothstep(0.89, 1.035, nailShape)) * nailFacing;
            float nailLip = handLine(nailShape - 1.02, 0.19) * nailFacing;
            float nailFreeEdge = smoothstep(0.84, 0.96, nailY) * nailPlate;
            float nailRoot = (1.0 - smoothstep(0.34, 0.57, nailY)) * nailPlate;

            float fingerPalm = smoothstep(0.0, 0.85, -vHandCrease.w);
            float creaseFacing = smoothstep(0.12, 0.62, abs(vHandCrease.w));
            float fingerLines = creaseFacing * min(1.2, fingerFold(vHandCrease.x, vHandCrease.z, fingerPalm)
              + 0.78 * fingerFold(vHandCrease.y, vHandCrease.z, fingerPalm));
            vec2 palm = vHandPalm.xy;
            float palmSide = smoothstep(0.16, 0.79, -vHandPalm.z);
            vec2 palmLines = palmFolds(palm) * palmSide;
            float backSide = smoothstep(0.28, 0.86, vHandPalm.z);
            vec2 backRelief = vHandBackRelief * backSide;
            vec2 veins = dorsalVeins(palm) * smoothstep(0.19, 0.76, vHandPalm.z);
            float folds = (0.18 * fingerLines + dot(palmLines, vec2(0.205, 0.145))) * (1.0 - nailPlate);
            diffuseColor.rgb *= vec3(1.0) + pigment * vec3(0.22, 0.13, 0.07)
              + colorDetail * vec3(0.125, 0.11, 0.085) + warmth - 0.066 * pores * poreVisibility
              - folds - 0.075 * nailLip;
            diffuseColor.rgb += palmSide * vec3(0.018, 0.006, -0.004)
              + backRelief.x * vec3(0.024, 0.011, 0.004) + backRelief.y * vec3(0.012, 0.008, 0.005);
            diffuseColor.rgb += veins.x * vec3(-0.045, -0.006, 0.018)
              + veins.y * vec3(-0.013, -0.003, 0.007);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.15, 1.22, 1.27)
              + vec3(0.022, 0.026, 0.023), nailPlate);
            diffuseColor.rgb += vec3(0.15, 0.13, 0.11) * nailFreeEdge
              + vec3(0.047, 0.035, 0.026) * nailRoot;
          `)
          .replace('#include <roughnessmap_fragment>', /* glsl */ `
            #include <roughnessmap_fragment>
            roughnessFactor += colorDetail * 0.12 + pores * poreVisibility * 0.035;
            roughnessFactor = mix(roughnessFactor, 0.34, nailPlate);
          `)
          .replace('#include <normal_fragment_maps>', /* glsl */ `
            #include <normal_fragment_maps>
            float grainRelief = (lines * 0.000019 - pores * 0.000039) * (1.0 - nailPlate);
            float anatomicalRelief = dot(backRelief, vec2(0.00083, 0.00039))
              + 0.000066 * veins.x - 0.00019 * fingerLines
              - dot(palmLines, vec2(0.00018, 0.000078)) + 0.00015 * nailPlate - 0.00009 * nailLip;
            vec3 tangentX = dFdx(-vViewPosition);
            vec3 tangentY = dFdy(-vViewPosition);
            vec3 slopeX = cross(tangentY, normal);
            vec3 slopeY = cross(normal, tangentX);
            float handedness = dot(tangentX, slopeX) * faceDirection;
            vec2 heightDerivatives = vec2(dFdx(anatomicalRelief), dFdy(anatomicalRelief));
            heightDerivatives += poreVisibility * vec2(dFdx(grainRelief), dFdy(grainRelief));
            vec3 change = heightDerivatives.x * slopeX + heightDerivatives.y * slopeY;
            normal = normalize(max(abs(handedness), 0.00000001) * normal
              - sign(handedness) * change);
          `);
      };
      material.customProgramCacheKey = () => 'cloud-hand-skin-v6';
      material.needsUpdate = true;
    }
  });
}
