import * as THREE from 'three';
import type {
  InteriorSceneSpec,
  RealScaleCharacterToken,
  RoomHotspotDef,
} from '../utils/map3dRealScaleLogic';
import {
  BIOSPHERE_PARK_CONFIG,
  BIOSPHERE_PARK_HOTSPOTS,
} from '../utils/biosphereParkLogic';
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
// LIGHTING CONFIG (MAGICAL NOCTURNAL BIOSPHERE · ANTI-GLARE · RESTRAINED BLOOM)
// =============================================================================

export function getGrandBiosphereParkLightingConfig(): ThemeLightingConfig {
  return {
    bgHex: '#050b16',
    fogHex: '#071322',
    fogDensity: 0.0048,
    hemiSky: '#86efac',
    hemiGround: '#0a141e',
    hemiIntensity: 0.62,
    sunColor: '#fef3c7',
    sunIntensity: 1.24,
    sunPos: [24, 38, 20],
    bloomStrength: 0.15,
    bloomThreshold: 0.92,
    envIntensity: 0.44,
  };
}

// =============================================================================
// PROCEDURAL PBR CANVAS TEXTURES (100% CODE-GENERATED · ZERO EXTERNAL URLS)
// =============================================================================

function createBiosphereSkyDomeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#020612');
  grad.addColorStop(0.42, '#061528');
  grad.addColorStop(0.74, '#0c273a');
  grad.addColorStop(0.92, '#133245');
  grad.addColorStop(1, '#050b16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle emerald-cyan biosphere aurora band near horizon
  const aurora = ctx.createRadialGradient(512, 355, 40, 512, 355, 430);
  aurora.addColorStop(0, 'rgba(52, 211, 153, 0.20)');
  aurora.addColorStop(0.55, 'rgba(56, 189, 248, 0.11)');
  aurora.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aurora;
  ctx.fillRect(0, 100, 1024, 412);

  // Crisp stars
  for (let i = 0; i < 260; i++) {
    const sx = (i * 97 + 41) % 1024;
    const sy = (i * 53 + 17) % 275;
    const r = i % 13 === 0 ? 1.8 : i % 4 === 0 ? 1.15 : 0.75;
    ctx.fillStyle = i % 9 === 0 ? '#a7f3d0' : i % 6 === 0 ? '#fde68a' : '#f8fafc';
    ctx.globalAlpha = 0.35 + ((i * 29) % 62) / 100;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createParkStoneFloorTextures(
  isUpperRing: boolean,
  maxAnisotropy: number
): {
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

  // Dark mossy stone joints (zero glare!)
  ctx.fillStyle = isUpperRing ? '#0e171f' : '#0a1419';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#3c3c3c';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#efefef';
  rCtx.fillRect(0, 0, size, size);

  const step = 64;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const h = (x * 19 + y * 37) % 13;
      if (isUpperRing) {
        // Warm dark botanical travertine slabs with subtle gold-moss accents
        const v = 24 + (h % 8);
        ctx.fillStyle = `rgb(${v + 4}, ${v + 8}, ${v + 12})`;
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
        if ((x / step + y / step) % 3 === 0) {
          ctx.strokeStyle = 'rgba(212, 175, 55, 0.14)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 5, y + 5, step - 10, step - 10);
        }
      } else {
        // Deep slate & mossy garden stone paving
        const v = 18 + (h % 7);
        ctx.fillStyle = `rgb(${v}, ${v + 10}, ${v + 11})`;
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
        if (h % 4 === 0) {
          ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
          ctx.fillRect(x + 1, y + 1, step - 2, 3);
        }
      }

      bCtx.fillStyle = '#c4c4c4';
      bCtx.fillRect(x + 2, y + 2, step - 4, step - 4);

      // High satin-matte roughness (0.78..0.90) -> prevents harsh white environment glare!
      const rv = 200 + (h % 26);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }

  const rep = isUpperRing ? 7 : 9;
  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(rep, rep);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(rep, rep);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(rep, rep);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, bumpMap, roughnessMap };
}

function createStarlightWaterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 24, cx, cy, 256);
  grad.addColorStop(0, '#0e4f68');
  grad.addColorStop(0.45, '#0a334e');
  grad.addColorStop(0.85, '#071f36');
  grad.addColorStop(1, '#041322');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Concentric soft bioluminescent water ripples
  for (let r = 42; r <= 238; r += 26) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Reflected starlight & bioluminescent sparkles inside the lake
  for (let i = 0; i < 140; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const rad = 28 + ((i * 37) % 210);
    const sx = cx + Math.cos(a) * rad;
    const sy = cy + Math.sin(a) * rad;
    ctx.fillStyle = i % 3 === 0 ? '#67e8f9' : i % 5 === 0 ? '#6ee7b7' : '#f9a8d4';
    ctx.globalAlpha = 0.24 + ((i * 19) % 45) / 100;
    ctx.beginPath();
    ctx.arc(sx, sy, i % 7 === 0 ? 2.4 : 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createParkSignTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#07141f';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, 502, 118);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 31px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title.toUpperCase(), 256, 46);

  ctx.fillStyle = accentHex;
  ctx.font = '600 19px monospace';
  ctx.fillText(subtitle, 256, 88);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

// =============================================================================
// COMPOSITE 3-12 PART BOTANICAL & ARCHITECTURAL HERO MODELS
// =============================================================================

/**
 * Monumental Ancient Earth Sakura Tree rising from the center of Level 1 (Y = 0)
 * straight up through the HOLLOW center of Level 2 up to Y = 13m!
 */
function buildGrandCenterSakuraTree(
  rt: ResourceTracker,
  contactShadowTex: THREE.CanvasTexture,
  castShadow: boolean
): THREE.Group {
  const tree = new THREE.Group();

  const barkMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#3b241d', roughness: 0.88, metalness: 0.04 })
  );
  const blossomMain = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f9a8d4',
      emissive: '#be185d',
      emissiveIntensity: 0.16,
      roughness: 0.72,
      metalness: 0.02,
    })
  );
  const blossomLight = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fce7f3',
      emissive: '#f472b6',
      emissiveIntensity: 0.22,
      roughness: 0.68,
      metalness: 0.02,
    })
  );
  const blossomDeep = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ec4899',
      emissive: '#9d174d',
      emissiveIntensity: 0.14,
      roughness: 0.78,
      metalness: 0.02,
    })
  );

  // Soft grounded contact shadow beneath flaring roots
  const cShadow = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(6.2, 6.2)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    )
  );
  cShadow.rotation.x = -Math.PI / 2;
  cShadow.position.y = 0.04;
  tree.add(cShadow);

  // Sculpted organic twisting main trunk via TubeGeometry
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.28, 2.8, -0.15),
    new THREE.Vector3(-0.22, 5.8, 0.2),
    new THREE.Vector3(0.15, 8.6, -0.12),
    new THREE.Vector3(0, 10.6, 0),
  ]);
  const trunkMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.TubeGeometry(trunkCurve, 22, 0.72, 10, false)),
    barkMat
  );
  trunkMesh.castShadow = castShadow;
  trunkMesh.receiveShadow = true;
  tree.add(trunkMesh);

  // 5 Flaring ancient buttress roots gripping the island mound
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.2;
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.45, 1.9, Math.sin(a) * 0.45),
      new THREE.Vector3(Math.cos(a) * 1.45, 0.75, Math.sin(a) * 1.45),
      new THREE.Vector3(Math.cos(a) * 2.45, 0.05, Math.sin(a) * 2.45),
    ]);
    const rMesh = new THREE.Mesh(
      rt.trackGeo(new THREE.TubeGeometry(rootCurve, 10, 0.28, 7, false)),
      barkMat
    );
    rMesh.castShadow = castShadow;
    tree.add(rMesh);
  }

  // 6 Sweeping upper boughs spreading dramatically at Level 2 eye-height (Y = 7.5..12.6m)
  const boughDefs: [number, number, number, number][] = [
    [0.2, 6.2, 4.4, 9.6],
    [1.3, 6.8, 4.8, 10.4],
    [2.35, 6.4, 4.5, 9.9],
    [3.4, 7.2, 4.7, 10.7],
    [4.45, 6.5, 4.3, 9.5],
    [5.5, 7.0, 4.9, 10.3],
  ];
  const crownMats = [blossomMain, blossomLight, blossomDeep];
  boughDefs.forEach(([ang, startY, reach, endY], idx) => {
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, startY, 0),
      new THREE.Vector3(Math.cos(ang) * reach * 0.55, (startY + endY) * 0.52, Math.sin(ang) * reach * 0.55),
      new THREE.Vector3(Math.cos(ang) * reach, endY, Math.sin(ang) * reach),
    ]);
    const bMesh = new THREE.Mesh(
      rt.trackGeo(new THREE.TubeGeometry(bCurve, 12, 0.24, 7, false)),
      barkMat
    );
    bMesh.castShadow = castShadow;
    tree.add(bMesh);

    // Multi-layered lush blossom cloud clusters at each bough tip
    const ex = Math.cos(ang) * reach;
    const ez = Math.sin(ang) * reach;
    const cloudA = new THREE.Mesh(
      rt.trackGeo(new THREE.DodecahedronGeometry(2.15 + (idx % 3) * 0.25, 1)),
      crownMats[idx % 3]
    );
    cloudA.position.set(ex, endY + 0.65, ez);
    cloudA.scale.set(1.25, 0.68, 1.15);
    cloudA.castShadow = castShadow;
    tree.add(cloudA);

    const cloudB = new THREE.Mesh(
      rt.trackGeo(new THREE.DodecahedronGeometry(1.55, 1)),
      crownMats[(idx + 1) % 3]
    );
    cloudB.position.set(ex * 0.72, endY + 1.35, ez * 0.72);
    cloudB.scale.set(1.15, 0.64, 1.15);
    tree.add(cloudB);
  });

  // Crowning central apex sakura canopy blooming high inside the hollow atrium
  const apexCrown = new THREE.Mesh(
    rt.trackGeo(new THREE.DodecahedronGeometry(3.15, 1)),
    blossomLight
  );
  apexCrown.position.set(0, 12.1, 0);
  apexCrown.scale.set(1.25, 0.62, 1.25);
  apexCrown.castShadow = castShadow;
  tree.add(apexCrown);

  return tree;
}

/**
 * Reusable Composite Park Tree (4-6 distinct parts: root flare, trunk, forked branches, layered foliage)
 */
function buildCompositeParkTree(
  rt: ResourceTracker,
  variant: 'sakura' | 'emerald' | 'gold-maple',
  scale: number,
  castShadow: boolean
): THREE.Group {
  const g = new THREE.Group();
  const barkMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#422a22', roughness: 0.88, metalness: 0.04 })
  );
  const foliageA = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: variant === 'sakura' ? '#f9a8d4' : variant === 'gold-maple' ? '#fbbf24' : '#10b981',
      emissive: variant === 'sakura' ? '#be185d' : variant === 'gold-maple' ? '#b45309' : '#065f46',
      emissiveIntensity: 0.14,
      roughness: 0.74,
    })
  );
  const foliageB = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: variant === 'sakura' ? '#fce7f3' : variant === 'gold-maple' ? '#fde68a' : '#34d399',
      emissive: variant === 'sakura' ? '#ec4899' : variant === 'gold-maple' ? '#d97706' : '#047857',
      emissiveIntensity: 0.16,
      roughness: 0.7,
    })
  );

  // Root collar + tapered trunk
  cyl(g, rt, 0.22 * scale, 0.38 * scale, 0.48 * scale, 7, barkMat, 0, 0.24 * scale, 0, false);
  cyl(g, rt, 0.16 * scale, 0.25 * scale, 2.35 * scale, 8, barkMat, 0, 1.45 * scale, 0, castShadow);

  // 2 Forked side branches
  for (const side of [-1, 1]) {
    const br = cyl(
      g,
      rt,
      0.08 * scale,
      0.13 * scale,
      1.35 * scale,
      6,
      barkMat,
      side * 0.42 * scale,
      2.55 * scale,
      side * 0.18 * scale,
      false
    );
    br.rotation.z = -side * 0.56;
    br.rotation.x = side * 0.22;
  }

  // 3 Layered multi-scale foliage clusters
  const c1 = new THREE.Mesh(rt.trackGeo(new THREE.DodecahedronGeometry(1.45 * scale, 1)), foliageA);
  c1.position.set(0, 3.45 * scale, 0);
  c1.scale.set(1.22, 0.72, 1.15);
  c1.castShadow = castShadow;
  g.add(c1);

  const c2 = new THREE.Mesh(rt.trackGeo(new THREE.DodecahedronGeometry(1.05 * scale, 1)), foliageB);
  c2.position.set(0.85 * scale, 3.15 * scale, 0.35 * scale);
  c2.scale.set(1.1, 0.68, 1.1);
  g.add(c2);

  const c3 = new THREE.Mesh(rt.trackGeo(new THREE.DodecahedronGeometry(0.98 * scale, 1)), foliageB);
  c3.position.set(-0.78 * scale, 3.25 * scale, -0.35 * scale);
  c3.scale.set(1.12, 0.68, 1.08);
  g.add(c3);

  return g;
}

/**
 * Composite Arched Wooden & Glass Footbridge spanning across the Starlight Lake
 */
function buildArchedLakeBridge(
  rt: ResourceTracker,
  angleRad: number,
  innerR: number,
  outerR: number,
  woodMat: THREE.Material,
  goldMat: THREE.Material,
  glassMat: THREE.Material,
  glowMat: THREE.Material,
  castShadow: boolean
): THREE.Group {
  const bridge = new THREE.Group();
  bridge.rotation.y = angleRad;

  const span = outerR - innerR;
  const steps = 14;
  const deckW = 2.45;
  const archRise = 1.25;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const z = innerR + t * span;
    const y = Math.sin(t * Math.PI) * archRise + 0.16;
    const slope = Math.cos(t * Math.PI) * (archRise * Math.PI) / span;

    const plank = box(bridge, rt, deckW, 0.14, span / steps + 0.08, woodMat, 0, y, z, castShadow);
    plank.rotation.x = -Math.atan(slope);

    if (i % 2 === 0) {
      for (const sx of [-deckW * 0.48, deckW * 0.48]) {
        cyl(bridge, rt, 0.045, 0.055, 0.95, 6, goldMat, sx, y + 0.48, z, false);
        if (i === 0 || i === steps || i === Math.floor(steps / 2)) {
          cyl(bridge, rt, 0.09, 0.09, 0.22, 8, glowMat, sx, y + 1.05, z, false);
        }
      }
    }
  }

  // Sweeping curved handrails + translucent bridge side glass on both flanks
  for (const sx of [-deckW * 0.48, deckW * 0.48]) {
    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const z = innerR + t * span;
      const y = Math.sin(t * Math.PI) * archRise + 1.08;
      railPts.push(new THREE.Vector3(sx, y, z));
    }
    const railCurve = new THREE.CatmullRomCurve3(railPts);
    const rail = new THREE.Mesh(rt.trackGeo(new THREE.TubeGeometry(railCurve, 20, 0.045, 6, false)), goldMat);
    bridge.add(rail);

    const glassBand = new THREE.Mesh(
      rt.trackGeo(new THREE.TubeGeometry(railCurve, 18, 0.22, 4, false)),
      glassMat
    );
    glassBand.position.y = -0.36;
    glassBand.scale.set(0.15, 1.55, 1);
    bridge.add(glassBand);
  }

  return bridge;
}

/**
 * Sweeping Curved Grand Staircase ascending along the outer curved arc from Level 1 (Y=0) to Level 2 (Y=7.0m)
 */
function buildCurvedGrandStaircase(
  rt: ResourceTracker,
  startAngle: number,
  sweepAngle: number,
  radius: number,
  totalHeight: number,
  stepMat: THREE.Material,
  goldMat: THREE.Material,
  glassMat: THREE.Material,
  glowMat: THREE.Material,
  castShadow: boolean
): THREE.Group {
  const stair = new THREE.Group();
  const count = 26;
  const stairW = 2.6;

  const innerRailPts: THREE.Vector3[] = [];
  const outerRailPts: THREE.Vector3[] = [];

  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const ang = startAngle + t * sweepAngle;
    const y = t * totalHeight;
    const cx = Math.cos(ang) * radius;
    const cz = Math.sin(ang) * radius;

    const tread = box(stair, rt, stairW, 0.16, 0.72, stepMat, cx, y, cz, castShadow);
    tread.rotation.y = -ang;

    if (i % 3 === 0) {
      const strip = box(stair, rt, stairW - 0.18, 0.04, 0.08, glowMat, cx, y + 0.09, cz, false);
      strip.rotation.y = -ang;
    }

    if (i % 2 === 0 || i === count - 1) {
      const rIn = radius - stairW * 0.48;
      const rOut = radius + stairW * 0.48;
      innerRailPts.push(new THREE.Vector3(Math.cos(ang) * rIn, y + 1.05, Math.sin(ang) * rIn));
      outerRailPts.push(new THREE.Vector3(Math.cos(ang) * rOut, y + 1.05, Math.sin(ang) * rOut));
    }
  }

  for (const pts of [innerRailPts, outerRailPts]) {
    const c = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(rt.trackGeo(new THREE.TubeGeometry(c, 28, 0.055, 6, false)), goldMat);
    stair.add(tube);
    const pane = new THREE.Mesh(rt.trackGeo(new THREE.TubeGeometry(c, 22, 0.24, 4, false)), glassMat);
    pane.position.y = -0.42;
    pane.scale.set(0.18, 1.5, 0.18);
    stair.add(pane);
  }

  return stair;
}

/**
 * Composite Character Rig (1:1m human scale) + Hotspot Orb helpers
 */
function buildParkCharacterRig(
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
    rt.trackGeo(new THREE.PlaneGeometry(0.92 * scale, 0.92 * scale)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0.54,
        depthWrite: false,
      })
    )
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);

  const baseRing = new THREE.Mesh(
    rt.trackGeo(new THREE.RingGeometry(0.36 * scale, 0.46 * scale, 24)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        color: token.color,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      })
    )
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.035;
  group.add(baseRing);

  const ud = { kind: 'character', characterId: token.character.id };

  for (const side of [-1, 1]) {
    const leg = cyl(
      group,
      rt,
      0.075 * scale,
      0.065 * scale,
      0.78 * scale,
      10,
      darkMat,
      side * 0.1 * scale,
      0.39 * scale,
      0,
      castShadow
    );
    leg.userData = ud;
    clickables.push(leg);
  }
  const torso = cyl(
    group,
    rt,
    0.19 * scale,
    0.16 * scale,
    0.58 * scale,
    12,
    bodyMat,
    0,
    1.07 * scale,
    0,
    castShadow
  );
  torso.userData = ud;
  clickables.push(torso);

  const head = new THREE.Mesh(rt.trackGeo(new THREE.SphereGeometry(0.145 * scale, 14, 12)), skinMat);
  head.position.set(0, 1.54 * scale, 0);
  head.castShadow = castShadow;
  head.userData = ud;
  clickables.push(head);
  group.add(head);

  const hitCyl = new THREE.Mesh(
    rt.trackGeo(new THREE.CylinderGeometry(0.38, 0.38, h + 0.18, 10)),
    rt.trackMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
  );
  hitCyl.position.y = (h + 0.18) * 0.5;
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

function buildParkHotspotOrb(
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
  const core = new THREE.Mesh(rt.trackGeo(new THREE.OctahedronGeometry(0.22, 0)), orbMat);
  core.userData = { kind: 'hotspot', hotspot: hs };
  clickables.push(core);
  orbGroup.add(core);

  const ring = new THREE.Mesh(
    rt.trackGeo(new THREE.TorusGeometry(0.34, 0.025, 8, 24)),
    rt.trackMat(new THREE.MeshBasicMaterial({ color: hs.color, transparent: true, opacity: 0.82 }))
  );
  ring.rotation.x = Math.PI / 2;
  orbGroup.add(ring);

  const hitSphere = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(0.62, 10, 8)),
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
    worldPos: new THREE.Vector3(hs.pos[0], hs.pos[1] + 0.55, hs.pos[2]),
  });
}

// =============================================================================
// MAIN GRAND BIOSPHERE PARK & 2-TIER HOLLOW HANGING GARDENS BUILDER (LAYER 5)
// =============================================================================

export function buildGrandBiospherePark3D(
  _roomSpec: InteriorSceneSpec,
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

  const {
    outerRadius,
    lakeRadius,
    islandRadius,
    tier2Y,
    tier2InnerRadius,
    tier2OuterRadius,
    domeRadius,
    domeHeight,
  } = BIOSPHERE_PARK_CONFIG;

  // 1) Nocturnal Starry Sky Dome + Distant Imperial Skyline Silhouette Below
  const skyDome = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(210, 28, 18)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        map: rt.trackTex(createBiosphereSkyDomeTexture()),
        side: THREE.BackSide,
        depthWrite: false,
      })
    )
  );
  root.add(skyDome);

  // Distant instanced Imperial city towers outside the Biosphere Dome
  const spireCount = 36;
  const spireGeo = rt.trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const spireMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#0c1528', roughness: 0.65, metalness: 0.45 })
  );
  const spireLightMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#67e8f9',
      emissive: '#38bdf8',
      emissiveIntensity: 0.85,
      roughness: 0.25,
    })
  );
  const spires = new THREE.InstancedMesh(spireGeo, spireMat, spireCount);
  const spireCaps = new THREE.InstancedMesh(
    rt.trackGeo(new THREE.BoxGeometry(1, 0.35, 1)),
    spireLightMat,
    spireCount
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < spireCount; i++) {
    const a = (i / spireCount) * Math.PI * 2;
    const rad = 54 + (i % 5) * 10;
    const sw = 4.0 + (i % 4) * 1.6;
    const sh = 30 + ((i * 11) % 38);
    dummy.position.set(Math.cos(a) * rad, -34 + sh * 0.5, Math.sin(a) * rad);
    dummy.scale.set(sw, sh, sw);
    dummy.rotation.set(0, (i % 5) * 0.25, 0);
    dummy.updateMatrix();
    spires.setMatrixAt(i, dummy.matrix);

    dummy.position.set(Math.cos(a) * rad, -34 + sh + 0.2, Math.sin(a) * rad);
    dummy.scale.set(sw * 0.82, 1, sw * 0.82);
    dummy.updateMatrix();
    spireCaps.setMatrixAt(i, dummy.matrix);
  }
  spires.instanceMatrix.needsUpdate = true;
  spireCaps.instanceMatrix.needsUpdate = true;
  spires.computeBoundingSphere();
  spireCaps.computeBoundingSphere();
  root.add(spires, spireCaps);

  // Shared High-Craft PBR Materials
  const titaniumMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#1b2638', roughness: 0.38, metalness: 0.72 })
  );
  const champagneGoldMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.28, metalness: 0.86 })
  );
  const warmWoodMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#5c3a26', roughness: 0.68, metalness: 0.08 })
  );
  const darkStoneMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#1e2a36', roughness: 0.82, metalness: 0.08 })
  );
  const lushLawnMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#144530', roughness: 0.92, metalness: 0.02 })
  );
  const emeraldGlowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#6ee7b7',
      emissive: '#10b981',
      emissiveIntensity: 0.9,
      roughness: 0.22,
    })
  );
  const cyanGlowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#7dd3fc',
      emissive: '#06b6d4',
      emissiveIntensity: 0.92,
      roughness: 0.2,
    })
  );
  const warmLampMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 0.95,
      roughness: 0.22,
    })
  );
  const safetyGlassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: '#0284c7',
      emissiveIntensity: 0.14,
      roughness: 0.14,
      metalness: 0.22,
      envMapIntensity: 0.45,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const waterfallMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: '#38bdf8',
      emissiveIntensity: 0.52,
      roughness: 0.15,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  // =========================================================================
  // 2) TẦNG 1 (GROUND SANCTUARY, Y = 0, R = 28m) — HỒ ÁNH SAO & VƯỜN CỔ
  // =========================================================================
  const floor1Pbr = createParkStoneFloorTextures(false, maxAnisotropy);
  rt.trackTex(floor1Pbr.map);
  rt.trackTex(floor1Pbr.bumpMap);
  rt.trackTex(floor1Pbr.roughnessMap);

  const floorMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.CircleGeometry(outerRadius, 64)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        map: floor1Pbr.map,
        bumpMap: floor1Pbr.bumpMap,
        bumpScale: 0.025,
        roughnessMap: floor1Pbr.roughnessMap,
        roughness: 0.88,
        metalness: 0.05,
        envMapIntensity: 0.25,
      })
    )
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Floating sky-park structural base hull underneath Level 1
  cyl(root, rt, outerRadius + 0.8, outerRadius - 2.4, 3.2, 48, titaniumMat, 0, -1.65, 0, false);
  const baseGlowRing = new THREE.Mesh(
    rt.trackGeo(new THREE.TorusGeometry(outerRadius + 0.4, 0.14, 10, 72)),
    emeraldGlowMat
  );
  baseGlowRing.rotation.x = Math.PI / 2;
  baseGlowRing.position.y = -0.1;
  root.add(baseGlowRing);

  // Central Starlight Bioluminescent Lake (Hồ Ánh Sao, R = 12.2m) directly beneath the hollow Level 2 atrium!
  const waterTex = rt.trackTex(createStarlightWaterTexture(maxAnisotropy));
  const lakeMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.CircleGeometry(lakeRadius, 56)),
    rt.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: waterTex,
        emissiveMap: waterTex,
        emissive: '#38bdf8',
        emissiveIntensity: 0.28,
        roughness: 0.16,
        metalness: 0.12,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
      })
    )
  );
  lakeMesh.rotation.x = -Math.PI / 2;
  lakeMesh.position.y = 0.04;
  lakeMesh.receiveShadow = true;
  root.add(lakeMesh);

  // Sculpted stone shoreline rim + recessed bioluminescent shoreline strip
  const lakeRim = new THREE.Mesh(
    rt.trackGeo(new THREE.TorusGeometry(lakeRadius + 0.25, 0.26, 12, 64)),
    darkStoneMat
  );
  lakeRim.rotation.x = Math.PI / 2;
  lakeRim.position.y = 0.12;
  root.add(lakeRim);

  const lakeRimGlow = new THREE.Mesh(
    rt.trackGeo(new THREE.TorusGeometry(lakeRadius - 0.05, 0.06, 8, 64)),
    cyanGlowMat
  );
  lakeRimGlow.rotation.x = Math.PI / 2;
  lakeRimGlow.position.y = 0.08;
  root.add(lakeRimGlow);

  // Central Island Sanctuary (R = 3.4m) + Monumental Ancient Sakura Tree rising through the hollow Level 2 core!
  cyl(root, rt, islandRadius, islandRadius + 0.55, 0.45, 32, darkStoneMat, 0, 0.22, 0, true);
  cyl(root, rt, islandRadius - 0.35, islandRadius - 0.2, 0.14, 28, lushLawnMat, 0, 0.48, 0, false);
  const centerSakura = buildGrandCenterSakuraTree(rt, contactShadowTex, castShadow);
  centerSakura.position.y = 0.48;
  root.add(centerSakura);

  // 2 Sweeping Curved Arched Wooden & Glass Footbridges connecting outer promenade to Central Island
  root.add(
    buildArchedLakeBridge(
      rt,
      Math.PI * 0.22,
      islandRadius - 0.2,
      lakeRadius + 0.6,
      warmWoodMat,
      champagneGoldMat,
      safetyGlassMat,
      warmLampMat,
      castShadow
    )
  );
  root.add(
    buildArchedLakeBridge(
      rt,
      Math.PI * 1.22,
      islandRadius - 0.2,
      lakeRadius + 0.6,
      warmWoodMat,
      champagneGoldMat,
      safetyGlassMat,
      warmLampMat,
      castShadow
    )
  );

  // 6 Animated Bioluminescent Koi Fish orbiting smoothly inside the Starlight Lake!
  for (let i = 0; i < 6; i++) {
    const koi = new THREE.Group();
    const kMat = i % 2 === 0 ? cyanGlowMat : warmLampMat;
    box(koi, rt, 0.18, 0.12, 0.52, kMat, 0, 0, 0, false);
    box(koi, rt, 0.08, 0.12, 0.24, kMat, 0, 0, -0.34, false);
    root.add(koi);
    animatedProps.push({
      kind: 'orbitCar',
      mesh: koi,
      radius: 5.2 + (i % 3) * 2.1,
      height: 0.11,
      speed: (i % 2 === 0 ? 1 : -1) * (0.28 + i * 0.04),
      angle: i * 1.05,
    });
  }

  // 8 Gently Bobbing Glowing Floating Lotus Lanterns on the lake surface
  const lotusMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fbcfe8',
      emissive: '#f472b6',
      emissiveIntensity: 0.9,
      roughness: 0.3,
    })
  );
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.35;
    const rad = 6.2 + (i % 2) * 3.2;
    const lotus = new THREE.Group();
    lotus.position.set(Math.cos(a) * rad, 0.14, Math.sin(a) * rad);
    cyl(lotus, rt, 0.38, 0.32, 0.05, 10, lushLawnMat, 0, 0, 0, false);
    const petal = new THREE.Mesh(rt.trackGeo(new THREE.OctahedronGeometry(0.18, 0)), lotusMat);
    petal.position.y = 0.12;
    lotus.add(petal);
    root.add(lotus);
    animatedProps.push({ kind: 'bob', mesh: lotus, speed: 1.4 + i * 0.1, angle: i, baseY: 0.14 });
  }

  // Level 1 Peripheral Lush Crescent Lawns, Composite Trees, Benches & Lanterns (R = 16.5..24.5m)
  const treeSpotsL1: [number, number, 'sakura' | 'emerald' | 'gold-maple', number][] = [
    [-19.5, -10.5, 'sakura', 1.15],
    [-22.5, -2.5, 'emerald', 1.2],
    [-18.5, 13.5, 'sakura', 1.1],
    [-10.5, 20.5, 'emerald', 1.08],
    [10.5, 20.5, 'gold-maple', 1.12],
    [21.5, -9.5, 'sakura', 1.18],
    [13.5, -19.5, 'emerald', 1.15],
    [-12.5, -19.5, 'gold-maple', 1.1],
  ];
  for (const [tx, tz, kind, sc] of treeSpotsL1) {
    // Raised curved stone garden bed beneath each Level 1 tree
    cyl(root, rt, 2.35, 2.55, 0.36, 16, darkStoneMat, tx, 0.18, tz, false);
    cyl(root, rt, 2.1, 2.15, 0.1, 16, lushLawnMat, tx, 0.38, tz, false);
    const t = buildCompositeParkTree(rt, kind, sc, castShadow);
    t.position.set(tx, 0.4, tz);
    root.add(t);
  }

  // Level 1 East Open Glass Tea Alcove (Lầu Trà Kính) & South-East Climate Control Console
  const teaG = new THREE.Group();
  teaG.position.set(19.5, 0, 7.2);
  teaG.rotation.y = -Math.PI * 0.65;
  cyl(teaG, rt, 3.6, 3.85, 0.24, 24, warmWoodMat, 0, 0.12, 0, true);
  // 4 slender champagne-gold columns + curved floating glass canopy (totally airy open pavilion!)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    cyl(teaG, rt, 0.08, 0.1, 3.2, 8, champagneGoldMat, Math.cos(a) * 2.8, 1.7, Math.sin(a) * 2.8, castShadow);
  }
  cyl(teaG, rt, 3.65, 3.9, 0.12, 24, safetyGlassMat, 0, 3.32, 0, false);
  const teaRoofRim = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(3.75, 0.07, 8, 32)), champagneGoldMat);
  teaRoofRim.rotation.x = Math.PI / 2;
  teaRoofRim.position.y = 3.34;
  teaG.add(teaRoofRim);
  // Central tea table + glowing tea lantern + 4 cushions
  cyl(teaG, rt, 1.05, 0.85, 0.56, 16, warmWoodMat, 0, 0.5, 0, castShadow);
  cyl(teaG, rt, 0.18, 0.22, 0.34, 10, warmLampMat, 0, 0.95, 0, false);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    cyl(teaG, rt, 0.42, 0.45, 0.22, 12, darkStoneMat, Math.cos(a) * 1.75, 0.34, Math.sin(a) * 1.75, false);
  }
  root.add(teaG);

  // Climate Control Hologram Console tucked neatly on South-East curve (Level 1)
  const climG = new THREE.Group();
  climG.position.set(16.2, 0, 15.2);
  climG.rotation.y = -Math.PI * 0.78;
  box(climG, rt, 2.8, 1.05, 0.95, titaniumMat, 0, 0.52, 0, castShadow);
  box(climG, rt, 2.4, 0.95, 0.08, safetyGlassMat, 0, 1.55, 0, false);
  box(climG, rt, 2.2, 0.08, 0.12, emeraldGlowMat, 0, 1.1, 0, false);
  root.add(climG);

  // =========================================================================
  // 3) TẦNG 2 (Y = 7.0m) — VƯỜN TREO VÒNG CUNG RỖNG GIỮA (HOLLOW CENTER RING!)
  // =========================================================================
  // Build TRUE annular curved ring via ExtrudeGeometry with a circular central hole (R = 14.5m)!
  const ringShape = new THREE.Shape();
  ringShape.absarc(0, 0, tier2OuterRadius, 0, Math.PI * 2, false);
  const hollowCenter = new THREE.Path();
  hollowCenter.absarc(0, 0, tier2InnerRadius, 0, Math.PI * 2, true);
  ringShape.holes.push(hollowCenter);

  const ringGeo = rt.trackGeo(
    new THREE.ExtrudeGeometry(ringShape, {
      depth: 0.55,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 2,
      curveSegments: 64,
    })
  );
  // Rotate from XY plane into XZ horizontal plane so top surface sits flush at Y = tier2Y (7.0m)!
  ringGeo.rotateX(Math.PI / 2);

  const floor2Pbr = createParkStoneFloorTextures(true, maxAnisotropy);
  rt.trackTex(floor2Pbr.map);
  rt.trackTex(floor2Pbr.bumpMap);
  rt.trackTex(floor2Pbr.roughnessMap);

  const tier2DeckMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: floor2Pbr.map,
      bumpMap: floor2Pbr.bumpMap,
      bumpScale: 0.02,
      roughnessMap: floor2Pbr.roughnessMap,
      roughness: 0.86,
      metalness: 0.08,
      envMapIntensity: 0.28,
    })
  );
  const tier2DeckMesh = new THREE.Mesh(ringGeo, tier2DeckMat);
  tier2DeckMesh.position.y = tier2Y;
  tier2DeckMesh.castShadow = castShadow;
  tier2DeckMesh.receiveShadow = true;
  root.add(tier2DeckMesh);

  // Crisp Champagne-Gold & Glowing Emerald Rim Molding along the HOLLOW inner edge of Level 2!
  const innerRimGold = new THREE.Mesh(
    rt.trackGeo(new THREE.TorusGeometry(tier2InnerRadius, 0.16, 12, 72)),
    champagneGoldMat
  );
  innerRimGold.rotation.x = Math.PI / 2;
  innerRimGold.position.y = tier2Y - 0.05;
  root.add(innerRimGold);

  const innerUnderGlow = new THREE.Mesh(
    rt.trackGeo(new THREE.TorusGeometry(tier2InnerRadius + 0.15, 0.07, 8, 72)),
    emeraldGlowMat
  );
  innerUnderGlow.rotation.x = Math.PI / 2;
  innerUnderGlow.position.y = tier2Y - 0.62;
  root.add(innerUnderGlow);

  // Inner Hollow-Atrium Translucent Glass Overlook Balustrade (R = 14.6m, Y = 7.0..8.1m)
  // Leave a clean opening at North (-Z) for the Cantilevered Glass Skywalk Overlook!
  const balustradeArcStart = -Math.PI / 2 + 0.22;
  const balustradeArcLen = Math.PI * 2 - 0.44;
  const innerGlassWall = new THREE.Mesh(
    rt.trackGeo(
      new THREE.CylinderGeometry(
        tier2InnerRadius + 0.14,
        tier2InnerRadius + 0.14,
        1.08,
        64,
        1,
        true,
        Math.PI + 0.22,
        balustradeArcLen
      )
    ),
    safetyGlassMat
  );
  innerGlassWall.position.y = tier2Y + 0.56;
  root.add(innerGlassWall);

  // Curved brushed-gold handrail crowning the hollow inner overlook
  const handrailPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 56; i++) {
    const a = balustradeArcStart + (i / 56) * balustradeArcLen;
    handrailPts.push(
      new THREE.Vector3(Math.cos(a) * (tier2InnerRadius + 0.14), tier2Y + 1.12, Math.sin(a) * (tier2InnerRadius + 0.14))
    );
  }
  const innerHandrail = new THREE.Mesh(
    rt.trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(handrailPts), 64, 0.055, 8, false)),
    champagneGoldMat
  );
  root.add(innerHandrail);

  // 12 SWEEPING CURVED CANTILEVERED SUPPORT ARCHES ("Kết cấu hai tầng vòng cung")
  // Rising gracefully from Level 1 perimeter (R = 26.5m) up underneath Level 2 to the hollow inner ring (R = 14.6m)!
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const archPts = [
      new THREE.Vector3(Math.cos(a) * (outerRadius - 1.2), 0, Math.sin(a) * (outerRadius - 1.2)),
      new THREE.Vector3(Math.cos(a) * 24.8, 3.8, Math.sin(a) * 24.8),
      new THREE.Vector3(Math.cos(a) * 20.2, 6.0, Math.sin(a) * 20.2),
      new THREE.Vector3(Math.cos(a) * (tier2InnerRadius + 0.3), tier2Y - 0.45, Math.sin(a) * (tier2InnerRadius + 0.3)),
    ];
    const archRib = new THREE.Mesh(
      rt.trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 22, 0.36, 10, false)),
      titaniumMat
    );
    archRib.castShadow = castShadow;
    root.add(archRib);

    // Subtle warm gold trim accent tracing the underside of each curved structural arch
    const trimRib = new THREE.Mesh(
      rt.trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 18, 0.11, 6, false)),
      champagneGoldMat
    );
    trimRib.position.y = -0.32;
    root.add(trimRib);
  }

  // 4 CASCADING GLOWING SILVER WATERFALLS pouring from Level 2's inner lip straight into Starlight Lake!
  const waterfallAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  for (const wa of waterfallAngles) {
    const wx = Math.cos(wa) * (tier2InnerRadius - 0.15);
    const wz = Math.sin(wa) * (tier2InnerRadius - 0.15);
    const fallGroup = new THREE.Group();
    fallGroup.position.set(wx, 0, wz);
    fallGroup.rotation.y = -wa + Math.PI / 2;

    // Stone spillway spout cantilevered from Level 2 edge
    box(fallGroup, rt, 2.2, 0.28, 1.15, darkStoneMat, 0, tier2Y - 0.16, 0.15, false);
    // Translucent cascading water sheet plunging 6.8m down into lake
    const sheet = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(1.85, tier2Y - 0.1)), waterfallMat);
    sheet.position.set(0, (tier2Y - 0.1) * 0.5, -0.38);
    fallGroup.add(sheet);

    // Glowing mist splash halo on lake surface where waterfall lands
    const splash = new THREE.Mesh(
      rt.trackGeo(new THREE.RingGeometry(0.45, 1.35, 24)),
      rt.trackMat(
        new THREE.MeshBasicMaterial({
          color: '#7dd3fc',
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
        })
      )
    );
    splash.rotation.x = -Math.PI / 2;
    splash.position.set(0, 0.08, -0.45);
    fallGroup.add(splash);
    root.add(fallGroup);
  }

  // 36 CASCADING HANGING BIOLUMINESCENT VINE CURTAINS draping down from Level 2's hollow inner edge!
  const vineCount = 36;
  const vineGeo = rt.trackGeo(new THREE.CylinderGeometry(0.05, 0.02, 1, 5));
  const vineMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#34d399',
      emissive: '#059669',
      emissiveIntensity: 0.42,
      roughness: 0.65,
    })
  );
  const vinesMesh = new THREE.InstancedMesh(vineGeo, vineMat, vineCount);
  const vineColor = new THREE.Color();
  for (let i = 0; i < vineCount; i++) {
    const a = (i / vineCount) * Math.PI * 2;
    // Skip right on top of the 4 waterfall spouts & North glass skywalk
    const len = 1.6 + ((i * 7) % 15) * 0.14;
    const vr = tier2InnerRadius - 0.08;
    dummy.position.set(Math.cos(a) * vr, tier2Y - 0.45 - len * 0.5, Math.sin(a) * vr);
    dummy.scale.set(1 + (i % 3) * 0.3, len, 1 + (i % 3) * 0.3);
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    vinesMesh.setMatrixAt(i, dummy.matrix);
    vineColor.set(i % 4 === 0 ? '#f9a8d4' : i % 3 === 0 ? '#6ee7b7' : '#10b981');
    vinesMesh.setColorAt(i, vineColor);
  }
  vinesMesh.instanceMatrix.needsUpdate = true;
  if (vinesMesh.instanceColor) vinesMesh.instanceColor.needsUpdate = true;
  vinesMesh.computeBoundingSphere();
  root.add(vinesMesh);

  // =========================================================================
  // 4) ICONIC LEVEL 2 HANGING GARDEN FEATURES (Y = 7.0m AROUND THE CURVED RING)
  // =========================================================================

  // A) NORTH ARC (Z = -14.5m): Cantilevered Transparent Glass Skywalk Overlook jutting INWARD over the hollow lake void!
  const glassWalkG = new THREE.Group();
  glassWalkG.position.set(0, tier2Y, -tier2InnerRadius);
  // Cantilevered transparent glass floor deck jutting 3.2m inward over the hollow core!
  const skyGlassFloor = new THREE.Mesh(
    rt.trackGeo(new THREE.BoxGeometry(5.6, 0.14, 3.6)),
    safetyGlassMat
  );
  skyGlassFloor.position.set(0, -0.05, 1.55);
  glassWalkG.add(skyGlassFloor);
  // Gold structural frame + glass guardrails around the cantilevered overlook
  box(glassWalkG, rt, 5.75, 0.18, 0.18, champagneGoldMat, 0, -0.04, 3.35, false);
  box(glassWalkG, rt, 0.18, 0.18, 3.6, champagneGoldMat, -2.85, -0.04, 1.55, false);
  box(glassWalkG, rt, 0.18, 0.18, 3.6, champagneGoldMat, 2.85, -0.04, 1.55, false);
  box(glassWalkG, rt, 5.6, 1.05, 0.06, safetyGlassMat, 0, 0.56, 3.32, false);
  box(glassWalkG, rt, 0.06, 1.05, 3.4, safetyGlassMat, -2.82, 0.56, 1.62, false);
  box(glassWalkG, rt, 0.06, 1.05, 3.4, safetyGlassMat, 2.82, 0.56, 1.62, false);
  box(glassWalkG, rt, 5.75, 0.08, 0.1, cyanGlowMat, 0, 1.1, 3.32, false);

  // Twin Brass-Titanium Astronomical Telescopes on the cantilevered glass overlook!
  for (const sx of [-1.65, 1.65]) {
    cyl(glassWalkG, rt, 0.08, 0.14, 1.15, 8, titaniumMat, sx, 0.58, 2.55, false);
    const scope = cyl(glassWalkG, rt, 0.11, 0.07, 0.95, 10, champagneGoldMat, sx, 1.22, 2.55, false);
    scope.rotation.x = 0.65;
  }
  root.add(glassWalkG);

  // B) CURVED TERRACED HANGING GARDEN BEDS & COMPOSITE TREES ALL AROUND LEVEL 2 RING!
  const tier2Trees: [number, number, 'sakura' | 'emerald' | 'gold-maple', number][] = [
    [Math.PI * 0.85, 22.8, 'sakura', 1.05],
    [Math.PI * 1.02, 23.2, 'sakura', 1.15],
    [Math.PI * 1.18, 22.5, 'gold-maple', 1.0],
    [Math.PI * 1.38, 23.0, 'sakura', 1.08],
    [Math.PI * 1.65, 22.6, 'emerald', 1.08],
    [Math.PI * 1.85, 23.0, 'emerald', 1.12],
    [Math.PI * 0.02, 23.2, 'sakura', 1.12],
    [Math.PI * 0.18, 22.6, 'gold-maple', 1.04],
    [Math.PI * 0.42, 22.8, 'emerald', 1.02],
    [Math.PI * 0.62, 22.8, 'sakura', 1.06],
  ];
  for (const [ang, rad, kind, sc] of tier2Trees) {
    const tx = Math.cos(ang) * rad;
    const tz = Math.sin(ang) * rad;
    // Elevated curved planter ring on Level 2
    cyl(root, rt, 2.0, 2.2, 0.52, 14, darkStoneMat, tx, tier2Y + 0.26, tz, false);
    cyl(root, rt, 1.8, 1.85, 0.1, 14, lushLawnMat, tx, tier2Y + 0.54, tz, false);
    const t = buildCompositeParkTree(rt, kind, sc, castShadow);
    t.position.set(tx, tier2Y + 0.56, tz);
    root.add(t);
  }

  // C) WEST ARC: 2 Romantic Hanging Wooden Swing Benches facing inward over the hollow lake!
  for (const sang of [Math.PI * 0.94, Math.PI * 1.1]) {
    const sx = Math.cos(sang) * 18.2;
    const sz = Math.sin(sang) * 18.2;
    const sw = new THREE.Group();
    sw.position.set(sx, tier2Y, sz);
    sw.rotation.y = -sang + Math.PI / 2;
    // A-frame wooden pergola swing stand + suspended bench + warm lantern
    cyl(sw, rt, 0.07, 0.09, 2.35, 8, warmWoodMat, -1.1, 1.18, 0, castShadow);
    cyl(sw, rt, 0.07, 0.09, 2.35, 8, warmWoodMat, 1.1, 1.18, 0, castShadow);
    box(sw, rt, 2.5, 0.12, 0.22, warmWoodMat, 0, 2.36, 0, false);
    box(sw, rt, 1.65, 0.1, 0.62, warmWoodMat, 0, 0.62, 0, castShadow);
    box(sw, rt, 1.65, 0.52, 0.1, warmWoodMat, 0, 0.9, -0.26, false);
    cyl(sw, rt, 0.02, 0.02, 1.72, 6, champagneGoldMat, -0.72, 1.48, 0, false);
    cyl(sw, rt, 0.02, 0.02, 1.72, 6, champagneGoldMat, 0.72, 1.48, 0, false);
    cyl(sw, rt, 0.12, 0.12, 0.24, 8, warmLampMat, 0, 2.15, 0, false);
    root.add(sw);
  }

  // D) EAST & SOUTH ARCS: Illuminated Botanical Pergola Arches curving smoothly along the Level 2 promenade!
  const pergolaAngles = [-0.28, -0.08, 0.12, 0.32, 0.52, 1.38, 1.58, 1.78];
  for (const pa of pergolaAngles) {
    const pCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(pa) * 16.2, tier2Y, Math.sin(pa) * 16.2),
      new THREE.Vector3(Math.cos(pa) * 16.4, tier2Y + 3.0, Math.sin(pa) * 16.4),
      new THREE.Vector3(Math.cos(pa) * 19.2, tier2Y + 3.7, Math.sin(pa) * 19.2),
      new THREE.Vector3(Math.cos(pa) * 22.0, tier2Y + 3.0, Math.sin(pa) * 22.0),
      new THREE.Vector3(Math.cos(pa) * 22.2, tier2Y, Math.sin(pa) * 22.2),
    ]);
    const pArch = new THREE.Mesh(
      rt.trackGeo(new THREE.TubeGeometry(pCurve, 18, 0.12, 7, false)),
      champagneGoldMat
    );
    pArch.castShadow = castShadow;
    root.add(pArch);
    // Warm hanging lantern at arch crown
    cyl(root, rt, 0.12, 0.16, 0.34, 8, warmLampMat, Math.cos(pa) * 19.2, tier2Y + 3.35, Math.sin(pa) * 19.2, false);
  }

  // E) 2 SWEEPING CURVED GRAND STAIRCASES connecting Level 1 (Y = 0) up to Level 2 (Y = 7.0m)!
  root.add(
    buildCurvedGrandStaircase(
      rt,
      Math.PI * 0.56,
      Math.PI * 0.32,
      24.6,
      tier2Y,
      darkStoneMat,
      champagneGoldMat,
      safetyGlassMat,
      emeraldGlowMat,
      castShadow
    )
  );
  root.add(
    buildCurvedGrandStaircase(
      rt,
      Math.PI * 0.44,
      -Math.PI * 0.32,
      24.6,
      tier2Y,
      darkStoneMat,
      champagneGoldMat,
      safetyGlassMat,
      emeraldGlowMat,
      castShadow
    )
  );

  // Suspended Illuminated Park Archway Sign at South Entrance (Level 2 rim facing South)
  const signTex = rt.trackTex(
    createParkSignTexture('VƯỜN TREO & MÁI VÒM SINH QUYỂN', 'TẦNG 1: HỒ ÁNH SAO · TẦNG 2: VƯỜN TREO VÒNG CUNG', '#34d399', maxAnisotropy)
  );
  const signMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: '#ffffff',
      emissiveIntensity: 0.46,
      roughness: 0.28,
    })
  );
  const signPlane = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(7.6, 1.75)), signMat);
  signPlane.position.set(0, tier2Y + 2.25, tier2OuterRadius - 0.6);
  root.add(signPlane);

  // =========================================================================
  // 5) MONUMENTAL TRANSLUCENT BIOSPHERE GEODESIC GLASS DOME (R = 29m, H = 25m)
  // =========================================================================
  const domeGlassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#a7f3d0',
      emissive: '#065f46',
      emissiveIntensity: 0.08,
      roughness: 0.14,
      metalness: 0.2,
      transparent: true,
      opacity: 0.075,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  // Airy hemisphere glass shell
  const domeShell = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(domeRadius, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.48)),
    domeGlassMat
  );
  domeShell.scale.set(1, domeHeight / domeRadius, 1);
  domeShell.position.y = 0.2;
  root.add(domeShell);

  // 12 Sweeping Curved Geodesic Meridian Arch Ribs meeting at the Solar-Climate Oculus Ring!
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 12; s++) {
      const phi = (s / 12) * (Math.PI * 0.44);
      const r = Math.cos(phi) * domeRadius;
      const y = Math.sin(phi) * domeHeight + 0.2;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const rib = new THREE.Mesh(
      rt.trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.2, 7, false)),
      titaniumMat
    );
    root.add(rib);
  }

  // 3 Concentric Horizontal Tension Rings around the Biosphere Dome
  for (const frac of [0.24, 0.56, 0.84]) {
    const phi = frac * (Math.PI * 0.44);
    const rr = Math.cos(phi) * domeRadius;
    const ry = Math.sin(phi) * domeHeight + 0.2;
    const ring = new THREE.Mesh(
      rt.trackGeo(new THREE.TorusGeometry(rr, 0.16, 8, 64)),
      frac > 0.7 ? champagneGoldMat : titaniumMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    root.add(ring);
  }

  // Glowing Rotating Solar-Climate Oculus Ring at the Dome Apex (Y = 24.4m)
  const oculusGroup = new THREE.Group();
  oculusGroup.position.y = domeHeight - 0.4;
  const oculusRing = new THREE.Mesh(
    rt.trackGeo(new THREE.TorusGeometry(4.2, 0.18, 10, 48)),
    emeraldGlowMat
  );
  oculusRing.rotation.x = Math.PI / 2;
  oculusGroup.add(oculusRing);
  const oculusInner = new THREE.Mesh(
    rt.trackGeo(new THREE.TorusGeometry(2.6, 0.08, 8, 36)),
    cyanGlowMat
  );
  oculusInner.rotation.x = Math.PI / 2;
  oculusGroup.add(oculusInner);
  root.add(oculusGroup);
  animatedProps.push({ kind: 'spin', mesh: oculusGroup, speed: 0.22, angle: 0 });

  // Animated Drifting Bioluminescent Fireflies / Blossom Petals orbiting inside the hollow atrium!
  const fireflyCount = 48;
  const fireflyGeo = rt.trackGeo(new THREE.OctahedronGeometry(0.11, 0));
  const fireflyMat = rt.trackMat(
    new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.88 })
  );
  const fireflyGroup = new THREE.Group();
  const fireflies = new THREE.InstancedMesh(fireflyGeo, fireflyMat, fireflyCount);
  const ffColor = new THREE.Color();
  for (let i = 0; i < fireflyCount; i++) {
    const a = (i / fireflyCount) * Math.PI * 2;
    const r = 4.2 + ((i * 17) % 19);
    const y = 2.0 + ((i * 13) % 11);
    dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    dummy.scale.setScalar(0.75 + (i % 4) * 0.22);
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    fireflies.setMatrixAt(i, dummy.matrix);
    ffColor.set(i % 3 === 0 ? '#f9a8d4' : i % 2 === 0 ? '#6ee7b7' : '#fde68a');
    fireflies.setColorAt(i, ffColor);
  }
  fireflies.instanceMatrix.needsUpdate = true;
  if (fireflies.instanceColor) fireflies.instanceColor.needsUpdate = true;
  fireflies.computeBoundingSphere();
  fireflyGroup.add(fireflies);
  root.add(fireflyGroup);
  animatedProps.push({ kind: 'spin', mesh: fireflyGroup, speed: 0.08, angle: 0 });

  // Warm & Bioluminescent Local Sanctuary Point Lights
  const centerLight = new THREE.PointLight('#f9a8d4', 1.45, 28, 1.8);
  centerLight.position.set(0, 9.2, 0);
  const lakeLight = new THREE.PointLight('#38bdf8', 1.35, 24, 1.8);
  lakeLight.position.set(0, 2.2, 0);
  const eastLight = new THREE.PointLight('#fde68a', 1.1, 24, 1.8);
  eastLight.position.set(18, 10.5, 0);
  const westLight = new THREE.PointLight('#f9a8d4', 1.1, 24, 1.8);
  westLight.position.set(-18, 10.5, 0);
  root.add(centerLight, lakeLight, eastLight, westLight);

  // =========================================================================
  // 6) 7 INTERACTIVE DUAL-TIER HOTSPOT ORBS + WALKABLE CHARACTERS (T1 & T2!)
  // =========================================================================
  for (const hs of BIOSPHERE_PARK_HOTSPOTS) {
    buildParkHotspotOrb(root, rt, hs, clickableMeshes, projectedAnchors);
  }

  for (const tok of charTokens) {
    characterRigs.push(
      buildParkCharacterRig(
        root,
        rt,
        tok,
        contactShadowTex,
        clickableMeshes,
        projectedAnchors,
        castShadow
      )
    );
  }

  // Move reticle & path line (supports BOTH Level 1 & Level 2 elevation!)
  const moveReticle = new THREE.Mesh(
    rt.trackGeo(new THREE.RingGeometry(0.34, 0.5, 24)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#34d399',
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      })
    )
  );
  moveReticle.rotation.x = -Math.PI / 2;
  moveReticle.position.y = 0.05;
  moveReticle.visible = false;
  root.add(moveReticle);

  const lineGeo = rt.trackGeo(new THREE.BufferGeometry());
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.07, 0, 0, 0.07, 0], 3));
  const moveLine = new THREE.Line(
    lineGeo,
    rt.trackMat(new THREE.LineBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.72 }))
  );
  moveLine.visible = false;
  root.add(moveLine);

  return {
    root,
    floorMesh,
    walkableFloors: [floorMesh, tier2DeckMesh],
    clickableMeshes,
    buildingHighlightBoxes,
    projectedAnchors,
    characterRigs,
    animatedProps,
    moveReticle,
    moveLine,
    sceneTheme: 'imperial-metro',
    boundsHalfW: outerRadius - 2.0,
    boundsHalfD: outerRadius - 2.0,
    // Dramatic 3/4 view showcasing the curved dome, hollow Level 2 ring, waterfalls & Level 1 lake!
    defaultCamPos: [0, 24, 39],
    defaultCamTarget: [0, 4.2, 0],
    // Straight top-down view looking directly through the hollow center of Level 2 into Starlight Lake!
    topDownCamPos: [0, 52, 0.5],
    // Romantic Level 2 Glass Overlook eye-level view gazing across the hollow atrium & giant Sakura!
    streetCamPos: [0, tier2Y + 2.4, -14.8],
    streetCamTarget: [0, 3.6, 5.5],
    minDistance: 6,
    maxDistance: 78,
    dispose: () => rt.disposeAll(),
  };
}
