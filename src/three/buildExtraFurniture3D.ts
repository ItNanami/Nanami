import * as THREE from 'three';
import {
  createArcadeScreenTexture,
  createEaselCanvasTexture,
  createHoloScreenTexture,
} from './bedroomTextures';
import type { FurniturePropAnchor } from './buildSmallProps3D';

export interface ExtraFurnitureContext {
  catalogId: string;
  accent: string;
  w: number;
  h: number;
  isSoftwareGl: boolean;
  fabricBump?: THREE.Texture;
  hasCustomStoredProps: boolean;
}

export interface ExtraFurnitureResult {
  handled: boolean;
  applyFn: ((openAmount: number, isPoweredOn: boolean) => void) | null;
}

function mat(
  color: THREE.ColorRepresentation,
  roughness = 0.6,
  metalness = 0.1,
  extra?: Partial<THREE.MeshStandardMaterialParameters>
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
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
    roughness: 0.24,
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
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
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
  seg = 18
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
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
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), material);
  m.position.set(x, y, z);
  m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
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
 * Builds the 14 expanded high-detail composite 3D furniture models
 * (bed-round-royal, bed-loft-desk, easel-art, workbench-mecha, cabinet-curio, mirror-standing,
 * chaise-velvet, coffee-bar-espresso, massage-pod, chandelier-arch, terrarium-dome,
 * arcade-cabinet, aroma-fountain, vr-combat-pod).
 */
export function buildExtraFurniture3D(
  g: THREE.Group,
  ctx: ExtraFurnitureContext
): ExtraFurnitureResult {
  const { catalogId, accent, w, h, isSoftwareGl, fabricBump, hasCustomStoredProps } = ctx;
  const accentDark = shadeColor(accent, -0.35);
  const accentSoft = shadeColor(accent, 0.32);

  const darkFrame = mat('#1a2235', 0.44, 0.36);
  const warmWood = mat('#6e472d', 0.54, 0.08);
  const paleSheet = mat('#f4f6fb', 0.84, 0.02);
  const metalTrim = mat('#cbd5e1', 0.22, 0.85);
  const goldTrim = mat('#eab308', 0.2, 0.88);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: isSoftwareGl ? 0.28 : 0.34,
    clearcoat: 0.9,
    depthWrite: false,
  });

  switch (catalogId) {
    // ==================== 1. CIRCULAR ROYAL VELVET BED (3x3) ====================
    case 'bed-round-royal': {
      const r = Math.min(w, h) * 0.45;
      // Recessed glowing under-bed base + velvet platform + silk mattress
      const underGlow = emissiveMat(accent, 1.35);
      addCyl(g, r * 0.92, r * 0.95, 0.07, 0, 0.04, 0, underGlow, 28);
      addCyl(g, r, r, 0.24, 0, 0.18, 0, velvetMat(accentDark, fabricBump), 32);
      const brassRim = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.024, 10, 36),
        goldTrim
      );
      brassRim.rotation.x = Math.PI / 2;
      brassRim.position.set(0, 0.28, 0);
      g.add(brassRim);

      addCyl(g, r * 0.94, r * 0.94, 0.2, 0, 0.4, 0, paleSheet, 32);

      // Curved scalloped shell headboard along -Z arc
      const shellCount = 7;
      for (let i = 0; i < shellCount; i += 1) {
        const t = (i / (shellCount - 1) - 0.5) * Math.PI * 0.72;
        const hx = Math.sin(t) * (r * 0.92);
        const hz = -Math.cos(t) * (r * 0.92);
        const petalH = 0.86 + Math.cos(t) * 0.36;
        const petal = addCyl(g, 0.16, 0.14, petalH, hx, 0.3 + petalH / 2, hz, velvetMat(accent, fabricBump), 12);
        petal.scale.set(1.15, 1, 0.42);
        petal.rotation.y = -t;
      }

      // Three royal velvet/silk pillows
      addSphere(g, 0.24, -0.44, 0.56, -0.48, paleSheet, [1.35, 0.55, 0.9]);
      addSphere(g, 0.24, 0.44, 0.56, -0.48, paleSheet, [1.35, 0.55, 0.9]);
      addSphere(g, 0.22, 0, 0.59, -0.58, velvetMat(accentSoft, fabricBump), [1.25, 0.58, 0.85]);

      // Articulated circular silk blanket (folds back smoothly when opened)
      const blanket = new THREE.Group();
      blanket.position.set(0, 0.51, 0.25);
      const halfDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.95, r * 0.96, 0.08, 28, 1, false, -Math.PI * 0.52, Math.PI * 1.04),
        velvetMat(accent, fabricBump)
      );
      halfDisc.position.set(0, 0, -0.22);
      halfDisc.castShadow = true;
      blanket.add(halfDisc);
      addBox(blanket, r * 1.48, 0.04, 0.14, 0, 0.03, -0.18, goldTrim);
      g.add(blanket);

      return {
        handled: true,
        applyFn: (openAmount, isPoweredOn) => {
          blanket.position.z = 0.25 + openAmount * 0.38;
          blanket.scale.z = 1 - openAmount * 0.34;
          toggleEmissives([{ m: underGlow, onIntensity: 1.35 }], isPoweredOn);
        },
      };
    }

    // ==================== 2. LOFT BED WITH INTEGRATED STUDY DESK (2x3) ====================
    case 'bed-loft-desk': {
      const bw = w - 0.16;
      const bd = h - 0.18;
      // 4 sturdy steel/wood corner posts
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addBox(g, 0.08, 1.98, 0.08, sx * (bw / 2 - 0.05), 0.99, sz * (bd / 2 - 0.05), darkFrame);
        }
      }
      // Upper bunk deck + guard rails + mattress + pillow + blanket
      addBox(g, bw, 0.1, bd, 0, 1.32, 0, warmWood);
      addBox(g, bw - 0.12, 0.16, bd - 0.14, 0, 1.44, 0, paleSheet);
      addBox(g, bw * 0.58, 0.1, 0.42, 0, 1.56, -bd / 2 + 0.38, paleSheet);
      addBox(g, bw - 0.1, 0.12, bd * 0.62, 0, 1.54, bd * 0.16, velvetMat(accent, fabricBump));

      // Guard rails on back, left, and partial front
      addBox(g, bw, 0.06, 0.05, 0, 1.82, -bd / 2 + 0.05, metalTrim);
      addBox(g, 0.05, 0.06, bd, -bw / 2 + 0.05, 1.82, 0, metalTrim);
      addBox(g, 0.05, 0.06, bd * 0.65, bw / 2 - 0.05, 1.82, -bd * 0.16, metalTrim);

      // Side climbing ladder (+X front)
      for (const rz of [bd / 2 - 0.56, bd / 2 - 0.14]) {
        addCyl(g, 0.022, 0.022, 1.64, bw / 2 - 0.02, 0.82, rz, metalTrim, 8);
      }
      for (let step = 0; step < 5; step += 1) {
        addCyl(g, 0.016, 0.016, 0.42, bw / 2 - 0.02, 0.24 + step * 0.3, bd / 2 - 0.35, goldTrim, 8).rotation.x =
          Math.PI / 2;
      }

      // Built-in lower study desk + LED strip + compact computer monitor
      addBox(g, bw - 0.14, 0.07, 0.88, 0, 0.72, -bd / 2 + 0.48, warmWood);
      const underLed = emissiveMat(accent, 1.45);
      addBox(g, bw - 0.44, 0.03, 0.08, 0, 1.25, -bd / 2 + 0.35, underLed);

      // Pull-out lower desk drawer (with small prop slots!)
      const drawerG = new THREE.Group();
      addBox(drawerG, bw * 0.58, 0.14, 0.62, 0, 0.6, -bd / 2 + 0.52, mat(accentDark, 0.55, 0.1));
      addBox(drawerG, bw * 0.6, 0.15, 0.035, 0, 0.6, -bd / 2 + 0.84, warmWood);
      addBox(drawerG, 0.22, 0.024, 0.03, 0, 0.6, -bd / 2 + 0.87, goldTrim);
      g.add(drawerG);
      g.userData.propAnchor = {
        parent: drawerG,
        mode: 'drawer',
        slots: [
          [-0.36, 0.68, -bd / 2 + 0.55],
          [-0.12, 0.68, -bd / 2 + 0.55],
          [0.12, 0.68, -bd / 2 + 0.55],
          [0.36, 0.68, -bd / 2 + 0.55],
        ],
      } as FurniturePropAnchor;

      // Desk monitor + study lamp
      const scrTex = createHoloScreenTexture(accent);
      const scrMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: scrTex,
        emissive: accent,
        emissiveMap: scrTex,
        emissiveIntensity: 1.25,
        roughness: 0.2,
      });
      addBox(g, 0.06, 0.22, 0.06, -0.2, 0.86, -bd / 2 + 0.2, darkFrame);
      addBox(g, 0.78, 0.42, 0.04, -0.2, 1.0, -bd / 2 + 0.22, darkFrame);
      const scrMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.36), scrMat);
      scrMesh.position.set(-0.2, 1.0, -bd / 2 + 0.245);
      g.add(scrMesh);

      // Cozy study stool tucked beneath
      addCyl(g, 0.2, 0.2, 0.08, 0.1, 0.44, 0.15, velvetMat(accent, fabricBump), 16);
      addCyl(g, 0.03, 0.035, 0.42, 0.1, 0.21, 0.15, darkFrame, 10);
      addCyl(g, 0.22, 0.24, 0.04, 0.1, 0.02, 0.15, darkFrame, 16);

      return {
        handled: true,
        applyFn: (openAmount, isPoweredOn) => {
          drawerG.position.z = openAmount * 0.36;
          toggleEmissives(
            [
              { m: underLed, onIntensity: 1.45 },
              { m: scrMat, onIntensity: 1.25 },
            ],
            isPoweredOn
          );
        },
      };
    }

    // ==================== 3. ARTIST EASEL & PAINT PALETTE (1x1) ====================
    case 'easel-art': {
      // Classic wooden A-frame tripod easel
      const legL = addBox(g, 0.045, 1.56, 0.045, -0.2, 0.74, 0.06, warmWood);
      legL.rotation.z = -0.14;
      legL.rotation.x = -0.12;
      const legR = addBox(g, 0.045, 1.56, 0.045, 0.2, 0.74, 0.06, warmWood);
      legR.rotation.z = 0.14;
      legR.rotation.x = -0.12;
      const legBack = addBox(g, 0.042, 1.46, 0.042, 0, 0.68, -0.26, warmWood);
      legBack.rotation.x = 0.28;
      // Horizontal canvas ledge & paint tray
      addBox(g, 0.68, 0.045, 0.14, 0, 0.74, 0.11, warmWood);
      addBox(g, 0.54, 0.035, 0.04, 0, 1.38, -0.02, warmWood);

      // Framed hand-painted canvas (switches between Nebula and Sakura Blossom paintings on interact!)
      const frameG = new THREE.Group();
      frameG.position.set(0, 1.09, 0.05);
      frameG.rotation.x = -0.13;
      addBox(frameG, 0.58, 0.72, 0.04, 0, 0, 0, goldTrim);

      const texNebula = createEaselCanvasTexture(accent, 'nebula');
      const texBlossom = createEaselCanvasTexture(accent, 'blossom');
      const artMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: texNebula,
        roughness: 0.45,
        metalness: 0.04,
      });
      const artPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.66), artMat);
      artPlane.position.z = 0.022;
      frameG.add(artPlane);
      g.add(frameG);

      // Artist palette with colorful pigment dabs + brush jar on ledge
      if (!hasCustomStoredProps) {
        addCyl(g, 0.04, 0.035, 0.1, 0.24, 0.81, 0.12, paleSheet, 10);
        addCyl(g, 0.008, 0.008, 0.18, 0.23, 0.87, 0.12, mat('#38bdf8', 0.5, 0.1), 6).rotation.z = 0.15;
        addCyl(g, 0.008, 0.008, 0.17, 0.26, 0.86, 0.12, mat('#f43f5e', 0.5, 0.1), 6).rotation.z = -0.18;
        addCyl(g, 0.11, 0.11, 0.016, -0.18, 0.77, 0.13, mat('#d9a066', 0.6, 0.05), 14);
        for (const [px, pz, col] of [
          [-0.22, 0.1, '#f43f5e'],
          [-0.17, 0.08, '#38bdf8'],
          [-0.13, 0.12, '#fde68a'],
          [-0.21, 0.16, '#34d399'],
        ] as [number, number, string][]) {
          addSphere(g, 0.018, px, 0.785, pz, mat(col, 0.35, 0.05));
        }
      }
      g.userData.propAnchor = {
        parent: g,
        mode: 'surface',
        slots: [
          [-0.18, 0.765, 0.13],
          [0.18, 0.765, 0.13],
        ],
      } as FurniturePropAnchor;

      return {
        handled: true,
        applyFn: (openAmount) => {
          const nextTex = openAmount > 0.5 ? texBlossom : texNebula;
          if (artMat.map !== nextTex) {
            artMat.map = nextTex;
            artMat.needsUpdate = true;
          }
        },
      };
    }

    // ==================== 4. MECHA ENGINEERING WORKBENCH (3x1) ====================
    case 'workbench-mecha': {
      const ww = w - 0.12;
      const wd = h - 0.14;
      // Heavy industrial steel legs + benchtop + lower brace
      for (const sx of [-1, 1]) {
        addBox(g, 0.1, 0.82, wd - 0.08, sx * (ww / 2 - 0.1), 0.41, 0, darkFrame);
      }
      addBox(g, ww, 0.08, wd, 0, 0.84, 0, mat('#334155', 0.35, 0.65));
      addBox(g, ww - 0.16, 0.03, wd - 0.16, 0, 0.885, 0, mat('#1e293b', 0.7, 0.25));
      // Back perforated tool pegboard + hanging wrenches & overhead work light
      addBox(g, ww - 0.08, 0.86, 0.06, 0, 1.31, -wd / 2 + 0.05, darkFrame);
      addBox(g, ww - 0.16, 0.05, 0.22, 0, 1.72, -wd / 2 + 0.14, darkFrame);
      const benchLed = emissiveMat(accent, 1.6);
      addBox(g, ww - 0.34, 0.025, 0.08, 0, 1.69, -wd / 2 + 0.16, benchLed);

      // Hanging wrenches & calipers on left pegboard
      for (let i = 0; i < 4; i += 1) {
        addBox(g, 0.04, 0.26 - i * 0.03, 0.02, -ww * 0.36 + i * 0.12, 1.34, -wd / 2 + 0.1, metalTrim);
      }
      // Small diagnostic screen on right pegboard
      const diagTex = createHoloScreenTexture(accent);
      const diagMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: diagTex,
        emissive: accent,
        emissiveMap: diagTex,
        emissiveIntensity: 1.2,
        roughness: 0.2,
      });
      const diagPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.38), diagMat);
      diagPlane.position.set(ww * 0.28, 1.34, -wd / 2 + 0.09);
      g.add(diagPlane);

      // Center holographic Mecha Core Wireframe Scanner on benchtop
      addCyl(g, 0.24, 0.28, 0.06, -0.05, 0.92, 0.02, darkFrame, 16);
      const holoCoreMat = emissiveMat(accent, 1.7, {
        wireframe: true,
        transparent: true,
        opacity: 0.9,
      });
      const holoCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 1), holoCoreMat);
      holoCore.position.set(-0.05, 1.18, 0.02);
      g.add(holoCore);
      const holoRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.015, 8, 24), emissiveMat(accent, 1.5));
      holoRing.rotation.x = Math.PI / 2;
      holoRing.position.set(-0.05, 1.18, 0.02);
      g.add(holoRing);

      // Pull-out red/accent steel tool drawer
      const drawerG = new THREE.Group();
      addBox(drawerG, ww * 0.42, 0.22, wd - 0.16, -ww * 0.18, 0.64, 0.04, mat(accent, 0.38, 0.5));
      addBox(drawerG, 0.34, 0.03, 0.03, -ww * 0.18, 0.65, wd / 2 - 0.02, metalTrim);
      g.add(drawerG);
      g.userData.propAnchor = {
        parent: drawerG,
        mode: 'drawer',
        slots: [
          [-ww * 0.31, 0.76, 0.06],
          [-ww * 0.22, 0.76, 0.06],
          [-ww * 0.13, 0.76, 0.06],
          [-ww * 0.04, 0.76, 0.06],
        ],
      } as FurniturePropAnchor;

      return {
        handled: true,
        applyFn: (openAmount, isPoweredOn) => {
          drawerG.position.z = openAmount * 0.36;
          holoCore.visible = isPoweredOn;
          holoRing.visible = isPoweredOn;
          toggleEmissives(
            [
              { m: benchLed, onIntensity: 1.6 },
              { m: diagMat, onIntensity: 1.2 },
            ],
            isPoweredOn
          );
        },
      };
    }

    // ==================== 5. MUSEUM CURIO DISPLAY CABINET (2x1) ====================
    case 'cabinet-curio': {
      const cw = w - 0.14;
      const cd = h - 0.18;
      // Rich dark cabinet base + gilded brass frame + glass back/sides + 2 interior glass shelves
      addBox(g, cw, 0.34, cd, 0, 0.17, 0, darkFrame);
      addBox(g, cw + 0.04, 0.07, cd + 0.04, 0, 2.02, 0, darkFrame);
      addBox(g, cw, 1.68, 0.05, 0, 1.18, -cd / 2 + 0.025, mat('#162033', 0.65, 0.15));
      // 4 brass corner pillars
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addBox(g, 0.055, 1.66, 0.055, sx * (cw / 2 - 0.03), 1.18, sz * (cd / 2 - 0.03), goldTrim);
        }
      }
      // Side glass panes
      addBox(g, 0.02, 1.62, cd - 0.1, -cw / 2 + 0.03, 1.18, 0, glassMat, false);
      addBox(g, 0.02, 1.62, cd - 0.1, cw / 2 - 0.03, 1.18, 0, glassMat, false);

      // 2 glass interior display shelves + top gallery spotlights
      addBox(g, cw - 0.14, 0.025, cd - 0.12, 0, 0.88, 0, glassMat, false);
      addBox(g, cw - 0.14, 0.025, cd - 0.12, 0, 1.44, 0, glassMat, false);
      const spotLed = emissiveMat('#fef3c7', 1.8);
      addCyl(g, 0.07, 0.07, 0.03, -0.45, 1.97, 0, spotLed, 12);
      addCyl(g, 0.07, 0.07, 0.03, 0.45, 1.97, 0, spotLed, 12);

      // Curated antiques inside (unless user packed custom small props!)
      if (!hasCustomStoredProps) {
        // Golden imperial chalice on top shelf
        addCyl(g, 0.08, 0.04, 0.14, -0.42, 1.56, 0, goldTrim, 14);
        addCyl(g, 0.06, 0.07, 0.05, -0.42, 1.48, 0, goldTrim, 14);
        // Porcelain star vase + crystal relic orb
        addSphere(g, 0.11, 0.36, 1.57, 0, mat(accent, 0.2, 0.5), [0.85, 1.25, 0.85]);
        addSphere(g, 0.11, -0.34, 1.02, 0, emissiveMat(accent, 1.1));
        addBox(g, 0.24, 0.16, 0.18, 0.36, 0.98, 0, mat('#b45309', 0.45, 0.25));
      }
      g.userData.propAnchor = {
        parent: g,
        mode: 'cabinet',
        slots: [
          [-0.42, 1.46, 0.04],
          [0.42, 1.46, 0.04],
          [-0.42, 0.9, 0.04],
          [0.42, 0.9, 0.04],
        ],
      } as FurniturePropAnchor;

      // Twin hinged brass & glass showcase doors
      const doorW = (cw - 0.12) / 2;
      const leftDoor = new THREE.Group();
      leftDoor.position.set(-cw / 2 + 0.05, 1.18, cd / 2 - 0.02);
      addBox(leftDoor, doorW, 1.62, 0.022, doorW / 2, 0, 0, glassMat, false);
      addBox(leftDoor, 0.035, 1.62, 0.03, doorW - 0.02, 0, 0, goldTrim);
      addBox(leftDoor, 0.025, 0.2, 0.04, doorW - 0.06, -0.05, 0.03, goldTrim);
      g.add(leftDoor);

      const rightDoor = new THREE.Group();
      rightDoor.position.set(cw / 2 - 0.05, 1.18, cd / 2 - 0.02);
      addBox(rightDoor, doorW, 1.62, 0.022, -doorW / 2, 0, 0, glassMat, false);
      addBox(rightDoor, 0.035, 1.62, 0.03, -doorW + 0.02, 0, 0, goldTrim);
      addBox(rightDoor, 0.025, 0.2, 0.04, -doorW + 0.06, -0.05, 0.03, goldTrim);
      g.add(rightDoor);

      return {
        handled: true,
        applyFn: (openAmount, isPoweredOn) => {
          leftDoor.rotation.y = -openAmount * 1.48;
          rightDoor.rotation.y = openAmount * 1.48;
          toggleEmissives([{ m: spotLed, onIntensity: 1.8 }], isPoweredOn);
        },
      };
    }

    // ==================== 6. STANDING ARCHED LED DRESSING MIRROR (1x1) ====================
    case 'mirror-standing': {
      // Rear hinged brass easel leg
      const rearLeg = addBox(g, 0.04, 1.38, 0.04, 0, 0.66, -0.26, goldTrim);
      rearLeg.rotation.x = 0.24;

      const mirrorPivot = new THREE.Group();
      mirrorPivot.position.set(0, 0.04, 0.08);
      // Outer brass frame + glowing LED inner strip + reflective silver mirror glass
      addBox(mirrorPivot, 0.66, 1.56, 0.05, 0, 0.78, 0, goldTrim);
      const archTop = addCyl(mirrorPivot, 0.33, 0.33, 0.05, 0, 1.56, 0, goldTrim, 20);
      archTop.rotation.x = Math.PI / 2;

      const ledHalo = emissiveMat(accent, 1.65);
      addBox(mirrorPivot, 0.59, 1.5, 0.02, 0, 0.78, 0.024, ledHalo);
      const archLed = addCyl(mirrorPivot, 0.295, 0.295, 0.02, 0, 1.56, 0.024, ledHalo, 20);
      archLed.rotation.x = Math.PI / 2;

      const mirrorGlass = new THREE.MeshPhysicalMaterial({
        color: '#dbeafe',
        roughness: 0.05,
        metalness: 0.92,
        clearcoat: 1.0,
      });
      addBox(mirrorPivot, 0.54, 1.46, 0.02, 0, 0.78, 0.032, mirrorGlass);
      const archGlass = addCyl(mirrorPivot, 0.27, 0.27, 0.02, 0, 1.56, 0.032, mirrorGlass, 20);
      archGlass.rotation.x = Math.PI / 2;

      // Draped silk ribbon scarf over corner
      addBox(mirrorPivot, 0.14, 0.42, 0.07, 0.28, 1.32, 0.02, velvetMat(accentSoft, fabricBump));
      g.add(mirrorPivot);

      return {
        handled: true,
        applyFn: (openAmount, isPoweredOn) => {
          mirrorPivot.rotation.x = -0.08 - openAmount * 0.22;
          toggleEmissives([{ m: ledHalo, onIntensity: 1.65 }], isPoweredOn);
        },
      };
    }

    // ==================== 7. BAROQUE VELVET CHAISE LONGUE (2x1) ====================
    case 'chaise-velvet': {
      const cw = w - 0.16;
      const cd = h - 0.16;
      const velvet = velvetMat(accent, fabricBump);
      const velvetDeep = velvetMat(accentDark, fabricBump);

      // 4 gilded turned cabriole-style legs
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addCyl(g, 0.032, 0.022, 0.22, sx * (cw / 2 - 0.14), 0.11, sz * (cd / 2 - 0.1), goldTrim, 10);
        }
      }
      // Carved gilded frame + plush cushioned seat + gracefully rising left headrest
      addBox(g, cw, 0.08, cd, 0, 0.24, 0, goldTrim);
      addBox(g, cw - 0.06, 0.18, cd - 0.06, 0, 0.36, 0, velvet);

      // Sloped velvet backrest at -X end + partial side back along -Z
      const headRest = addBox(g, 0.24, 0.56, cd - 0.06, -cw / 2 + 0.16, 0.58, 0, velvetDeep);
      headRest.rotation.z = 0.28;
      const scrollTop = addCyl(g, 0.12, 0.12, cd - 0.06, -cw / 2 + 0.08, 0.84, 0, velvetDeep, 14);
      scrollTop.rotation.x = Math.PI / 2;

      addBox(g, cw * 0.56, 0.38, 0.14, -cw * 0.16, 0.56, -cd / 2 + 0.08, velvetDeep);

      // Rolled silk bolster cushion + folded gold throw
      const bolster = addCyl(g, 0.1, 0.1, cd - 0.18, -cw / 2 + 0.36, 0.52, 0, paleSheet, 14);
      bolster.rotation.x = Math.PI / 2;
      addBox(g, 0.38, 0.22, cd - 0.02, cw * 0.26, 0.41, 0.02, velvetMat(accentSoft, fabricBump));

      return { handled: true, applyFn: null };
    }

    // ==================== 8. BOUTIQUE ESPRESSO & PASTRY BAR (2x1) ====================
    case 'coffee-bar-espresso': {
      const bw = w - 0.14;
      const bd = h - 0.16;
      // Walnut counter body + marble countertop
      addBox(g, bw, 0.82, bd, 0, 0.41, 0, warmWood);
      addBox(g, bw + 0.06, 0.06, bd + 0.06, 0, 0.85, 0, mat('#f1f5f9', 0.24, 0.1));

      // Pull-out pastry & mug cabinet drawer
      const drawerG = new THREE.Group();
      addBox(drawerG, bw * 0.78, 0.28, bd - 0.14, 0, 0.58, 0.04, mat('#3f291c', 0.6, 0.08));
      addBox(drawerG, bw * 0.8, 0.3, 0.035, 0, 0.58, bd / 2 - 0.01, mat(accent, 0.5, 0.12));
      addBox(drawerG, 0.28, 0.028, 0.03, 0, 0.58, bd / 2 + 0.02, goldTrim);
      g.add(drawerG);

      // Stainless steel espresso machine (left) + glowing steam status LED
      addBox(g, 0.44, 0.46, 0.38, -bw * 0.24, 1.11, -0.06, metalTrim);
      addBox(g, 0.36, 0.14, 0.24, -bw * 0.24, 1.24, 0.14, darkFrame);
      const espLed = emissiveMat('#38bdf8', 1.7);
      addBox(g, 0.14, 0.04, 0.03, -bw * 0.24, 1.26, 0.27, espLed);
      addCyl(g, 0.055, 0.045, 0.1, -bw * 0.24, 0.94, 0.15, paleSheet, 12);

      // Glass pastry dome cloche (right) with mini cake inside
      addCyl(g, 0.22, 0.24, 0.04, bw * 0.24, 0.9, 0.04, goldTrim, 18);
      if (!hasCustomStoredProps) {
        addCyl(g, 0.11, 0.11, 0.09, bw * 0.24, 0.96, 0.04, mat('#fbcfe8', 0.55, 0.04), 14);
        addSphere(g, 0.03, bw * 0.24, 1.03, 0.04, mat('#e11d48', 0.3, 0.05));
      }
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.21, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        glassMat
      );
      dome.position.set(bw * 0.24, 0.92, 0.04);
      g.add(dome);
      addSphere(g, 0.028, bw * 0.24, 1.14, 0.04, goldTrim);

      g.userData.propAnchor = {
        parent: drawerG,
        mode: 'drawer',
        slots: [
          [-0.45, 0.72, 0.06],
          [-0.15, 0.72, 0.06],
          [0.15, 0.72, 0.06],
          [0.45, 0.72, 0.06],
        ],
      } as FurniturePropAnchor;

      return {
        handled: true,
        applyFn: (openAmount, isPoweredOn) => {
          drawerG.position.z = openAmount * 0.34;
          toggleEmissives([{ m: espLed, onIntensity: 1.7 }], isPoweredOn);
        },
      };
    }

    // ==================== 9. ZERO-GRAVITY MASSAGE POD (2x2) ====================
    case 'massage-pod': {
      // Sculpted futuristic base + glowing ambient rim
      addCyl(g, 0.62, 0.68, 0.16, 0, 0.08, 0, darkFrame, 24);
      const podGlow = emissiveMat(accent, 1.5);
      const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.025, 10, 28), podGlow);
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.set(0, 0.14, 0);
      g.add(baseRing);

      // Articulated reclining pod cradle
      const cradleG = new THREE.Group();
      cradleG.position.set(0, 0.42, 0);
      const shellMat = new THREE.MeshPhysicalMaterial({
        color: '#e2e8f0',
        roughness: 0.2,
        metalness: 0.3,
        clearcoat: 0.85,
      });
      const leather = velvetMat(accent, fabricBump);
      // Outer sculpted side pods
      addBox(cradleG, 0.16, 0.44, 1.12, -0.52, 0.16, -0.02, shellMat);
      addBox(cradleG, 0.16, 0.44, 1.12, 0.52, 0.16, -0.02, shellMat);
      addBox(cradleG, 0.04, 0.08, 0.96, -0.61, 0.2, -0.02, podGlow);
      addBox(cradleG, 0.04, 0.08, 0.96, 0.61, 0.2, -0.02, podGlow);
      // Ergonomic seat, high backrest, headrest, and leg cradle
      addBox(cradleG, 0.88, 0.18, 0.68, 0, 0.04, 0.06, leather);
      const back = addBox(cradleG, 0.86, 0.88, 0.2, 0, 0.46, -0.34, leather);
      back.rotation.x = -0.26;
      addSphere(cradleG, 0.2, 0, 0.84, -0.44, paleSheet, [1.4, 0.65, 0.7]);
      const legRest = addBox(cradleG, 0.82, 0.52, 0.18, 0, -0.14, 0.5, leather);
      legRest.rotation.x = -0.45;
      g.add(cradleG);

      return {
        handled: true,
        applyFn: (openAmount, isPoweredOn) => {
          cradleG.rotation.x = -openAmount * 0.46;
          cradleG.position.y = 0.42 + openAmount * 0.12;
          toggleEmissives([{ m: podGlow, onIntensity: 1.5 }], isPoweredOn);
        },
      };
    }

    // ==================== 10. ARCHED CRYSTAL FLOOR CHANDELIER (1x1) ====================
    case 'chandelier-arch': {
      // Heavy marble plinth + graceful arched brass stem + tiered glowing crystal prisms
      addCyl(g, 0.24, 0.28, 0.1, 0, 0.05, 0, mat('#1e293b', 0.3, 0.25), 20);
      addCyl(g, 0.028, 0.036, 1.52, -0.14, 0.82, -0.12, goldTrim, 12);

      // Curved brass arch arm
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.14, 1.56, -0.12),
        new THREE.Vector3(-0.08, 1.98, -0.04),
        new THREE.Vector3(0.08, 2.04, 0.1),
        new THREE.Vector3(0.12, 1.88, 0.16),
      ]);
      const archMesh = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 18, 0.022, 8, false), goldTrim);
      archMesh.castShadow = true;
      g.add(archMesh);

      // Suspended tiered crystal chandelier rings
      const cx = 0.12;
      const cz = 0.16;
      const crystalGlow = emissiveMat(accent, 1.85);
      const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 8, 22), goldTrim);
      topRing.rotation.x = Math.PI / 2;
      topRing.position.set(cx, 1.82, cz);
      g.add(topRing);

      const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.015, 8, 18), goldTrim);
      midRing.rotation.x = Math.PI / 2;
      midRing.position.set(cx, 1.66, cz);
      g.add(midRing);

      // Hanging crystal prisms around both rings
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        addCyl(g, 0.018, 0.006, 0.18, cx + Math.cos(a) * 0.22, 1.72, cz + Math.sin(a) * 0.22, crystalGlow, 6);
      }
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        addCyl(g, 0.016, 0.005, 0.15, cx + Math.cos(a) * 0.14, 1.57, cz + Math.sin(a) * 0.14, crystalGlow, 6);
      }
      addSphere(g, 0.065, cx, 1.74, cz, emissiveMat('#fffbeb', 2.0));

      return {
        handled: true,
        applyFn: (_openAmount, isPoweredOn) => {
          toggleEmissives([{ m: crystalGlow, onIntensity: 1.85 }], isPoweredOn);
        },
      };
    }

    // ==================== 11. BIOSPHERE TERRARIUM DOME (2x2) ====================
    case 'terrarium-dome': {
      // Octagonal wooden planter pedestal + soil bed + glowing moss/orchids + glass dome + hinged glass hatch
      addCyl(g, 0.72, 0.78, 0.34, 0, 0.17, 0, warmWood, 8);
      addCyl(g, 0.66, 0.68, 0.08, 0, 0.36, 0, mat('#3b281c', 0.92, 0.02), 16);

      // Lush moss mounds, miniature crystal pond, rocks, and glowing orchids
      const mossMat = mat('#15803d', 0.88, 0.02);
      const leafGlow = emissiveMat(accent, 0.9);
      addSphere(g, 0.34, -0.22, 0.42, -0.14, mossMat, [1.2, 0.55, 1.0]);
      addSphere(g, 0.28, 0.24, 0.42, 0.16, mossMat, [1.1, 0.5, 1.1]);
      addCyl(g, 0.24, 0.24, 0.03, 0.16, 0.41, -0.18, emissiveMat('#38bdf8', 1.15), 16);

      // Mini bonsai/orchid tree inside dome
      addCyl(g, 0.04, 0.07, 0.48, -0.16, 0.64, -0.12, mat('#5c3a21', 0.85, 0.02), 8);
      addSphere(g, 0.24, -0.16, 0.92, -0.12, leafGlow, [1.25, 0.75, 1.1]);
      addSphere(g, 0.14, 0.02, 0.82, 0.04, emissiveMat('#f472b6', 1.1), [1.0, 0.8, 1.0]);
      addSphere(g, 0.12, -0.32, 0.78, 0.08, emissiveMat('#fde68a', 1.1), [1.0, 0.8, 1.0]);

      // Geodesic glass dome + brass ribs + overhead grow halo
      const domeMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
        glassMat
      );
      domeMesh.position.set(0, 0.36, 0);
      g.add(domeMesh);

      const growHalo = emissiveMat('#fef08a', 1.65);
      const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.02, 8, 22), growHalo);
      haloRing.rotation.x = Math.PI / 2;
      haloRing.position.set(0, 1.06, 0);
      g.add(haloRing);

      // Hinged front watering door
      const hatchPivot = new THREE.Group();
      hatchPivot.position.set(-0.22, 0.62, 0.64);
      addBox(hatchPivot, 0.44, 0.38, 0.025, 0.22, 0, 0, glassMat, false);
      addBox(hatchPivot, 0.46, 0.03, 0.03, 0.22, 0.19, 0, goldTrim);
      addBox(hatchPivot, 0.46, 0.03, 0.03, 0.22, -0.19, 0, goldTrim);
      g.add(hatchPivot);

      return {
        handled: true,
        applyFn: (openAmount, isPoweredOn) => {
          hatchPivot.rotation.y = -openAmount * 1.4;
          toggleEmissives(
            [
              { m: growHalo, onIntensity: 1.65 },
              { m: leafGlow, onIntensity: 0.9 },
            ],
            isPoweredOn
          );
        },
      };
    }

    // ==================== 12. RETRO-FUTURISTIC MECHA ARCADE CABINET (1x1) ====================
    case 'arcade-cabinet': {
      const bodyMat = mat('#111827', 0.42, 0.35);
      const neonEdge = emissiveMat(accent, 1.75);
      // Lower cabinet + angled control deck + upper CRT/holo housing + marquee topper
      addBox(g, 0.68, 0.88, 0.64, 0, 0.44, 0, bodyMat);
      addBox(g, 0.68, 0.72, 0.5, 0, 1.24, -0.07, bodyMat);
      addBox(g, 0.7, 0.16, 0.56, 0, 1.66, -0.02, bodyMat);

      // Glowing side neon T-molding trims
      for (const sx of [-1, 1]) {
        addBox(g, 0.025, 1.66, 0.035, sx * 0.34, 0.84, 0.28, neonEdge);
      }
      // Illuminated marquee banner
      addBox(g, 0.62, 0.12, 0.04, 0, 1.66, 0.26, neonEdge);

      // Vibrant procedural retro mecha-duel display screen
      const arcTex = createArcadeScreenTexture(accent);
      const arcMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: arcTex,
        emissive: 0xffffff,
        emissiveMap: arcTex,
        emissiveIntensity: 1.3,
        roughness: 0.18,
      });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.44), arcMat);
      screen.position.set(0, 1.24, 0.19);
      screen.rotation.x = -0.18;
      g.add(screen);

      // Control deck with twin joysticks & 6 colorful arcade buttons
      addBox(g, 0.66, 0.08, 0.3, 0, 0.9, 0.26, mat('#1e293b', 0.4, 0.3));
      for (const jx of [-0.18, 0.12]) {
        addCyl(g, 0.01, 0.01, 0.09, jx, 0.98, 0.28, metalTrim, 8);
        addSphere(g, 0.028, jx, 1.03, 0.28, emissiveMat(jx < 0 ? '#38bdf8' : '#f43f5e', 1.4));
      }
      for (const [bx, bz, col] of [
        [-0.08, 0.25, '#fde68a'],
        [-0.04, 0.3, '#34d399'],
        [0.22, 0.25, '#f472b6'],
        [0.26, 0.3, '#38bdf8'],
      ] as [number, number, string][]) {
        addCyl(g, 0.018, 0.018, 0.02, bx, 0.95, bz, emissiveMat(col, 1.3), 10);
      }

      return {
        handled: true,
        applyFn: (_openAmount, isPoweredOn) => {
          toggleEmissives(
            [
              { m: neonEdge, onIntensity: 1.75 },
              { m: arcMat, onIntensity: 1.3 },
            ],
            isPoweredOn
          );
        },
      };
    }

    // ==================== 13. CRYSTAL AROMA & PHEROMONE FOUNTAIN (1x1) ====================
    case 'aroma-fountain': {
      const darkBasalt = mat('#1e293b', 0.36, 0.32);
      const travertine = new THREE.MeshPhysicalMaterial({
        color: '#cbd5e1',
        roughness: 0.28,
        metalness: 0.1,
        clearcoat: 0.55,
      });
      // Sculpted dark basalt plinth + brass trim collars + travertine upper basin
      addCyl(g, 0.38, 0.42, 0.16, 0, 0.08, 0, darkBasalt, 20);
      addCyl(g, 0.39, 0.39, 0.03, 0, 0.17, 0, goldTrim, 20);
      addCyl(g, 0.15, 0.22, 0.4, 0, 0.38, 0, travertine, 16);
      addCyl(g, 0.18, 0.18, 0.035, 0, 0.42, 0, goldTrim, 16);
      addCyl(g, 0.35, 0.24, 0.12, 0, 0.63, 0, travertine, 20);
      const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.018, 8, 24), goldTrim);
      rimRing.rotation.x = Math.PI / 2;
      rimRing.position.set(0, 0.69, 0);
      g.add(rimRing);

      // Glowing scented essence pool + levitating crystal prism + dual halo rings
      const poolGlow = emissiveMat(accent, 1.45);
      addCyl(g, 0.3, 0.3, 0.032, 0, 0.695, 0, poolGlow, 20);

      const crystalMat = emissiveMat(accent, 1.85);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), crystalMat);
      crystal.scale.set(0.72, 1.55, 0.72);
      crystal.position.set(0, 1.0, 0);
      g.add(crystal);

      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.015, 8, 22), goldTrim);
      halo.rotation.x = Math.PI / 2 - 0.28;
      halo.position.set(0, 0.98, 0);
      g.add(halo);

      g.userData.propAnchor = {
        parent: g,
        mode: 'surface',
        slots: [
          [-0.24, 0.165, 0.22],
          [0.24, 0.165, 0.22],
        ],
      } as FurniturePropAnchor;

      return {
        handled: true,
        applyFn: (_openAmount, isPoweredOn) => {
          crystal.position.y = isPoweredOn ? 1.02 : 0.84;
          toggleEmissives(
            [
              { m: poolGlow, onIntensity: 1.35 },
              { m: crystalMat, onIntensity: 1.75 },
            ],
            isPoweredOn
          );
        },
      };
    }

    // ==================== 14. STAR-EMPIRE VR COMBAT SIMULATOR POD (2x2) ====================
    case 'vr-combat-pod': {
      // Hydraulic octagonal platform + glowing power conduits
      addCyl(g, 0.84, 0.9, 0.16, 0, 0.08, 0, darkFrame, 8);
      const podGlow = emissiveMat(accent, 1.7);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.026, 8, 28), podGlow);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.17, 0);
      g.add(ring);

      // Rear armored cockpit spine + ergonomic pilot seat inside
      addBox(g, 0.92, 1.38, 0.34, 0, 0.84, -0.52, mat('#1e293b', 0.32, 0.65));
      addBox(g, 0.68, 0.18, 0.62, 0, 0.44, 0.02, velvetMat(accentDark, fabricBump));
      addBox(g, 0.64, 0.78, 0.16, 0, 0.84, -0.26, velvetMat(accent, fabricBump));
      // Twin pilot flight sticks on armrests
      for (const sx of [-1, 1]) {
        addBox(g, 0.12, 0.1, 0.56, sx * 0.42, 0.62, 0.08, darkFrame);
        addCyl(g, 0.018, 0.022, 0.18, sx * 0.42, 0.74, 0.26, metalTrim, 8);
      }

      // Hinged curved VR glass visor canopy + HUD projection arcs
      const canopyPivot = new THREE.Group();
      canopyPivot.position.set(0, 1.48, -0.44);
      const visor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.74, 1.12, 18, 1, true, -Math.PI * 0.48, Math.PI * 0.96),
        glassMat
      );
      visor.position.set(0, -0.58, 0.46);
      canopyPivot.add(visor);
      const hudArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.62, 0.018, 8, 24, Math.PI * 0.85),
        podGlow
      );
      hudArc.rotation.x = Math.PI / 2;
      hudArc.rotation.z = Math.PI * 0.075;
      hudArc.position.set(0, -0.48, 0.46);
      canopyPivot.add(hudArc);
      addBox(canopyPivot, 0.96, 0.08, 0.76, 0, 0.02, 0.34, darkFrame);
      g.add(canopyPivot);

      return {
        handled: true,
        applyFn: (openAmount, isPoweredOn) => {
          canopyPivot.rotation.x = -openAmount * 0.82;
          hudArc.visible = isPoweredOn;
          toggleEmissives([{ m: podGlow, onIntensity: 1.7 }], isPoweredOn);
        },
      };
    }

    default:
      return { handled: false, applyFn: null };
  }
}
