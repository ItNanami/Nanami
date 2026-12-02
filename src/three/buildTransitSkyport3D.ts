import * as THREE from 'three';
import type {
  InteriorSceneSpec,
  RealScaleCharacterToken,
  RoomHotspotDef,
} from '../utils/map3dRealScaleLogic';
import {
  getTransitDistrictSpec,
  MAGLEV_STATION_HOTSPOTS,
  type TransitDistrictSpec,
  type TransitDistrictStyle,
  type TransitVenueDef,
} from '../utils/transitSkyportLogic';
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
// LIGHTING PRESETS (CRISP NOCTURNAL FUTURISTIC · ZERO GLARE · RESTRAINED BLOOM)
// =============================================================================

export function getTransitDistrictLightingConfig(
  style: TransitDistrictStyle,
  isInterior: boolean
): ThemeLightingConfig {
  if (isInterior) {
    return {
      bgHex: '#060c18',
      fogHex: '#060c18',
      fogDensity: 0.0065,
      hemiSky: '#7dd3fc',
      hemiGround: '#0b1220',
      hemiIntensity: 0.62,
      sunColor: '#e2e8f0',
      sunIntensity: 1.15,
      sunPos: [10, 18, 12],
      bloomStrength: 0.14,
      bloomThreshold: 0.93,
      envIntensity: 0.46,
    };
  }
  if (style === 'aircraft-skyport') {
    return {
      bgHex: '#050916',
      fogHex: '#070d1f',
      fogDensity: 0.0046,
      hemiSky: '#7dd3fc',
      hemiGround: '#080e1c',
      hemiIntensity: 0.56,
      sunColor: '#dbeafe',
      sunIntensity: 1.18,
      sunPos: [26, 36, 22],
      bloomStrength: 0.15,
      bloomThreshold: 0.93,
      envIntensity: 0.46,
    };
  }
  return {
    bgHex: '#050a17',
    fogHex: '#070f21',
    fogDensity: 0.0052,
    hemiSky: '#93c5fd',
    hemiGround: '#091020',
    hemiIntensity: 0.58,
    sunColor: '#e0f2fe',
    sunIntensity: 1.22,
    sunPos: [22, 32, 18],
    bloomStrength: 0.15,
    bloomThreshold: 0.93,
    envIntensity: 0.48,
  };
}

// =============================================================================
// PROCEDURAL PBR CANVAS TEXTURES (100% CODE-GENERATED · ZERO EXTERNAL URLS)
// =============================================================================

function createStarSkyDomeTexture(style: TransitDistrictStyle): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#030612');
  grad.addColorStop(0.45, style === 'aircraft-skyport' ? '#07142a' : '#081529');
  grad.addColorStop(0.75, style === 'aircraft-skyport' ? '#122446' : '#0f2342');
  grad.addColorStop(0.92, '#1d2d50');
  grad.addColorStop(1, '#060a16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle futuristic horizon cyan/indigo atmospheric band
  const glow = ctx.createRadialGradient(512, 380, 30, 512, 380, 420);
  glow.addColorStop(0, 'rgba(56, 189, 248, 0.20)');
  glow.addColorStop(0.6, 'rgba(99, 102, 241, 0.08)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 120, 1024, 392);

  // Crisp stars
  for (let i = 0; i < 220; i++) {
    const sx = (i * 101 + 37) % 1024;
    const sy = (i * 59 + 13) % 270;
    const r = i % 11 === 0 ? 1.7 : i % 3 === 0 ? 1.1 : 0.75;
    ctx.fillStyle = i % 7 === 0 ? '#bae6fd' : i % 5 === 0 ? '#fde68a' : '#f8fafc';
    ctx.globalAlpha = 0.35 + ((i * 23) % 60) / 100;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createConcourseFloorTextures(
  style: TransitDistrictStyle,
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

  // Matte-satin dark obsidian/basalt base (anti-glare!)
  ctx.fillStyle = style === 'aircraft-skyport' ? '#090d16' : '#0a101d';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#ebebeb';
  rCtx.fillRect(0, 0, size, size);

  const step = style === 'aircraft-skyport' ? 64 : 64;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const hash = (x * 17 + y * 31) % 13;
      if (style === 'aircraft-skyport') {
        // Heavy composite anti-slip aviation tarmac plates
        const v = 16 + (hash % 6);
        ctx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 12})`;
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
        // Subtle technical rivet/seam corner ticks
        ctx.fillStyle = 'rgba(100, 116, 139, 0.16)';
        ctx.fillRect(x + 6, y + 6, 3, 3);
        ctx.fillRect(x + step - 9, y + step - 9, 3, 3);
      } else {
        // Sleek dark architectural transit platform stone slabs
        const v = 18 + (hash % 7);
        ctx.fillStyle = `rgb(${v}, ${v + 7}, ${v + 18})`;
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
        if ((x / step + y / step) % 2 === 0) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.10)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 5, y + 5, step - 10, step - 10);
        }
      }

      bCtx.fillStyle = '#c8c8c8';
      bCtx.fillRect(x + 2, y + 2, step - 4, step - 4);

      // High satin-matte roughness (0.76..0.88) -> zero harsh white ceiling glare!
      const rv = 194 + (hash % 28);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }

  const repeatX = style === 'aircraft-skyport' ? 12 : 10;
  const repeatY = style === 'aircraft-skyport' ? 9 : 6;

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, bumpMap, roughnessMap };
}

function createLandingPadDecalTexture(
  code: string,
  subtitle: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Dark composite pad disc
  ctx.fillStyle = 'rgba(10, 15, 28, 0.92)';
  ctx.beginPath();
  ctx.arc(cx, cy, 244, 0, Math.PI * 2);
  ctx.fill();

  // Outer dashed aviation hazard ring
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.setLineDash([28, 16]);
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp inner containment ring
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 182, 0, Math.PI * 2);
  ctx.stroke();

  // Cardinal approach alignment ticks
  ctx.fillStyle = accentHex;
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i * Math.PI) / 2);
    ctx.fillRect(-10, -214, 20, 26);
    ctx.restore();
  }

  // Stylized bold H / Landing Crosshair
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(cx - 72, cy - 82);
  ctx.lineTo(cx - 72, cy + 82);
  ctx.moveTo(cx + 72, cy - 82);
  ctx.lineTo(cx + 72, cy + 82);
  ctx.moveTo(cx - 72, cy);
  ctx.lineTo(cx + 72, cy);
  ctx.stroke();

  // Crisp Pad Code + Role Label
  ctx.fillStyle = accentHex;
  ctx.font = 'bold 54px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, cx, cy - 118);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(subtitle, cx, cy + 126);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSignBoardTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#070e1d';
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 502, 118);

  ctx.fillStyle = accentHex;
  ctx.fillRect(14, 18, 10, 92);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title.toUpperCase().slice(0, 24), 38, 46);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 20px monospace';
  ctx.fillText(subtitle.slice(0, 34), 38, 88);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createTimetableBoardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#050b18';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 248);

  ctx.fillStyle = '#0e223d';
  ctx.fillRect(8, 8, 496, 44);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('MAGLEV EXPRESS · LỊCH TÀU ĐẾ ĐÔ', 22, 36);

  const rows: [string, string, string, string][] = [
    ['01A', 'HỌC VIỆN PRENN', '02 PHÚT', '#34d399'],
    ['02B', 'HOÀNG CUNG ĐẾ QUỐC', '04 PHÚT', '#f5c542'],
    ['03A', 'HỌC VIỆN LIERRE', '06 PHÚT', '#38bdf8'],
    ['04B', 'QUÂN SỰ BOUCLIER', '09 PHÚT', '#fb923c'],
  ];
  rows.forEach(([num, dest, eta, col], idx) => {
    const y = 84 + idx * 42;
    ctx.fillStyle = idx % 2 === 0 ? 'rgba(15, 28, 52, 0.72)' : 'rgba(9, 18, 36, 0.72)';
    ctx.fillRect(14, y - 22, 484, 34);
    ctx.fillStyle = col;
    ctx.font = 'bold 20px monospace';
    ctx.fillText(num, 24, y);
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText(dest, 84, y);
    ctx.fillStyle = col;
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(eta, 484, y);
    ctx.textAlign = 'left';
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createFacadeTexture(
  accentHex: string,
  darkBase: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = darkBase;
  ctx.fillRect(0, 0, 256, 256);

  // Sleek futuristic glass curtain-wall bands
  for (let row = 0; row < 4; row++) {
    const y = 20 + row * 58;
    ctx.fillStyle = '#0d1b33';
    ctx.fillRect(14, y, 228, 36);
    for (let col = 0; col < 6; col++) {
      const wx = 18 + col * 37;
      const lit = (row * 3 + col) % 3 !== 0;
      ctx.fillStyle = lit ? 'rgba(125, 211, 252, 0.32)' : 'rgba(30, 41, 59, 0.7)';
      ctx.fillRect(wx, y + 4, 30, 28);
    }
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(14, y + 36, 228, 2);
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

// =============================================================================
// COMPOSITE HERO VEHICLES (MAGLEV BULLET TRAINS + 4 SKYPORT SPACECRAFT)
// =============================================================================

function buildCompositeMaglevTrain(
  rt: ResourceTracker,
  liveryHex: string,
  accentHex: string,
  castShadow: boolean
): THREE.Group {
  const train = new THREE.Group();

  const hullMat = rt.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: liveryHex,
      roughness: 0.24,
      metalness: 0.42,
      clearcoat: 0.8,
      clearcoatRoughness: 0.16,
    })
  );
  const darkTrimMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.36, metalness: 0.62 })
  );
  const glassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#0c1f3a',
      emissive: '#38bdf8',
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.65,
    })
  );
  const glowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 1.05,
      roughness: 0.2,
    })
  );
  const headlightMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: '#bae6fd',
      emissiveIntensity: 1.25,
      roughness: 0.15,
    })
  );
  const tailMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fb7185',
      emissive: '#f43f5e',
      emissiveIntensity: 1.15,
      roughness: 0.2,
    })
  );

  // 3 articulated futuristic bullet-train cars (total length ~21m, hovering at Y = 0.36m above track!)
  const carPositions = [-6.4, 0, 6.4];
  for (const cx of carPositions) {
    // Main aerodynamic chamfered fuselage
    box(train, rt, 6.0, 2.25, 2.55, hullMat, cx, 1.56, 0, castShadow);
    // Lower dark magnetic skirt
    box(train, rt, 5.95, 0.44, 2.42, darkTrimMat, cx, 0.48, 0, false);
    // Continuous recessed panoramic tinted passenger windows (both sides)
    box(train, rt, 5.5, 0.88, 2.61, glassMat, cx, 1.78, 0, false);
    // Sleek glowing maglev stripe along both sides
    box(train, rt, 5.85, 0.12, 2.62, glowMat, cx, 1.16, 0, false);
    // Raised aerodynamic roof crown
    box(train, rt, 5.8, 0.28, 1.92, darkTrimMat, cx, 2.78, 0, false);
    // Glowing underbody electromagnetic hover beam
    box(train, rt, 5.4, 0.08, 1.8, glowMat, cx, 0.24, 0, false);
  }

  // Flexible accordion bellows linking carriages
  for (const bx of [-3.2, 3.2]) {
    box(train, rt, 0.46, 2.05, 2.28, darkTrimMat, bx, 1.52, 0, false);
  }

  // Aerodynamic tapered nose & tail cones (extruded sleek bullet profile!)
  const noseShape = new THREE.Shape();
  noseShape.moveTo(0, 0);
  noseShape.lineTo(3.4, 0);
  noseShape.quadraticCurveTo(3.55, 0.55, 2.35, 1.25);
  noseShape.quadraticCurveTo(1.1, 2.15, 0, 2.25);
  noseShape.closePath();

  const noseGeo = rt.trackGeo(
    new THREE.ExtrudeGeometry(noseShape, {
      depth: 2.35,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.1,
      bevelSegments: 2,
    })
  );
  noseGeo.translate(0, 0, -1.175);

  // Front nose (+X)
  const frontNose = new THREE.Mesh(noseGeo, hullMat);
  frontNose.position.set(9.35, 0.44, 0);
  frontNose.castShadow = castShadow;
  train.add(frontNose);

  // Front cockpit visor & headlights
  const frontVisor = box(train, rt, 1.65, 0.58, 1.95, glassMat, 10.75, 1.75, 0, false);
  frontVisor.rotation.z = -0.48;
  box(train, rt, 0.25, 0.16, 1.75, headlightMat, 12.45, 0.92, 0, false);
  box(train, rt, 2.6, 0.11, 2.48, glowMat, 10.8, 1.04, 0, false);

  // Rear nose (-X)
  const rearNose = new THREE.Mesh(noseGeo, hullMat);
  rearNose.position.set(-9.35, 0.44, 0);
  rearNose.rotation.y = Math.PI;
  rearNose.castShadow = castShadow;
  train.add(rearNose);

  const rearVisor = box(train, rt, 1.65, 0.58, 1.95, glassMat, -10.75, 1.75, 0, false);
  rearVisor.rotation.z = 0.48;
  box(train, rt, 0.25, 0.16, 1.75, tailMat, -12.45, 0.92, 0, false);
  box(train, rt, 2.6, 0.11, 2.48, glowMat, -10.8, 1.04, 0, false);

  return train;
}

function buildMilitaryInterceptorCraft(
  rt: ResourceTracker,
  castShadow: boolean
): THREE.Group {
  const g = new THREE.Group();
  const armorMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.34, metalness: 0.72 })
  );
  const trimMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.38, metalness: 0.65 })
  );
  const canopyMat = rt.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#0f172a',
      emissive: '#38bdf8',
      emissiveIntensity: 0.32,
      roughness: 0.12,
      metalness: 0.5,
      clearcoat: 1.0,
    })
  );
  const ionMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#7dd3fc',
      emissive: '#38bdf8',
      emissiveIntensity: 1.15,
      roughness: 0.18,
    })
  );

  // Sleek central angular fuselage
  box(g, rt, 2.2, 1.15, 7.2, armorMat, 0, 1.45, 0, castShadow);
  // Tapered fighter nose cone
  const nose = cyl(g, rt, 0.18, 1.05, 2.8, 6, armorMat, 0, 1.38, 4.9, castShadow);
  nose.rotation.x = Math.PI / 2;
  // Tinted panoramic fighter cockpit canopy
  const canopy = box(g, rt, 1.25, 0.65, 2.8, canopyMat, 0, 2.18, 1.4, false);
  canopy.rotation.x = 0.16;

  // Swept delta wings + twin angled tail stabilizers
  for (const side of [-1, 1]) {
    const wing = box(g, rt, 3.8, 0.18, 3.2, trimMat, side * 2.55, 1.28, -0.9, castShadow);
    wing.rotation.y = side * 0.34;
    wing.rotation.z = -side * 0.08;
    // Wingtip glowing navigation strip
    box(g, rt, 0.18, 0.12, 1.8, ionMat, side * 4.3, 1.14, -1.7, false);
    // Twin rear ion thruster nacelles
    const pod = cyl(g, rt, 0.52, 0.62, 2.4, 12, armorMat, side * 0.92, 1.38, -3.4, castShadow);
    pod.rotation.x = Math.PI / 2;
    const glow = cyl(g, rt, 0.44, 0.44, 0.18, 12, ionMat, side * 0.92, 1.38, -4.64, false);
    glow.rotation.x = Math.PI / 2;
    // Angled dorsal twin tail fins
    const fin = box(g, rt, 0.14, 1.55, 1.8, armorMat, side * 1.15, 2.42, -2.8, castShadow);
    fin.rotation.z = -side * 0.28;
    // Hydraulic landing gear struts & skids
    box(g, rt, 0.16, 0.95, 0.22, trimMat, side * 1.25, 0.52, -1.2, false);
    box(g, rt, 0.42, 0.12, 1.4, armorMat, side * 1.25, 0.06, -1.2, false);
  }
  box(g, rt, 0.16, 0.95, 0.22, trimMat, 0, 0.52, 2.6, false);
  box(g, rt, 0.45, 0.12, 1.1, armorMat, 0, 0.06, 2.6, false);

  return g;
}

function buildRoyalLuxuryYachtCraft(
  rt: ResourceTracker,
  castShadow: boolean
): THREE.Group {
  const g = new THREE.Group();
  const pearlMat = rt.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#e2e8f0',
      roughness: 0.22,
      metalness: 0.35,
      clearcoat: 0.9,
      clearcoatRoughness: 0.14,
    })
  );
  const obsidianMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.28, metalness: 0.58 })
  );
  const goldMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.26, metalness: 0.88 })
  );
  const glassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1e1b4b',
      emissive: '#c084fc',
      emissiveIntensity: 0.38,
      roughness: 0.12,
      metalness: 0.55,
    })
  );
  const warmGlow = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fde68a',
      emissive: '#fbbf24',
      emissiveIntensity: 1.0,
      roughness: 0.2,
    })
  );

  // Elongated sleek royal yacht hull (9.6m long!)
  box(g, rt, 2.9, 1.55, 7.6, pearlMat, 0, 1.65, 0, castShadow);
  box(g, rt, 2.75, 0.42, 7.4, obsidianMat, 0, 0.72, 0, false);
  box(g, rt, 2.96, 0.14, 7.5, goldMat, 0, 1.48, 0, false);
  // Panoramic salon wraparound tinted glass
  box(g, rt, 2.98, 0.56, 4.6, glassMat, 0, 2.02, 0.5, false);

  // Graceful pointed prow
  const prow = cyl(g, rt, 0.16, 1.38, 3.0, 8, pearlMat, 0, 1.55, 5.2, castShadow);
  prow.rotation.x = Math.PI / 2;
  // Upper luxury deck spine
  box(g, rt, 1.85, 0.52, 4.8, pearlMat, 0, 2.66, -0.4, castShadow);
  box(g, rt, 1.92, 0.08, 4.9, goldMat, 0, 2.94, -0.4, false);

  // Sculpted gull-wing engine nacelles
  for (const side of [-1, 1]) {
    const fin = box(g, rt, 2.6, 0.22, 3.8, pearlMat, side * 2.35, 1.45, -1.6, castShadow);
    fin.rotation.z = side * 0.18;
    const pod = cyl(g, rt, 0.44, 0.48, 3.2, 12, obsidianMat, side * 3.3, 1.72, -1.9, castShadow);
    pod.rotation.x = Math.PI / 2;
    const thruster = cyl(g, rt, 0.36, 0.36, 0.16, 12, warmGlow, side * 3.3, 1.72, -3.55, false);
    thruster.rotation.x = Math.PI / 2;
    // Gold landing pads
    cyl(g, rt, 0.35, 0.48, 0.65, 10, goldMat, side * 1.45, 0.32, -1.8, false);
    cyl(g, rt, 0.35, 0.48, 0.65, 10, goldMat, side * 1.25, 0.32, 2.2, false);
  }

  // Deployed ceremonial crimson boarding ramp on East flank
  const ramp = box(g, rt, 2.2, 0.09, 1.25, rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.72 })
  ), 2.3, 0.45, 1.4, false);
  ramp.rotation.z = -0.36;

  return g;
}

function buildHoverTaxiSquadron(
  rt: ResourceTracker,
  castShadow: boolean
): THREE.Group {
  const fleet = new THREE.Group();
  const cabYellow = rt.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#eab308',
      roughness: 0.26,
      metalness: 0.38,
      clearcoat: 0.85,
    })
  );
  const darkHull = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.38, metalness: 0.62 })
  );
  const glassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#0f172a',
      emissive: '#38bdf8',
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.55,
    })
  );
  const cyanHover = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#22d3ee',
      emissive: '#22d3ee',
      emissiveIntensity: 1.05,
      roughness: 0.2,
    })
  );

  // 3 autonomous sleek hover-taxis parked cleanly in echelon formation on Pad 03
  const taxiOffsets: [number, number, number][] = [
    [-2.5, 0, -1.6],
    [0.2, 0, 0.4],
    [2.6, 0, 2.2],
  ];
  for (const [tx, ty, tz] of taxiOffsets) {
    const cab = new THREE.Group();
    cab.position.set(tx, ty + 0.36, tz);
    cab.rotation.y = 0.45;
    box(cab, rt, 1.65, 0.68, 3.3, cabYellow, 0, 0.52, 0, castShadow);
    box(cab, rt, 1.52, 0.52, 1.9, glassMat, 0, 1.05, 0.1, false);
    box(cab, rt, 1.72, 0.22, 3.4, darkHull, 0, 0.18, 0, false);
    // Glowing roof TAXI beacon + hover repulsor pads
    box(cab, rt, 0.56, 0.18, 0.26, cyanHover, 0, 1.38, 0.15, false);
    for (const [hx, hz] of [
      [-0.78, -1.1],
      [0.78, -1.1],
      [-0.78, 1.1],
      [0.78, 1.1],
    ]) {
      cyl(cab, rt, 0.28, 0.24, 0.12, 10, cyanHover, hx, 0.04, hz, false);
    }
    fleet.add(cab);
  }
  return fleet;
}

function buildHeavyCargoLanderCraft(
  rt: ResourceTracker,
  castShadow: boolean
): THREE.Group {
  const g = new THREE.Group();
  const hullMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.52, metalness: 0.58 })
  );
  const orangeMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.45, metalness: 0.35 })
  );
  const darkSteel = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.48, metalness: 0.72 })
  );
  const thrusterGlow = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fb923c',
      emissive: '#f97316',
      emissiveIntensity: 0.95,
      roughness: 0.22,
    })
  );
  const cockpitGlass = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#0f172a',
      emissive: '#38bdf8',
      emissiveIntensity: 0.35,
      roughness: 0.14,
    })
  );

  // Heavy industrial twin-boom cargo body
  box(g, rt, 3.6, 2.35, 6.2, hullMat, 0, 1.85, 0, castShadow);
  box(g, rt, 3.68, 0.32, 6.25, orangeMat, 0, 2.85, 0, false);
  // Forward armored cockpit bridge
  box(g, rt, 2.4, 1.35, 2.1, darkSteel, 0, 1.75, 3.9, castShadow);
  box(g, rt, 2.15, 0.56, 0.65, cockpitGlass, 0, 2.05, 4.78, false);

  // 4 Heavy VTOL engine nacelles & landing legs
  for (const sx of [-1, 1]) {
    for (const sz of [-2.1, 1.8]) {
      box(g, rt, 1.25, 0.45, 0.95, darkSteel, sx * 2.35, 2.1, sz, castShadow);
      cyl(g, rt, 0.56, 0.68, 1.35, 12, hullMat, sx * 2.95, 1.85, sz, castShadow);
      cyl(g, rt, 0.48, 0.54, 0.16, 12, thrusterGlow, sx * 2.95, 1.12, sz, false);
      cyl(g, rt, 0.22, 0.38, 0.85, 8, darkSteel, sx * 2.25, 0.42, sz, false);
    }
  }

  // Lowered rear loading ramp + 2 magnetized cargo crates
  const ramp = box(g, rt, 2.8, 0.14, 2.4, darkSteel, 0, 0.45, -4.1, false);
  ramp.rotation.x = -0.35;
  box(g, rt, 1.2, 1.05, 1.35, orangeMat, -0.75, 0.55, -5.6, castShadow);
  box(g, rt, 1.15, 0.95, 1.25, hullMat, 0.85, 0.5, -5.8, castShadow);

  return g;
}

// =============================================================================
// REUSABLE CLICKABLE FACILITY BUILDING SHELL (LAYER 5)
// =============================================================================

function buildTransitFacilityBuilding(
  parent: THREE.Object3D,
  rt: ResourceTracker,
  venue: TransitVenueDef,
  maxAnisotropy: number,
  clickables: THREE.Object3D[],
  highlightMap: Map<string, THREE.LineSegments>,
  anchors: ProjectedAnchor[],
  castShadow: boolean
): void {
  const g = new THREE.Group();
  g.position.set(venue.pos.x, 0, venue.pos.z);

  const { w, d, h } = venue.size;
  const ud = { kind: 'venue', venueId: venue.id };

  const facadeTex = rt.trackTex(createFacadeTexture(venue.accent, '#101829', maxAnisotropy));
  const wallMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: facadeTex,
      roughness: 0.48,
      metalness: 0.34,
      envMapIntensity: 0.55,
    })
  );
  const darkMetal = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#141d31', roughness: 0.46, metalness: 0.68 })
  );
  const accentMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: venue.accent,
      emissive: venue.accent,
      emissiveIntensity: 0.85,
      roughness: 0.24,
    })
  );
  const doorGlassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: venue.accent,
      emissiveIntensity: 0.45,
      roughness: 0.16,
      metalness: 0.3,
    })
  );

  // Special soaring silhouette for ATC Control Tower!
  if (venue.archetype === 'atc-tower') {
    // Wide base operations podium
    const podium = box(g, rt, w, 4.4, d, wallMat, 0, 2.2, 0, castShadow);
    podium.userData = ud;
    clickables.push(podium);

    // Tapered central control shaft rising 11m
    const shaft = cyl(g, rt, 2.35, 3.15, 7.6, 8, darkMetal, 0, 8.2, 0, castShadow);
    shaft.userData = ud;
    clickables.push(shaft);

    // Cantilevered 360° panoramic ATC observation cab (canted octagonal glass crown!)
    const cabGlass = cyl(g, rt, 4.45, 3.65, 2.45, 8, doorGlassMat, 0, 12.85, 0, castShadow);
    cabGlass.userData = ud;
    clickables.push(cabGlass);
    cyl(g, rt, 4.75, 4.75, 0.38, 8, darkMetal, 0, 14.22, 0, false);
    cyl(g, rt, 4.6, 4.6, 0.12, 8, accentMat, 0, 11.58, 0, false);

    // Rooftop communications mast + glowing beacon
    cyl(g, rt, 0.14, 0.24, 2.2, 8, darkMetal, 0, 15.4, 0, false);
    const dish = box(g, rt, 2.6, 0.32, 0.36, accentMat, 0, 15.65, 0, false);
    dish.name = 'atcRadarBar';
  } else if (venue.archetype === 'craft-hangar') {
    // Wide arched futuristic Starship Maintenance Hangar!
    const body = box(g, rt, w, h * 0.72, d, wallMat, 0, h * 0.36, 0, castShadow);
    body.userData = ud;
    clickables.push(body);
    // Arched cylindrical hangar roof vault
    const vault = cyl(g, rt, w * 0.5, w * 0.5, d + 0.3, 16, darkMetal, 0, h * 0.72, 0, castShadow);
    vault.rotation.x = Math.PI / 2;
    vault.scale.set(1, 1, 0.42);
    vault.userData = ud;
    clickables.push(vault);
    // Giant illuminated hangar bay doorway facing South apron
    box(g, rt, w * 0.72, h * 0.58, 0.26, doorGlassMat, 0, h * 0.29, d * 0.5 + 0.06, false);
    box(g, rt, w * 0.76, 0.22, 0.38, accentMat, 0, h * 0.60, d * 0.5 + 0.12, false);
  } else {
    // Crisp architectural terminal building with stepped roof crown & accent ribs
    const body = box(g, rt, w, h, d, wallMat, 0, h * 0.5, 0, castShadow);
    body.userData = ud;
    clickables.push(body);

    // Rooftop dark titanium fascia + glowing accent cornice
    box(g, rt, w + 0.45, 0.42, d + 0.45, darkMetal, 0, h + 0.2, 0, false);
    box(g, rt, w + 0.52, 0.12, d + 0.52, accentMat, 0, h - 0.12, 0, false);

    // Distinct architectural roof detail per archetype
    if (venue.archetype === 'gravity-lift') {
      // 4 heavy industrial vertical shaft towers rising on roof
      for (const lx of [-3.4, -1.15, 1.15, 3.4]) {
        box(g, rt, 1.4, 2.2, 2.0, darkMetal, lx, h + 1.1, 0, castShadow);
        box(g, rt, 1.46, 0.16, 2.06, accentMat, lx, h + 1.85, 0, false);
      }
    } else if (venue.archetype === 'rail-control') {
      // Elevated angled radar observation deck on roof
      box(g, rt, w * 0.64, 1.9, d * 0.64, doorGlassMat, 0, h + 1.15, 0, false);
      box(g, rt, w * 0.68, 0.25, d * 0.68, darkMetal, 0, h + 2.2, 0, false);
    } else if (venue.archetype === 'vip-lounge' || venue.archetype === 'vip-sky-lounge') {
      // Gold-rimmed architectural pavilion crown
      box(g, rt, w * 0.76, 0.65, d * 0.76, darkMetal, 0, h + 0.65, 0, false);
      box(g, rt, w * 0.8, 0.12, d * 0.8, accentMat, 0, h + 1.0, 0, false);
    }
  }

  // Crisp Entrance Portal + Illuminated Signboard oriented toward the active track / apron
  const signTex = rt.trackTex(
    createSignBoardTexture(venue.shortName, venue.categoryLabel, venue.accent, maxAnisotropy)
  );
  const signMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: '#ffffff',
      emissiveIntensity: 0.42,
      roughness: 0.32,
    })
  );

  const frontGroup = new THREE.Group();
  if (venue.facing === 'south') {
    frontGroup.position.set(0, 0, d * 0.5 + 0.08);
  } else if (venue.facing === 'north') {
    frontGroup.position.set(0, 0, -d * 0.5 - 0.08);
    frontGroup.rotation.y = Math.PI;
  } else if (venue.facing === 'east') {
    frontGroup.position.set(w * 0.5 + 0.08, 0, 0);
    frontGroup.rotation.y = Math.PI / 2;
  } else {
    frontGroup.position.set(-w * 0.5 - 0.08, 0, 0);
    frontGroup.rotation.y = -Math.PI / 2;
  }

  const faceSpan = venue.facing === 'east' || venue.facing === 'west' ? d : w;
  if (venue.archetype !== 'craft-hangar') {
    // Glowing biometric glass entrance doors + canopy awning
    box(frontGroup, rt, Math.min(3.4, faceSpan * 0.36), 2.85, 0.14, doorGlassMat, 0, 1.44, 0, false);
    box(frontGroup, rt, Math.min(4.2, faceSpan * 0.48), 0.18, 1.25, darkMetal, 0, 3.05, 0.55, false);
    box(frontGroup, rt, Math.min(4.25, faceSpan * 0.485), 0.07, 1.28, accentMat, 0, 2.94, 0.55, false);
  }
  const signW = Math.min(6.4, faceSpan * 0.72);
  const signH = 1.32;
  const signY = venue.archetype === 'atc-tower' ? 4.4 : Math.min(h - 1.15, 5.2);
  const signMesh = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(signW, signH)), signMat);
  signMesh.position.set(0, signY, 0.16);
  signMesh.userData = ud;
  clickables.push(signMesh);
  frontGroup.add(signMesh);
  g.add(frontGroup);

  // Invisible generous click hitbox covering full facility volume
  const hitBox = new THREE.Mesh(
    rt.trackGeo(new THREE.BoxGeometry(w + 0.6, h + 1.2, d + 0.6)),
    rt.trackMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
  );
  hitBox.position.y = (h + 1.2) * 0.5;
  hitBox.userData = ud;
  clickables.push(hitBox);
  g.add(hitBox);

  // Hover / selection crisp wireframe highlight box
  const edges = new THREE.EdgesGeometry(rt.trackGeo(new THREE.BoxGeometry(w + 0.5, h + 0.6, d + 0.5)));
  const wire = new THREE.LineSegments(
    rt.trackGeo(edges),
    rt.trackMat(new THREE.LineBasicMaterial({ color: venue.accent }))
  );
  wire.position.y = (h + 0.6) * 0.5;
  wire.visible = false;
  g.add(wire);
  highlightMap.set(venue.id, wire);

  parent.add(g);

  anchors.push({
    id: `bld:${venue.id}`,
    kind: 'building',
    buildingId: venue.id,
    worldPos: new THREE.Vector3(venue.pos.x, h + 1.35, venue.pos.z),
  });
}

// =============================================================================
// REUSABLE 1:1m CHARACTER RIG & HOTSPOT ORBS
// =============================================================================

function buildTransitCharacterRig(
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
        opacity: 0.56,
        depthWrite: false,
      })
    )
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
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
  baseRing.position.y = 0.03;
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

function buildTransitHotspotOrb(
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

function addDistantImperialSkyline(
  root: THREE.Group,
  rt: ResourceTracker,
  innerRadius: number,
  spireCount: number
): void {
  const spireGeo = rt.trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const spireMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#0d152b', roughness: 0.65, metalness: 0.45 })
  );
  const beaconGeo = rt.trackGeo(new THREE.BoxGeometry(1, 0.35, 1));
  const beaconMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#7dd3fc',
      emissive: '#38bdf8',
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );
  const spires = new THREE.InstancedMesh(spireGeo, spireMat, spireCount);
  const beacons = new THREE.InstancedMesh(beaconGeo, beaconMat, spireCount);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < spireCount; i++) {
    const a = (i / spireCount) * Math.PI * 2;
    const rad = innerRadius + (i % 5) * 11;
    const sw = 4.2 + (i % 4) * 1.8;
    const sh = 34 + ((i * 13) % 42);
    const baseY = -36;
    const topY = baseY + sh;
    dummy.position.set(Math.cos(a) * rad, baseY + sh * 0.5, Math.sin(a) * rad);
    dummy.scale.set(sw, sh, sw);
    dummy.rotation.y = (i % 6) * 0.24;
    dummy.updateMatrix();
    spires.setMatrixAt(i, dummy.matrix);

    dummy.position.set(Math.cos(a) * rad, topY + 0.2, Math.sin(a) * rad);
    dummy.scale.set(sw * 0.85, 1, sw * 0.85);
    dummy.updateMatrix();
    beacons.setMatrixAt(i, dummy.matrix);
  }
  spires.instanceMatrix.needsUpdate = true;
  beacons.instanceMatrix.needsUpdate = true;
  spires.computeBoundingSphere();
  beacons.computeBoundingSphere();
  root.add(spires, beacons);
}

// =============================================================================
// LAYER 5 BUILDER: FUTURISTIC MAGLEV STATION OR EXPANSIVE AIRCRAFT SKYPORT
// =============================================================================

export function buildTransitDistrictExterior3D(
  spec: TransitDistrictSpec,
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

  const lenX = spec.streetLength;
  const widZ = spec.streetWidth;
  const halfX = lenX * 0.5;
  const halfZ = widZ * 0.5;

  // 1) Nocturnal Panoramic Star Sky Dome + Distant Imperial Skyline Spires
  const skyDome = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(210, 28, 18)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        map: rt.trackTex(createStarSkyDomeTexture(spec.style)),
        side: THREE.BackSide,
        depthWrite: false,
      })
    )
  );
  root.add(skyDome);
  addDistantImperialSkyline(root, rt, spec.style === 'aircraft-skyport' ? 58 : 48, 40);

  // 2) Honed Anti-Glare Main Floor Deck
  const floorPbr = createConcourseFloorTextures(spec.style, maxAnisotropy);
  rt.trackTex(floorPbr.map);
  rt.trackTex(floorPbr.bumpMap);
  rt.trackTex(floorPbr.roughnessMap);

  const floorMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(lenX, widZ)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        map: floorPbr.map,
        bumpMap: floorPbr.bumpMap,
        bumpScale: 0.02,
        roughnessMap: floorPbr.roughnessMap,
        roughness: 0.88,
        metalness: 0.06,
        envMapIntensity: 0.26,
      })
    )
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Shared architectural materials
  const titaniumMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.38, metalness: 0.72 })
  );
  const brightSteelMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.34, metalness: 0.78 })
  );
  const cyanGlowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#67e8f9',
      emissive: '#06b6d4',
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  const amberGlowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fde68a',
      emissive: '#f59e0b',
      emissiveIntensity: 0.9,
      roughness: 0.22,
    })
  );
  const emeraldGlowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#6ee7b7',
      emissive: '#10b981',
      emissiveIntensity: 0.92,
      roughness: 0.22,
    })
  );
  const safetyGlassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#93c5fd',
      emissive: '#1d4ed8',
      emissiveIntensity: 0.12,
      roughness: 0.14,
      metalness: 0.22,
      envMapIntensity: 0.45,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  // Structural skyscraper deck pedestal beneath the platform
  box(root, rt, lenX + 1.2, 2.2, widZ + 1.2, titaniumMat, 0, -1.12, 0, false);
  box(root, rt, lenX + 1.35, 0.16, widZ + 1.35, cyanGlowMat, 0, -0.06, 0, false);

  // =========================================================================
  // STYLE A: FUTURISTIC MAGLEV TRAIN STATION (64m x 38m)
  // =========================================================================
  if (spec.style === 'maglev-station') {
    const trackPitMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#050912', roughness: 0.85, metalness: 0.25 })
    );
    const yellowLineMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#ca8a04',
        emissiveIntensity: 0.32,
        roughness: 0.55,
      })
    );

    // Central Maglev Track Bed spanning beyond station ends (82m long!)
    box(root, rt, 82, 0.12, 10.6, trackPitMat, 0, 0.04, 0, false);
    // Central illuminated station divider spine between Track A & Track B
    box(root, rt, 64, 0.42, 1.35, titaniumMat, 0, 0.24, 0, false);
    box(root, rt, 64, 0.08, 0.28, cyanGlowMat, 0, 0.48, 0, false);

    // Dual Electromagnetic Maglev Guideways (Track A at Z = -3.1, Track B at Z = +3.1)
    const coilCount = 34;
    const coilGeo = rt.trackGeo(new THREE.BoxGeometry(0.55, 0.14, 2.2));
    const coilMeshN = new THREE.InstancedMesh(coilGeo, cyanGlowMat, coilCount);
    const coilMeshS = new THREE.InstancedMesh(coilGeo, cyanGlowMat, coilCount);
    const dummy = new THREE.Object3D();

    for (const tz of [-3.1, 3.1]) {
      // Twin raised steel guideway beams
      box(root, rt, 82, 0.22, 0.42, brightSteelMat, 0, 0.16, tz - 0.85, false);
      box(root, rt, 82, 0.22, 0.42, brightSteelMat, 0, 0.16, tz + 0.85, false);
      // Continuous glowing cyan magnetic levitation strip down center of guideway
      box(root, rt, 82, 0.08, 0.36, cyanGlowMat, 0, 0.14, tz, false);
    }

    for (let i = 0; i < coilCount; i++) {
      const cx = -39 + i * 2.36;
      dummy.position.set(cx, 0.11, -3.1);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      coilMeshN.setMatrixAt(i, dummy.matrix);
      dummy.position.set(cx, 0.11, 3.1);
      dummy.updateMatrix();
      coilMeshS.setMatrixAt(i, dummy.matrix);
    }
    coilMeshN.instanceMatrix.needsUpdate = true;
    coilMeshS.instanceMatrix.needsUpdate = true;
    coilMeshN.computeBoundingSphere();
    coilMeshS.computeBoundingSphere();
    root.add(coilMeshN, coilMeshS);

    // Platform Yellow-Cyan Tactile Safety Edges & Full-Length Glass Platform Screen Doors (PSDs!)
    for (const side of [-1, 1]) {
      const edgeZ = side * 5.35;
      box(root, rt, lenX - 2, 0.03, 0.32, yellowLineMat, 0, 0.025, edgeZ + side * 0.38, false);
      box(root, rt, lenX - 2, 0.12, 0.14, titaniumMat, 0, 2.32, edgeZ, false);
      box(root, rt, lenX - 2, 0.06, 0.08, side === 1 ? emeraldGlowMat : cyanGlowMat, 0, 2.42, edgeZ, false);
      // Translucent glass screen barrier panels + vertical titanium mullions
      for (let x = -28; x <= 28; x += 4.0) {
        box(root, rt, 0.14, 2.36, 0.16, brightSteelMat, x, 1.18, edgeZ, false);
        if (x < 28) {
          // Leave clean boarding gaps near docked train doors on South platform
          const isBoardingGap = side === 1 && Math.abs(x + 2) < 11 && Math.abs(x % 8) < 1;
          if (!isBoardingGap) {
            box(root, rt, 3.72, 2.15, 0.06, safetyGlassMat, x + 2.0, 1.12, edgeZ, false);
          }
        }
      }
    }

    // 2 SLEEK FUTURISTIC MAGLEV BULLET TRAINS!
    // Train 1 (North Track, Z = -3.1): Animated high-speed Express gliding smoothly across the station!
    const expressTrain = buildCompositeMaglevTrain(rt, '#e2e8f0', '#22d3ee', castShadow);
    expressTrain.position.set(-14, 0.18, -3.1);
    root.add(expressTrain);
    animatedProps.push({
      kind: 'maglevTrain',
      mesh: expressTrain,
      speed: 7.5,
      angle: 0,
      rangeX: 28,
    });

    // Train 2 (South Track, Z = +3.1): Imperial Royal Express docked smoothly at Platform B for boarding!
    const dockedTrain = buildCompositeMaglevTrain(rt, '#f8fafc', '#f5c542', castShadow);
    dockedTrain.position.set(1.5, 0.18, 3.1);
    root.add(dockedTrain);

    // West & East Tunnel Portal Arches framing the exiting Maglev tracks
    for (const px of [-halfX, halfX]) {
      box(root, rt, 1.2, 8.2, 1.2, titaniumMat, px, 4.1, -5.8, castShadow);
      box(root, rt, 1.2, 8.2, 1.2, titaniumMat, px, 4.1, 5.8, castShadow);
      box(root, rt, 1.35, 1.1, 13.0, titaniumMat, px, 8.2, 0, castShadow);
      box(root, rt, 1.42, 0.18, 12.6, cyanGlowMat, px, 7.65, 0, false);
    }

    // SOARING CURVED TITANIUM-GLASS VAULTED STATION ROOF ARCHES (Unobstructed view!)
    const skylightGlass = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#93c5fd',
        emissive: '#1e3a8a',
        emissiveIntensity: 0.08,
        roughness: 0.14,
        metalness: 0.2,
        transparent: true,
        opacity: 0.11,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    for (let ax = -27; ax <= 27; ax += 9) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ax, 0, -halfZ + 0.5),
        new THREE.Vector3(ax, 8.5, -halfZ + 1.4),
        new THREE.Vector3(ax, 13.2, -9.5),
        new THREE.Vector3(ax, 14.6, 0),
        new THREE.Vector3(ax, 13.2, 9.5),
        new THREE.Vector3(ax, 8.5, halfZ - 1.4),
        new THREE.Vector3(ax, 0, halfZ - 0.5),
      ]);
      const rib = new THREE.Mesh(
        rt.trackGeo(new THREE.TubeGeometry(archCurve, 32, 0.24, 8, false)),
        brightSteelMat
      );
      root.add(rib);
    }
    // Longitudinal structural crown spines + airy skylight ribbon along the ridge
    for (const rz of [-8.5, 0, 8.5]) {
      const ry = rz === 0 ? 14.6 : 13.35;
      box(root, rt, 56, 0.22, 0.28, brightSteelMat, 0, ry, rz, false);
      box(root, rt, 56, 0.08, 0.12, cyanGlowMat, 0, ry - 0.14, rz, false);
    }
    box(root, rt, 54, 0.08, 17.0, skylightGlass, 0, 14.2, 0, false);

    // ELEVATED GLASS SKYBRIDGE CONCOURSE spanning over both tracks at X = 0
    box(root, rt, 5.4, 0.34, 15.2, titaniumMat, 0, 5.2, 0, castShadow);
    for (const sx of [-2.6, 2.6]) {
      box(root, rt, 0.08, 1.15, 14.8, safetyGlassMat, sx, 5.95, 0, false);
      box(root, rt, 0.14, 0.08, 14.8, cyanGlowMat, sx, 6.52, 0, false);
    }
    // Twin sleek angled escalator ramps linking skybridge to North & South concourses
    for (const side of [-1, 1]) {
      const ramp = box(root, rt, 2.2, 0.28, 6.2, titaniumMat, 3.6 * side, 2.6, side * 8.2, castShadow);
      ramp.rotation.x = side * 0.72;
    }

    // Giant Suspended Double-Sided Holographic Departure Timetable Board!
    const ttTex = rt.trackTex(createTimetableBoardTexture(maxAnisotropy));
    const ttMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        map: ttTex,
        emissiveMap: ttTex,
        emissive: '#ffffff',
        emissiveIntensity: 0.52,
        roughness: 0.25,
      })
    );
    box(root, rt, 0.32, 3.2, 6.2, titaniumMat, -2.9, 7.6, 0, false);
    const ttFaceW = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(5.9, 2.95)), ttMat);
    ttFaceW.position.set(-3.1, 7.6, 0);
    ttFaceW.rotation.y = -Math.PI / 2;
    root.add(ttFaceW);
    const ttFaceE = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(5.9, 2.95)), ttMat);
    ttFaceE.position.set(3.1, 7.6, 0);
    ttFaceE.rotation.y = Math.PI / 2;
    root.add(ttFaceE);

    // Sleek Commuter Benches & Glowing Platform Bollards along North & South walkways
    for (const side of [-1, 1]) {
      const bz = side * 8.4;
      for (const bx of [-24, -10.5, 10.5, 24]) {
        box(root, rt, 2.8, 0.14, 0.72, brightSteelMat, bx, 0.48, bz, castShadow);
        box(root, rt, 0.18, 0.44, 0.62, titaniumMat, bx - 1.1, 0.22, bz, false);
        box(root, rt, 0.18, 0.44, 0.62, titaniumMat, bx + 1.1, 0.22, bz, false);
        // Wayfinding light pylon beside bench
        cyl(root, rt, 0.08, 0.1, 2.5, 8, titaniumMat, bx + 2.1, 1.25, bz, false);
        cyl(root, rt, 0.11, 0.11, 0.35, 8, cyanGlowMat, bx + 2.1, 2.45, bz, false);
      }
      // Recessed subtle floor wayfinding LED runner strip leading commuters cleanly along platform
      box(root, rt, lenX - 8, 0.025, 0.12, side === -1 ? cyanGlowMat : amberGlowMat, 0, 0.02, side * 10.1, false);
    }

    // Perimeter Panoramic Glass Curtain Walls along North & South station flanks (open views to Imperial skyline!)
    const perimeterGlassMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#93c5fd',
        emissive: '#1e3a8a',
        emissiveIntensity: 0.1,
        roughness: 0.14,
        metalness: 0.24,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    for (const side of [-1, 1]) {
      const wz = side * (halfZ - 0.18);
      // Low dark titanium curb rail + tall panoramic glass wall between the sweeping arch ribs
      box(root, rt, lenX - 2, 0.72, 0.28, titaniumMat, 0, 0.36, wz, false);
      box(root, rt, lenX - 2, 0.08, 0.32, cyanGlowMat, 0, 0.76, wz, false);
      box(root, rt, lenX - 2.4, 6.2, 0.06, perimeterGlassMat, 0, 3.9, wz, false);
      box(root, rt, lenX - 2, 0.24, 0.3, brightSteelMat, 0, 7.1, wz, false);
    }

    // Suspended Illuminated Platform Signage Boards (Platform A & Platform B)
    const platSignConfigs: [number, number, string, string, string][] = [
      [-15, -6.4, 'SÂN GA A · TUYẾN HỌC VIỆN', 'PRENN · LIERRE · BOUCLIER · 620 KM/H', '#22d3ee'],
      [15, 6.4, 'SÂN GA B · HOÀNG CUNG EXPRESS', 'TOA HẠNG NHẤT · TỨ ĐẠI GIA TỘC', '#f5c542'],
    ];
    for (const [sx, sz, title, sub, acc] of platSignConfigs) {
      const pTex = rt.trackTex(createSignBoardTexture(title, sub, acc, maxAnisotropy));
      const pMat = rt.trackMat(
        new THREE.MeshStandardMaterial({
          map: pTex,
          emissiveMap: pTex,
          emissive: '#ffffff',
          emissiveIntensity: 0.45,
          roughness: 0.28,
        })
      );
      // Suspension rods hanging down from vaulted roof ribs
      cyl(root, rt, 0.04, 0.04, 4.6, 6, brightSteelMat, sx - 2.2, 7.4, sz, false);
      cyl(root, rt, 0.04, 0.04, 4.6, 6, brightSteelMat, sx + 2.2, 7.4, sz, false);
      box(root, rt, 5.6, 1.25, 0.22, titaniumMat, sx, 4.85, sz, false);
      const faceF = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(5.35, 1.08)), pMat);
      faceF.position.set(sx, 4.85, sz + 0.13);
      root.add(faceF);
      const faceB = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(5.35, 1.08)), pMat);
      faceB.position.set(sx, 4.85, sz - 0.13);
      faceB.rotation.y = Math.PI;
      root.add(faceB);
    }

    // =========================================================================
    // 6 OPEN-PLAN FUTURISTIC STATION AMENITIES (ZERO BOX BUILDINGS INSIDE!)
    // =========================================================================
    const goldAccentMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.28, metalness: 0.88 })
    );
    const velvetLoungeMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.82, metalness: 0.06 })
    );
    const orangeGlowMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fb923c',
        emissive: '#f97316',
        emissiveIntensity: 0.95,
        roughness: 0.22,
      })
    );
    const roseGlowMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fb7185',
        emissive: '#f43f5e',
        emissiveIntensity: 0.9,
        roughness: 0.22,
      })
    );

    // 1) NORTH-WEST: Open Row of 8 Biometric Optical Ticket Turnstiles + Holo Route Orb (x = -18.5, z = -12.8)
    for (let i = 0; i < 8; i++) {
      const gx = -24.5 + i * 1.7;
      box(root, rt, 0.22, 1.02, 1.55, brightSteelMat, gx, 0.51, -12.6, castShadow);
      box(root, rt, 0.24, 0.08, 1.48, cyanGlowMat, gx, 1.04, -12.6, false);
      if (i < 7) {
        box(root, rt, 1.25, 0.72, 0.05, safetyGlassMat, gx + 0.85, 0.52, -12.6, false);
      }
    }
    // 3 Slim self-service holographic ticket kiosks behind the turnstile row
    for (const kx of [-22.5, -18.5, -14.5]) {
      box(root, rt, 0.95, 2.05, 0.42, titaniumMat, kx, 1.02, -15.2, castShadow);
      box(root, rt, 0.78, 0.95, 0.06, cyanGlowMat, kx, 1.4, -14.96, false);
    }
    // Floating rotating 3D Imperial Maglev Network Holo-Orb on sleek waist-high plinth
    cyl(root, rt, 0.75, 0.9, 0.85, 16, titaniumMat, -18.5, 0.42, -10.8, castShadow);
    const routeOrb = new THREE.Mesh(
      rt.trackGeo(new THREE.IcosahedronGeometry(0.62, 1)),
      rt.trackMat(new THREE.MeshBasicMaterial({ color: '#38bdf8', wireframe: true }))
    );
    routeOrb.position.set(-18.5, 1.75, -10.8);
    root.add(routeOrb);
    animatedProps.push({ kind: 'spin', mesh: routeOrb, speed: 0.65, angle: 0 });

    // 2) NORTH-CENTER: Open-Plan VIP Waiting Deck (Low curved obsidian-gold divider, velvet sofas — NO box walls!)
    box(root, rt, 12.6, 0.14, 5.4, titaniumMat, 0, 0.07, -13.2, false);
    box(root, rt, 12.75, 0.05, 5.55, goldAccentMat, 0, 0.14, -13.2, false);
    // Low decorative 1.2m acoustic privacy screen along back edge only
    box(root, rt, 11.4, 1.25, 0.18, titaniumMat, 0, 0.72, -15.6, castShadow);
    box(root, rt, 11.45, 0.08, 0.22, goldAccentMat, 0, 1.38, -15.6, false);
    // Two sleek open velvet lounge zones + smoked-glass low tea tables
    for (const sx of [-3.4, 3.4]) {
      box(root, rt, 3.6, 0.52, 1.15, velvetLoungeMat, sx, 0.36, -14.1, castShadow);
      box(root, rt, 3.6, 0.82, 0.24, velvetLoungeMat, sx, 0.68, -14.6, castShadow);
      box(root, rt, 1.8, 0.12, 0.95, safetyGlassMat, sx, 0.56, -12.5, false);
      box(root, rt, 0.45, 0.42, 0.45, goldAccentMat, sx, 0.32, -12.5, false);
    }
    // Sleek VIP slim gold departure totem
    box(root, rt, 0.85, 2.35, 0.26, titaniumMat, 0, 1.25, -14.2, castShadow);
    box(root, rt, 0.72, 1.35, 0.06, amberGlowMat, 0, 1.55, -14.05, false);

    // 3) NORTH-EAST: Open Curved Rail Telemetry Dispatch Desk (x = 18.5, z = -12.8)
    box(root, rt, 6.2, 1.02, 1.85, titaniumMat, 18.5, 0.51, -13.2, castShadow);
    box(root, rt, 6.3, 0.07, 1.92, cyanGlowMat, 18.5, 1.04, -13.2, false);
    // 3 Angled floating holographic rail-monitoring consoles rising above the open desk
    for (let i = -1; i <= 1; i++) {
      const scr = box(root, rt, 1.65, 0.95, 0.06, safetyGlassMat, 18.5 + i * 1.95, 1.72, -13.4, false);
      scr.rotation.x = -0.18;
      scr.rotation.y = -i * 0.22;
      const bar = box(root, rt, 1.5, 0.08, 0.08, i === 0 ? emeraldGlowMat : cyanGlowMat, 18.5 + i * 1.95, 1.32, -13.34, false);
      bar.rotation.y = -i * 0.22;
    }

    // 4) SOUTH-WEST: Open Biometric Security Arch & Baggage Scanner Lane (x = -18.5, z = 12.6)
    for (const ax of [-21.5, -17.5]) {
      // Slim open portal frame (no enclosed booth)
      box(root, rt, 0.22, 2.45, 0.65, titaniumMat, ax - 0.85, 1.22, 12.6, castShadow);
      box(root, rt, 0.22, 2.45, 0.65, titaniumMat, ax + 0.85, 1.22, 12.6, castShadow);
      box(root, rt, 1.95, 0.22, 0.68, titaniumMat, ax, 2.45, 12.6, castShadow);
      box(root, rt, 1.75, 0.08, 0.14, roseGlowMat, ax, 2.32, 12.6, false);
    }
    // Low sleek open luggage scanner belt beside the arches
    box(root, rt, 4.4, 0.72, 1.25, titaniumMat, -13.5, 0.36, 12.6, castShadow);
    box(root, rt, 1.5, 1.35, 1.38, brightSteelMat, -13.5, 1.08, 12.6, castShadow);
    box(root, rt, 1.56, 0.1, 1.42, cyanGlowMat, -13.5, 1.76, 12.6, false);

    // 5) SOUTH-CENTER: Open Curved Futuristic Station Espresso Bar Island (x = 0, z = 12.6 — ZERO walls!)
    cyl(root, rt, 3.6, 3.75, 1.04, 24, titaniumMat, 0, 0.52, 12.8, castShadow);
    cyl(root, rt, 3.72, 3.72, 0.08, 24, amberGlowMat, 0, 1.06, 12.8, false);
    // Chrome futuristic espresso tower + backlit pastry glass case on the island counter
    box(root, rt, 1.85, 0.72, 0.75, brightSteelMat, -0.9, 1.44, 12.8, castShadow);
    box(root, rt, 1.65, 0.58, 0.82, safetyGlassMat, 1.25, 1.38, 12.8, false);
    // Suspended circular glowing café halo light ring floating above the open island
    const cafeHalo = new THREE.Mesh(
      rt.trackGeo(new THREE.TorusGeometry(3.2, 0.09, 10, 36)),
      amberGlowMat
    );
    cafeHalo.rotation.x = Math.PI / 2;
    cafeHalo.position.set(0, 4.15, 12.8);
    root.add(cafeHalo);
    // 5 Sleek slim bar stools curving around the front side of the open island
    for (let i = 0; i < 5; i++) {
      const ang = Math.PI * 0.2 + (i / 4) * Math.PI * 0.6;
      const sx = Math.cos(ang) * 4.45;
      const sz = 12.8 - Math.sin(ang) * 4.45;
      cyl(root, rt, 0.24, 0.22, 0.08, 12, goldAccentMat, sx, 0.74, sz, false);
      cyl(root, rt, 0.05, 0.16, 0.72, 10, brightSteelMat, sx, 0.36, sz, false);
    }

    // 6) SOUTH-EAST: 4 Recessed Gravity-Lift Elevator Portals Embedded Flush into the South Perimeter Wall!
    for (let i = 0; i < 4; i++) {
      const lx = 13.4 + i * 3.4;
      const lz = halfZ - 0.36;
      // Flush heavy titanium door surround + glowing amber downward depth strip
      box(root, rt, 2.45, 3.35, 0.32, titaniumMat, lx, 1.68, lz, castShadow);
      box(root, rt, 1.85, 2.82, 0.12, brightSteelMat, lx, 1.42, lz - 0.14, false);
      box(root, rt, 2.52, 0.12, 0.36, orangeGlowMat, lx, 3.38, lz - 0.04, false);
      box(root, rt, 0.08, 2.75, 0.16, orangeGlowMat, lx, 1.42, lz - 0.19, false);
    }

    // 6 Interactive Floating Hotspot Orbs for inspecting every open zone of the station!
    for (const hs of MAGLEV_STATION_HOTSPOTS) {
      buildTransitHotspotOrb(root, rt, hs, clickableMeshes, projectedAnchors);
    }

    // Local Intimate Station Atmosphere Lights (warm-cool contrast)
    const l1 = new THREE.PointLight('#38bdf8', 1.45, 30, 1.8);
    l1.position.set(-14, 7.5, 0);
    const l2 = new THREE.PointLight('#fde68a', 1.35, 30, 1.8);
    l2.position.set(14, 7.5, 0);
    const l3 = new THREE.PointLight('#f59e0b', 1.15, 18, 1.8);
    l3.position.set(0, 4.6, 12.6);
    root.add(l1, l2, l3);
  } else {
    // =========================================================================
    // STYLE B: EXPANSIVE OPEN-AIR IMPERIAL AIRCRAFT SKYPORT (76m x 56m)
    // =========================================================================
    const taxiLineMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#ca8a04',
        emissiveIntensity: 0.35,
        roughness: 0.52,
      })
    );
    const cyanGuideMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 0.52,
        roughness: 0.4,
      })
    );

    // Wide Painted Aviation Taxiway Grid crossing the huge open apron
    // Central North-South Main Taxiway Spine (X = 0)
    box(root, rt, 0.35, 0.025, 42, taxiLineMat, 0, 0.018, 4.5, false);
    box(root, rt, 0.16, 0.022, 42, cyanGuideMat, -4.6, 0.016, 4.5, false);
    box(root, rt, 0.16, 0.022, 42, cyanGuideMat, 4.6, 0.016, 4.5, false);
    // Cross-Apron East-West Taxiway (Z = +4.5)
    box(root, rt, 52, 0.025, 0.35, taxiLineMat, 0, 0.018, 4.5, false);

    // 4 SPACIOUS ILLUMINATED CIRCULAR LANDING PADS + 4 CUSTOM SPACECRAFT!
    const padConfigs: {
      code: string;
      label: string;
      x: number;
      z: number;
      accent: string;
      craft: 'interceptor' | 'yacht' | 'taxi' | 'cargo';
    }[] = [
      { code: 'PAD 01', label: 'TUẦN TRA QUÂN ĐỘI', x: -14.5, z: -3.5, accent: '#38bdf8', craft: 'interceptor' },
      { code: 'PAD 02', label: 'CẦU ĐÁP VIP QUÝ TỘC', x: 14.5, z: -3.5, accent: '#e5b949', craft: 'yacht' },
      { code: 'PAD 03', label: 'BẾN TAXI KHÔNG GIAN', x: -14.5, z: 12.5, accent: '#facc15', craft: 'taxi' },
      { code: 'PAD 04', label: 'TÀU VẬN TẢI HÀNG', x: 14.5, z: 12.5, accent: '#fb923c', craft: 'cargo' },
    ];

    for (const pad of padConfigs) {
      const padTex = rt.trackTex(
        createLandingPadDecalTexture(pad.code, pad.label, pad.accent, maxAnisotropy)
      );
      const padDisc = new THREE.Mesh(
        rt.trackGeo(new THREE.CircleGeometry(6.4, 48)),
        rt.trackMat(
          new THREE.MeshStandardMaterial({
            map: padTex,
            roughness: 0.82,
            metalness: 0.08,
            envMapIntensity: 0.26,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          })
        )
      );
      padDisc.rotation.x = -Math.PI / 2;
      padDisc.position.set(pad.x, 0.025, pad.z);
      padDisc.receiveShadow = true;
      root.add(padDisc);

      // Glowing 3D Perimeter Containment Ring around each landing pad
      const padRing = new THREE.Mesh(
        rt.trackGeo(new THREE.TorusGeometry(6.5, 0.08, 8, 48)),
        rt.trackMat(
          new THREE.MeshStandardMaterial({
            color: pad.accent,
            emissive: pad.accent,
            emissiveIntensity: 0.88,
            roughness: 0.22,
          })
        )
      );
      padRing.rotation.x = Math.PI / 2;
      padRing.position.set(pad.x, 0.07, pad.z);
      root.add(padRing);

      // 4 Corner Approach Beacon Pylons + Angled Exhaust Blast Deflector behind each pad
      for (const [bx, bz] of [
        [-6.6, -6.6],
        [6.6, -6.6],
        [-6.6, 6.6],
        [6.6, 6.6],
      ]) {
        cyl(root, rt, 0.14, 0.2, 0.72, 8, titaniumMat, pad.x + bx, 0.36, pad.z + bz, false);
        cyl(
          root,
          rt,
          0.16,
          0.16,
          0.22,
          8,
          rt.trackMat(
            new THREE.MeshStandardMaterial({
              color: pad.accent,
              emissive: pad.accent,
              emissiveIntensity: 1.0,
            })
          ),
          pad.x + bx,
          0.8,
          pad.z + bz,
          false
        );
      }
      const deflector = box(root, rt, 4.8, 1.35, 0.22, titaniumMat, pad.x, 0.62, pad.z - 6.85, castShadow);
      deflector.rotation.x = -0.35;

      // Place the unique custom-built futuristic aircraft right onto its pad!
      let craft: THREE.Group;
      if (pad.craft === 'interceptor') {
        craft = buildMilitaryInterceptorCraft(rt, castShadow);
        craft.rotation.y = 0.22;
      } else if (pad.craft === 'yacht') {
        craft = buildRoyalLuxuryYachtCraft(rt, castShadow);
        craft.rotation.y = -0.2;
      } else if (pad.craft === 'taxi') {
        craft = buildHoverTaxiSquadron(rt, castShadow);
      } else {
        craft = buildHeavyCargoLanderCraft(rt, castShadow);
        craft.rotation.y = 0.18;
      }
      craft.position.set(pad.x, 0.04, pad.z);
      root.add(craft);
    }

    // NORTH IMPERIAL SKYPORT GATEWAY ARCH (Connecting back toward Maglev Station at X = 0, Z = -23.5)
    box(root, rt, 1.0, 8.6, 1.2, titaniumMat, -5.8, 4.3, -23.5, castShadow);
    box(root, rt, 1.0, 8.6, 1.2, titaniumMat, 5.8, 4.3, -23.5, castShadow);
    box(root, rt, 13.2, 1.25, 1.5, titaniumMat, 0, 8.6, -23.5, castShadow);
    const gateSignTex = rt.trackTex(
      createSignBoardTexture(spec.gateTitle, spec.gateSubtitle, '#38bdf8', maxAnisotropy)
    );
    const gateSign = new THREE.Mesh(
      rt.trackGeo(new THREE.PlaneGeometry(11.6, 1.9)),
      rt.trackMat(
        new THREE.MeshStandardMaterial({
          map: gateSignTex,
          emissiveMap: gateSignTex,
          emissive: '#ffffff',
          emissiveIntensity: 0.48,
          roughness: 0.28,
        })
      )
    );
    gateSign.position.set(0, 8.6, -22.7);
    root.add(gateSign);

    // SOUTH CANTILEVERED AERIAL APPROACH RUNWAY PIER (Extending out over the starry sky cliff!)
    box(root, rt, 16.0, 0.65, 10.5, titaniumMat, 0, -0.3, halfZ + 5.1, false);
    for (let i = 0; i < 4; i++) {
      const cz = halfZ + 1.4 + i * 2.4;
      box(root, rt, 5.4 - i * 0.6, 0.08, 0.42, cyanGlowMat, 0, 0.06, cz, false);
      cyl(root, rt, 0.16, 0.2, 1.2, 8, amberGlowMat, -7.2, 0.6, cz, false);
      cyl(root, rt, 0.16, 0.2, 1.2, 8, amberGlowMat, 7.2, 0.6, cz, false);
    }

    // Perimeter Sky-Edge Glass Wind Barrier & Glowing Forcefield Pylons (South, West & East edges)
    const beaconGeo = rt.trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 1.4, 8));
    const edgeCoords: [number, number][] = [];
    for (let x = -halfX + 2; x <= halfX - 2; x += 6) {
      if (Math.abs(x) < 8.5) continue; // Keep South approach runway open!
      edgeCoords.push([x, halfZ - 0.35]);
    }
    const edgePylons = new THREE.InstancedMesh(beaconGeo, brightSteelMat, edgeCoords.length);
    const edgeGlows = new THREE.InstancedMesh(
      rt.trackGeo(new THREE.SphereGeometry(0.16, 8, 8)),
      cyanGlowMat,
      edgeCoords.length
    );
    const dummy = new THREE.Object3D();
    edgeCoords.forEach(([ex, ez], idx) => {
      dummy.position.set(ex, 0.7, ez);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      edgePylons.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(ex, 1.5, ez);
      dummy.updateMatrix();
      edgeGlows.setMatrixAt(idx, dummy.matrix);
    });
    edgePylons.instanceMatrix.needsUpdate = true;
    edgeGlows.instanceMatrix.needsUpdate = true;
    edgePylons.computeBoundingSphere();
    edgeGlows.computeBoundingSphere();
    root.add(edgePylons, edgeGlows);

    // Translucent panoramic wind-forcefield glass along South rim flanks
    box(root, rt, halfX - 9.5, 1.35, 0.08, safetyGlassMat, -(halfX + 8.5) * 0.5, 0.68, halfZ - 0.35, false);
    box(root, rt, halfX - 9.5, 1.35, 0.08, safetyGlassMat, (halfX + 8.5) * 0.5, 0.68, halfZ - 0.35, false);

    // LIVE ANIMATED AERIAL TRAFFIC: 3 Orbiting Starcraft + 1 Hovering Inbound Approach Shuttle!
    const inboundShuttle = buildMilitaryInterceptorCraft(rt, false);
    inboundShuttle.scale.setScalar(0.82);
    inboundShuttle.position.set(0, 6.2, halfZ + 6.5);
    inboundShuttle.rotation.y = Math.PI;
    root.add(inboundShuttle);
    animatedProps.push({
      kind: 'bob',
      mesh: inboundShuttle,
      speed: 1.25,
      angle: 0.4,
      baseY: 6.2,
    });

    for (let i = 0; i < 3; i++) {
      const flyer = new THREE.Group();
      box(flyer, rt, 3.6, 0.72, 1.5, brightSteelMat, 0, 0, 0, false);
      box(flyer, rt, 0.35, 0.24, 1.2, cyanGlowMat, 1.85, 0, 0, false);
      box(flyer, rt, 0.35, 0.24, 1.2, amberGlowMat, -1.85, 0, 0, false);
      root.add(flyer);
      animatedProps.push({
        kind: 'orbitCar',
        mesh: flyer,
        radius: 44 + i * 7.5,
        height: 11.5 + i * 3.8,
        speed: (i % 2 === 0 ? 1 : -1) * (0.18 + i * 0.04),
        angle: i * 2.1,
      });
    }

    // Gentle Apron Pool Lights
    const pl1 = new THREE.PointLight('#38bdf8', 1.35, 36, 1.8);
    pl1.position.set(-14.5, 9, 4.5);
    const pl2 = new THREE.PointLight('#fde68a', 1.25, 36, 1.8);
    pl2.position.set(14.5, 9, 4.5);
    root.add(pl1, pl2);
  }

  // 3) Build All 6 Clickable Facility Buildings on Layer 5 (Clicking opens Layer 6!)
  for (const venue of spec.venues) {
    buildTransitFacilityBuilding(
      root,
      rt,
      venue,
      maxAnisotropy,
      clickableMeshes,
      buildingHighlightBoxes,
      projectedAnchors,
      castShadow
    );
  }

  // Spin ATC radar bar smoothly if present
  const radarObj = root.getObjectByName('atcRadarBar');
  if (radarObj) {
    animatedProps.push({ kind: 'spin', mesh: radarObj, speed: 1.15, angle: 0 });
  }

  // 4) Walkable 1:1m Characters on the Layer 5 Deck
  for (const tok of charTokens) {
    characterRigs.push(
      buildTransitCharacterRig(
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

  // Move reticle & guide line
  const moveReticle = new THREE.Mesh(
    rt.trackGeo(new THREE.RingGeometry(0.32, 0.48, 24)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        transparent: true,
        opacity: 0.88,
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
    rt.trackMat(new THREE.LineBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.72 }))
  );
  moveLine.visible = false;
  root.add(moveLine);

  const isSkyport = spec.style === 'aircraft-skyport';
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
    boundsHalfW: halfX - 2.0,
    boundsHalfD: halfZ - 2.0,
    defaultCamPos: isSkyport ? [0, 32, 49] : [0, 19, 31],
    defaultCamTarget: isSkyport ? [0, 1.5, 2] : [0, 2.2, 0],
    topDownCamPos: isSkyport ? [0, 68, 0.5] : [0, 48, 0.5],
    streetCamPos: isSkyport ? [-18, 6.5, 26] : [-18, 3.8, 8.8],
    streetCamTarget: isSkyport ? [0, 2.2, 2] : [10, 2.2, 0],
    minDistance: 5,
    maxDistance: isSkyport ? 96 : 68,
    dispose: () => rt.disposeAll(),
  };
}

/**
 * Grand Layer 5 Open-Plan Futuristic Maglev Station (ZERO standalone buildings inside!).
 * Matches the open-concourse architecture of Skybar Mái Kính with 6 interactive hotspots,
 * dual electromagnetic tracks, 2 sleek bullet trains (1 gliding live), and walkable platforms.
 */
export function buildGrandMaglevStation3D(
  roomSpec: InteriorSceneSpec,
  charTokens: RealScaleCharacterToken[],
  maxAnisotropy: number,
  isSoftwareGl: boolean
): RealScaleSceneRig {
  const stationSpec = getTransitDistrictSpec(roomSpec.location);
  return buildTransitDistrictExterior3D(
    { ...stationSpec, style: 'maglev-station', venues: [] },
    charTokens,
    maxAnisotropy,
    isSoftwareGl
  );
}

// =============================================================================
// LAYER 6 BUILDER: 12 BESPOKE 1:1m INTERIORS FOR EACH STATION / SKYPORT FACILITY
// =============================================================================

export function buildTransitVenueInterior3D(
  spec: TransitDistrictSpec,
  venue: TransitVenueDef,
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

  const rw = venue.interiorSize.w;
  const rd = venue.interiorSize.d;
  const rh = venue.archetype === 'craft-hangar' || venue.archetype === 'gravity-lift' ? 5.8 : 4.6;
  const halfW = rw * 0.5;
  const halfD = rd * 0.5;

  // Anti-glare dark honed floor
  const floorPbr = createConcourseFloorTextures(spec.style, maxAnisotropy);
  rt.trackTex(floorPbr.map);
  rt.trackTex(floorPbr.bumpMap);
  rt.trackTex(floorPbr.roughnessMap);

  const floorMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(rw, rd)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        map: floorPbr.map,
        bumpMap: floorPbr.bumpMap,
        bumpScale: 0.018,
        roughnessMap: floorPbr.roughnessMap,
        roughness: 0.88,
        metalness: 0.06,
        envMapIntensity: 0.25,
      })
    )
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Architectural shell (North back wall + West/East walls, South left open for crisp dollhouse view!)
  const wallMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#11192b', roughness: 0.72, metalness: 0.22 })
  );
  const trimMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.42, metalness: 0.68 })
  );
  const accentMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: venue.accent,
      emissive: venue.accent,
      emissiveIntensity: 0.85,
      roughness: 0.22,
    })
  );
  const secondaryGlow = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: venue.secondaryAccent,
      emissive: venue.secondaryAccent,
      emissiveIntensity: 0.82,
      roughness: 0.22,
    })
  );
  const glassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#93c5fd',
      emissive: '#1e3a8a',
      emissiveIntensity: 0.14,
      roughness: 0.15,
      metalness: 0.25,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  const brassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.28, metalness: 0.86 })
  );
  const velvetMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#3b1d5e', roughness: 0.78, metalness: 0.05 })
  );
  const woodMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#3b2419', roughness: 0.62, metalness: 0.08 })
  );

  // Back wall & side walls + illuminated cornice trim
  box(root, rt, rw + 0.4, rh, 0.3, wallMat, 0, rh * 0.5, -halfD - 0.15, false);
  box(root, rt, 0.3, rh, rd + 0.3, wallMat, -halfW - 0.15, rh * 0.5, 0, false);
  box(root, rt, 0.3, rh, rd + 0.3, wallMat, halfW + 0.15, rh * 0.5, 0, false);
  box(root, rt, rw, 0.1, 0.1, accentMat, 0, rh - 0.2, -halfD + 0.05, false);

  // Interior Header Plaque mounted cleanly on back wall
  const plaqueTex = rt.trackTex(
    createSignBoardTexture(venue.shortName, venue.categoryLabel, venue.accent, maxAnisotropy)
  );
  const plaque = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(5.6, 1.25)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        map: plaqueTex,
        emissiveMap: plaqueTex,
        emissive: '#ffffff',
        emissiveIntensity: 0.44,
        roughness: 0.3,
      })
    )
  );
  plaque.position.set(0, rh - 1.15, -halfD + 0.08);
  root.add(plaque);

  // =========================================================================
  // ARCHETYPE-SPECIFIC COMPOSITE 1:1m FURNITURE & HERO PROPS (12 UNIQUE ROOMS!)
  // =========================================================================
  switch (venue.archetype) {
    case 'ticket-concourse': {
      // 6 Biometric Optical Turnstile Gates across the room + Floating 3D Rail Network Hologram!
      for (let i = 0; i < 6; i++) {
        const gx = -5.0 + i * 1.45;
        box(root, rt, 0.24, 1.05, 1.55, trimMat, gx, 0.52, -1.6, castShadow);
        box(root, rt, 0.26, 0.08, 1.45, accentMat, gx, 1.08, -1.6, false);
        if (i < 5) {
          box(root, rt, 1.05, 0.85, 0.06, glassMat, gx + 0.72, 0.55, -1.6, false);
        }
      }
      // Central 3D Floating Imperial Rail-Map Globe Pedestal
      cyl(root, rt, 1.25, 1.45, 0.95, 18, trimMat, 0.4, 0.48, 0.8, castShadow);
      const holoRing = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(0.95, 0.04, 8, 36)), secondaryGlow);
      holoRing.rotation.x = Math.PI / 2;
      holoRing.position.set(0.4, 1.65, 0.8);
      root.add(holoRing);
      animatedProps.push({ kind: 'spin', mesh: holoRing, speed: 0.6, angle: 0 });
      // Emergency Ticket Kiosk counter
      box(root, rt, 3.2, 1.1, 1.0, trimMat, 4.6, 0.55, -3.4, castShadow);
      box(root, rt, 2.8, 0.8, 0.1, glassMat, 4.6, 1.5, -3.7, false);
      break;
    }

    case 'vip-lounge':
    case 'vip-sky-lounge': {
      // Opulent dark-obsidian reception / tea bar + plush velvet sofas + warm brass lanterns
      box(root, rt, 5.2, 1.08, 1.15, trimMat, 0.4, 0.54, -3.4, castShadow);
      box(root, rt, 5.3, 0.08, 1.22, brassMat, 0.4, 1.1, -3.4, false);
      for (const sx of [-3.6, 3.4]) {
        box(root, rt, 3.0, 0.44, 1.05, velvetMat, sx, 0.24, 1.4, castShadow);
        box(root, rt, 3.0, 0.62, 0.24, velvetMat, sx, 0.74, 1.85, castShadow);
        cyl(root, rt, 0.85, 0.82, 0.08, 20, brassMat, sx, 0.48, 0.1, castShadow);
        cyl(root, rt, 0.1, 0.12, 0.26, 10, secondaryGlow, sx, 0.65, 0.1, false);
      }
      // Optical privacy shield fins on East side
      for (let i = 0; i < 6; i++) {
        box(root, rt, 0.12, 2.8, 0.42, brassMat, 4.8, 1.4, -1.6 + i * 0.72, castShadow);
      }
      break;
    }

    case 'rail-control':
    case 'atc-tower': {
      // Curved panoramic command console + floating 3D holographic radar sphere!
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.24;
        const cx = Math.sin(a) * 4.4;
        const cz = -2.8 - Math.cos(a) * 1.4;
        const desk = box(root, rt, 1.35, 0.92, 0.85, trimMat, cx, 0.46, cz, castShadow);
        desk.rotation.y = -a;
        const screen = box(root, rt, 1.15, 0.68, 0.08, accentMat, cx, 1.34, cz - 0.18, false);
        screen.rotation.y = -a;
        screen.rotation.x = -0.22;
      }
      // Central floating 3D Airspace / Maglev Network Hologram Sphere
      cyl(root, rt, 1.4, 1.65, 0.82, 20, trimMat, 0, 0.41, 0.6, castShadow);
      const holoGroup = new THREE.Group();
      holoGroup.position.set(0, 1.75, 0.6);
      const sphere = new THREE.Mesh(
        rt.trackGeo(new THREE.IcosahedronGeometry(0.75, 1)),
        rt.trackMat(new THREE.MeshBasicMaterial({ color: venue.accent, wireframe: true }))
      );
      const ring = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(1.15, 0.03, 8, 36)), secondaryGlow);
      ring.rotation.x = Math.PI / 2 - 0.25;
      holoGroup.add(sphere, ring);
      root.add(holoGroup);
      animatedProps.push({ kind: 'spin', mesh: holoGroup, speed: 0.52, angle: 0 });
      break;
    }

    case 'customs-security': {
      // X-ray holographic baggage conveyor belt + biometric walk-through portals + security desk
      box(root, rt, 5.4, 0.82, 1.25, trimMat, -3.2, 0.41, 0.2, castShadow);
      box(root, rt, 1.8, 1.55, 1.48, trimMat, -3.2, 1.18, 0.2, castShadow);
      box(root, rt, 1.9, 0.12, 1.54, secondaryGlow, -3.2, 1.82, 0.2, false);
      // 2 Biometric walk-through arch portals
      for (const px of [0.6, 2.4]) {
        box(root, rt, 0.18, 2.4, 0.55, trimMat, px - 0.55, 1.2, 0.4, castShadow);
        box(root, rt, 0.18, 2.4, 0.55, trimMat, px + 0.55, 1.2, 0.4, castShadow);
        box(root, rt, 1.32, 0.24, 0.6, accentMat, px, 2.45, 0.4, false);
      }
      // Imperial Guard Command Desk
      box(root, rt, 3.2, 1.08, 1.1, trimMat, 4.2, 0.54, -3.2, castShadow);
      box(root, rt, 1.4, 0.72, 0.08, secondaryGlow, 4.2, 1.48, -3.4, false);
      break;
    }

    case 'station-cafe': {
      // Warm futuristic espresso counter + illuminated bento fridge + high commuter bar
      box(root, rt, 5.8, 1.05, 1.15, woodMat, -1.4, 0.52, -3.2, castShadow);
      box(root, rt, 5.9, 0.08, 1.25, brassMat, -1.4, 1.08, -3.2, false);
      // Espresso machine + pastry display case
      box(root, rt, 1.35, 0.72, 0.65, trimMat, -2.8, 1.44, -3.2, castShadow);
      box(root, rt, 1.8, 0.65, 0.75, glassMat, 0.2, 1.42, -3.2, false);
      // Illuminated Bento & Drink Chiller wall
      box(root, rt, 2.8, 2.35, 0.85, trimMat, 4.2, 1.18, -3.1, castShadow);
      box(root, rt, 2.5, 1.95, 0.12, glassMat, 4.2, 1.25, -2.65, false);
      // Standing commuter bar + stools facing departure countdown
      box(root, rt, 4.8, 1.08, 0.72, woodMat, 0.2, 0.54, 1.6, castShadow);
      for (const sx of [-1.6, -0.4, 0.8, 2.0]) {
        cyl(root, rt, 0.24, 0.24, 0.72, 12, trimMat, sx, 0.36, 2.45, castShadow);
      }
      break;
    }

    case 'gravity-lift': {
      // 4 MASSIVE Industrial Reinforced Gravity-Elevator Shafts along North Wall!
      for (let i = 0; i < 4; i++) {
        const lx = -4.5 + i * 3.0;
        box(root, rt, 2.2, 3.8, 1.3, trimMat, lx, 1.9, -4.1, castShadow);
        box(root, rt, 1.65, 2.9, 0.18, rt.trackMat(
          new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45, metalness: 0.78 })
        ), lx, 1.48, -3.42, false);
        box(root, rt, 1.75, 0.16, 0.24, accentMat, lx, 3.08, -3.4, false);
        cyl(root, rt, 0.14, 0.14, 4.4, 10, accentMat, lx - 1.0, 2.2, -3.4, false);
      }
      // Security ID Barrier & Depth Pressure Monitor
      box(root, rt, 4.4, 1.05, 0.65, trimMat, -2.6, 0.52, 1.2, castShadow);
      box(root, rt, 4.4, 0.12, 0.7, secondaryGlow, -2.6, 1.08, 1.2, false);
      box(root, rt, 1.2, 2.6, 0.35, trimMat, 4.8, 1.3, -0.8, castShadow);
      box(root, rt, 0.95, 1.8, 0.08, secondaryGlow, 4.6, 1.5, -0.8, false);
      break;
    }

    case 'craft-hangar': {
      // Full-scale sleek spacecraft docked inside the hangar + Overhead Yellow Gantry Crane + Plasma Fuel Tanks!
      const dockedCraft = buildMilitaryInterceptorCraft(rt, castShadow);
      dockedCraft.scale.setScalar(0.86);
      dockedCraft.position.set(0, 0.25, -0.4);
      dockedCraft.rotation.y = Math.PI;
      root.add(dockedCraft);

      // Hydraulic floor maintenance pit platform
      box(root, rt, 6.2, 0.22, 8.2, trimMat, 0, 0.11, -0.4, false);
      // Overhead Yellow Gantry Crane Beam spanning the high hangar ceiling!
      const craneYellow = rt.trackMat(
        new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.42, metalness: 0.55 })
      );
      box(root, rt, rw - 1.2, 0.55, 0.65, craneYellow, 0, rh - 0.8, -0.6, false);
      // Glowing Cyan Plasma Fuel Tanks on West wall
      for (const tz of [-3.2, -1.6, 0]) {
        cyl(root, rt, 0.52, 0.52, 2.6, 14, trimMat, -5.6, 1.3, tz, castShadow);
        cyl(root, rt, 0.36, 0.36, 1.8, 12, secondaryGlow, -5.6, 1.3, tz, false);
      }
      // Diagnostic Tool Bench on East wall
      box(root, rt, 1.4, 1.05, 4.2, trimMat, 5.4, 0.52, 1.2, castShadow);
      box(root, rt, 0.12, 0.85, 2.2, accentMat, 5.8, 1.65, 1.2, false);
      break;
    }

    case 'skycab-terminal': {
      // 3 Holographic Sky-Cab Booking Totems + Air-Route Wall Display + Waiting Pods!
      for (const tx of [-3.6, -1.8, 0]) {
        box(root, rt, 0.62, 1.95, 0.45, trimMat, tx, 0.98, -2.0, castShadow);
        box(root, rt, 0.52, 0.95, 0.08, accentMat, tx, 1.35, -1.75, false);
      }
      // Large Illuminated City Air-Lane Monitor
      box(root, rt, 5.2, 2.1, 0.2, trimMat, 1.2, 2.2, -4.8, false);
      box(root, rt, 4.9, 1.8, 0.08, secondaryGlow, 1.2, 2.2, -4.68, false);
      // Futuristic Curved Passenger Waiting Pods
      for (const pz of [0.8, 2.6]) {
        box(root, rt, 3.6, 0.45, 0.88, trimMat, 3.0, 0.24, pz, castShadow);
        box(root, rt, 3.6, 0.52, 0.18, velvetMat, 3.0, 0.72, pz + 0.34, castShadow);
      }
      break;
    }

    case 'cargo-bay': {
      // Automated Magnetic Cargo Conveyor + Quantum Scanner Arch + Hover-Pallet Stacks!
      box(root, rt, 7.6, 0.72, 1.5, trimMat, -2.0, 0.36, -1.2, castShadow);
      box(root, rt, 1.6, 2.2, 1.9, trimMat, -2.0, 1.1, -1.2, castShadow);
      box(root, rt, 1.7, 0.16, 1.96, accentMat, -2.0, 2.08, -1.2, false);
      // Magnetized Supply Containers stacked neatly on East bay
      const crateMat = rt.trackMat(
        new THREE.MeshStandardMaterial({ color: '#c2410c', roughness: 0.55, metalness: 0.35 })
      );
      box(root, rt, 1.8, 1.25, 1.5, crateMat, 3.6, 0.68, 1.2, castShadow);
      box(root, rt, 1.6, 1.15, 1.4, trimMat, 3.9, 0.62, -1.2, castShadow);
      box(root, rt, 1.4, 0.95, 1.2, crateMat, 3.7, 1.75, 1.2, castShadow);
      // Customs Dispatch Terminal
      box(root, rt, 2.8, 1.05, 0.95, trimMat, 0.4, 0.52, -3.6, castShadow);
      box(root, rt, 1.8, 0.65, 0.08, secondaryGlow, 0.4, 1.4, -3.75, false);
      break;
    }

    case 'pilot-briefing': {
      // Central 3D Flight-Corridor Tactical Table + Pilot Gear Lockers + Coffee/Recovery Lounge!
      cyl(root, rt, 1.85, 1.65, 0.92, 16, trimMat, 0, 0.46, -0.6, castShadow);
      cyl(root, rt, 1.55, 1.55, 0.06, 16, accentMat, 0, 0.94, -0.6, false);
      // Floating 3D Flight-Path Holo Rings above table
      const pathRing = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(1.1, 0.03, 8, 32)), secondaryGlow);
      pathRing.rotation.x = Math.PI / 2 - 0.3;
      pathRing.position.set(0, 1.55, -0.6);
      root.add(pathRing);
      animatedProps.push({ kind: 'spin', mesh: pathRing, speed: 0.55, angle: 0 });
      // Pilot Flight-Suit Lockers along West wall
      for (let i = 0; i < 4; i++) {
        box(root, rt, 0.85, 2.3, 1.05, trimMat, -5.4, 1.15, -3.2 + i * 1.4, castShadow);
        box(root, rt, 0.08, 1.6, 0.72, secondaryGlow, -4.95, 1.25, -3.2 + i * 1.4, false);
      }
      // Pilot Recovery Recliner & Coffee Corner on East side
      box(root, rt, 2.4, 0.5, 1.1, velvetMat, 4.2, 0.28, 1.6, castShadow);
      box(root, rt, 1.8, 0.95, 0.85, woodMat, 4.4, 0.48, -2.6, castShadow);
      break;
    }
  }

  // Soft overhead interior room pool light
  const roomLight = new THREE.PointLight(venue.accent, 1.25, 18, 2.0);
  roomLight.position.set(0, rh - 0.7, 0);
  root.add(roomLight);

  // Interactive 3D Hotspots
  for (const hs of venue.hotspots) {
    buildTransitHotspotOrb(root, rt, hs, clickableMeshes, projectedAnchors);
  }

  // Walkable 1:1m Characters
  for (const tok of charTokens) {
    characterRigs.push(
      buildTransitCharacterRig(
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

  // Move reticle & guide line
  const moveReticle = new THREE.Mesh(
    rt.trackGeo(new THREE.RingGeometry(0.28, 0.42, 24)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        color: venue.accent,
        transparent: true,
        opacity: 0.88,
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
    rt.trackMat(new THREE.LineBasicMaterial({ color: venue.accent, transparent: true, opacity: 0.72 }))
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
    boundsHalfW: halfW - 0.85,
    boundsHalfD: halfD - 0.85,
    defaultCamPos: [0, 9.5, 13.8],
    defaultCamTarget: [0, 1.35, -0.8],
    topDownCamPos: [0, 17.5, 0.5],
    streetCamPos: [-4.5, 2.35, 5.6],
    streetCamTarget: [0, 1.35, -1.5],
    minDistance: 3.6,
    maxDistance: 28,
    dispose: () => rt.disposeAll(),
  };
}
