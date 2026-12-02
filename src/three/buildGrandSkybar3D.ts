import * as THREE from 'three';
import type {
  InteriorSceneSpec,
  RealScaleCharacterToken,
  RoomHotspotDef,
} from '../utils/map3dRealScaleLogic';
import { createSoftContactShadowTexture } from './realScaleTextures';
import type {
  AnimatedProp,
  CharacterRig,
  ProjectedAnchor,
  RealScaleSceneRig,
  ThemeLightingConfig,
} from './buildRealScaleMap3D';

interface ResourceTracker {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  disposeAll: () => void;
}

function createTracker(): ResourceTracker {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  return {
    geometries,
    materials,
    textures,
    trackGeo: (g) => {
      geometries.push(g);
      return g;
    },
    trackMat: (m) => {
      materials.push(m);
      return m;
    },
    trackTex: (t) => {
      textures.push(t);
      return t;
    },
    disposeAll: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}

function box(
  parent: THREE.Object3D,
  rt: ResourceTracker,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  castShadow: boolean
): THREE.Mesh {
  const mesh = new THREE.Mesh(rt.trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cyl(
  parent: THREE.Object3D,
  rt: ResourceTracker,
  rTop: number,
  rBot: number,
  h: number,
  seg: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  castShadow: boolean
): THREE.Mesh {
  const mesh = new THREE.Mesh(rt.trackGeo(new THREE.CylinderGeometry(rTop, rBot, h, seg)), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// =============================================================================
// LIGHTING PRESET FOR GRAND GLASS-DOME SKYBAR (LAYER 5 ONLY, CRISP BLOOM)
// =============================================================================

export function getGrandSkybarLightingConfig(): ThemeLightingConfig {
  return {
    bgHex: '#040712',
    fogHex: '#060a18',
    fogDensity: 0.0058,
    hemiSky: '#6366f1',
    hemiGround: '#070a14',
    hemiIntensity: 0.42,
    sunColor: '#e2d9c8',
    sunIntensity: 0.88,
    sunPos: [18, 26, 16],
    bloomStrength: 0.13,
    bloomThreshold: 0.94,
    envIntensity: 0.40,
  };
}

// =============================================================================
// PROCEDURAL PBR CANVAS TEXTURES (ZERO EXTERNAL ASSETS)
// =============================================================================

function createStarlightSkyDomeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#040714');
  grad.addColorStop(0.45, '#0b1430');
  grad.addColorStop(0.74, '#1b1d44');
  grad.addColorStop(0.90, '#2c1f44');
  grad.addColorStop(1, '#090e1f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle nebula glow wash across upper sky
  const neb1 = ctx.createRadialGradient(300, 140, 10, 300, 140, 210);
  neb1.addColorStop(0, 'rgba(139, 92, 246, 0.22)');
  neb1.addColorStop(0.55, 'rgba(56, 189, 248, 0.10)');
  neb1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = neb1;
  ctx.fillRect(0, 0, 1024, 340);

  const neb2 = ctx.createRadialGradient(760, 175, 10, 760, 175, 220);
  neb2.addColorStop(0, 'rgba(244, 114, 182, 0.16)');
  neb2.addColorStop(0.6, 'rgba(99, 102, 241, 0.08)');
  neb2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, 1024, 360);

  // Crisp stars
  for (let i = 0; i < 240; i++) {
    const sx = (i * 97 + 43) % 1024;
    const sy = (i * 53 + 17) % 280;
    const r = i % 9 === 0 ? 1.8 : i % 3 === 0 ? 1.2 : 0.8;
    ctx.fillStyle = i % 7 === 0 ? '#fde68a' : i % 5 === 0 ? '#bae6fd' : '#f8fafc';
    ctx.globalAlpha = 0.45 + ((i * 19) % 55) / 100;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkybarTerrazzoTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  // Deep obsidian grout lines
  ctx.fillStyle = '#04060d';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#eaeaea';
  rCtx.fillRect(0, 0, size, size);

  // Honed nocturnal obsidian-midnight stone slabs with subtle stardust flecks & antique-gold hairlines
  for (let y = 0; y < size; y += 64) {
    for (let x = 0; x < size; x += 64) {
      const hash = (x * 13 + y * 29) % 17;
      const tone = 8 + (hash % 5);
      ctx.fillStyle = `rgb(${tone}, ${tone + 3}, ${tone + 12})`;
      ctx.fillRect(x + 2, y + 2, 60, 60);

      // Subtle starlight mineral flecks (low-contrast, glare-free)
      for (let f = 0; f < 5; f++) {
        const fx = x + 6 + ((hash * 7 + f * 17) % 52);
        const fy = y + 6 + ((hash * 11 + f * 23) % 52);
        ctx.fillStyle = f % 2 === 0 ? 'rgba(198, 164, 78, 0.10)' : 'rgba(148, 163, 184, 0.08)';
        ctx.fillRect(fx, fy, 2, 2);
      }

      // Delicate antique-gold hairline inlay every 2 tiles
      if ((x / 64 + y / 64) % 2 === 0) {
        ctx.strokeStyle = 'rgba(180, 145, 58, 0.13)';
        ctx.lineWidth = 1.0;
        ctx.strokeRect(x + 5, y + 5, 54, 54);
      }

      bCtx.fillStyle = '#c8c8c8';
      bCtx.fillRect(x + 2, y + 2, 60, 60);

      // Satin-matte stone roughness (0.74..0.84) to eliminate harsh RoomEnvironment white glare
      const rv = 188 + (hash % 26);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x + 2, y + 2, 60, 60);
    }
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(7, 5.5);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(7, 5.5);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(7, 5.5);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, bumpMap, roughnessMap };
}

function createSkybarOnyxTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 128);
  grad.addColorStop(0, '#1e1b4b');
  grad.addColorStop(0.5, '#3b1d5e');
  grad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = 'rgba(245, 197, 66, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 14 + i * 20);
    ctx.bezierCurveTo(85, 4 + i * 18, 165, 34 + i * 16, 256, 16 + i * 20);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

// =============================================================================
// COMPOSITE HERO PROPS FOR THE OPEN-PLAN GRAND SKYBAR
// =============================================================================

function buildCompositeGrandPiano(
  rt: ResourceTracker,
  castShadow: boolean
): THREE.Group {
  const g = new THREE.Group();
  const lacquerMat = rt.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#0c101d',
      roughness: 0.14,
      metalness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })
  );
  const brassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#e5b949', roughness: 0.24, metalness: 0.88 })
  );
  const ivoryMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35, metalness: 0.05 })
  );
  const velvetMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#581c87', roughness: 0.78, metalness: 0.04 })
  );

  // Curved grand piano silhouette extruded cleanly
  const shape = new THREE.Shape();
  shape.moveTo(-0.82, -0.72);
  shape.lineTo(0.82, -0.72);
  shape.lineTo(0.82, 0.22);
  shape.bezierCurveTo(0.82, 0.95, 0.25, 1.38, -0.22, 1.38);
  shape.bezierCurveTo(-0.72, 1.38, -0.82, 0.9, -0.82, 0.45);
  shape.closePath();

  const bodyGeo = rt.trackGeo(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    })
  );
  bodyGeo.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, lacquerMat);
  body.position.set(0, 1.06, 0);
  body.castShadow = castShadow;
  body.receiveShadow = true;
  g.add(body);

  // Raised angled acoustic lid + brass prop stick
  const lidGeo = rt.trackGeo(
    new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false })
  );
  lidGeo.rotateX(Math.PI / 2);
  const lid = new THREE.Mesh(lidGeo, lacquerMat);
  lid.position.set(-0.78, 1.08, 0);
  lid.rotation.z = 0.44;
  lid.translateX(0.78);
  lid.castShadow = castShadow;
  g.add(lid);

  cyl(g, rt, 0.015, 0.015, 0.72, 8, brassMat, 0.56, 1.38, 0.12, false);

  // Keyboard tray, white keys, black keys & brass music stand
  box(g, rt, 1.56, 0.10, 0.38, lacquerMat, 0, 0.76, -0.86, castShadow);
  box(g, rt, 1.44, 0.04, 0.22, ivoryMat, 0, 0.82, -0.92, false);
  for (let k = -6; k <= 6; k++) {
    if (k === -2 || k === 3) continue;
    box(g, rt, 0.045, 0.045, 0.13, lacquerMat, k * 0.1, 0.85, -0.87, false);
  }
  box(g, rt, 0.76, 0.28, 0.03, brassMat, 0, 1.2, -0.66, false).rotation.x = -0.28;

  // 3 tapered legs + pedal lyre
  for (const [lx, lz] of [
    [-0.68, -0.64],
    [0.68, -0.64],
    [-0.18, 1.05],
  ]) {
    cyl(g, rt, 0.055, 0.036, 0.74, 10, lacquerMat, lx, 0.37, lz, castShadow);
    cyl(g, rt, 0.042, 0.042, 0.05, 8, brassMat, lx, 0.03, lz, false);
  }
  box(g, rt, 0.34, 0.06, 0.16, brassMat, 0, 0.12, -0.45, false);

  // Pianist bench
  box(g, rt, 0.92, 0.12, 0.42, velvetMat, 0, 0.52, -1.52, castShadow);
  for (const [bx, bz] of [
    [-0.4, -1.68],
    [0.4, -1.68],
    [-0.4, -1.36],
    [0.4, -1.36],
  ]) {
    cyl(g, rt, 0.025, 0.02, 0.48, 8, lacquerMat, bx, 0.24, bz, castShadow);
  }

  return g;
}

function buildCompositeVelvetLoungeCluster(
  rt: ResourceTracker,
  accentHex: string,
  sofaHex: string,
  castShadow: boolean
): THREE.Group {
  const g = new THREE.Group();
  const sofaMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: sofaHex, roughness: 0.76, metalness: 0.05 })
  );
  const brassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.28, metalness: 0.85 })
  );
  const tableGlassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1e1b4b',
      emissive: accentHex,
      emissiveIntensity: 0.26,
      roughness: 0.16,
      metalness: 0.35,
    })
  );
  const candleMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fde68a',
      emissive: '#fbbf24',
      emissiveIntensity: 1.05,
      roughness: 0.2,
    })
  );

  // Low circular illuminated cocktail table
  cyl(g, rt, 0.92, 0.86, 0.08, 20, tableGlassMat, 0, 0.48, 0, castShadow);
  cyl(g, rt, 0.95, 0.95, 0.04, 20, brassMat, 0, 0.44, 0, false);
  cyl(g, rt, 0.16, 0.36, 0.42, 12, brassMat, 0, 0.21, 0, castShadow);
  // Amber tabletop lantern + 2 cocktail glasses
  cyl(g, rt, 0.09, 0.11, 0.22, 10, candleMat, 0, 0.63, 0, false);
  for (const [gx, gz] of [
    [-0.42, 0.24],
    [0.36, -0.32],
  ]) {
    cyl(g, rt, 0.08, 0.02, 0.12, 8, candleMat, gx, 0.64, gz, false);
    cyl(g, rt, 0.015, 0.05, 0.1, 8, brassMat, gx, 0.55, gz, false);
  }

  // Two opposing plush velvet curved-feel sofas
  for (const side of [-1, 1]) {
    const z = side * 1.85;
    box(g, rt, 2.75, 0.12, 0.96, brassMat, 0, 0.08, z, castShadow);
    box(g, rt, 2.68, 0.34, 0.92, sofaMat, 0, 0.31, z, castShadow);
    box(g, rt, 2.68, 0.56, 0.22, sofaMat, 0, 0.72, z + side * 0.36, castShadow);
    for (const ax of [-1.26, 1.26]) {
      box(g, rt, 0.22, 0.48, 0.92, sofaMat, ax, 0.62, z, castShadow);
    }
  }

  return g;
}

function buildCompositePlanter(
  rt: ResourceTracker,
  castShadow: boolean
): THREE.Group {
  const g = new THREE.Group();
  const potMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#1e2438', roughness: 0.35, metalness: 0.45 })
  );
  const brassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.28, metalness: 0.85 })
  );
  const trunkMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#4a3525', roughness: 0.82 })
  );
  const leafMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.62, metalness: 0.06 })
  );
  const blossomMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#c4b5fd',
      emissive: '#a855f7',
      emissiveIntensity: 0.55,
      roughness: 0.35,
    })
  );

  cyl(g, rt, 0.52, 0.40, 0.66, 12, potMat, 0, 0.33, 0, castShadow);
  cyl(g, rt, 0.54, 0.54, 0.06, 12, brassMat, 0, 0.64, 0, false);
  cyl(g, rt, 0.07, 0.11, 1.15, 8, trunkMat, 0, 1.15, 0, castShadow);

  const puffs: [number, number, number, number][] = [
    [0, 1.95, 0, 0.54],
    [-0.38, 1.72, 0.24, 0.38],
    [0.36, 1.78, -0.22, 0.40],
    [0.12, 2.28, 0.18, 0.34],
  ];
  for (const [px, py, pz, r] of puffs) {
    const foliage = new THREE.Mesh(rt.trackGeo(new THREE.DodecahedronGeometry(r, 1)), leafMat);
    foliage.position.set(px, py, pz);
    foliage.scale.set(1.1, 0.78, 1.1);
    foliage.castShadow = castShadow;
    g.add(foliage);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const bloom = new THREE.Mesh(rt.trackGeo(new THREE.OctahedronGeometry(0.08, 0)), blossomMat);
    bloom.position.set(Math.cos(a) * 0.42, 1.92 + (i % 2) * 0.22, Math.sin(a) * 0.42);
    g.add(bloom);
  }

  return g;
}

function buildCompositeTelescope(
  rt: ResourceTracker,
  castShadow: boolean
): THREE.Group {
  const g = new THREE.Group();
  const brassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#e5b949', roughness: 0.22, metalness: 0.90 })
  );
  const darkMetal = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.42, metalness: 0.78 })
  );
  const lensMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: '#38bdf8',
      emissiveIntensity: 0.65,
      roughness: 0.1,
    })
  );

  // 3 splayed tripod legs
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = cyl(g, rt, 0.028, 0.02, 1.32, 8, darkMetal, Math.cos(a) * 0.28, 0.62, Math.sin(a) * 0.28, castShadow);
    leg.rotation.z = Math.cos(a) * 0.34;
    leg.rotation.x = -Math.sin(a) * 0.34;
  }
  cyl(g, rt, 0.1, 0.12, 0.22, 10, brassMat, 0, 1.24, 0, castShadow);

  // Tilted brass optical tube looking up toward the starlit horizon
  const tube = new THREE.Group();
  tube.position.set(0, 1.44, 0);
  tube.rotation.x = -0.42;
  cyl(tube, rt, 0.11, 0.08, 1.35, 14, brassMat, 0, 0, 0, castShadow).rotation.x = Math.PI / 2;
  cyl(tube, rt, 0.13, 0.12, 0.26, 14, darkMetal, 0, 0, 0.64, castShadow).rotation.x = Math.PI / 2;
  cyl(tube, rt, 0.095, 0.095, 0.04, 14, lensMat, 0, 0, 0.77, false).rotation.x = Math.PI / 2;
  g.add(tube);

  return g;
}

// =============================================================================
// REUSABLE 1:1m CHARACTERS, HOTSPOTS & MOVE RETICLE
// =============================================================================

function buildSkybarCharacterRig(
  parent: THREE.Object3D,
  rt: ResourceTracker,
  token: RealScaleCharacterToken,
  contactShadowTex: THREE.CanvasTexture,
  clickables: THREE.Object3D[],
  anchors: ProjectedAnchor[],
  castShadow: boolean
): CharacterRig {
  const group = new THREE.Group();
  const h = token.heightM;
  const scale = h / 1.75;
  group.position.set(token.initialPos[0], 0, token.initialPos[1]);

  const bodyMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: token.color, roughness: 0.42, metalness: 0.18 })
  );
  const darkMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#1b2436', roughness: 0.56, metalness: 0.15 })
  );
  const skinMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#f1d2b6', roughness: 0.58, metalness: 0.04 })
  );

  const shadow = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(0.9 * scale, 0.9 * scale)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
      })
    )
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.018;
  group.add(shadow);

  const baseRing = new THREE.Mesh(
    rt.trackGeo(new THREE.RingGeometry(0.36 * scale, 0.46 * scale, 24)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        color: token.color,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
      })
    )
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.028;
  group.add(baseRing);

  const ud = { kind: 'character', characterId: token.character.id };

  for (const side of [-1, 1]) {
    const leg = cyl(group, rt, 0.075 * scale, 0.065 * scale, 0.78 * scale, 10, darkMat, side * 0.1 * scale, 0.39 * scale, 0, castShadow);
    leg.userData = ud;
    clickables.push(leg);
  }
  const torso = cyl(group, rt, 0.19 * scale, 0.16 * scale, 0.58 * scale, 12, bodyMat, 0, 1.07 * scale, 0, castShadow);
  torso.userData = ud;
  clickables.push(torso);

  const head = new THREE.Mesh(rt.trackGeo(new THREE.SphereGeometry(0.145 * scale, 14, 12)), skinMat);
  head.position.set(0, 1.54 * scale, 0);
  head.castShadow = castShadow;
  head.userData = ud;
  clickables.push(head);
  group.add(head);

  const hitCyl = new THREE.Mesh(
    rt.trackGeo(new THREE.CylinderGeometry(0.36, 0.36, h + 0.15, 10)),
    rt.trackMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
  );
  hitCyl.position.y = (h + 0.15) * 0.5;
  hitCyl.userData = ud;
  clickables.push(hitCyl);
  group.add(hitCyl);

  parent.add(group);

  anchors.push({
    id: `char:${token.character.id}`,
    kind: 'character',
    characterId: token.character.id,
    worldPos: new THREE.Vector3(token.initialPos[0], h + 0.36, token.initialPos[1]),
  });

  return {
    characterId: token.character.id,
    group,
    baseRing,
    height3D: h,
    targetPos: new THREE.Vector3(token.initialPos[0], 0, token.initialPos[1]),
    color: token.color,
    token,
  };
}

function buildSkybarHotspotOrb(
  parent: THREE.Object3D,
  rt: ResourceTracker,
  hs: RoomHotspotDef,
  clickables: THREE.Object3D[],
  anchors: ProjectedAnchor[]
): void {
  const orbGroup = new THREE.Group();
  orbGroup.position.set(hs.pos[0], hs.pos[1], hs.pos[2]);

  const orbMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: hs.color,
      emissive: hs.color,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  const core = new THREE.Mesh(rt.trackGeo(new THREE.OctahedronGeometry(0.18, 0)), orbMat);
  core.userData = { kind: 'hotspot', hotspot: hs };
  clickables.push(core);
  orbGroup.add(core);

  const ring = new THREE.Mesh(
    rt.trackGeo(new THREE.TorusGeometry(0.28, 0.022, 8, 24)),
    rt.trackMat(new THREE.MeshBasicMaterial({ color: hs.color, transparent: true, opacity: 0.8 }))
  );
  ring.rotation.x = Math.PI / 2;
  orbGroup.add(ring);

  const hitSphere = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(0.5, 10, 8)),
    rt.trackMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
  );
  hitSphere.userData = { kind: 'hotspot', hotspot: hs };
  clickables.push(hitSphere);
  orbGroup.add(hitSphere);

  parent.add(orbGroup);

  anchors.push({
    id: `hs:${hs.id}`,
    kind: 'hotspot',
    hotspot: hs,
    orb: orbGroup,
    baseY: hs.pos[1],
    worldPos: new THREE.Vector3(hs.pos[0], hs.pos[1] + 0.46, hs.pos[2]),
  });
}

// =============================================================================
// MAIN EXPORT: EXPANSIVE OPEN-PLAN GLASS-DOME SKYBAR (LAYER 5 ONLY · ZERO BUILDINGS!)
// =============================================================================

export function buildGrandSkybar3D(
  spec: InteriorSceneSpec,
  charTokens: RealScaleCharacterToken[],
  maxAnisotropy: number,
  isSoftwareGl: boolean
): RealScaleSceneRig {
  const rt = createTracker();
  const root = new THREE.Group();
  const clickableMeshes: THREE.Object3D[] = [];
  const buildingHighlightBoxes = new Map<string, THREE.LineSegments>();
  const projectedAnchors: ProjectedAnchor[] = [];
  const characterRigs: CharacterRig[] = [];
  const animatedProps: AnimatedProp[] = [];
  const castShadow = !isSoftwareGl;
  const contactShadowTex = rt.trackTex(createSoftContactShadowTexture());

  const deckW = spec.width; // 28m expansive open skybar hall
  const deckD = spec.depth; // 22m expansive open skybar hall
  const halfW = deckW * 0.5;
  const halfD = deckD * 0.5;

  // 1) Panoramic Starlit Imperial Night Sky Dome
  const skyDome = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(165, 28, 18)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        map: rt.trackTex(createStarlightSkyDomeTexture()),
        side: THREE.BackSide,
        depthWrite: false,
      })
    )
  );
  root.add(skyDome);

  // Distant Imperial Upper-City Skyline Spires below & encircling the elevated rooftop skybar
  const spireCount = 36;
  const spireGeo = rt.trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const spireMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#111936',
      roughness: 0.62,
      metalness: 0.42,
    })
  );
  const spires = new THREE.InstancedMesh(spireGeo, spireMat, spireCount);
  const beaconGeo = rt.trackGeo(new THREE.BoxGeometry(1, 0.25, 1));
  const beaconMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#c4b5fd',
      emissive: '#818cf8',
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );
  const beacons = new THREE.InstancedMesh(beaconGeo, beaconMat, spireCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < spireCount; i++) {
    const a = (i / spireCount) * Math.PI * 2;
    const rad = 34 + (i % 5) * 10;
    const sw = 3.2 + (i % 4) * 1.4;
    const sh = 24 + ((i * 11) % 34);
    const baseY = -28;
    const topY = baseY + sh;
    dummy.position.set(Math.cos(a) * rad, baseY + sh * 0.5, Math.sin(a) * rad);
    dummy.scale.set(sw, sh, sw);
    dummy.rotation.y = (i % 6) * 0.25;
    dummy.updateMatrix();
    spires.setMatrixAt(i, dummy.matrix);

    dummy.position.set(Math.cos(a) * rad, topY + 0.14, Math.sin(a) * rad);
    dummy.scale.set(sw * 0.88, 1, sw * 0.88);
    dummy.updateMatrix();
    beacons.setMatrixAt(i, dummy.matrix);
  }
  spires.instanceMatrix.needsUpdate = true;
  beacons.instanceMatrix.needsUpdate = true;
  spires.computeBoundingSphere();
  beacons.computeBoundingSphere();
  root.add(spires, beacons);

  // Orbiting Imperial Hovercars cruising outside the panoramic glass dome!
  const carBodyMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.28, metalness: 0.72 })
  );
  const tailLightMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f472b6',
      emissive: '#f472b6',
      emissiveIntensity: 1.0,
      roughness: 0.2,
    })
  );
  const headLightMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#38bdf8',
      emissiveIntensity: 1.0,
      roughness: 0.2,
    })
  );
  for (let i = 0; i < 4; i++) {
    const hoverCar = new THREE.Group();
    box(hoverCar, rt, 2.2, 0.45, 0.9, carBodyMat, 0, 0, 0, false);
    box(hoverCar, rt, 0.2, 0.16, 0.76, headLightMat, 1.08, 0, 0, false);
    box(hoverCar, rt, 0.2, 0.16, 0.76, tailLightMat, -1.08, 0, 0, false);
    root.add(hoverCar);
    animatedProps.push({
      kind: 'orbitCar',
      mesh: hoverCar,
      radius: 25 + i * 5.2,
      height: 1.8 + i * 2.2,
      speed: (i % 2 === 0 ? 1 : -1) * (0.22 + i * 0.05),
      angle: i * 1.55,
    });
  }

  // 2) Sweeping Open-Plan Skybar Rooftop Deck (Single Unified Floor — ZERO buildings!)
  const floorPbr = createSkybarTerrazzoTextures(maxAnisotropy);
  rt.trackTex(floorPbr.map);
  rt.trackTex(floorPbr.bumpMap);
  rt.trackTex(floorPbr.roughnessMap);

  const floorMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(deckW, deckD)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        map: floorPbr.map,
        bumpMap: floorPbr.bumpMap,
        bumpScale: 0.018,
        roughnessMap: floorPbr.roughnessMap,
        roughness: 0.88,
        metalness: 0.05,
        envMapIntensity: 0.24,
      })
    )
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Structural skyscraper crown pedestal beneath the skybar deck
  const brassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.26, metalness: 0.86 })
  );
  const darkSteelMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#151c30', roughness: 0.48, metalness: 0.7 })
  );
  const amethystGlowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#c084fc',
      emissive: '#a855f7',
      emissiveIntensity: 0.78,
      roughness: 0.22,
    })
  );
  const goldGlowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fde68a',
      emissive: '#fbbf24',
      emissiveIntensity: 0.82,
      roughness: 0.22,
    })
  );
  const domeGlassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#818cf8',
      emissive: '#1e1b4b',
      emissiveIntensity: 0.08,
      roughness: 0.16,
      metalness: 0.22,
      envMapIntensity: 0.42,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const railGlassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#a5b4fc',
      emissive: '#312e81',
      emissiveIntensity: 0.10,
      roughness: 0.16,
      metalness: 0.22,
      envMapIntensity: 0.45,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    })
  );

  box(root, rt, deckW + 0.9, 1.4, deckD + 0.9, darkSteelMat, 0, -0.72, 0, false);
  box(root, rt, deckW + 1.0, 0.14, deckD + 1.0, brassMat, 0, -0.05, 0, false);

  // Decorative antique-gold compass starlight ring inlaid cleanly into center floor (offset +0.012 to prevent Z-fight)
  const floorInlay = new THREE.Mesh(
    rt.trackGeo(new THREE.RingGeometry(4.35, 4.52, 48)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#9a7b2c',
        roughness: 0.46,
        metalness: 0.72,
        envMapIntensity: 0.45,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    )
  );
  floorInlay.rotation.x = -Math.PI / 2;
  floorInlay.position.y = 0.012;
  root.add(floorInlay);

  // 3) SOARING PANORAMIC GLASS-DOME ARCHES ("MÁI KÍNH KHỔNG LỒ") & PERIMETER GLASS BALUSTRADE
  // 8 sweeping curved gold-steel structural arches rising from the perimeter to an open central oculus ring!
  const archAnchors: [number, number][] = [
    [-halfW + 0.3, -halfD + 0.3],
    [0, -halfD + 0.3],
    [halfW - 0.3, -halfD + 0.3],
    [halfW - 0.3, 0],
    [halfW - 0.3, halfD - 0.3],
    [0, halfD - 0.3],
    [-halfW + 0.3, halfD - 0.3],
    [-halfW + 0.3, 0],
  ];
  const oculusRadius = 2.6;
  const domePeakY = 10.6;
  for (const [ax, az] of archAnchors) {
    const angle = Math.atan2(az, ax);
    const ox = Math.cos(angle) * oculusRadius;
    const oz = Math.sin(angle) * oculusRadius;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ax, 0, az),
      new THREE.Vector3(ax * 0.96, 4.8, az * 0.96),
      new THREE.Vector3(ax * 0.62, 8.9, az * 0.62),
      new THREE.Vector3(ox, domePeakY, oz),
    ]);
    const rib = new THREE.Mesh(rt.trackGeo(new THREE.TubeGeometry(curve, 24, 0.14, 8, false)), brassMat);
    rib.castShadow = false;
    root.add(rib);

    // Base brass anchor plinth at each arch foot
    cyl(root, rt, 0.36, 0.44, 0.48, 8, darkSteelMat, ax, 0.24, az, castShadow);
    cyl(root, rt, 0.38, 0.38, 0.08, 8, amethystGlowMat, ax, 0.50, az, false);
  }

  // Crown Oculus Ring + Subtle Tinted Upper Glass Canopy Ring (completely unobstructed camera view!)
  const oculusRing = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(oculusRadius, 0.16, 10, 40)), brassMat);
  oculusRing.rotation.x = Math.PI / 2;
  oculusRing.position.y = domePeakY;
  root.add(oculusRing);

  const midRing = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(8.8, 0.09, 8, 48)), brassMat);
  midRing.rotation.x = Math.PI / 2;
  midRing.scale.set(1.18, 0.94, 1);
  midRing.position.y = 8.3;
  root.add(midRing);

  const glassCanopy = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(14.6, 28, 12, 0, Math.PI * 2, 0.18, 0.58)),
    domeGlassMat
  );
  glassCanopy.scale.set(1.14, 0.74, 0.92);
  glassCanopy.position.y = 0.6;
  glassCanopy.renderOrder = 2;
  root.add(glassCanopy);

  // Perimeter Panoramic Glass Balustrade Railings (1.15m high all around, zero solid walls!)
  const railH = 1.15;
  for (const sz of [-1, 1]) {
    box(root, rt, deckW - 0.6, railH, 0.06, railGlassMat, 0, railH * 0.5, sz * (halfD - 0.12), false);
    box(root, rt, deckW - 0.4, 0.07, 0.12, brassMat, 0, railH, sz * (halfD - 0.12), false);
    box(root, rt, deckW - 0.4, 0.06, 0.14, darkSteelMat, 0, 0.04, sz * (halfD - 0.12), false);
  }
  for (const sx of [-1, 1]) {
    box(root, rt, 0.06, railH, deckD - 0.6, railGlassMat, sx * (halfW - 0.12), railH * 0.5, 0, false);
    box(root, rt, 0.12, 0.07, deckD - 0.4, brassMat, sx * (halfW - 0.12), railH, 0, false);
    box(root, rt, 0.14, 0.06, deckD - 0.4, darkSteelMat, sx * (halfW - 0.12), 0.04, 0, false);
  }

  // ===========================================================================
  // 4) ZONE 1 (CENTER): GRAND CIRCULAR ONYX COCKTAIL SKYBAR & ASTROLABE CHANDELIER
  // ===========================================================================
  const onyxTex = rt.trackTex(createSkybarOnyxTexture(maxAnisotropy));
  const onyxMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: onyxTex,
      roughness: 0.24,
      metalness: 0.34,
    })
  );
  const barGroup = new THREE.Group();
  // Circular open counter (hollow ring constructed from segmented curved plinths)
  const barSegs = 12;
  const barR = 3.1;
  for (let i = 0; i < barSegs; i++) {
    // Leave 1 neat bartender walkway opening on the north side (i === 9)
    if (i === 9) continue;
    const a = (i / barSegs) * Math.PI * 2;
    const seg = new THREE.Group();
    seg.position.set(Math.cos(a) * barR, 0, Math.sin(a) * barR);
    seg.rotation.y = -a;
    box(seg, rt, 0.72, 1.06, 1.56, onyxMat, 0, 0.53, 0, castShadow);
    box(seg, rt, 0.92, 0.08, 1.62, brassMat, 0.05, 1.09, 0, castShadow);
    box(seg, rt, 0.06, 0.06, 1.52, amethystGlowMat, 0.38, 0.98, 0, false);
    barGroup.add(seg);
  }

  // Central Tiered Illuminated Crystal Liquor Tower
  cyl(barGroup, rt, 1.05, 1.25, 0.95, 16, onyxMat, 0, 0.475, 0, castShadow);
  cyl(barGroup, rt, 0.82, 0.96, 0.72, 16, darkSteelMat, 0, 1.31, 0, castShadow);
  cyl(barGroup, rt, 0.56, 0.68, 0.62, 16, darkSteelMat, 0, 1.98, 0, castShadow);
  cyl(barGroup, rt, 0.14, 0.22, 0.92, 12, goldGlowMat, 0, 2.75, 0, false);

  // 30 Glowing Craft Cocktail Bottles via InstancedMesh (1 draw call!)
  const bottleGeo = rt.trackGeo(new THREE.CylinderGeometry(0.04, 0.055, 0.28, 8));
  const bottleMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.18,
      metalness: 0.25,
    })
  );
  const bottleColors = ['#38bdf8', '#c084fc', '#f472b6', '#fbbf24', '#34d399', '#fb7185'];
  const bottles = new THREE.InstancedMesh(bottleGeo, bottleMat, 30);
  const colorScratch = new THREE.Color();
  for (let i = 0; i < 30; i++) {
    const tier = i < 18 ? 0 : 1;
    const countInTier = tier === 0 ? 18 : 12;
    const idx = tier === 0 ? i : i - 18;
    const a = (idx / countInTier) * Math.PI * 2;
    const r = tier === 0 ? 0.88 : 0.62;
    const y = tier === 0 ? 1.82 : 2.44;
    dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    dummy.scale.set(1, 0.88 + (i % 3) * 0.14, 1);
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    bottles.setMatrixAt(i, dummy.matrix);
    colorScratch.set(bottleColors[i % bottleColors.length]);
    bottles.setColorAt(i, colorScratch);
  }
  bottles.instanceMatrix.needsUpdate = true;
  if (bottles.instanceColor) bottles.instanceColor.needsUpdate = true;
  bottles.computeBoundingSphere();
  barGroup.add(bottles);

  // 10 Brass & Velvet Bar Stools encircling the Circular Bar
  const stoolVelvetMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#4c1d95', roughness: 0.72 })
  );
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.18;
    if (Math.abs(a - Math.PI * 1.5) < 0.35) continue;
    const sx = Math.cos(a) * 4.08;
    const sz = Math.sin(a) * 4.08;
    cyl(barGroup, rt, 0.24, 0.26, 0.10, 12, stoolVelvetMat, sx, 0.74, sz, castShadow);
    cyl(barGroup, rt, 0.04, 0.04, 0.70, 8, brassMat, sx, 0.35, sz, castShadow);
    cyl(barGroup, rt, 0.22, 0.26, 0.05, 12, brassMat, sx, 0.03, sz, false);
  }
  root.add(barGroup);

  // Suspended Rotating Starlight Astrolabe Chandelier directly above the Bar
  const chandelier = new THREE.Group();
  chandelier.position.set(0, 6.4, 0);
  const cRing1 = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(2.4, 0.055, 10, 44)), brassMat);
  cRing1.rotation.x = Math.PI / 2;
  chandelier.add(cRing1);
  const cRing2 = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(1.65, 0.045, 10, 36)), goldGlowMat);
  cRing2.rotation.x = Math.PI / 2 - 0.32;
  chandelier.add(cRing2);
  const centerPrism = new THREE.Mesh(rt.trackGeo(new THREE.OctahedronGeometry(0.52, 0)), amethystGlowMat);
  centerPrism.scale.set(0.9, 1.5, 0.9);
  chandelier.add(centerPrism);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const drop = new THREE.Mesh(rt.trackGeo(new THREE.OctahedronGeometry(0.14, 0)), goldGlowMat);
    drop.position.set(Math.cos(a) * 2.4, -0.42, Math.sin(a) * 2.4);
    chandelier.add(drop);
  }
  root.add(chandelier);
  animatedProps.push({ kind: 'spin', mesh: chandelier, speed: 0.28, angle: 0 });

  // ===========================================================================
  // 5) ZONE 2 (NORTH-WEST): ACOUSTIC GRAND PIANO STAGE
  // ===========================================================================
  const stageX = -8.4;
  const stageZ = -4.6;
  const walnutMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#241610',
      roughness: 0.64,
      metalness: 0.06,
      envMapIntensity: 0.35,
    })
  );
  cyl(root, rt, 3.6, 3.75, 0.24, 24, walnutMat, stageX, 0.12, stageZ, castShadow);
  cyl(root, rt, 3.66, 3.66, 0.05, 24, brassMat, stageX, 0.24, stageZ, false);

  const piano = buildCompositeGrandPiano(rt, castShadow);
  piano.position.set(stageX, 0.24, stageZ);
  piano.rotation.y = 0.65;
  root.add(piano);

  // Floating subtle acoustic harmonic ring above stage
  const soundRing = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(1.35, 0.025, 8, 36)), amethystGlowMat);
  soundRing.rotation.x = Math.PI / 2;
  soundRing.position.set(stageX, 3.1, stageZ);
  root.add(soundRing);
  animatedProps.push({ kind: 'bob', mesh: soundRing, speed: 1.0, angle: 0.5, baseY: 3.1 });

  // ===========================================================================
  // 6) ZONE 3 (NORTH-EAST): ELEVATED QUIET NIGHT-TEA DECK ("GÓC TRÀ ĐÊM")
  // ===========================================================================
  const teaX = 8.4;
  const teaZ = -4.6;
  box(root, rt, 7.6, 0.22, 6.2, walnutMat, teaX, 0.11, teaZ, castShadow);
  box(root, rt, 7.72, 0.05, 6.32, brassMat, teaX, 0.21, teaZ, false);

  // Decorative open-slat gold-wood privacy screen (no walls, just elegant open lounge divider)
  for (let i = 0; i < 9; i++) {
    box(root, rt, 0.08, 2.35, 0.08, brassMat, teaX - 3.6, 1.38, teaZ - 2.4 + i * 0.6, castShadow);
  }
  box(root, rt, 0.12, 0.08, 5.2, brassMat, teaX - 3.6, 2.55, teaZ, false);

  // 2 Low Carved Night-Tea Tables with Ceramic Teapots, Cushions & Warm Lanterns
  const ceramicMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.24, metalness: 0.12 })
  );
  const cushionMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#701a75', roughness: 0.82 })
  );
  for (const offsetX of [-1.7, 1.8]) {
    const tx = teaX + offsetX;
    box(root, rt, 1.9, 0.36, 1.15, walnutMat, tx, 0.4, teaZ + 0.2, castShadow);
    // Ceramic teapot + 2 cups + amber lantern
    const pot = new THREE.Mesh(rt.trackGeo(new THREE.SphereGeometry(0.14, 12, 10)), ceramicMat);
    pot.scale.set(1.1, 0.82, 1.1);
    pot.position.set(tx - 0.15, 0.69, teaZ + 0.2);
    root.add(pot);
    cyl(root, rt, 0.05, 0.04, 0.08, 8, ceramicMat, tx + 0.26, 0.62, teaZ + 0.38, false);
    cyl(root, rt, 0.05, 0.04, 0.08, 8, ceramicMat, tx + 0.26, 0.62, teaZ + 0.02, false);
    cyl(root, rt, 0.09, 0.11, 0.26, 10, goldGlowMat, tx - 0.68, 0.71, teaZ - 0.12, false);
    // Floor cushions flanking each tea table
    for (const cz of [-0.95, 1.15]) {
      cyl(root, rt, 0.36, 0.40, 0.14, 14, cushionMat, tx - 0.45, 0.29, teaZ + 0.2 + cz, castShadow);
      cyl(root, rt, 0.36, 0.40, 0.14, 14, cushionMat, tx + 0.45, 0.29, teaZ + 0.2 + cz, castShadow);
    }
  }

  // ===========================================================================
  // 7) ZONE 4 (SOUTH-WEST & SOUTH-EAST): STARLIGHT VELVET LOUNGE CLUSTERS
  // ===========================================================================
  const loungeConfigs: [number, number, number, string, string][] = [
    [-8.4, 4.8, 0.24, '#c084fc', '#312e81'],
    [8.4, 4.8, -0.24, '#38bdf8', '#4c1d95'],
  ];
  for (const [lx, lz, rot, acc, col] of loungeConfigs) {
    const lounge = buildCompositeVelvetLoungeCluster(rt, acc, col, castShadow);
    lounge.position.set(lx, 0, lz);
    lounge.rotation.y = rot;
    root.add(lounge);
  }

  // Lush Bioluminescent Planters framing the open deck corners (grounded with radial contact shadows)
  const planterCoords: [number, number][] = [
    [-12.2, -9.0],
    [12.2, -9.0],
    [-12.2, 9.0],
    [12.2, 9.0],
    [-12.4, 0],
    [12.4, 0],
  ];
  for (const [px, pz] of planterCoords) {
    const p = buildCompositePlanter(rt, castShadow);
    p.position.set(px, 0, pz);
    root.add(p);

    const pShadow = new THREE.Mesh(
      rt.trackGeo(new THREE.PlaneGeometry(1.7, 1.7)),
      rt.trackMat(
        new THREE.MeshBasicMaterial({
          map: contactShadowTex,
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
        })
      )
    );
    pShadow.rotation.x = -Math.PI / 2;
    pShadow.position.set(px, 0.014, pz);
    root.add(pShadow);
  }

  // ===========================================================================
  // 8) ZONE 5 (SOUTH HORIZON OVERLOOK): GLASS VIEWING DECK & BRASS TELESCOPE
  // ===========================================================================
  const telescope = buildCompositeTelescope(rt, castShadow);
  telescope.position.set(0, 0, halfD - 2.1);
  root.add(telescope);

  // 2 High-top Brass Cocktail Tables flanking the stargazing overlook
  for (const hx of [-2.8, 2.8]) {
    const hz = halfD - 2.3;
    cyl(root, rt, 0.56, 0.56, 0.06, 16, brassMat, hx, 1.08, hz, castShadow);
    cyl(root, rt, 0.05, 0.06, 1.06, 10, darkSteelMat, hx, 0.53, hz, castShadow);
    cyl(root, rt, 0.28, 0.32, 0.05, 14, brassMat, hx, 0.03, hz, false);
    cyl(root, rt, 0.07, 0.08, 0.18, 10, goldGlowMat, hx, 1.2, hz, false);
  }

  // 3 Local Non-Shadowed Atmosphere Pool Lights (intimate nocturnal warm bar + violet stage + warm tea pools)
  const barLight = new THREE.PointLight('#fbbf24', 1.35, 15, 2.0);
  barLight.position.set(0, 4.2, 0);
  root.add(barLight);

  const stageLight = new THREE.PointLight('#c084fc', 1.15, 14, 2.0);
  stageLight.position.set(stageX, 4.4, stageZ);
  root.add(stageLight);

  const teaLight = new THREE.PointLight('#fde68a', 1.15, 14, 2.0);
  teaLight.position.set(teaX, 3.8, teaZ);
  root.add(teaLight);

  // 9) Interactive Hotspots & Walkable 1:1m Characters
  for (const hs of spec.hotspots) {
    buildSkybarHotspotOrb(root, rt, hs, clickableMeshes, projectedAnchors);
  }
  for (const tok of charTokens) {
    characterRigs.push(
      buildSkybarCharacterRig(root, rt, tok, contactShadowTex, clickableMeshes, projectedAnchors, castShadow)
    );
  }

  // Move reticle & line
  const moveReticle = new THREE.Mesh(
    rt.trackGeo(new THREE.RingGeometry(0.28, 0.42, 24)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#c084fc',
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
      })
    )
  );
  moveReticle.rotation.x = -Math.PI / 2;
  moveReticle.position.y = 0.04;
  moveReticle.visible = false;
  root.add(moveReticle);

  const lineGeo = rt.trackGeo(new THREE.BufferGeometry());
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.06, 0, 0, 0.06, 0], 3));
  const moveLine = new THREE.Line(
    lineGeo,
    rt.trackMat(new THREE.LineBasicMaterial({ color: '#c084fc', transparent: true, opacity: 0.72 }))
  );
  moveLine.visible = false;
  root.add(moveLine);

  return {
    root,
    floorMesh,
    clickableMeshes,
    buildingHighlightBoxes,
    projectedAnchors,
    characterRigs,
    animatedProps,
    moveReticle,
    moveLine,
    sceneTheme: 'imperial-metro',
    boundsHalfW: halfW - 1.4,
    boundsHalfD: halfD - 1.4,
    defaultCamPos: [15.5, 13.8, 19.5],
    defaultCamTarget: [0, 1.4, 0],
    topDownCamPos: [0, 29, 0.1],
    streetCamPos: [-5.5, 2.5, 9.2],
    streetCamTarget: [0, 1.6, -1.5],
    minDistance: 4.5,
    maxDistance: 44,
    dispose: () => rt.disposeAll(),
  };
}
