import * as THREE from 'three';
import type { CharacterAvatarPose } from '../types/world';
import {
  createAvatarBadgeTexture,
  createHoloScreenTexture,
  createRugPatternTexture,
} from './bedroomTextures';
import { buildExtraFurniture3D } from './buildExtraFurniture3D';
import type { FurniturePropAnchor } from './buildSmallProps3D';

/**
 * Helper to create a shaded MeshStandardMaterial with sensible defaults.
 */
function mat(
  color: THREE.ColorRepresentation,
  roughness = 0.6,
  metalness = 0.1,
  extra?: Partial<THREE.MeshStandardMaterialParameters>
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra,
  });
}

function velvetMat(
  color: THREE.ColorRepresentation,
  fabricBump?: THREE.Texture,
  isSoftwareGl = false
): THREE.MeshStandardMaterial {
  if (isSoftwareGl) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: 0.86,
      metalness: 0.02,
      ...(fabricBump ? { bumpMap: fabricBump, bumpScale: 0.012 } : {}),
    });
  }
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.86,
    metalness: 0.02,
    sheen: 0.55,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color('#ffffff'),
    ...(fabricBump ? { bumpMap: fabricBump, bumpScale: 0.012 } : {}),
  });
}

function emissiveMat(
  color: THREE.ColorRepresentation,
  intensity = 1.4,
  extra?: Partial<THREE.MeshStandardMaterialParameters>
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.25,
    metalness: 0.1,
    ...extra,
  });
}

function shadeColor(hex: string, factor: number): THREE.Color {
  const c = new THREE.Color(hex);
  if (factor > 0) c.lerp(new THREE.Color('#ffffff'), factor);
  else c.lerp(new THREE.Color('#060912'), -factor);
  return c;
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  material: THREE.Material,
  castShadow = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCyl(
  parent: THREE.Object3D,
  rTop: number,
  rBot: number,
  h: number,
  x: number,
  y: number,
  z: number,
  material: THREE.Material,
  seg = 16
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addSphere(
  parent: THREE.Object3D,
  r: number,
  x: number,
  y: number,
  z: number,
  material: THREE.Material,
  scale: [number, number, number] = [1, 1, 1]
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), material);
  mesh.position.set(x, y, z);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function toggleEmissives(
  mats: Array<{ m: THREE.MeshStandardMaterial; onIntensity: number }>,
  on: boolean
) {
  for (const entry of mats) {
    entry.m.emissiveIntensity = on ? entry.onIntensity : 0.04;
  }
}

/**
 * Builds a composite 3-12+ part procedural 3D model for all 42 furniture items in FURNITURE_CATALOG,
 * complete with intricate micro-props (slippers, stacked books, teacups, ampoules, folded clothes)
 * and interactive articulation (`group.userData.applyInteraction(openAmount, isPoweredOn)`).
 *
 * Coordinate convention (rotation = 0):
 * - Grounded strictly at y = 0 (bottom-center pivot).
 * - Width spans X in [-w/2, +w/2], Depth spans Z in [-h/2, +h/2].
 * - "Back" (against wall / headboard) faces -Z, "Front" faces +Z.
 */
export function buildFurniture3D(
  catalogId: string,
  colorVariant: string,
  w: number,
  h: number,
  isSoftwareGl: boolean,
  initialOpen = 0,
  initialPower = true,
  fabricBump?: THREE.Texture,
  hasCustomStoredProps = false
): THREE.Group {
  const g = new THREE.Group();
  const accent = colorVariant || '#38bdf8';
  const accentDark = shadeColor(accent, -0.35);
  const accentSoft = shadeColor(accent, 0.32);

  const darkFrame = mat('#1e293b', 0.48, 0.35);
  const warmWood = mat('#6b442a', 0.62, 0.06);
  const paleSheet = mat('#eef2f8', 0.85, 0.02, fabricBump ? { bumpMap: fabricBump, bumpScale: 0.008 } : undefined);
  const metalTrim = mat('#cbd5e1', 0.25, 0.82);
  const goldTrim = mat('#eab308', 0.22, 0.86);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    roughness: 0.1,
    metalness: 0.05,
    transparent: true,
    opacity: isSoftwareGl ? 0.34 : 0.42,
    depthWrite: false,
  });

  const fabricExtra: Partial<THREE.MeshStandardMaterialParameters> = fabricBump
    ? { bumpMap: fabricBump, bumpScale: 0.012 }
    : {};

  let applyFn: ((openAmount: number, isPoweredOn: boolean) => void) | null = null;

  switch (catalogId) {
    // ==================== BEDS (6) ====================
    case 'bed-single': {
      const bw = w - 0.16;
      const bd = h - 0.16;
      addBox(g, bw, 0.28, bd, 0, 0.18, 0, darkFrame);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addBox(g, 0.09, 0.08, 0.09, sx * (bw / 2 - 0.08), 0.04, sz * (bd / 2 - 0.08), metalTrim);
        }
      }
      // Headboard at -Z + shelf groove + LED strip
      addBox(g, bw + 0.04, 1.02, 0.13, 0, 0.55, -bd / 2 + 0.04, mat('#273449', 0.52, 0.25));
      const hbLed = emissiveMat(accent, 0.9);
      addBox(g, bw - 0.14, 0.05, 0.05, 0, 0.9, -bd / 2 + 0.11, hbLed);
      // Mattress
      addBox(g, bw - 0.1, 0.2, bd - 0.16, 0, 0.42, 0.04, paleSheet);
      // Plush pillow + small accent bolster
      addBox(g, bw * 0.58, 0.14, 0.42, 0, 0.58, -bd / 2 + 0.42, paleSheet);
      addCyl(g, 0.07, 0.07, bw * 0.48, 0, 0.56, -bd / 2 + 0.72, mat(accentSoft, 0.88, 0.02, fabricExtra), 12).rotation.z = Math.PI / 2;

      // Articulated duvet blanket (folds back toward foot when opened)
      const duvetG = new THREE.Group();
      addBox(duvetG, bw - 0.06, 0.22, bd * 0.62, 0, 0.44, 0, mat(accent, 0.86, 0.02, fabricExtra));
      addBox(duvetG, bw - 0.05, 0.06, 0.24, 0, 0.555, -bd * 0.27, mat(accentSoft, 0.88, 0.02));
      duvetG.position.z = bd * 0.17;
      g.add(duvetG);

      // Pull-out under-bed storage drawer at +Z with folded clothes & diary inside
      const drawerG = new THREE.Group();
      addBox(drawerG, bw * 0.72, 0.18, 0.58, 0, 0.16, bd / 2 - 0.3, mat('#334155', 0.5, 0.3));
      addBox(drawerG, bw * 0.74, 0.19, 0.04, 0, 0.16, bd / 2 + 0.01, mat('#475569', 0.45, 0.35));
      addBox(drawerG, 0.22, 0.025, 0.03, 0, 0.17, bd / 2 + 0.035, metalTrim);
      if (!hasCustomStoredProps) {
        addBox(drawerG, 0.34, 0.08, 0.36, -0.22, 0.23, bd / 2 - 0.26, mat(accentSoft, 0.85, 0.02));
        addBox(drawerG, 0.28, 0.06, 0.32, 0.24, 0.22, bd / 2 - 0.26, mat('#fde68a', 0.8, 0.05));
      }
      g.add(drawerG);
      g.userData.propAnchor = {
        parent: drawerG,
        mode: 'drawer',
        slots: [
          [-0.34, 0.25, bd / 2 - 0.24],
          [-0.11, 0.25, bd / 2 - 0.24],
          [0.12, 0.25, bd / 2 - 0.24],
          [0.34, 0.25, bd / 2 - 0.24],
        ],
      } as FurniturePropAnchor;

      // Cozy pair of bedside slippers on the floor (+X side)
      const slipperMat = mat(accentSoft, 0.9, 0.02);
      addBox(g, 0.11, 0.035, 0.24, bw / 2 - 0.02, 0.02, 0.12, slipperMat);
      addBox(g, 0.11, 0.035, 0.24, bw / 2 - 0.02, 0.02, 0.4, slipperMat);

      applyFn = (openAmount, isPoweredOn) => {
        drawerG.position.z = openAmount * 0.46;
        duvetG.scale.z = 1 - openAmount * 0.34;
        duvetG.position.z = bd * 0.17 + openAmount * 0.28;
        toggleEmissives([{ m: hbLed, onIntensity: 0.9 }], isPoweredOn);
      };
      break;
    }

    case 'bed-king': {
      const bw = w - 0.16;
      const bd = h - 0.16;
      addBox(g, bw, 0.3, bd, 0, 0.19, 0, mat('#1c1926', 0.72, 0.08));
      addBox(g, bw + 0.06, 0.06, bd + 0.06, 0, 0.05, 0, goldTrim);
      // Grand tufted royal headboard + gold buttons
      addBox(g, bw + 0.12, 1.26, 0.16, 0, 0.67, -bd / 2 + 0.05, velvetMat(accentDark, fabricBump, isSoftwareGl));
      addBox(g, bw + 0.18, 0.08, 0.2, 0, 1.32, -bd / 2 + 0.05, goldTrim);
      for (const bx of [-0.75, -0.25, 0.25, 0.75]) {
        for (const by of [0.86, 1.1]) {
          addSphere(g, 0.025, bx, by, -bd / 2 + 0.14, goldTrim);
        }
      }
      // Mattress
      addBox(g, bw - 0.14, 0.24, bd - 0.22, 0, 0.45, 0.06, paleSheet);
      // Pair of king pillows + accent cushions
      addBox(g, bw * 0.38, 0.15, 0.42, -bw * 0.23, 0.62, -bd / 2 + 0.45, paleSheet);
      addBox(g, bw * 0.38, 0.15, 0.42, bw * 0.23, 0.62, -bd / 2 + 0.45, paleSheet);
      addBox(g, 0.48, 0.16, 0.22, 0, 0.64, -bd / 2 + 0.72, velvetMat(accentSoft, fabricBump, isSoftwareGl));

      // Articulated royal duvet + breakfast tray
      const duvetG = new THREE.Group();
      addBox(duvetG, bw - 0.1, 0.25, bd * 0.64, 0, 0.47, 0, velvetMat(accent, fabricBump, isSoftwareGl));
      addBox(duvetG, bw - 0.06, 0.06, 0.42, 0, 0.595, bd * 0.17, velvetMat(accentDark, fabricBump, isSoftwareGl));
      // Wooden breakfast tray with teacup on the right side (+X)
      addBox(duvetG, 0.48, 0.03, 0.34, bw * 0.24, 0.62, 0.08, warmWood);
      if (!hasCustomStoredProps) {
        addCyl(duvetG, 0.045, 0.035, 0.07, bw * 0.2, 0.67, 0.08, mat('#f8fafc', 0.25, 0.1), 10);
        addSphere(duvetG, 0.055, bw * 0.31, 0.66, 0.08, mat('#d97706', 0.7, 0.02), [1.3, 0.65, 0.8]);
      }
      duvetG.position.z = bd * 0.17;
      g.add(duvetG);
      g.userData.propAnchor = {
        parent: duvetG,
        mode: 'surface',
        slots: [
          [bw * 0.16, 0.635, 0.08],
          [bw * 0.25, 0.635, 0.08],
          [bw * 0.34, 0.635, 0.08],
        ],
      } as FurniturePropAnchor;

      applyFn = (openAmount) => {
        duvetG.scale.z = 1 - openAmount * 0.32;
        duvetG.position.z = bd * 0.17 + openAmount * 0.27;
      };
      break;
    }

    case 'bed-canopy': {
      const bw = w - 0.16;
      const bd = h - 0.16;
      addBox(g, bw, 0.28, bd, 0, 0.18, 0, mat('#332538', 0.68, 0.08));
      addBox(g, bw - 0.12, 0.22, bd - 0.18, 0, 0.42, 0.02, paleSheet);
      const duvetG = new THREE.Group();
      addBox(duvetG, bw - 0.08, 0.23, bd * 0.62, 0, 0.44, 0, mat(accent, 0.88, 0.02, fabricExtra));
      duvetG.position.z = bd * 0.17;
      g.add(duvetG);
      addBox(g, bw * 0.35, 0.15, 0.38, -bw * 0.22, 0.59, -bd / 2 + 0.42, paleSheet);
      addBox(g, bw * 0.35, 0.15, 0.38, bw * 0.22, 0.59, -bd / 2 + 0.42, paleSheet);

      const postH = 2.18;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addCyl(g, 0.04, 0.048, postH, sx * (bw / 2 - 0.06), postH / 2, sz * (bd / 2 - 0.06), goldTrim, 10);
        }
      }
      addBox(g, bw, 0.06, 0.06, 0, postH, -bd / 2 + 0.06, goldTrim);
      addBox(g, bw, 0.06, 0.06, 0, postH, bd / 2 - 0.06, goldTrim);
      addBox(g, 0.06, 0.06, bd, -bw / 2 + 0.06, postH, 0, goldTrim);
      addBox(g, 0.06, 0.06, bd, bw / 2 - 0.06, postH, 0, goldTrim);

      const voile = new THREE.MeshStandardMaterial({
        color: accentSoft,
        roughness: 0.9,
        metalness: 0.0,
        transparent: true,
        opacity: 0.4,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      addBox(g, bw - 0.1, 0.04, bd - 0.1, 0, postH + 0.02, 0, voile, false);
      addBox(g, bw - 0.14, postH - 0.25, 0.04, 0, postH / 2 + 0.1, -bd / 2 + 0.08, voile, false);
      for (const sx of [-1, 1]) {
        addCyl(g, 0.11, 0.15, postH - 0.18, sx * (bw / 2 - 0.12), postH / 2, bd / 2 - 0.12, voile, 10);
      }
      // Side voile curtains that close around the sanctuary when openAmount -> 1
      const curtainL = addBox(g, 0.03, postH - 0.3, bd - 0.2, -bw / 2 + 0.08, postH / 2 + 0.1, 0, voile, false);
      const curtainR = addBox(g, 0.03, postH - 0.3, bd - 0.2, bw / 2 - 0.08, postH / 2 + 0.1, 0, voile, false);

      applyFn = (openAmount) => {
        const span = 0.16 + openAmount * 0.84;
        curtainL.scale.z = span;
        curtainR.scale.z = span;
        duvetG.scale.z = 1 - openAmount * 0.22;
        duvetG.position.z = bd * 0.17 + openAmount * 0.18;
      };
      break;
    }

    case 'bed-capsule': {
      const bw = w - 0.22;
      const bd = h - 0.2;
      addBox(g, bw, 0.42, bd, 0, 0.22, 0, mat('#1e293b', 0.35, 0.65));
      addBox(g, bw + 0.08, 0.1, bd - 0.2, 0, 0.08, 0, metalTrim);
      const stripMat = emissiveMat(accent, 1.5);
      addBox(g, 0.04, 0.08, bd * 0.78, -bw / 2 - 0.01, 0.32, 0, stripMat);
      addBox(g, 0.04, 0.08, bd * 0.78, bw / 2 + 0.01, 0.32, 0, stripMat);
      // Interior ergonomic mattress + pillow + head console
      addBox(g, bw - 0.24, 0.14, bd - 0.44, 0, 0.48, 0.06, mat('#0f172a', 0.75, 0.1));
      addBox(g, bw * 0.52, 0.1, 0.34, 0, 0.58, -bd / 2 + 0.52, paleSheet);
      addBox(g, bw - 0.18, 0.58, 0.38, 0, 0.67, -bd / 2 + 0.22, mat('#334155', 0.32, 0.62));
      const hudMat = emissiveMat(accent, 1.6);
      addBox(g, bw * 0.55, 0.16, 0.04, 0, 0.76, -bd / 2 + 0.42, hudMat);

      // Hinged cryo-glass canopy dome pivoting at rear (-Z)
      const domePivot = new THREE.Group();
      domePivot.position.set(0, 0.46, -bd * 0.22);
      const dome = new THREE.Mesh(
        new THREE.CylinderGeometry(bw * 0.45, bw * 0.45, bd * 0.76, 18, 1, false, 0, Math.PI),
        glassMat
      );
      dome.rotation.z = Math.PI / 2;
      dome.rotation.y = Math.PI / 2;
      dome.position.set(0, 0, bd * 0.36);
      domePivot.add(dome);
      addBox(domePivot, bw * 0.88, 0.04, 0.06, 0, bw * 0.44, bd * 0.72, metalTrim);
      g.add(domePivot);

      applyFn = (openAmount, isPoweredOn) => {
        domePivot.rotation.x = -openAmount * 0.68;
        toggleEmissives(
          [
            { m: stripMat, onIntensity: 1.5 },
            { m: hudMat, onIntensity: 1.6 },
          ],
          isPoweredOn
        );
      };
      break;
    }

    case 'bed-bunk': {
      const bw = w - 0.18;
      const bd = h - 0.16;
      const postH = 2.04;
      // 4 sturdy alloy corner posts
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addCyl(g, 0.048, 0.052, postH, sx * (bw / 2 - 0.05), postH / 2, sz * (bd / 2 - 0.05), darkFrame, 10);
        }
      }
      // Lower bunk platform + mattress + pillow + blanket
      addBox(g, bw, 0.14, bd, 0, 0.26, 0, darkFrame);
      addBox(g, bw - 0.12, 0.16, bd - 0.14, 0, 0.4, 0.02, paleSheet);
      addBox(g, bw * 0.54, 0.12, 0.36, 0, 0.52, -bd / 2 + 0.38, paleSheet);
      addBox(g, bw - 0.1, 0.17, bd * 0.58, 0, 0.41, bd * 0.18, mat(accentDark, 0.86, 0.02, fabricExtra));

      // Upper bunk platform + guardrails + mattress + pillow + blanket
      addBox(g, bw, 0.12, bd, 0, 1.24, 0, darkFrame);
      addBox(g, bw - 0.12, 0.16, bd - 0.14, 0, 1.38, 0.02, paleSheet);
      addBox(g, bw * 0.54, 0.12, 0.36, 0, 1.5, -bd / 2 + 0.38, paleSheet);
      addBox(g, bw - 0.1, 0.17, bd * 0.58, 0, 1.39, bd * 0.18, mat(accent, 0.86, 0.02, fabricExtra));
      // Upper safety rails (-X full, +X partial leaving ladder entry)
      addBox(g, 0.04, 0.32, bd - 0.16, -bw / 2 + 0.04, 1.52, 0, metalTrim);
      addBox(g, 0.04, 0.32, bd * 0.56, bw / 2 - 0.04, 1.52, -bd * 0.18, metalTrim);
      addBox(g, bw, 0.42, 0.08, 0, 1.52, -bd / 2 + 0.05, darkFrame);
      addBox(g, bw, 0.42, 0.08, 0, 0.56, -bd / 2 + 0.05, darkFrame);

      // Side climbing ladder on +X near foot (+Z)
      const lx = bw / 2 + 0.02;
      addBox(g, 0.04, 1.46, 0.05, lx, 0.82, bd * 0.22, metalTrim);
      addBox(g, 0.04, 1.46, 0.05, lx, 0.82, bd * 0.44, metalTrim);
      for (const ry of [0.38, 0.68, 0.98, 1.28]) {
        addCyl(g, 0.018, 0.018, 0.24, lx, ry, bd * 0.33, metalTrim, 8).rotation.x = Math.PI / 2;
      }

      // Reading sconces on both bunks
      const lampM = emissiveMat('#fde68a', 1.25);
      addBox(g, 0.22, 0.05, 0.05, 0, 0.82, -bd / 2 + 0.11, lampM);
      addBox(g, 0.22, 0.05, 0.05, 0, 1.76, -bd / 2 + 0.11, lampM);

      // Pull-out under-bunk drawer at +Z
      const drawerG = new THREE.Group();
      addBox(drawerG, bw * 0.78, 0.16, 0.56, 0, 0.11, bd / 2 - 0.29, mat('#334155', 0.5, 0.3));
      addBox(drawerG, bw * 0.8, 0.17, 0.04, 0, 0.11, bd / 2 + 0.01, mat(accent, 0.5, 0.25));
      addBox(drawerG, 0.2, 0.025, 0.03, 0, 0.12, bd / 2 + 0.035, metalTrim);
      if (!hasCustomStoredProps) {
        addBox(drawerG, 0.38, 0.06, 0.34, -0.18, 0.18, bd / 2 - 0.28, paleSheet);
      }
      g.add(drawerG);
      g.userData.propAnchor = {
        parent: drawerG,
        mode: 'drawer',
        slots: [
          [-0.36, 0.19, bd / 2 - 0.25],
          [-0.12, 0.19, bd / 2 - 0.25],
          [0.12, 0.19, bd / 2 - 0.25],
          [0.36, 0.19, bd / 2 - 0.25],
        ],
      } as FurniturePropAnchor;

      applyFn = (openAmount, isPoweredOn) => {
        drawerG.position.z = openAmount * 0.44;
        toggleEmissives([{ m: lampM, onIntensity: 1.25 }], isPoweredOn);
      };
      break;
    }

    case 'bed-futon': {
      const bw = w - 0.14;
      const bd = h - 0.14;
      // Woven straw tatami mat base with dark cloth border
      addBox(g, bw, 0.05, bd, 0, 0.028, 0, mat('#bfa87a', 0.86, 0.02));
      addBox(g, 0.06, 0.054, bd, -bw / 2 + 0.03, 0.029, 0, mat('#1e293b', 0.9, 0.0));
      addBox(g, 0.06, 0.054, bd, bw / 2 - 0.03, 0.029, 0, mat('#1e293b', 0.9, 0.0));
      // Thick quilted cotton futon mattress
      addBox(g, bw - 0.2, 0.14, bd - 0.24, 0, 0.12, 0.02, paleSheet);
      // Cylindrical neck pillow & bolster
      addBox(g, bw * 0.48, 0.11, 0.34, 0, 0.23, -bd / 2 + 0.44, paleSheet);

      // Articulated fluffy futon comforter
      const duvetG = new THREE.Group();
      addBox(duvetG, bw - 0.16, 0.16, bd * 0.62, 0, 0.15, 0, mat(accent, 0.88, 0.02, fabricExtra));
      addBox(duvetG, bw - 0.15, 0.05, 0.24, 0, 0.235, -bd * 0.26, paleSheet);
      duvetG.position.z = bd * 0.17;
      g.add(duvetG);

      // Wooden tea tray beside head of futon
      addBox(g, 0.32, 0.03, 0.26, bw / 2 - 0.22, 0.07, -bd / 2 + 0.36, warmWood);
      addCyl(g, 0.05, 0.04, 0.08, bw / 2 - 0.22, 0.12, -bd / 2 + 0.36, mat('#34d399', 0.35, 0.1), 10);

      applyFn = (openAmount) => {
        duvetG.scale.z = 1 - openAmount * 0.34;
        duvetG.position.z = bd * 0.17 + openAmount * 0.26;
      };
      break;
    }

    // ==================== DESKS (6) ====================
    case 'desk-holo': {
      const dw = w - 0.14;
      const dd = h - 0.14;
      addBox(g, dw, 0.08, dd, 0, 0.74, 0, mat('#162033', 0.36, 0.42));
      const edgeLed = emissiveMat(accent, 1.3);
      addBox(g, dw - 0.06, 0.03, 0.04, 0, 0.71, dd / 2 - 0.02, edgeLed);
      // Angled metal side pedestals + under-desk PC tower
      addBox(g, 0.16, 0.72, dd - 0.08, -dw / 2 + 0.14, 0.36, 0, darkFrame);
      addBox(g, 0.16, 0.72, dd - 0.08, dw / 2 - 0.14, 0.36, 0, darkFrame);
      addBox(g, 0.26, 0.52, 0.48, dw / 2 - 0.38, 0.28, -0.04, mat('#0f172a', 0.35, 0.6));
      const pcLed = emissiveMat(accent, 1.4);
      addBox(g, 0.03, 0.38, 0.04, dw / 2 - 0.28, 0.28, 0.21, pcLed);

      // Pull-out keyboard & optical mouse tray
      const trayG = new THREE.Group();
      addBox(trayG, 1.06, 0.03, 0.34, 0, 0.65, 0.16, mat('#1e293b', 0.4, 0.45));
      const kbLed = emissiveMat(accent, 0.95);
      if (!hasCustomStoredProps) {
        addBox(trayG, 0.62, 0.022, 0.18, -0.08, 0.675, 0.18, mat('#0f172a', 0.35, 0.5));
        addBox(trayG, 0.58, 0.012, 0.14, -0.08, 0.688, 0.18, kbLed);
        addSphere(trayG, 0.045, 0.32, 0.68, 0.18, mat('#e2e8f0', 0.3, 0.4), [0.85, 0.45, 1.35]);
      }
      g.add(trayG);
      g.userData.propAnchor = {
        parent: trayG,
        mode: 'drawer',
        slots: [
          [-0.36, 0.665, 0.17],
          [-0.12, 0.665, 0.17],
          [0.12, 0.665, 0.17],
          [0.36, 0.665, 0.17],
        ],
      } as FurniturePropAnchor;

      // Headphones on stand & energy drink mug on tabletop
      addCyl(g, 0.05, 0.07, 0.02, -dw / 2 + 0.32, 0.79, 0.12, metalTrim, 10);
      addCyl(g, 0.015, 0.015, 0.22, -dw / 2 + 0.32, 0.9, 0.12, metalTrim, 8);
      const hpArch = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 8, 16, Math.PI), darkFrame);
      hpArch.position.set(-dw / 2 + 0.32, 0.98, 0.12);
      g.add(hpArch);
      addCyl(g, 0.045, 0.04, 0.11, dw / 2 - 0.34, 0.835, 0.14, mat('#1e293b', 0.3, 0.5), 10);

      // Triple floating holographic displays with star-chart telemetry texture!
      const screenTex = createHoloScreenTexture(accent);
      const screenMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: screenTex,
        emissive: new THREE.Color(accent),
        emissiveMap: screenTex,
        emissiveIntensity: 1.25,
        roughness: 0.15,
        metalness: 0.08,
        transparent: true,
        opacity: 0.9,
      });
      const centerScr = addBox(g, 0.98, 0.52, 0.025, 0, 1.18, -dd / 2 + 0.18, screenMat, false);
      const leftScr = addBox(g, 0.68, 0.44, 0.025, -0.84, 1.15, -dd / 2 + 0.26, screenMat, false);
      leftScr.rotation.y = 0.28;
      const rightScr = addBox(g, 0.68, 0.44, 0.025, 0.84, 1.15, -dd / 2 + 0.26, screenMat, false);
      rightScr.rotation.y = -0.28;
      addBox(g, 0.14, 0.3, 0.08, 0, 0.92, -dd / 2 + 0.14, metalTrim);

      applyFn = (openAmount, isPoweredOn) => {
        trayG.position.z = openAmount * 0.32;
        centerScr.visible = isPoweredOn;
        leftScr.visible = isPoweredOn;
        rightScr.visible = isPoweredOn;
        toggleEmissives(
          [
            { m: edgeLed, onIntensity: 1.3 },
            { m: pcLed, onIntensity: 1.4 },
            { m: kbLed, onIntensity: 0.95 },
          ],
          isPoweredOn
        );
      };
      break;
    }

    case 'desk-study': {
      const dw = w - 0.14;
      const dd = h - 0.14;
      const deskWood = mat(accent, 0.62, 0.05);
      addBox(g, dw, 0.08, dd, 0, 0.74, 0, deskWood);
      // Side cabinet shell + slim legs
      addBox(g, 0.5, 0.68, dd - 0.08, dw / 2 - 0.28, 0.36, 0, mat(accentDark, 0.66, 0.05));
      addBox(g, 0.08, 0.7, 0.08, -dw / 2 + 0.1, 0.35, -dd / 2 + 0.1, darkFrame);
      addBox(g, 0.08, 0.7, 0.08, -dw / 2 + 0.1, 0.35, dd / 2 - 0.1, darkFrame);

      // Pull-out study drawer under center desktop + side cabinet top drawer
      const drawerG = new THREE.Group();
      addBox(drawerG, 0.72, 0.1, dd * 0.68, -0.22, 0.64, 0.06, mat(accentDark, 0.62, 0.05));
      addBox(drawerG, 0.74, 0.11, 0.03, -0.22, 0.64, dd / 2 - 0.02, deskWood);
      addBox(drawerG, 0.16, 0.022, 0.03, -0.22, 0.64, dd / 2 + 0.01, goldTrim);
      if (!hasCustomStoredProps) {
        // Notebook & pens inside the pulled-out drawer
        addBox(drawerG, 0.26, 0.025, 0.32, -0.32, 0.68, 0.14, mat('#38bdf8', 0.7, 0.05));
        addCyl(drawerG, 0.01, 0.01, 0.22, -0.06, 0.68, 0.16, goldTrim, 6).rotation.x = Math.PI / 2;
      }
      g.add(drawerG);
      g.userData.propAnchor = {
        parent: drawerG,
        mode: 'drawer',
        slots: [
          [-0.45, 0.69, 0.16],
          [-0.22, 0.69, 0.16],
          [0.01, 0.69, 0.16],
          [-0.22, 0.69, -0.02],
        ],
      } as FurniturePropAnchor;

      // Open notebook, stacked textbooks, pen cup & tea mug
      addBox(g, 0.44, 0.025, 0.3, -0.18, 0.795, 0.08, paleSheet);
      addBox(g, 0.28, 0.055, 0.22, 0.38, 0.808, -0.14, mat('#e11d48', 0.75, 0.05));
      addBox(g, 0.26, 0.05, 0.2, 0.38, 0.86, -0.14, mat('#38bdf8', 0.75, 0.05));
      addCyl(g, 0.045, 0.04, 0.11, 0.12, 0.835, -0.18, darkFrame, 10);
      addCyl(g, 0.055, 0.045, 0.09, 0.52, 0.825, 0.14, mat('#f8fafc', 0.3, 0.1), 12);

      // Warm articulated reading lamp
      addCyl(g, 0.09, 0.11, 0.04, -dw / 2 + 0.26, 0.8, -dd / 2 + 0.22, metalTrim, 12);
      addCyl(g, 0.02, 0.02, 0.42, -dw / 2 + 0.26, 1.0, -dd / 2 + 0.22, metalTrim, 8);
      const lampShade = emissiveMat('#fde68a', 1.3);
      addCyl(g, 0.06, 0.14, 0.14, -dw / 2 + 0.32, 1.18, -dd / 2 + 0.26, lampShade, 14);

      applyFn = (openAmount, isPoweredOn) => {
        drawerG.position.z = openAmount * 0.38;
        toggleEmissives([{ m: lampShade, onIntensity: 1.3 }], isPoweredOn);
      };
      break;
    }

    case 'vanity-mirror': {
      const vw = w - 0.16;
      const vd = h - 0.16;
      addBox(g, vw, 0.18, vd, 0, 0.69, 0, mat('#f1f5f9', 0.4, 0.08));
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addCyl(g, 0.03, 0.025, 0.6, sx * (vw / 2 - 0.1), 0.3, sz * (vd / 2 - 0.1), goldTrim, 10);
        }
      }
      // Pull-out velvet jewelry drawer
      const drawerG = new THREE.Group();
      addBox(drawerG, vw * 0.58, 0.11, vd * 0.72, 0, 0.66, 0.06, mat('#e2e8f0', 0.45, 0.08));
      addBox(drawerG, vw * 0.6, 0.12, 0.03, 0, 0.66, vd / 2 + 0.01, mat('#f8fafc', 0.35, 0.1));
      addBox(drawerG, 0.2, 0.025, 0.03, 0, 0.66, vd / 2 + 0.03, goldTrim);
      // Velvet tray & jewelry boxes inside
      addBox(drawerG, vw * 0.5, 0.03, 0.32, 0, 0.7, 0.14, mat(accent, 0.9, 0.02));
      if (!hasCustomStoredProps) {
        addBox(drawerG, 0.1, 0.05, 0.1, -0.18, 0.73, 0.16, goldTrim);
        addSphere(drawerG, 0.03, 0.16, 0.73, 0.16, emissiveMat('#7dd3fc', 1.1));
      }
      g.add(drawerG);
      g.userData.propAnchor = {
        parent: drawerG,
        mode: 'drawer',
        slots: [
          [-0.32, 0.715, 0.16],
          [-0.11, 0.715, 0.16],
          [0.11, 0.715, 0.16],
          [0.32, 0.715, 0.16],
        ],
      } as FurniturePropAnchor;

      // Illuminated LED circular ring mirror
      const ringLed = emissiveMat(accent, 1.35);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.038, 12, 28), ringLed);
      ring.position.set(0, 1.24, -vd / 2 + 0.12);
      g.add(ring);
      const mirrorGlass = new THREE.Mesh(
        new THREE.CircleGeometry(0.39, 24),
        mat('#dbeafe', 0.06, 0.92)
      );
      mirrorGlass.position.set(0, 1.24, -vd / 2 + 0.13);
      g.add(mirrorGlass);
      // Perfume bottles, eyeshadow palette & lipsticks
      addCyl(g, 0.05, 0.05, 0.16, -0.54, 0.86, 0.04, mat(accent, 0.15, 0.2), 10);
      addBox(g, 0.18, 0.02, 0.12, -0.28, 0.79, 0.1, darkFrame);
      addCyl(g, 0.04, 0.05, 0.13, 0.48, 0.845, 0.08, mat('#fde68a', 0.15, 0.3), 10);
      addCyl(g, 0.035, 0.04, 0.11, 0.62, 0.835, -0.02, mat('#c084fc', 0.15, 0.2), 10);

      applyFn = (openAmount, isPoweredOn) => {
        drawerG.position.z = openAmount * 0.32;
        toggleEmissives([{ m: ringLed, onIntensity: 1.35 }], isPoweredOn);
      };
      break;
    }

    case 'chair-ergo': {
      addCyl(g, 0.28, 0.32, 0.05, 0, 0.045, 0, darkFrame, 5);
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        addSphere(g, 0.035, Math.cos(a) * 0.28, 0.035, Math.sin(a) * 0.28, metalTrim);
      }
      addCyl(g, 0.045, 0.05, 0.36, 0, 0.24, 0, metalTrim, 10);
      addBox(g, 0.56, 0.1, 0.52, 0, 0.45, 0, mat('#1e293b', 0.72, 0.08));
      addBox(g, 0.44, 0.04, 0.42, 0, 0.51, 0, mat(accent, 0.78, 0.05, fabricExtra));
      addBox(g, 0.5, 0.68, 0.09, 0, 0.83, 0.22, mat('#1e293b', 0.7, 0.08));
      addBox(g, 0.28, 0.52, 0.05, 0, 0.84, 0.17, mat(accent, 0.78, 0.05));
      addBox(g, 0.26, 0.11, 0.07, 0, 1.14, 0.16, paleSheet);
      addBox(g, 0.06, 0.22, 0.36, -0.3, 0.58, 0.02, darkFrame);
      addBox(g, 0.06, 0.22, 0.36, 0.3, 0.58, 0.02, darkFrame);
      break;
    }

    case 'desk-kotatsu': {
      const kw = w - 0.2;
      const kd = h - 0.2;
      // Tatami floor mat + floor zabuton cushions
      addBox(g, kw, 0.035, kd, 0, 0.02, 0, mat('#bfa87a', 0.88, 0.02));
      addBox(g, 0.56, 0.07, 0.48, 0, 0.07, kd * 0.34, mat(accentDark, 0.88, 0.02, fabricExtra));
      addBox(g, 0.56, 0.07, 0.48, 0, 0.07, -kd * 0.34, mat(accentDark, 0.88, 0.02, fabricExtra));

      // Low wooden legs & warm infrared under-table heater
      const tw = kw * 0.62;
      const td = kd * 0.62;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addBox(g, 0.07, 0.36, 0.07, sx * (tw / 2 - 0.08), 0.2, sz * (td / 2 - 0.08), warmWood);
        }
      }
      const heaterGlow = emissiveMat('#fb923c', 1.65);
      addBox(g, 0.32, 0.05, 0.32, 0, 0.34, 0, heaterGlow);

      // Thick quilted kotatsu futon skirt (lifts slightly when openAmount -> 1 to reveal warm heater)
      const quiltG = new THREE.Group();
      addBox(quiltG, tw + 0.36, 0.32, td + 0.36, 0, 0.24, 0, mat(accent, 0.9, 0.02, fabricExtra));
      g.add(quiltG);

      // Smooth lacquered tabletop above quilt + bowl of mandarins & ceramic teapot
      addBox(g, tw + 0.04, 0.055, td + 0.04, 0, 0.42, 0, warmWood);
      if (!hasCustomStoredProps) {
        addCyl(g, 0.16, 0.1, 0.06, -0.14, 0.48, 0.02, warmWood, 14);
        addSphere(g, 0.048, -0.18, 0.52, 0.02, mat('#f97316', 0.55, 0.05));
        addSphere(g, 0.046, -0.1, 0.52, 0.05, mat('#fb923c', 0.55, 0.05));
        addSphere(g, 0.046, -0.14, 0.53, -0.04, mat('#f59e0b', 0.55, 0.05));
        addCyl(g, 0.065, 0.055, 0.11, 0.2, 0.5, -0.06, mat('#1e293b', 0.35, 0.2), 12);
      }
      g.userData.propAnchor = {
        parent: g,
        mode: 'surface',
        slots: [
          [-0.28, 0.448, 0.14],
          [0.0, 0.448, 0.16],
          [0.28, 0.448, 0.14],
          [0.0, 0.448, -0.16],
        ],
      } as FurniturePropAnchor;

      applyFn = (openAmount, isPoweredOn) => {
        quiltG.scale.y = 1 - openAmount * 0.42;
        quiltG.position.y = openAmount * 0.14;
        toggleEmissives([{ m: heaterGlow, onIntensity: 1.65 }], isPoweredOn);
      };
      break;
    }

    case 'piano-synth': {
      const pw = w - 0.18;
      const pd = h - 0.24;
      const bodyMat = mat(accent, 0.26, 0.22);
      // Sleek console piano cabinet at -Z
      addBox(g, pw, 0.86, 0.42, 0, 0.43, -pd / 2 + 0.22, bodyMat);
      addBox(g, 0.1, 0.72, 0.26, -pw / 2 + 0.08, 0.36, 0.02, bodyMat);
      addBox(g, 0.1, 0.72, 0.26, pw / 2 - 0.08, 0.36, 0.02, bodyMat);
      // Brass sustain pedals
      for (const px of [-0.1, 0, 0.1]) {
        addBox(g, 0.03, 0.03, 0.12, px, 0.05, -0.02, goldTrim);
      }
      // Keyboard bed + white & black keys
      addBox(g, pw - 0.12, 0.09, 0.28, 0, 0.71, 0.02, darkFrame);
      addBox(g, pw - 0.22, 0.035, 0.2, 0, 0.765, 0.04, mat('#f8fafc', 0.22, 0.05));
      for (let k = -6; k <= 6; k += 1) {
        if (k % 3 === 0) continue;
        addBox(g, 0.035, 0.03, 0.12, k * 0.1, 0.79, -0.01, mat('#090d16', 0.25, 0.2));
      }
      const keyLed = emissiveMat('#38bdf8', 1.2);
      addBox(g, pw - 0.22, 0.018, 0.02, 0, 0.79, -0.06, keyLed);

      // Hinged fallboard lid (rotates open when openAmount -> 1; default 0 shows half-open crystal lid, 1 lifts fully!)
      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.8, -0.06);
      addBox(lidPivot, pw - 0.2, 0.025, 0.22, 0, 0, 0.11, glassMat, false);
      g.add(lidPivot);

      // Glowing holographic sheet music stand
      const sheetTex = createHoloScreenTexture('#38bdf8');
      const sheetMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: sheetTex,
        emissive: new THREE.Color('#38bdf8'),
        emissiveMap: sheetTex,
        emissiveIntensity: 1.2,
        transparent: true,
        opacity: 0.88,
      });
      const sheetMesh = addBox(g, 0.68, 0.34, 0.02, 0, 1.04, -pd / 2 + 0.26, sheetMat, false);
      sheetMesh.rotation.x = -0.18;

      // Matching cushioned piano bench at +Z
      addBox(g, 0.74, 0.08, 0.32, 0, 0.42, 0.28, mat('#1e293b', 0.75, 0.08, fabricExtra));
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addBox(g, 0.05, 0.38, 0.05, sx * 0.32, 0.19, 0.28 + sz * 0.11, bodyMat);
        }
      }

      applyFn = (openAmount, isPoweredOn) => {
        lidPivot.rotation.x = -0.35 - openAmount * 1.15;
        sheetMesh.visible = isPoweredOn;
        toggleEmissives([{ m: keyLed, onIntensity: 1.2 }], isPoweredOn);
      };
      break;
    }

    // ==================== STORAGE (7) ====================
    case 'wardrobe-glass': {
      const ww = w - 0.14;
      const wd = h - 0.14;
      const wh = 1.94;
      const bodyH = wh - 0.24;
      const bodyY = 0.14 + bodyH / 2;
      addBox(g, ww, 0.14, wd, 0, 0.07, 0, darkFrame);
      addBox(g, ww + 0.04, 0.1, wd + 0.04, 0, wh - 0.05, 0, mat(accent, 0.36, 0.45));
      addBox(g, ww - 0.18, bodyH, 0.08, 0, bodyY, -wd / 2 + 0.05, darkFrame);
      addBox(g, 0.09, bodyH, wd - 0.02, -ww / 2 + 0.045, bodyY, 0, darkFrame);
      addBox(g, 0.09, bodyH, wd - 0.02, ww / 2 - 0.045, bodyY, 0, darkFrame);
      addBox(g, ww - 0.18, 0.05, wd - 0.12, 0, 0.48, 0, darkFrame);

      // Warm interior LED strip + hanging rail + tailored coats + hatboxes & folded sweaters
      const innerLed = emissiveMat('#fef3c7', 1.3);
      addBox(g, ww - 0.26, 0.035, 0.07, 0, wh - 0.14, 0, innerLed);
      addCyl(g, 0.02, 0.02, ww - 0.24, 0, 1.58, 0, metalTrim, 8).rotation.z = Math.PI / 2;
      const coatColors = ['#38bdf8', '#f8fafc', '#1e293b', accent, '#f43f5e', '#cbd5e1'];
      for (let i = 0; i < 6; i += 1) {
        const cx = -ww * 0.35 + (i / 5) * (ww * 0.7);
        addBox(g, 0.18, 0.78, 0.38, cx, 1.12, 0, mat(coatColors[i], 0.82, 0.05, fabricExtra));
      }
      // Shoe boxes & folded stacks on lower shelf
      addBox(g, 0.36, 0.18, 0.42, -ww * 0.26, 0.24, 0, mat('#f59e0b', 0.7, 0.1));
      addBox(g, 0.38, 0.16, 0.4, 0.05, 0.23, 0, paleSheet);
      addBox(g, 0.34, 0.18, 0.42, ww * 0.28, 0.24, 0, mat('#38bdf8', 0.7, 0.1));
      g.userData.propAnchor = {
        parent: g,
        mode: 'cabinet',
        slots: [
          [-ww * 0.32, 0.505, 0.12],
          [-ww * 0.11, 0.505, 0.12],
          [ww * 0.11, 0.505, 0.12],
          [ww * 0.32, 0.505, 0.12],
        ],
      } as FurniturePropAnchor;

      // Twin hinged glass doors opening outward on left & right hinges!
      const doorW = (ww - 0.2) / 2;
      const leftDoorPivot = new THREE.Group();
      leftDoorPivot.position.set(-ww / 2 + 0.1, bodyY, wd / 2 - 0.02);
      addBox(leftDoorPivot, doorW - 0.02, bodyH - 0.04, 0.03, doorW / 2, 0, 0, glassMat, false);
      addBox(leftDoorPivot, 0.04, bodyH - 0.02, 0.045, doorW - 0.03, 0, 0.01, mat(accent, 0.3, 0.7));
      addBox(leftDoorPivot, 0.025, 0.28, 0.04, doorW - 0.08, 0, 0.035, goldTrim);
      g.add(leftDoorPivot);

      const rightDoorPivot = new THREE.Group();
      rightDoorPivot.position.set(ww / 2 - 0.1, bodyY, wd / 2 - 0.02);
      addBox(rightDoorPivot, doorW - 0.02, bodyH - 0.04, 0.03, -doorW / 2, 0, 0, glassMat, false);
      addBox(rightDoorPivot, 0.04, bodyH - 0.02, 0.045, -doorW + 0.03, 0, 0.01, mat(accent, 0.3, 0.7));
      addBox(rightDoorPivot, 0.025, 0.28, 0.04, -doorW + 0.08, 0, 0.035, goldTrim);
      g.add(rightDoorPivot);

      applyFn = (openAmount, isPoweredOn) => {
        leftDoorPivot.rotation.y = -openAmount * 1.42;
        rightDoorPivot.rotation.y = openAmount * 1.42;
        toggleEmissives([{ m: innerLed, onIntensity: 1.3 }], isPoweredOn);
      };
      break;
    }

    case 'bookshelf': {
      const bw = w - 0.14;
      const bd = h - 0.18;
      const bh = 1.94;
      const woodMat = mat(accent, 0.64, 0.06);
      addBox(g, bw, bh, 0.08, 0, bh / 2, -bd / 2 + 0.04, mat(accentDark, 0.7, 0.05));
      addBox(g, 0.09, bh, bd, -bw / 2 + 0.045, bh / 2, 0, woodMat);
      addBox(g, 0.09, bh, bd, bw / 2 - 0.045, bh / 2, 0, woodMat);

      // Pull-out bottom archive drawer
      const drawerG = new THREE.Group();
      addBox(drawerG, bw - 0.2, 0.22, bd - 0.12, 0, 0.16, 0, mat(accentDark, 0.65, 0.06));
      addBox(drawerG, bw - 0.18, 0.23, 0.03, 0, 0.16, bd / 2 - 0.01, woodMat);
      addBox(drawerG, 0.24, 0.03, 0.03, 0, 0.17, bd / 2 + 0.02, goldTrim);
      if (!hasCustomStoredProps) {
        addCyl(drawerG, 0.035, 0.035, 0.38, -0.25, 0.24, 0.1, emissiveMat('#38bdf8', 0.9), 10).rotation.z = Math.PI / 2;
        addBox(drawerG, 0.34, 0.04, 0.28, 0.24, 0.24, 0.1, paleSheet);
      }
      g.add(drawerG);
      g.userData.propAnchor = {
        parent: drawerG,
        mode: 'drawer',
        slots: [
          [-0.5, 0.27, 0.12],
          [-0.17, 0.27, 0.12],
          [0.17, 0.27, 0.12],
          [0.5, 0.27, 0.12],
        ],
      } as FurniturePropAnchor;

      const shelfYs = [0.32, 0.78, 1.24, 1.66, bh - 0.04];
      const bookPalette = ['#e11d48', '#38bdf8', '#f59e0b', '#10b981', '#a855f7', '#e2e8f0'];
      for (let s = 0; s < shelfYs.length; s += 1) {
        addBox(g, bw, 0.055, bd, 0, shelfYs[s], 0, woodMat);
        if (s < 3) {
          for (let b = 0; b < 7; b += 1) {
            const bx = -bw / 2 + 0.22 + b * ((bw - 0.42) / 6.5);
            const bookH = 0.24 + ((s * 3 + b) % 3) * 0.05;
            const c = bookPalette[(s * 5 + b) % bookPalette.length];
            const bk = addBox(g, 0.105, bookH, bd * 0.62, bx, shelfYs[s] + 0.03 + bookH / 2, 0.02, mat(c, 0.75, 0.05));
            if (b === 6) bk.rotation.z = 0.18;
          }
        } else if (s === 3) {
          // Top display shelf: celestial globe + data crystal + trophy books
          addSphere(g, 0.1, -0.42, shelfYs[s] + 0.16, 0.02, mat('#38bdf8', 0.3, 0.4));
          addCyl(g, 0.06, 0.08, 0.04, -0.42, shelfYs[s] + 0.05, 0.02, goldTrim, 10);
          addBox(g, 0.12, 0.22, 0.36, 0.18, shelfYs[s] + 0.14, 0.02, mat('#f59e0b', 0.7, 0.1));
          addBox(g, 0.12, 0.24, 0.36, 0.32, shelfYs[s] + 0.15, 0.02, mat('#e11d48', 0.7, 0.1));
        }
      }

      applyFn = (openAmount) => {
        drawerG.position.z = openAmount * 0.36;
      };
      break;
    }

    case 'nightstand': {
      const nw = w - 0.22;
      const nd = h - 0.22;
      const cabMat = mat(accent, 0.58, 0.1);
      // Hollow outer shell (top, bottom, left, right, back) so drawers slide cleanly out!
      addBox(g, nw, 0.06, nd, 0, 0.51, 0, cabMat);
      addBox(g, nw, 0.06, nd, 0, 0.05, 0, cabMat);
      addBox(g, 0.05, 0.52, nd, -nw / 2 + 0.025, 0.28, 0, cabMat);
      addBox(g, 0.05, 0.52, nd, nw / 2 - 0.025, 0.28, 0, cabMat);
      addBox(g, nw, 0.52, 0.05, 0, 0.28, -nd / 2 + 0.025, mat(accentDark, 0.65, 0.08));

      // Top drawer with secret diary & glowing suppressant vial inside (or custom packed props!)
      const topDrawer = new THREE.Group();
      addBox(topDrawer, nw - 0.12, 0.15, nd - 0.1, 0, 0.38, 0, warmWood);
      addBox(topDrawer, nw - 0.1, 0.18, 0.035, 0, 0.39, nd / 2 + 0.01, mat(accentDark, 0.62, 0.1));
      addBox(topDrawer, 0.16, 0.03, 0.03, 0, 0.39, nd / 2 + 0.035, goldTrim);
      if (!hasCustomStoredProps) {
        addBox(topDrawer, 0.22, 0.03, 0.28, -0.1, 0.45, 0.06, mat('#f43f5e', 0.7, 0.05));
        addCyl(topDrawer, 0.025, 0.025, 0.16, 0.14, 0.45, 0.08, emissiveMat('#38bdf8', 1.2), 8).rotation.x = Math.PI / 2;
      }
      g.add(topDrawer);
      g.userData.propAnchor = {
        parent: topDrawer,
        mode: 'drawer',
        slots: [
          [-0.2, 0.455, 0.14],
          [0.0, 0.455, 0.14],
          [0.2, 0.455, 0.14],
        ],
      } as FurniturePropAnchor;

      // Bottom drawer
      const botDrawer = new THREE.Group();
      addBox(botDrawer, nw - 0.12, 0.15, nd - 0.1, 0, 0.16, 0, warmWood);
      addBox(botDrawer, nw - 0.1, 0.18, 0.035, 0, 0.17, nd / 2 + 0.01, mat(accentDark, 0.62, 0.1));
      addBox(botDrawer, 0.16, 0.03, 0.03, 0, 0.17, nd / 2 + 0.035, goldTrim);
      addBox(botDrawer, 0.36, 0.05, 0.32, 0, 0.22, 0.06, paleSheet);
      g.add(botDrawer);

      // Warm bedside lamp + digital alarm clock
      addCyl(g, 0.08, 0.11, 0.14, -0.09, 0.61, -0.06, metalTrim, 12);
      const lampMat = emissiveMat('#fde68a', 1.35);
      addCyl(g, 0.12, 0.18, 0.22, -0.09, 0.78, -0.06, lampMat, 14);
      const clockMat = emissiveMat('#38bdf8', 0.95);
      addBox(g, 0.18, 0.09, 0.08, 0.16, 0.585, 0.12, clockMat);

      applyFn = (openAmount, isPoweredOn) => {
        topDrawer.position.z = openAmount * 0.42;
        botDrawer.position.z = openAmount * 0.16;
        toggleEmissives(
          [
            { m: lampMat, onIntensity: 1.35 },
            { m: clockMat, onIntensity: 0.95 },
          ],
          isPoweredOn
        );
      };
      break;
    }

    case 'mecha-rack': {
      const mw = w - 0.14;
      const md = h - 0.16;
      const mh = 1.86;
      addBox(g, mw, 0.42, md, 0, 0.21, 0, darkFrame);
      addBox(g, mw, 0.12, md, 0, mh - 0.06, 0, darkFrame);
      const baseGlow = emissiveMat(accent, 1.3);
      addBox(g, mw - 0.16, 0.04, md - 0.16, 0, 0.44, 0, baseGlow);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addBox(g, 0.05, mh, 0.05, sx * (mw / 2 - 0.04), mh / 2, sz * (md / 2 - 0.04), metalTrim);
        }
      }
      // Side & back glass panels
      addBox(g, mw - 0.1, mh - 0.56, 0.025, 0, 0.42 + (mh - 0.56) / 2, -md / 2 + 0.03, glassMat, false);

      // Sliding front glass doors
      const doorL = addBox(g, (mw - 0.1) / 2, mh - 0.56, 0.025, -mw * 0.24, 0.42 + (mh - 0.56) / 2, md / 2 - 0.03, glassMat, false);
      const doorR = addBox(g, (mw - 0.1) / 2, mh - 0.56, 0.025, mw * 0.24, 0.42 + (mh - 0.56) / 2, md / 2 - 0.03, glassMat, false);

      // Miniature articulated Mecha figurine + medal & energy core inside
      const mechaMat = mat(accent, 0.28, 0.72);
      const visorGlow = emissiveMat('#22d3ee', 1.8);
      const wingGlow = emissiveMat(accent, 0.9);
      addBox(g, 0.12, 0.42, 0.14, -0.14, 0.66, 0, mechaMat);
      addBox(g, 0.12, 0.42, 0.14, 0.14, 0.66, 0, mechaMat);
      addBox(g, 0.36, 0.38, 0.22, 0, 1.06, 0, mechaMat);
      addBox(g, 0.16, 0.16, 0.16, 0, 1.34, 0, mat('#f8fafc', 0.25, 0.65));
      addBox(g, 0.14, 0.05, 0.04, 0, 1.35, 0.08, visorGlow);
      addBox(g, 0.14, 0.42, 0.12, -0.28, 1.04, 0, metalTrim);
      addBox(g, 0.14, 0.42, 0.12, 0.28, 1.04, 0, metalTrim);
      addBox(g, 0.66, 0.24, 0.05, 0, 1.18, -0.16, wingGlow);
      if (!hasCustomStoredProps) {
        addSphere(g, 0.075, 0.56, 0.54, 0.06, visorGlow);
        addBox(g, 0.18, 0.14, 0.03, -0.56, 0.54, 0.08, goldTrim);
      }
      g.userData.propAnchor = {
        parent: g,
        mode: 'cabinet',
        slots: [
          [-0.54, 0.46, 0.12],
          [0.0, 0.46, 0.22],
          [0.54, 0.46, 0.12],
        ],
      } as FurniturePropAnchor;

      applyFn = (openAmount, isPoweredOn) => {
        doorL.position.x = -mw * 0.24 - openAmount * mw * 0.22;
        doorR.position.x = mw * 0.24 + openAmount * mw * 0.22;
        toggleEmissives(
          [
            { m: baseGlow, onIntensity: 1.3 },
            { m: visorGlow, onIntensity: 1.8 },
            { m: wingGlow, onIntensity: 0.9 },
          ],
          isPoweredOn
        );
      };
      break;
    }

    case 'dresser-chest': {
      const cw = w - 0.16;
      const cd = h - 0.18;
      const ch = 1.02;
      const cabMat = mat(accent, 0.58, 0.08);
      const faceMat = mat(accentDark, 0.62, 0.08);
      // Outer shell (top, bottom, sides, back)
      addBox(g, cw + 0.04, 0.06, cd + 0.04, 0, ch, 0, cabMat);
      addBox(g, cw, 0.06, cd, 0, 0.05, 0, cabMat);
      addBox(g, 0.05, ch, cd, -cw / 2 + 0.025, ch / 2, 0, cabMat);
      addBox(g, 0.05, ch, cd, cw / 2 - 0.025, ch / 2, 0, cabMat);
      addBox(g, cw, ch, 0.05, 0, ch / 2, -cd / 2 + 0.025, faceMat);

      // 4 cascading pull-out drawers filled with colorful folded sweaters & linens!
      const drawers: THREE.Group[] = [];
      const clothPalette = ['#38bdf8', '#f472b6', '#fde68a', '#e2e8f0'];
      for (let i = 0; i < 4; i += 1) {
        const dy = 0.18 + i * 0.22;
        const dg = new THREE.Group();
        addBox(dg, cw - 0.14, 0.16, cd - 0.12, 0, dy, 0, warmWood);
        addBox(dg, cw - 0.12, 0.19, 0.035, 0, dy + 0.01, cd / 2 + 0.01, faceMat);
        addBox(dg, 0.18, 0.025, 0.03, -cw * 0.22, dy + 0.01, cd / 2 + 0.035, goldTrim);
        addBox(dg, 0.18, 0.025, 0.03, cw * 0.22, dy + 0.01, cd / 2 + 0.035, goldTrim);
        // Folded clothes inside (keep top drawer clear if user packed custom props)
        if (!(i === 3 && hasCustomStoredProps)) {
          addBox(dg, (cw - 0.32) * 0.45, 0.06, cd * 0.55, -cw * 0.2, dy + 0.07, 0.06, mat(clothPalette[i], 0.86, 0.02, fabricExtra));
          addBox(dg, (cw - 0.32) * 0.45, 0.06, cd * 0.55, cw * 0.2, dy + 0.07, 0.06, paleSheet);
        }
        g.add(dg);
        drawers.push(dg);
      }
      g.userData.propAnchor = {
        parent: drawers[3],
        mode: 'drawer',
        slots: [
          [-0.48, 0.92, 0.12],
          [-0.16, 0.92, 0.12],
          [0.16, 0.92, 0.12],
          [0.48, 0.92, 0.12],
        ],
      } as FurniturePropAnchor;

      // Top accessories: watch valet tray & ceramic vase with blossom sprig
      addBox(g, 0.42, 0.035, 0.26, -0.34, ch + 0.045, 0.02, darkFrame);
      addCyl(g, 0.035, 0.035, 0.02, -0.4, ch + 0.07, 0.02, goldTrim, 10);
      addCyl(g, 0.06, 0.08, 0.2, 0.42, ch + 0.13, -0.04, mat('#f8fafc', 0.25, 0.1), 12);
      addSphere(g, 0.1, 0.42, ch + 0.28, -0.04, mat('#f472b6', 0.8, 0.02));

      applyFn = (openAmount) => {
        const offsets = [0.1, 0.22, 0.34, 0.46];
        drawers.forEach((dg, idx) => {
          dg.position.z = openAmount * offsets[idx];
        });
      };
      break;
    }

    case 'display-safe': {
      const sw = w - 0.2;
      const sd = h - 0.2;
      // Heavy pedestal + armored vault shell
      addBox(g, sw - 0.06, 0.32, sd - 0.06, 0, 0.16, 0, darkFrame);
      const vaultMat = mat('#334155', 0.32, 0.72);
      addBox(g, sw, 0.08, sd, 0, 1.04, 0, vaultMat);
      addBox(g, sw, 0.08, sd, 0, 0.36, 0, vaultMat);
      addBox(g, 0.08, 0.72, sd, -sw / 2 + 0.04, 0.7, 0, vaultMat);
      addBox(g, 0.08, 0.72, sd, sw / 2 - 0.04, 0.7, 0, vaultMat);
      addBox(g, sw, 0.72, 0.08, 0, 0.7, -sd / 2 + 0.04, vaultMat);

      // Interior shelf + glowing S-rank Star Core crystal + gold bars + sealed dossier
      addBox(g, sw - 0.18, 0.03, sd - 0.18, 0, 0.68, 0, metalTrim);
      const coreGlow = emissiveMat(accent, 1.85);
      if (!hasCustomStoredProps) {
        addSphere(g, 0.11, 0, 0.84, 0, coreGlow, [0.85, 1.25, 0.85]);
        addBox(g, 0.16, 0.06, 0.24, -0.14, 0.44, 0.02, goldTrim);
        addBox(g, 0.2, 0.04, 0.26, 0.12, 0.43, 0.02, paleSheet);
      }
      g.userData.propAnchor = {
        parent: g,
        mode: 'cabinet',
        slots: [
          [-0.16, 0.4, 0.08],
          [0.16, 0.4, 0.08],
          [0, 0.695, 0.08],
        ],
      } as FurniturePropAnchor;

      // Thick hinged vault door with wheel handle & biometric iris scanner
      const doorPivot = new THREE.Group();
      doorPivot.position.set(-sw / 2 + 0.06, 0.7, sd / 2 - 0.02);
      const dw = sw - 0.12;
      addBox(doorPivot, dw, 0.62, 0.07, dw / 2, 0, 0, mat('#475569', 0.28, 0.78));
      const scanGlow = emissiveMat(accent, 1.5);
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 18), goldTrim);
      wheel.position.set(dw * 0.42, 0, 0.055);
      doorPivot.add(wheel);
      addCyl(doorPivot, 0.055, 0.055, 0.03, dw * 0.76, 0.12, 0.05, scanGlow, 14).rotation.x = Math.PI / 2;
      g.add(doorPivot);

      applyFn = (openAmount, isPoweredOn) => {
        doorPivot.rotation.y = -openAmount * 1.62;
        toggleEmissives(
          [
            { m: coreGlow, onIntensity: 1.85 },
            { m: scanGlow, onIntensity: 1.5 },
          ],
          isPoweredOn
        );
      };
      break;
    }

    case 'shoe-coat-rack': {
      const rw = w - 0.16;
      const rd = h - 0.2;
      const woodMat = mat(accent, 0.6, 0.08);
      // Lower shoe bench shell
      addBox(g, rw, 0.06, rd, 0, 0.52, 0, woodMat);
      addBox(g, rw, 0.06, rd, 0, 0.04, 0, woodMat);
      addBox(g, 0.06, 0.52, rd, -rw / 2 + 0.03, 0.28, 0, woodMat);
      addBox(g, 0.06, 0.52, rd, rw / 2 - 0.03, 0.28, 0, woodMat);
      addBox(g, rw, 0.52, 0.05, 0, 0.28, -rd / 2 + 0.025, mat(accentDark, 0.65, 0.06));
      // Seated cushion on half of bench
      addBox(g, rw * 0.44, 0.06, rd - 0.08, rw * 0.24, 0.58, 0, paleSheet);

      // Shoes visible inside
      addBox(g, 0.13, 0.12, 0.28, -0.45, 0.16, 0.04, darkFrame);
      addBox(g, 0.13, 0.12, 0.28, -0.28, 0.16, 0.04, darkFrame);
      addBox(g, 0.12, 0.09, 0.26, 0.18, 0.14, 0.04, mat('#f43f5e', 0.6, 0.1));
      addBox(g, 0.12, 0.09, 0.26, 0.34, 0.14, 0.04, mat('#f43f5e', 0.6, 0.1));

      // Tilt-out shoe cabinet front flap
      const flapPivot = new THREE.Group();
      flapPivot.position.set(0, 0.08, rd / 2 - 0.02);
      addBox(flapPivot, rw - 0.14, 0.42, 0.035, 0, 0.21, 0, mat(accentDark, 0.6, 0.08));
      addBox(flapPivot, 0.28, 0.025, 0.03, 0, 0.36, 0.03, goldTrim);
      g.add(flapPivot);
      g.userData.propAnchor = {
        parent: g,
        mode: 'cabinet',
        slots: [
          [-0.5, 0.55, 0.04],
          [-0.3, 0.55, 0.04],
          [-0.1, 0.55, 0.04],
        ],
      } as FurniturePropAnchor;

      // Upper coat rack uprights + top shelf + hanging coat & satchel
      addBox(g, 0.06, 1.32, 0.06, -rw / 2 + 0.08, 1.18, -rd / 2 + 0.08, darkFrame);
      addBox(g, 0.06, 1.32, 0.06, rw / 2 - 0.08, 1.18, -rd / 2 + 0.08, darkFrame);
      addBox(g, rw, 0.05, 0.28, 0, 1.82, -rd / 2 + 0.14, woodMat);
      addBox(g, 0.34, 0.78, 0.16, -0.42, 1.24, -rd / 2 + 0.18, mat('#1e293b', 0.82, 0.05, fabricExtra));
      addBox(g, 0.18, 0.56, 0.12, -0.14, 1.32, -rd / 2 + 0.2, mat('#38bdf8', 0.85, 0.02));
      addBox(g, 0.28, 0.24, 0.12, 0.38, 1.14, -rd / 2 + 0.18, warmWood);

      applyFn = (openAmount) => {
        flapPivot.rotation.x = openAmount * 0.68;
      };
      break;
    }

    // ==================== LOUNGE (10) ====================
    case 'sofa-lounge': {
      const sw = w - 0.14;
      const sd = h - 0.12;
      const velvet = velvetMat(accent, fabricBump, isSoftwareGl);
      const velvetDark = velvetMat(accentDark, fabricBump, isSoftwareGl);
      addBox(g, sw - 0.08, 0.12, sd - 0.08, 0, 0.14, 0, darkFrame);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addCyl(g, 0.03, 0.025, 0.1, sx * (sw / 2 - 0.14), 0.05, sz * (sd / 2 - 0.12), goldTrim, 8);
        }
      }
      for (let i = -1; i <= 1; i += 1) {
        addBox(g, (sw - 0.32) / 3 - 0.03, 0.2, sd - 0.18, i * ((sw - 0.3) / 3), 0.3, 0.06, velvet);
      }
      addBox(g, sw, 0.56, 0.2, 0, 0.52, -sd / 2 + 0.1, velvetDark);
      addBox(g, 0.18, 0.46, sd, -sw / 2 + 0.09, 0.44, 0, velvetDark);
      addBox(g, 0.18, 0.46, sd, sw / 2 - 0.09, 0.44, 0, velvetDark);
      // Throw blanket draped over right armrest + accent pillows
      addBox(g, 0.24, 0.34, 0.46, sw / 2 - 0.08, 0.48, 0.08, paleSheet);
      const p1 = addBox(g, 0.32, 0.28, 0.12, -sw * 0.34, 0.52, -sd / 2 + 0.28, mat(accentSoft, 0.9, 0.0));
      p1.rotation.y = 0.35;
      const p2 = addBox(g, 0.32, 0.28, 0.12, sw * 0.3, 0.52, -sd / 2 + 0.28, paleSheet);
      p2.rotation.y = -0.35;
      break;
    }

    case 'armchair': {
      const aw = w - 0.16;
      const ad = h - 0.16;
      const fabric = mat(accent, 0.88, 0.02, fabricExtra);
      const fabricDark = mat(accentDark, 0.9, 0.02, fabricExtra);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addCyl(g, 0.03, 0.025, 0.14, sx * 0.28, 0.07, sz * 0.28, warmWood, 8);
        }
      }
      addBox(g, aw - 0.12, 0.22, ad - 0.12, 0, 0.26, 0.03, fabric);
      addBox(g, aw, 0.58, 0.18, 0, 0.53, -ad / 2 + 0.09, fabricDark);
      addBox(g, 0.15, 0.44, ad, -aw / 2 + 0.075, 0.44, 0, fabricDark);
      addBox(g, 0.15, 0.44, ad, aw / 2 - 0.075, 0.44, 0, fabricDark);
      addBox(g, 0.28, 0.22, 0.1, 0, 0.48, -0.14, paleSheet);
      break;
    }

    case 'coffee-table': {
      const tw = w - 0.2;
      const td = h - 0.18;
      addBox(g, tw - 0.24, 0.04, td - 0.24, 0, 0.14, 0, warmWood);
      addBox(g, 0.34, 0.035, 0.24, -0.24, 0.175, 0, mat('#38bdf8', 0.7, 0.05));
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addCyl(g, 0.025, 0.025, 0.4, sx * (tw / 2 - 0.18), 0.22, sz * (td / 2 - 0.16), goldTrim, 8);
        }
      }
      const crystalTop = new THREE.MeshPhysicalMaterial({
        color: accent,
        roughness: 0.08,
        metalness: 0.1,
        transparent: true,
        opacity: 0.62,
      });
      addBox(g, tw, 0.045, td, 0, 0.44, 0, crystalTop);
      if (!hasCustomStoredProps) {
        // Teapot, twin cups, pastry plate & flower vase
        addSphere(g, 0.1, -0.36, 0.54, 0.02, mat('#f8fafc', 0.2, 0.1), [1.15, 0.85, 1.15]);
        addCyl(g, 0.045, 0.038, 0.065, -0.12, 0.495, 0.12, mat('#f8fafc', 0.25, 0.08), 10);
        addCyl(g, 0.045, 0.038, 0.065, -0.12, 0.495, -0.1, mat('#f8fafc', 0.25, 0.08), 10);
        addCyl(g, 0.11, 0.09, 0.02, 0.14, 0.475, 0.06, paleSheet, 14);
        addSphere(g, 0.035, 0.12, 0.5, 0.06, mat('#f472b6', 0.6, 0.0));
        addSphere(g, 0.035, 0.18, 0.5, 0.08, mat('#fde68a', 0.6, 0.0));
        addCyl(g, 0.05, 0.07, 0.18, 0.44, 0.55, -0.06, mat(accent, 0.22, 0.35), 10);
        addSphere(g, 0.11, 0.44, 0.69, -0.06, mat('#f472b6', 0.82, 0.0));
      }
      g.userData.propAnchor = {
        parent: g,
        mode: 'surface',
        slots: [
          [-0.42, 0.462, 0.04],
          [-0.14, 0.462, 0.06],
          [0.16, 0.462, 0.04],
          [0.44, 0.462, 0.06],
        ],
      } as FurniturePropAnchor;
      break;
    }

    case 'rug-round': {
      const r = Math.min(w, h) * 0.48;
      const rugTex = createRugPatternTexture(accent, 'round', isSoftwareGl ? 1 : 4);
      const rugTopMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: rugTex,
        roughness: 0.92,
        metalness: 0.02,
        ...fabricExtra,
      });
      // Soft woven rug rim + patterned medallion top disc
      addCyl(g, r + 0.015, r + 0.025, 0.022, 0, 0.014, 0, mat(accentDark, 0.94, 0.0, fabricExtra), 36);
      const topDisc = new THREE.Mesh(new THREE.CircleGeometry(r, 36), rugTopMat);
      topDisc.rotation.x = -Math.PI / 2;
      topDisc.position.y = 0.027;
      topDisc.receiveShadow = true;
      g.add(topDisc);
      break;
    }

    case 'rug-rect': {
      const rw = w - 0.16;
      const rd = h - 0.16;
      const rugTex = createRugPatternTexture(accent, 'rect', isSoftwareGl ? 1 : 4);
      const rugTopMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: rugTex,
        roughness: 0.92,
        metalness: 0.02,
        ...fabricExtra,
      });
      addBox(g, rw, 0.022, rd, 0, 0.014, 0, mat(accentDark, 0.94, 0.0, fabricExtra), false);
      const topPlane = new THREE.Mesh(new THREE.PlaneGeometry(rw - 0.04, rd - 0.04), rugTopMat);
      topPlane.rotation.x = -Math.PI / 2;
      topPlane.position.y = 0.027;
      topPlane.receiveShadow = true;
      g.add(topPlane);
      // Woven ivory fringe tassels along left and right edges
      const fringeMat = mat('#f1f5f9', 0.92, 0.0);
      const fringeCount = Math.max(6, Math.floor(rd * 6));
      for (let i = 0; i < fringeCount; i += 1) {
        const fz = -rd / 2 + 0.08 + (i / Math.max(1, fringeCount - 1)) * (rd - 0.16);
        addBox(g, 0.07, 0.008, 0.022, -rw / 2 - 0.032, 0.009, fz, fringeMat, false);
        addBox(g, 0.07, 0.008, 0.022, rw / 2 + 0.032, 0.009, fz, fringeMat, false);
      }
      break;
    }

    case 'mini-bar': {
      const bw = w - 0.16;
      const bd = h - 0.16;
      // Right counter solid + Left illuminated fridge compartment!
      addBox(g, bw * 0.5, 0.86, bd, bw * 0.25, 0.43, 0, darkFrame);
      addBox(g, bw * 0.5, 0.86, 0.06, -bw * 0.25, 0.43, -bd / 2 + 0.03, darkFrame);
      addBox(g, 0.06, 0.86, bd, -bw / 2 + 0.03, 0.43, 0, darkFrame);
      addBox(g, bw * 0.5, 0.06, bd, -bw * 0.25, 0.04, 0, darkFrame);
      addBox(g, bw + 0.04, 0.06, bd + 0.04, 0, 0.89, 0, mat('#e2e8f0', 0.28, 0.2));

      // Chilled interior shelves + bottles & cans inside mini-fridge
      const fridgeGlow = emissiveMat('#7dd3fc', 0.85);
      addBox(g, bw * 0.42, 0.72, 0.03, -bw * 0.24, 0.44, -bd / 2 + 0.08, fridgeGlow);
      addBox(g, bw * 0.44, 0.025, bd - 0.14, -bw * 0.24, 0.44, 0, metalTrim);
      if (!hasCustomStoredProps) {
        addCyl(g, 0.038, 0.04, 0.22, -bw * 0.34, 0.56, 0.04, mat('#34d399', 0.2, 0.3), 10);
        addCyl(g, 0.038, 0.04, 0.2, -bw * 0.16, 0.55, 0.04, mat('#f43f5e', 0.2, 0.3), 10);
        addCyl(g, 0.04, 0.04, 0.14, -bw * 0.3, 0.16, 0.06, mat('#fbbf24', 0.3, 0.4), 10);
        addCyl(g, 0.04, 0.04, 0.14, -bw * 0.16, 0.16, 0.06, mat('#38bdf8', 0.3, 0.4), 10);
      }
      g.userData.propAnchor = {
        parent: g,
        mode: 'cabinet',
        slots: [
          [-bw * 0.34, 0.455, 0.08],
          [-bw * 0.14, 0.455, 0.08],
          [-bw * 0.34, 0.072, 0.08],
          [-bw * 0.14, 0.072, 0.08],
        ],
      } as FurniturePropAnchor;

      // Hinged glass fridge door
      const doorPivot = new THREE.Group();
      doorPivot.position.set(-bw / 2 + 0.05, 0.44, bd / 2 - 0.02);
      const fw = bw * 0.46;
      addBox(doorPivot, fw, 0.74, 0.035, fw / 2, 0, 0, glassMat, false);
      addBox(doorPivot, 0.03, 0.32, 0.04, fw - 0.05, 0.05, 0.03, metalTrim);
      g.add(doorPivot);

      // Espresso brewer + cups on counter
      addBox(g, 0.36, 0.38, 0.32, bw * 0.24, 1.11, -0.06, mat(accent, 0.32, 0.58));
      const brewerGlow = emissiveMat('#fde68a', 1.25);
      addBox(g, 0.24, 0.06, 0.04, bw * 0.24, 1.24, 0.11, brewerGlow);
      addCyl(g, 0.05, 0.04, 0.13, -0.18, 0.985, 0.12, mat(accent, 0.2, 0.15), 10);
      addCyl(g, 0.05, 0.04, 0.13, -0.34, 0.985, 0.08, mat('#f472b6', 0.2, 0.15), 10);

      applyFn = (openAmount, isPoweredOn) => {
        doorPivot.rotation.y = -openAmount * 1.55;
        toggleEmissives(
          [
            { m: fridgeGlow, onIntensity: 0.85 },
            { m: brewerGlow, onIntensity: 1.25 },
          ],
          isPoweredOn
        );
      };
      break;
    }

    case 'bathtub-spa': {
      const tw = w - 0.16;
      const td = h - 0.16;
      addBox(g, tw, 0.56, td, 0, 0.28, 0, mat('#e2e8f0', 0.24, 0.12));
      addBox(g, tw + 0.06, 0.08, td + 0.06, 0, 0.05, 0, goldTrim);
      const waterMat = emissiveMat(accent, 0.78, { roughness: 0.08, metalness: 0.15 });
      addBox(g, tw - 0.28, 0.06, td - 0.28, 0, 0.555, 0, waterMat, false);
      // Floating rose petals & bubbles on spa water
      for (const [px, pz] of [
        [-0.45, -0.25],
        [-0.22, 0.32],
        [0.12, -0.35],
        [-0.6, 0.18],
      ]) {
        addCyl(g, 0.045, 0.045, 0.012, px, 0.59, pz, mat('#f43f5e', 0.7, 0.0), 8);
      }
      // Wooden bath caddy bridge across left side with goblet & towel
      addBox(g, 0.26, 0.028, td + 0.04, -0.48, 0.595, 0, warmWood);
      addCyl(g, 0.04, 0.025, 0.12, -0.48, 0.67, -0.26, glassMat, 10);
      addBox(g, 0.18, 0.06, 0.26, -0.48, 0.635, 0.26, paleSheet);

      // Brass waterfall faucet + plush headrest at +X
      addCyl(g, 0.04, 0.05, 0.26, -tw / 2 + 0.16, 0.7, 0, goldTrim, 10);
      addBox(g, 0.22, 0.05, 0.08, -tw / 2 + 0.25, 0.8, 0, goldTrim);
      addBox(g, 0.2, 0.12, 0.58, tw / 2 - 0.16, 0.63, 0, paleSheet);

      applyFn = (_openAmount, isPoweredOn) => {
        toggleEmissives([{ m: waterMat, onIntensity: 0.78 }], isPoweredOn);
      };
      break;
    }

    case 'beanbag-gamer': {
      // Plump sculpted teardrop gamer beanbag + cuddle pillow + wireless gamepad
      const bagMat = mat(accent, 0.86, 0.03, fabricExtra);
      const trimMat = mat(accentDark, 0.88, 0.03);
      addSphere(g, 0.4, 0, 0.24, 0.02, bagMat, [1.02, 0.62, 1.05]);
      addSphere(g, 0.29, 0, 0.48, -0.14, trimMat, [0.95, 0.92, 0.78]);
      addSphere(g, 0.16, 0, 0.36, 0.08, paleSheet, [1.1, 0.55, 0.9]);
      // Wireless controller resting at floor side
      addBox(g, 0.16, 0.04, 0.1, 0.36, 0.03, 0.24, darkFrame);
      addBox(g, 0.06, 0.015, 0.02, 0.36, 0.055, 0.24, emissiveMat('#38bdf8', 1.1));
      break;
    }

    case 'hanging-chair': {
      // Circular steel floor base + sweeping suspension pole + woven rattan egg basket + cushions
      const ringBase = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.028, 10, 24), darkFrame);
      ringBase.rotation.x = Math.PI / 2;
      ringBase.position.set(0, 0.03, 0);
      g.add(ringBase);
      addCyl(g, 0.032, 0.038, 1.88, 0, 0.95, -0.34, darkFrame, 10);
      addBox(g, 0.05, 0.05, 0.42, 0, 1.88, -0.16, darkFrame);
      addCyl(g, 0.012, 0.012, 0.32, 0, 1.72, 0.02, goldTrim, 8);

      // Egg basket shell (half sphere / cupped shell) + plump cushion
      const basketMat = mat('#b45309', 0.78, 0.05);
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(0.4, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.68),
        basketMat
      );
      shell.material.side = THREE.DoubleSide;
      shell.rotation.x = -Math.PI * 0.42;
      shell.position.set(0, 0.88, 0.02);
      shell.castShadow = true;
      g.add(shell);
      addSphere(g, 0.28, 0, 0.58, 0.04, mat(accent, 0.88, 0.02, fabricExtra), [1.05, 0.48, 0.95]);
      addSphere(g, 0.24, 0, 0.88, -0.14, paleSheet, [0.95, 0.9, 0.45]);
      break;
    }

    case 'tea-cart': {
      // Brass 2-tier rolling serving trolley + cake stand + pull-out middle tray
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.016, 8, 14), goldTrim);
          wheel.rotation.y = Math.PI / 2;
          wheel.position.set(sx * 0.28, 0.075, sz * 0.26);
          g.add(wheel);
          addCyl(g, 0.018, 0.018, 0.68, sx * 0.28, 0.42, sz * 0.26, goldTrim, 8);
        }
      }
      // Push handle
      addCyl(g, 0.018, 0.018, 0.56, 0, 0.78, -0.32, goldTrim, 8).rotation.z = Math.PI / 2;
      // Lower & upper trays
      addBox(g, 0.58, 0.04, 0.54, 0, 0.24, 0, mat('#f8fafc', 0.3, 0.1));
      addBox(g, 0.58, 0.04, 0.54, 0, 0.72, 0, mat('#f8fafc', 0.3, 0.1));
      // Pull-out middle pastry drawer tray
      const trayG = new THREE.Group();
      addBox(trayG, 0.52, 0.035, 0.48, 0, 0.5, 0, warmWood);
      addBox(trayG, 0.16, 0.02, 0.025, 0, 0.51, 0.25, goldTrim);
      if (!hasCustomStoredProps) {
        addSphere(trayG, 0.04, -0.1, 0.54, 0.08, mat('#f472b6', 0.65, 0.0));
        addSphere(trayG, 0.04, 0.1, 0.54, 0.08, mat('#fde68a', 0.65, 0.0));
      }
      g.add(trayG);
      g.userData.propAnchor = {
        parent: trayG,
        mode: 'drawer',
        slots: [
          [-0.14, 0.518, 0.1],
          [0.14, 0.518, 0.1],
          [-0.14, 0.518, -0.09],
          [0.14, 0.518, -0.09],
        ],
      } as FurniturePropAnchor;

      // 2-tier afternoon cake stand & porcelain teapot on top
      addCyl(g, 0.015, 0.015, 0.26, -0.12, 0.86, -0.04, goldTrim, 8);
      addCyl(g, 0.14, 0.14, 0.018, -0.12, 0.82, -0.04, paleSheet, 14);
      addCyl(g, 0.1, 0.1, 0.018, -0.12, 0.94, -0.04, paleSheet, 14);
      addSphere(g, 0.09, 0.14, 0.81, 0.06, mat(accent, 0.22, 0.25), [1.1, 0.85, 1.1]);

      applyFn = (openAmount) => {
        trayG.position.z = openAmount * 0.36;
      };
      break;
    }

    // ==================== DECOR & LIGHTING (8) ====================
    case 'lamp-floor': {
      addCyl(g, 0.24, 0.28, 0.08, 0, 0.04, 0, goldTrim, 18);
      addCyl(g, 0.028, 0.032, 1.65, 0, 0.88, 0, goldTrim, 10);
      const orbGlow = emissiveMat(accent, 1.75);
      addSphere(g, 0.25, 0, 1.78, 0, orbGlow);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.018, 8, 24), goldTrim);
      halo.position.set(0, 1.78, 0);
      halo.rotation.x = 0.65;
      g.add(halo);

      applyFn = (_openAmount, isPoweredOn) => {
        toggleEmissives([{ m: orbGlow, onIntensity: 1.75 }], isPoweredOn);
      };
      break;
    }

    case 'plant-sakura': {
      addCyl(g, 0.26, 0.2, 0.36, 0, 0.18, 0, mat('#f1f5f9', 0.36, 0.08), 16);
      addCyl(g, 0.23, 0.23, 0.04, 0, 0.35, 0, mat('#3f2d22', 0.92, 0.0), 14);
      const trunk = addCyl(g, 0.045, 0.075, 0.78, 0, 0.7, 0, warmWood, 10);
      trunk.rotation.z = 0.14;
      const limb = addCyl(g, 0.025, 0.04, 0.42, 0.14, 1.0, 0.05, warmWood, 8);
      limb.rotation.z = -0.6;
      const petalMat = mat(accent, 0.82, 0.02, { emissive: accent, emissiveIntensity: 0.16 });
      const petalSoft = mat(accentSoft, 0.84, 0.02);
      addSphere(g, 0.3, -0.06, 1.24, 0, petalMat, [1.2, 0.85, 1.1]);
      addSphere(g, 0.24, 0.24, 1.12, 0.12, petalSoft, [1.1, 0.85, 1.0]);
      addSphere(g, 0.22, -0.22, 1.08, -0.14, petalSoft, [1.0, 0.8, 1.0]);
      addSphere(g, 0.2, 0.06, 1.42, -0.08, petalMat, [1.0, 0.78, 1.0]);
      // Fallen pink sakura petals around ceramic base
      for (const [px, pz] of [
        [-0.24, 0.22],
        [0.26, 0.18],
        [0.14, -0.26],
      ]) {
        addCyl(g, 0.032, 0.032, 0.01, px, 0.018, pz, petalMat, 7);
      }
      break;
    }

    case 'plant-fern': {
      addCyl(g, 0.26, 0.22, 0.38, 0, 0.19, 0, darkFrame, 14);
      const rimGlow = emissiveMat(accent, 0.85);
      addCyl(g, 0.27, 0.27, 0.04, 0, 0.37, 0, rimGlow, 14);
      const leafMat = mat(accent, 0.65, 0.04, { emissive: accent, emissiveIntensity: 0.32 });
      for (let i = 0; i < 8; i += 1) {
        const angle = (i / 8) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.64, 5), leafMat);
        frond.position.set(Math.cos(angle) * 0.2, 0.56 + (i % 2) * 0.12, Math.sin(angle) * 0.2);
        frond.rotation.z = -Math.cos(angle) * 0.65;
        frond.rotation.x = Math.sin(angle) * 0.65;
        frond.castShadow = true;
        g.add(frond);
      }

      applyFn = (_openAmount, isPoweredOn) => {
        toggleEmissives(
          [
            { m: rimGlow, onIntensity: 0.85 },
            { m: leafMat, onIntensity: 0.32 },
          ],
          isPoweredOn
        );
      };
      break;
    }

    case 'holo-projector': {
      addCyl(g, 0.28, 0.34, 0.56, 0, 0.28, 0, darkFrame, 8);
      addCyl(g, 0.22, 0.26, 0.08, 0, 0.58, 0, metalTrim, 8);
      const lensGlow = emissiveMat(accent, 1.8);
      addCyl(g, 0.16, 0.16, 0.04, 0, 0.63, 0, lensGlow, 16);

      const holoG = new THREE.Group();
      addSphere(holoG, 0.22, 0, 1.18, 0, emissiveMat(accent, 1.5, { transparent: true, opacity: 0.88 }));
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.018, 8, 28), emissiveMat(accentSoft, 1.5));
      ring1.position.set(0, 1.18, 0);
      ring1.rotation.set(1.1, 0.3, 0);
      holoG.add(ring1);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.014, 8, 28), emissiveMat(accent, 1.2));
      ring2.position.set(0, 1.18, 0);
      ring2.rotation.set(0.4, 0.8, 0.4);
      holoG.add(ring2);
      addSphere(holoG, 0.045, 0.34, 1.26, 0.12, emissiveMat('#fde68a', 1.4));
      g.add(holoG);

      applyFn = (_openAmount, isPoweredOn) => {
        holoG.visible = isPoweredOn;
        toggleEmissives([{ m: lensGlow, onIntensity: 1.8 }], isPoweredOn);
      };
      break;
    }

    case 'music-deck': {
      const mw = w - 0.16;
      const md = h - 0.16;
      // Console frame with pull-out vinyl record drawer!
      addBox(g, mw, 0.08, md, 0, 0.54, 0, mat('#1c1926', 0.55, 0.22));
      addBox(g, mw, 0.08, md, 0, 0.05, 0, mat('#1c1926', 0.55, 0.22));
      addBox(g, 0.12, 0.56, md, -mw / 2 + 0.06, 0.29, 0, mat('#1c1926', 0.55, 0.22));
      addBox(g, 0.12, 0.56, md, mw / 2 - 0.06, 0.29, 0, mat('#1c1926', 0.55, 0.22));
      addBox(g, mw, 0.56, 0.06, 0, 0.29, -md / 2 + 0.03, darkFrame);

      const vinylDrawer = new THREE.Group();
      addBox(vinylDrawer, mw * 0.72, 0.38, md - 0.14, 0, 0.29, 0, darkFrame);
      addBox(vinylDrawer, mw * 0.74, 0.4, 0.035, 0, 0.29, md / 2 + 0.01, mat('#2d243b', 0.5, 0.25));
      addBox(vinylDrawer, 0.24, 0.025, 0.03, 0, 0.42, md / 2 + 0.035, goldTrim);
      const sleeveColors = ['#f43f5e', '#38bdf8', '#fde68a', '#c084fc', '#34d399'];
      for (let i = 0; i < 5; i += 1) {
        addBox(vinylDrawer, 0.03, 0.3, 0.32, -0.28 + i * 0.14, 0.34, 0.08, mat(sleeveColors[i], 0.65, 0.05));
      }
      g.add(vinylDrawer);

      const spkGlow = emissiveMat(accent, 1.15);
      for (const sx of [-1, 1]) {
        addBox(g, 0.38, 0.5, 0.38, sx * (mw / 2 - 0.24), 0.83, -0.04, darkFrame);
        addCyl(g, 0.12, 0.12, 0.04, sx * (mw / 2 - 0.24), 0.86, 0.16, spkGlow, 16).rotation.x = Math.PI / 2;
      }
      addBox(g, 0.62, 0.1, 0.48, 0, 0.63, 0.02, mat('#334155', 0.35, 0.55));
      addCyl(g, 0.2, 0.2, 0.03, -0.04, 0.7, 0.02, mat('#090d16', 0.2, 0.4), 20);
      addCyl(g, 0.06, 0.06, 0.035, -0.04, 0.705, 0.02, spkGlow, 14);
      // Tonearm
      addBox(g, 0.02, 0.02, 0.22, 0.18, 0.72, -0.02, metalTrim);

      applyFn = (openAmount, isPoweredOn) => {
        vinylDrawer.position.z = openAmount * 0.32;
        toggleEmissives([{ m: spkGlow, onIntensity: 1.15 }], isPoweredOn);
      };
      break;
    }

    case 'aquarium-bio': {
      const aw = w - 0.16;
      const ad = h - 0.18;
      // Sleek base cabinet + glass aquarium + glowing water + coral + fish + hinged feeding hood!
      addBox(g, aw, 0.66, ad, 0, 0.33, 0, darkFrame);
      addBox(g, aw + 0.03, 0.04, ad + 0.03, 0, 0.68, 0, metalTrim);

      //Sandy seabed & glowing coral reef inside
      addBox(g, aw - 0.12, 0.06, ad - 0.12, 0, 0.73, 0, mat('#d6c59a', 0.9, 0.0));
      const aquaGlow = emissiveMat(accent, 0.65, { transparent: true, opacity: 0.42 });
      addBox(g, aw - 0.1, 0.58, ad - 0.1, 0, 1.04, 0, aquaGlow, false);

      // Coral clusters & plants
      const coral1 = emissiveMat('#f472b6', 0.85);
      const coral2 = emissiveMat('#34d399', 0.85);
      addSphere(g, 0.12, -0.46, 0.84, -0.06, coral1, [1.1, 1.3, 0.9]);
      addCyl(g, 0.03, 0.05, 0.34, 0.48, 0.92, -0.08, coral2, 8);
      addCyl(g, 0.025, 0.04, 0.28, 0.36, 0.89, 0.04, coral2, 8);

      // 4 colorful silk-tail fish
      const fishColors = ['#fb923c', '#fde047', '#f43f5e', '#e0f2fe'];
      const fishPositions: [number, number, number][] = [
        [-0.22, 1.08, 0.06],
        [0.14, 1.18, -0.04],
        [-0.04, 0.96, 0.08],
        [0.32, 1.06, 0.04],
      ];
      fishPositions.forEach(([fx, fy, fz], idx) => {
        addSphere(g, 0.045, fx, fy, fz, emissiveMat(fishColors[idx], 0.7), [1.6, 0.75, 0.55]);
      });

      // Outer crystal glass tank walls
      addBox(g, aw - 0.04, 0.66, ad - 0.04, 0, 1.04, 0, glassMat, false);

      // Hinged top lighting hood
      const hoodPivot = new THREE.Group();
      hoodPivot.position.set(0, 1.38, -ad / 2 + 0.04);
      addBox(hoodPivot, aw, 0.07, ad, 0, 0.02, ad / 2 - 0.04, darkFrame);
      const hoodLed = emissiveMat(accent, 1.5);
      addBox(hoodPivot, aw - 0.2, 0.02, 0.14, 0, -0.01, ad / 2 - 0.04, hoodLed);
      g.add(hoodPivot);

      applyFn = (openAmount, isPoweredOn) => {
        hoodPivot.rotation.x = -openAmount * 0.62;
        toggleEmissives(
          [
            { m: aquaGlow, onIntensity: 0.65 },
            { m: coral1, onIntensity: 0.85 },
            { m: coral2, onIntensity: 0.85 },
            { m: hoodLed, onIntensity: 1.5 },
          ],
          isPoweredOn
        );
      };
      break;
    }

    case 'fireplace-holo': {
      const fw = w - 0.16;
      const fd = h - 0.18;
      const stoneMat = mat('#e2e8f0', 0.42, 0.08);
      // Hearth slab, twin carved columns & mantel shelf
      addBox(g, fw + 0.06, 0.1, fd + 0.08, 0, 0.05, 0.02, darkFrame);
      addBox(g, 0.34, 1.06, fd, -fw / 2 + 0.17, 0.58, 0, stoneMat);
      addBox(g, 0.34, 1.06, fd, fw / 2 - 0.17, 0.58, 0, stoneMat);
      addBox(g, fw, 0.24, fd, 0, 1.02, 0, stoneMat);
      addBox(g, fw + 0.1, 0.08, fd + 0.08, 0, 1.16, 0.02, warmWood);
      addBox(g, fw - 0.5, 0.96, 0.08, 0, 0.54, -fd / 2 + 0.06, mat('#090d16', 0.9, 0.1));

      // Charred logs & glowing ember bed
      addCyl(g, 0.055, 0.06, 0.62, 0, 0.18, 0.02, mat('#291d18', 0.9, 0.0), 8).rotation.z = Math.PI / 2 + 0.12;
      addCyl(g, 0.05, 0.055, 0.56, 0.04, 0.22, -0.06, mat('#291d18', 0.9, 0.0), 8).rotation.z = Math.PI / 2 - 0.18;
      const emberGlow = emissiveMat(accent, 1.6);
      addBox(g, 0.68, 0.04, 0.28, 0, 0.13, 0, emberGlow);

      // Multi-layered 3D holographic flames
      const flameG = new THREE.Group();
      const fOuter = emissiveMat(accent, 1.75, { transparent: true, opacity: 0.88 });
      const fCore = emissiveMat('#fef08a', 2.0);
      for (const [fx, fh, fr] of [
        [-0.2, 0.36, 0.1],
        [0, 0.48, 0.13],
        [0.2, 0.34, 0.095],
      ]) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(fr, fh, 7), fOuter);
        cone.position.set(fx, 0.18 + fh / 2, 0);
        flameG.add(cone);
      }
      const coreCone = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.3, 7), fCore);
      coreCone.position.set(0, 0.3, 0.03);
      flameG.add(coreCone);
      g.add(flameG);

      // Scented candles & brass clock on mantelpiece
      addCyl(g, 0.04, 0.04, 0.14, -fw * 0.32, 1.27, 0.02, paleSheet, 10);
      addCyl(g, 0.035, 0.035, 0.1, -fw * 0.22, 1.25, 0.04, mat(accentSoft, 0.6, 0.05), 10);
      addCyl(g, 0.09, 0.09, 0.05, 0, 1.29, 0.02, goldTrim, 16).rotation.x = Math.PI / 2;

      applyFn = (_openAmount, isPoweredOn) => {
        flameG.visible = isPoweredOn;
        toggleEmissives([{ m: emberGlow, onIntensity: 1.6 }], isPoweredOn);
      };
      break;
    }

    case 'telescope-star': {
      // Wooden surveyor tripod + brass equatorial mount + tilting brass telescope tube!
      for (let i = 0; i < 3; i += 1) {
        const a = (i / 3) * Math.PI * 2 + 0.3;
        const leg = addCyl(g, 0.022, 0.015, 1.08, Math.cos(a) * 0.18, 0.5, Math.sin(a) * 0.18, warmWood, 8);
        leg.rotation.z = Math.cos(a) * 0.28;
        leg.rotation.x = -Math.sin(a) * 0.28;
      }
      addCyl(g, 0.07, 0.09, 0.14, 0, 1.02, 0, darkFrame, 12);
      addCyl(g, 0.035, 0.035, 0.18, 0, 1.16, 0, goldTrim, 10);

      const tubePivot = new THREE.Group();
      tubePivot.position.set(0, 1.24, 0);
      const brassMat = mat(accent, 0.22, 0.85);
      const tube = addCyl(tubePivot, 0.075, 0.052, 0.84, 0, 0, -0.06, brassMat, 16);
      tube.rotation.x = Math.PI / 2;
      const lens = addCyl(tubePivot, 0.072, 0.072, 0.02, 0, 0, -0.48, emissiveMat('#7dd3fc', 0.9), 16);
      lens.rotation.x = Math.PI / 2;
      const eyepiece = addCyl(tubePivot, 0.025, 0.03, 0.12, 0, 0.04, 0.38, darkFrame, 10);
      eyepiece.rotation.x = Math.PI / 4;
      const finder = addCyl(tubePivot, 0.018, 0.018, 0.26, 0.07, 0.08, -0.05, goldTrim, 8);
      finder.rotation.x = Math.PI / 2;
      g.add(tubePivot);

      applyFn = (openAmount) => {
        tubePivot.rotation.x = 0.28 + openAmount * 0.44;
      };
      break;
    }

    // ==================== EABO & PERSONAL (5) ====================
    case 'pheromone-purifier': {
      addCyl(g, 0.27, 0.31, 1.18, 0, 0.59, 0, mat('#e2e8f0', 0.34, 0.25), 20);
      const ringGlow = emissiveMat(accent, 1.6);
      addCyl(g, 0.285, 0.285, 0.1, 0, 1.06, 0, ringGlow, 20);
      addCyl(g, 0.26, 0.26, 0.24, 0, 0.36, 0, darkFrame, 20);
      addCyl(g, 0.2, 0.24, 0.06, 0, 1.2, 0, metalTrim, 20);

      applyFn = (_openAmount, isPoweredOn) => {
        toggleEmissives([{ m: ringGlow, onIntensity: 1.6 }], isPoweredOn);
      };
      break;
    }

    case 'med-suppressor': {
      // Hollow biometric cryo-fridge shell + illuminated racks of suppressant ampoules + hinged door!
      const shellMat = mat('#e2e8f0', 0.3, 0.35);
      addBox(g, 0.68, 0.06, 0.64, 0, 0.94, 0, shellMat);
      addBox(g, 0.68, 0.06, 0.64, 0, 0.04, 0, shellMat);
      addBox(g, 0.06, 0.96, 0.64, -0.31, 0.48, 0, shellMat);
      addBox(g, 0.06, 0.96, 0.64, 0.31, 0.48, 0, shellMat);
      addBox(g, 0.68, 0.96, 0.06, 0, 0.48, -0.29, shellMat);

      const cryoGlow = emissiveMat('#7dd3fc', 0.9);
      addBox(g, 0.52, 0.8, 0.02, 0, 0.48, -0.24, cryoGlow);
      addBox(g, 0.54, 0.025, 0.48, 0, 0.52, 0, metalTrim);
      // Glowing red & blue suppressant ampoules + spare protective collar inside!
      const ampRed = emissiveMat('#f43f5e', 1.4);
      const ampBlue = emissiveMat('#38bdf8', 1.4);
      if (!hasCustomStoredProps) {
        for (let i = -2; i <= 2; i += 1) {
          addCyl(g, 0.024, 0.024, 0.14, i * 0.09, 0.61, 0.04, i < 0 ? ampRed : ampBlue, 8);
        }
        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 18), darkFrame);
        collar.rotation.x = Math.PI / 2;
        collar.position.set(-0.1, 0.14, 0.06);
        g.add(collar);
        addCyl(g, 0.04, 0.04, 0.2, 0.16, 0.18, 0.06, mat('#f472b6', 0.3, 0.2), 10);
      }
      g.userData.propAnchor = {
        parent: g,
        mode: 'cabinet',
        slots: [
          [-0.14, 0.535, 0.08],
          [0.14, 0.535, 0.08],
          [-0.14, 0.072, 0.08],
          [0.14, 0.072, 0.08],
        ],
      } as FurniturePropAnchor;

      // Hinged front cryo door
      const doorPivot = new THREE.Group();
      doorPivot.position.set(-0.31, 0.48, 0.31);
      addBox(doorPivot, 0.62, 0.88, 0.045, 0.31, 0, 0, mat('#cbd5e1', 0.24, 0.45));
      const crossGlow = emissiveMat(accent, 1.6);
      addBox(doorPivot, 0.22, 0.06, 0.03, 0.31, 0.14, 0.03, crossGlow);
      addBox(doorPivot, 0.06, 0.22, 0.03, 0.31, 0.14, 0.03, crossGlow);
      addBox(doorPivot, 0.04, 0.28, 0.04, 0.54, 0, 0.035, darkFrame);
      g.add(doorPivot);

      applyFn = (openAmount, isPoweredOn) => {
        doorPivot.rotation.y = -openAmount * 1.58;
        toggleEmissives(
          [
            { m: cryoGlow, onIntensity: 0.9 },
            { m: ampRed, onIntensity: 1.4 },
            { m: ampBlue, onIntensity: 1.4 },
            { m: crossGlow, onIntensity: 1.6 },
          ],
          isPoweredOn
        );
      };
      break;
    }

    case 'weapon-rack': {
      const rw = w - 0.16;
      const rd = h - 0.2;
      addBox(g, rw, 0.24, rd, 0, 0.12, 0, darkFrame);
      addBox(g, 0.1, 1.42, 0.12, -rw / 2 + 0.16, 0.84, -0.06, darkFrame);
      addBox(g, 0.1, 1.42, 0.12, rw / 2 - 0.16, 0.84, -0.06, darkFrame);
      addBox(g, rw - 0.24, 0.08, 0.08, 0, 1.5, -0.06, metalTrim);

      // Pull-out lower ammo & tactical kit drawer
      const drawerG = new THREE.Group();
      addBox(drawerG, rw * 0.72, 0.14, rd - 0.14, 0, 0.13, 0.04, mat('#334155', 0.45, 0.5));
      addBox(drawerG, rw * 0.74, 0.15, 0.035, 0, 0.13, rd / 2 + 0.01, metalTrim);
      if (!hasCustomStoredProps) {
        addBox(drawerG, 0.18, 0.06, 0.24, -0.24, 0.19, 0.12, emissiveMat(accent, 1.1));
        addBox(drawerG, 0.22, 0.06, 0.24, 0.22, 0.19, 0.12, goldTrim);
      }
      g.add(drawerG);
      g.userData.propAnchor = {
        parent: drawerG,
        mode: 'drawer',
        slots: [
          [-0.28, 0.2, 0.12],
          [0.0, 0.2, 0.12],
          [0.28, 0.2, 0.12],
        ],
      } as FurniturePropAnchor;

      const bladeGlow = emissiveMat(accent, 1.65);
      const blades: THREE.Mesh[] = [];
      const bladeYs = [0.62, 0.98, 1.3];
      for (let i = 0; i < bladeYs.length; i += 1) {
        const y = bladeYs[i];
        addCyl(g, 0.035, 0.035, 0.32, -rw * 0.28, y, 0.04, metalTrim, 10).rotation.z = Math.PI / 2;
        const bl = addBox(g, rw * 0.58 - i * 0.12, 0.045, 0.025, 0.18 - i * 0.06, y, 0.04, bladeGlow);
        blades.push(bl);
      }

      applyFn = (openAmount, isPoweredOn) => {
        drawerG.position.z = openAmount * 0.34;
        blades.forEach((b) => {
          b.visible = isPoweredOn;
        });
        toggleEmissives([{ m: bladeGlow, onIntensity: 1.65 }], isPoweredOn);
      };
      break;
    }

    case 'plush-nest': {
      const nr = Math.min(w, h) * 0.46;
      addCyl(g, nr, nr + 0.06, 0.16, 0, 0.09, 0, mat(accent, 0.94, 0.0, fabricExtra), 24);
      const nestRim = new THREE.Mesh(
        new THREE.TorusGeometry(nr * 0.78, 0.18, 12, 24),
        mat(accentSoft, 0.94, 0.0, fabricExtra)
      );
      nestRim.rotation.x = Math.PI / 2;
      nestRim.position.set(0, 0.22, 0);
      nestRim.castShadow = true;
      g.add(nestRim);
      addSphere(g, 0.26, -0.32, 0.28, -0.22, paleSheet, [1.2, 0.65, 1.0]);
      addSphere(g, 0.24, 0.34, 0.28, -0.18, mat(accentDark, 0.9, 0.0), [1.15, 0.68, 1.0]);
      addSphere(g, 0.22, 0.32, 0.28, 0.26, mat('#fde68a', 0.9, 0.0), [1.1, 0.65, 0.95]);
      // Cute plush bunny companion nestled near rim
      addSphere(g, 0.16, -0.36, 0.42, 0.22, mat('#f8fafc', 0.92, 0.0));
      addSphere(g, 0.065, -0.45, 0.56, 0.22, mat(accent, 0.9, 0.0), [0.8, 1.5, 0.8]);
      addSphere(g, 0.065, -0.27, 0.56, 0.22, mat(accent, 0.9, 0.0), [0.8, 1.5, 0.8]);
      break;
    }

    case 'cat-drone-pod': {
      // Heated circular pet pod + cyber-organic curled cat companion + kibble bowl & yarn ball!
      addCyl(g, 0.34, 0.38, 0.1, 0, 0.05, 0, darkFrame, 20);
      const podRim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.065, 10, 22), mat(accent, 0.85, 0.05, fabricExtra));
      podRim.rotation.x = Math.PI / 2;
      podRim.position.set(0, 0.12, 0);
      g.add(podRim);
      addCyl(g, 0.26, 0.26, 0.06, 0, 0.11, 0, paleSheet, 18);

      // Cyber-cat body + perkable head + glowing cat ears + tail
      addSphere(g, 0.16, -0.03, 0.2, -0.02, mat('#f8fafc', 0.6, 0.15), [1.25, 0.78, 1.05]);
      const catHeadG = new THREE.Group();
      catHeadG.position.set(0.1, 0.26, 0.08);
      addSphere(catHeadG, 0.11, 0, 0, 0, mat('#f8fafc', 0.55, 0.15));
      const earGlow = emissiveMat(accent, 1.5);
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.09, 4), earGlow);
      earL.position.set(-0.06, 0.1, 0);
      earL.rotation.z = 0.25;
      catHeadG.add(earL);
      const earR = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.09, 4), earGlow);
      earR.position.set(0.06, 0.1, 0);
      earR.rotation.z = -0.25;
      catHeadG.add(earR);
      addBox(catHeadG, 0.12, 0.032, 0.03, 0, 0.01, 0.095, earGlow);
      g.add(catHeadG);

      // Tiny food bowl & yarn toy beside pod
      addCyl(g, 0.075, 0.09, 0.045, 0.34, 0.025, 0.28, metalTrim, 12);
      addSphere(g, 0.045, -0.34, 0.045, 0.28, mat(accent, 0.9, 0.0));

      applyFn = (_openAmount, isPoweredOn) => {
        catHeadG.position.y = isPoweredOn ? 0.29 : 0.23;
        catHeadG.rotation.x = isPoweredOn ? -0.15 : 0.25;
        toggleEmissives([{ m: earGlow, onIntensity: 1.5 }], isPoweredOn);
      };
      break;
    }

    default: {
      const extra = buildExtraFurniture3D(g, {
        catalogId,
        accent,
        w,
        h,
        isSoftwareGl,
        fabricBump,
        hasCustomStoredProps,
      });
      if (extra.handled) {
        applyFn = extra.applyFn;
      } else {
        addBox(g, w - 0.2, 0.6, h - 0.2, 0, 0.3, 0, mat(accent, 0.6, 0.15));
      }
      break;
    }
  }

  const applyInteraction = (openAmount: number, isPoweredOn: boolean) => {
    if (applyFn) applyFn(openAmount, isPoweredOn);
  };
  g.userData.applyInteraction = applyInteraction;
  applyInteraction(initialOpen, initialPower);

  return g;
}

export interface BuildCharacter3DOptions {
  initials: string;
  ringColor: string;
  hairColor?: string;
  pose?: CharacterAvatarPose;
}

/**
 * Builds an articulated 3D Stylized Academy Character Figurine supporting 4 poses:
 * - 'stand': Standing on subtle caste floor ring (pivot at floor y=0).
 * - 'sleep': Lying horizontally on mattress (pivot at hip/back y=0, head on pillow at -Z, feet at +Z, closed eyes + 'Zzz').
 * - 'sit': Seated on chair/sofa/kotatsu/piano (pivot at seat surface y=0, facing +Z).
 * - 'relax': Semi-reclined lounging in spa tub or plush nest (pivot at y=0, facing +Z).
 */
export function buildCharacter3D(options: BuildCharacter3DOptions): THREE.Group {
  const { initials, ringColor, hairColor, pose = 'stand' } = options;
  const g = new THREE.Group();

  const skinMat = mat('#fde2d2', 0.65, 0.02);
  const hairMat = mat(hairColor || '#1e293b', 0.58, 0.08);
  const coatMat = mat('#17253b', 0.55, 0.18);
  const shirtMat = mat('#f8fafc', 0.75, 0.02);
  const pantsMat = mat('#0f172a', 0.72, 0.08);
  const bootMat = mat('#1e293b', 0.4, 0.35);
  const trimGlow = emissiveMat(ringColor, 1.15);
  const eyeMat = mat('#090d16', 0.2, 0.1);

  // Reusable sculpted head sub-group (centered at (0,0,0), face looking toward +Z)
  const buildHead = (sleeping: boolean): THREE.Group => {
    const hg = new THREE.Group();
    addSphere(hg, 0.145, 0, 0, 0, skinMat, [0.98, 1.02, 0.96]);
    // Layered anime-inspired hair cap + bangs + side locks
    addSphere(hg, 0.156, 0, 0.03, -0.015, hairMat, [1.02, 1.0, 1.04]);
    addBox(hg, 0.18, 0.07, 0.06, 0, 0.075, 0.125, hairMat);
    addBox(hg, 0.05, 0.14, 0.06, -0.12, -0.01, 0.08, hairMat);
    addBox(hg, 0.05, 0.14, 0.06, 0.12, -0.01, 0.08, hairMat);

    if (sleeping) {
      // Peaceful closed eyelids
      addBox(hg, 0.042, 0.01, 0.015, -0.05, -0.01, 0.138, eyeMat);
      addBox(hg, 0.042, 0.01, 0.015, 0.05, -0.01, 0.138, eyeMat);
    } else {
      addSphere(hg, 0.02, -0.05, -0.005, 0.136, eyeMat, [0.85, 1.15, 0.5]);
      addSphere(hg, 0.02, 0.05, -0.005, 0.136, eyeMat, [0.85, 1.15, 0.5]);
    }
    return hg;
  };

  let badgePos: [number, number, number] = [0, 1.54, 0];

  if (pose === 'stand') {
    // Glowing holographic caste floor ring
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.028, 10, 28),
      emissiveMat(ringColor, 1.4)
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.035, 0);
    g.add(ring);
    addCyl(g, 0.28, 0.31, 0.04, 0, 0.02, 0, mat('#0f172a', 0.35, 0.6), 22);

    // Boots & legs
    for (const sx of [-1, 1]) {
      addBox(g, 0.095, 0.1, 0.16, sx * 0.085, 0.09, 0.02, bootMat);
      addCyl(g, 0.052, 0.046, 0.38, sx * 0.085, 0.31, 0, pantsMat, 10);
    }
    // Tailored Academy jacket torso + shirt collar + glowing caste trim
    addCyl(g, 0.14, 0.165, 0.44, 0, 0.68, 0, coatMat, 14);
    addBox(g, 0.1, 0.18, 0.04, 0, 0.78, 0.135, shirtMat);
    addCyl(g, 0.145, 0.15, 0.045, 0, 0.88, 0, trimGlow, 14);
    // Arms & hands
    for (const sx of [-1, 1]) {
      const arm = addCyl(g, 0.044, 0.038, 0.38, sx * 0.185, 0.68, 0, coatMat, 10);
      arm.rotation.z = sx * -0.14;
      addSphere(g, 0.042, sx * 0.21, 0.48, 0.01, skinMat);
    }
    // Neck & sculpted head
    addCyl(g, 0.045, 0.05, 0.08, 0, 0.93, 0, skinMat, 10);
    const head = buildHead(false);
    head.position.set(0, 1.09, 0);
    g.add(head);
    badgePos = [0, 1.54, 0];
  } else if (pose === 'sleep') {
    // Lying horizontally on back: head on pillow toward -Z, face looking up (+Y), feet toward +Z!
    const body = new THREE.Group();
    body.position.set(0, 0.11, 0.08);

    // Torso lying along Z
    const torso = addCyl(body, 0.135, 0.15, 0.44, 0, 0.02, -0.12, coatMat, 14);
    torso.rotation.x = Math.PI / 2;
    const collar = addCyl(body, 0.14, 0.145, 0.04, 0, 0.025, -0.33, trimGlow, 14);
    collar.rotation.x = Math.PI / 2;

    // Relaxed arms gently folded toward stomach
    for (const sx of [-1, 1]) {
      const arm = addCyl(body, 0.042, 0.036, 0.36, sx * 0.17, 0.02, -0.1, coatMat, 10);
      arm.rotation.x = Math.PI / 2;
      arm.rotation.z = sx * 0.22;
      addSphere(body, 0.04, sx * 0.11, 0.05, 0.06, skinMat);
    }

    // Legs & feet extending toward +Z
    for (const sx of [-1, 1]) {
      const leg = addCyl(body, 0.052, 0.044, 0.44, sx * 0.08, 0, 0.3, pantsMat, 10);
      leg.rotation.x = Math.PI / 2;
      addBox(body, 0.085, 0.13, 0.08, sx * 0.08, 0.02, 0.54, bootMat);
    }

    // Sleeping head resting slightly elevated on pillow at -Z, face upward (+Y)
    const head = buildHead(true);
    head.rotation.x = -Math.PI / 2 + 0.18;
    head.position.set(0, 0.09, -0.5);
    body.add(head);

    g.add(body);
    badgePos = [0, 0.86, -0.18];
  } else if (pose === 'sit') {
    // Seated comfortably: hips at (0, 0.08, -0.04), facing +Z, bent knees at +Z
    addCyl(g, 0.15, 0.155, 0.12, 0, 0.08, -0.04, pantsMat, 12);
    addCyl(g, 0.135, 0.15, 0.42, 0, 0.32, -0.05, coatMat, 14);
    addBox(g, 0.09, 0.16, 0.04, 0, 0.4, 0.085, shirtMat);
    addCyl(g, 0.14, 0.145, 0.04, 0, 0.52, -0.05, trimGlow, 14);

    // Thighs forward + lower legs hanging down
    for (const sx of [-1, 1]) {
      const thigh = addCyl(g, 0.054, 0.048, 0.28, sx * 0.085, 0.09, 0.1, pantsMat, 10);
      thigh.rotation.x = Math.PI / 2;
      addCyl(g, 0.048, 0.042, 0.3, sx * 0.085, -0.06, 0.23, pantsMat, 10);
      addBox(g, 0.09, 0.08, 0.15, sx * 0.085, -0.22, 0.26, bootMat);

      // Arms resting forward toward lap/desk
      const arm = addCyl(g, 0.042, 0.036, 0.34, sx * 0.175, 0.32, 0.04, coatMat, 10);
      arm.rotation.x = -0.58;
      addSphere(g, 0.04, sx * 0.16, 0.19, 0.15, skinMat);
    }

    const head = buildHead(false);
    head.position.set(0, 0.69, -0.04);
    g.add(head);
    badgePos = [0, 1.14, -0.02];
  } else {
    // 'relax' pose (bathtub spa or plush nest): reclined torso + outstretched relaxed legs facing +Z
    const torso = addCyl(g, 0.135, 0.15, 0.42, 0, 0.24, -0.12, coatMat, 14);
    torso.rotation.x = -0.52;
    const collar = addCyl(g, 0.14, 0.145, 0.04, 0, 0.42, -0.22, trimGlow, 14);
    collar.rotation.x = -0.52;

    for (const sx of [-1, 1]) {
      const arm = addCyl(g, 0.042, 0.036, 0.34, sx * 0.2, 0.24, -0.06, coatMat, 10);
      arm.rotation.z = sx * -0.45;
      arm.rotation.x = -0.35;
      addSphere(g, 0.04, sx * 0.27, 0.16, 0.05, skinMat);

      const leg = addCyl(g, 0.052, 0.044, 0.42, sx * 0.09, 0.07, 0.2, pantsMat, 10);
      leg.rotation.x = Math.PI / 2 - 0.12;
    }

    const head = buildHead(false);
    head.rotation.x = -0.22;
    head.position.set(0, 0.56, -0.26);
    g.add(head);
    badgePos = [0, 1.02, -0.14];
  }

  // Crisp medallion sprite with pose status ('Zzz' when sleeping)
  const tex = createAvatarBadgeTexture(initials, ringColor, pose);
  const spriteMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.position.set(badgePos[0], badgePos[1], badgePos[2]);
  sprite.scale.set(0.54, 0.54, 1);
  sprite.renderOrder = 18;
  g.add(sprite);

  return g;
}

export function buildAvatarToken3D(initials: string, ringColor: string): THREE.Group {
  return buildCharacter3D({ initials, ringColor, pose: 'stand' });
}
