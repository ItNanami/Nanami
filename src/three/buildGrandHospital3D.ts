import * as THREE from 'three';
import type {
  InteriorSceneSpec,
  RealScaleCharacterToken,
  RoomHotspotDef,
} from '../utils/map3dRealScaleLogic';
import {
  GRAND_HOSPITAL_CONFIG,
  GRAND_HOSPITAL_HOTSPOTS,
  GRAND_HOSPITAL_ROOMS,
  type HospitalRoomDef,
} from '../utils/grandHospitalLogic';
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
  const mesh = new THREE.Mesh(
    rt.trackGeo(new THREE.CylinderGeometry(rTop, rBot, h, seg)),
    mat
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addContactShadow(
  parent: THREE.Object3D,
  rt: ResourceTracker,
  tex: THREE.Texture,
  w: number,
  d: number,
  x: number,
  y: number,
  z: number,
  opacity = 0.42
): void {
  const m = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(w, d)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity,
        depthWrite: false,
      })
    )
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  parent.add(m);
}

// ============================================================================
// PROCEDURAL CANVAS TEXTURES (ANTI-GLARE DARK LUXURY CLINICAL STYLE)
// ============================================================================

function createMedicalTerrazzoTextures(
  rt: ResourceTracker,
  maxAniso: number
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  // Anti-glare deep obsidian-slate clinical terrazzo base
  ctx.fillStyle = '#111b27';
  ctx.fillRect(0, 0, size, size);

  // Clean large-format medical floor tiles (4x4 per repeat)
  const tile = size / 4;
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const shade = (gx + gy) % 2 === 0 ? '#14202e' : '#111b28';
      ctx.fillStyle = shade;
      ctx.fillRect(gx * tile + 2, gy * tile + 2, tile - 4, tile - 4);
    }
  }

  // Subtle mineral speckles
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.7 + rand() * 1.4;
    ctx.fillStyle =
      rand() > 0.72
        ? 'rgba(52, 211, 153, 0.08)'
        : rand() > 0.35
          ? 'rgba(148, 163, 184, 0.07)'
          : 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine tile grout joints
  ctx.strokeStyle = 'rgba(30, 58, 76, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    const p = i * tile;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(16, 13);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(8, maxAniso);
  rt.trackTex(map);

  // Subtle bump map along grout lines
  const bc = document.createElement('canvas');
  bc.width = size;
  bc.height = size;
  const bctx = bc.getContext('2d')!;
  bctx.fillStyle = '#c0c0c0';
  bctx.fillRect(0, 0, size, size);
  bctx.strokeStyle = '#606060';
  bctx.lineWidth = 3;
  for (let i = 0; i <= 4; i++) {
    const p = i * tile;
    bctx.beginPath();
    bctx.moveTo(p, 0);
    bctx.lineTo(p, size);
    bctx.stroke();
    bctx.beginPath();
    bctx.moveTo(0, p);
    bctx.lineTo(size, p);
    bctx.stroke();
  }
  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(16, 13);
  rt.trackTex(bump);

  return { map, bump };
}

function createWalnutFloorTexture(
  rt: ResourceTracker,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#251c17';
  ctx.fillRect(0, 0, 512, 512);
  const planks = 8;
  const ph = 512 / planks;
  for (let i = 0; i < planks; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2b2019' : '#211813';
    ctx.fillRect(0, i * ph + 1, 512, ph - 2);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, i * ph);
    ctx.lineTo(512, i * ph);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  rt.trackTex(tex);
  return tex;
}

function createWardPlaqueTexture(
  rt: ResourceTracker,
  code: string,
  subtitle: string,
  accentHex: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#08111c';
  ctx.fillRect(0, 0, 512, 160);

  // Left color bar
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 18, 160);

  // Outer glowing border
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 152);

  // Room code (bold crisp legible at distance)
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 64px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 36, 62);

  // Subtitle
  ctx.fillStyle = accentHex;
  ctx.font = '600 26px "Inter", system-ui, sans-serif';
  ctx.fillText(subtitle.toUpperCase(), 36, 122);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  rt.trackTex(tex);
  return tex;
}

function createFloorBadgeTexture(
  rt: ResourceTracker,
  code: string,
  accentHex: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(8, 16, 28, 0.92)';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = accentHex;
  ctx.font = 'bold 46px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 128, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  rt.trackTex(tex);
  return tex;
}

function createVitalMonitorTexture(
  rt: ResourceTracker,
  title: string,
  waveColor: string,
  metricLine: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 200;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#050d17';
  ctx.fillRect(0, 0, 320, 200);

  // Grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 320; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 200);
    ctx.stroke();
  }
  for (let y = 0; y <= 200; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(320, y);
    ctx.stroke();
  }

  // Header
  ctx.fillStyle = waveColor;
  ctx.font = 'bold 20px monospace';
  ctx.fillText(title, 14, 28);

  // ECG / EEG waveform
  ctx.strokeStyle = waveColor;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(12, 102);
  const pts = [
    [40, 102],
    [52, 90],
    [62, 102],
    [76, 102],
    [86, 54],
    [98, 134],
    [110, 96],
    [140, 102],
    [172, 102],
    [186, 88],
    [198, 102],
    [214, 102],
    [224, 52],
    [236, 136],
    [248, 98],
    [308, 102],
  ];
  for (const [px, py] of pts) ctx.lineTo(px, py);
  ctx.stroke();

  // Secondary brainwave line
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 12; x <= 308; x += 6) {
    const y = 152 + Math.sin(x * 0.12) * 10 + Math.cos(x * 0.25) * 4;
    if (x === 12) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Bottom readout
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(metricLine, 14, 188);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  rt.trackTex(tex);
  return tex;
}

function createMedevacPadTexture(
  rt: ResourceTracker,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#101824';
  ctx.fillRect(0, 0, 512, 512);

  // Outer dashed safety ring
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 10;
  ctx.setLineDash([28, 14]);
  ctx.beginPath();
  ctx.arc(256, 256, 224, 0, Math.PI * 2);
  ctx.stroke();

  // Inner emerald medical circle
  ctx.setLineDash([]);
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(256, 256, 172, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp H landing emblem
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(184, 146, 30, 220);
  ctx.fillRect(298, 146, 30, 220);
  ctx.fillRect(184, 240, 144, 32);

  // Small medical cross above H
  ctx.fillStyle = '#fb7185';
  ctx.fillRect(248, 96, 16, 36);
  ctx.fillRect(238, 106, 36, 16);

  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 30px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MEDEVAC · CẤP CỨU', 256, 424);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  rt.trackTex(tex);
  return tex;
}

function createBannerSignTexture(
  rt: ResourceTracker,
  title: string,
  sub: string,
  accentHex: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#07111d';
  ctx.fillRect(0, 0, 1024, 192);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 1014, 182);

  // Medical Cross icon left
  ctx.fillStyle = accentHex;
  ctx.fillRect(46, 56, 26, 80);
  ctx.fillRect(19, 83, 80, 26);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 42px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 126, 76);

  ctx.fillStyle = accentHex;
  ctx.font = '600 24px "Inter", system-ui, sans-serif';
  ctx.fillText(sub, 126, 134);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  rt.trackTex(tex);
  return tex;
}

function createDiffWallTexture(rt: ResourceTracker): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#06101c';
  ctx.fillRect(0, 0, 768, 320);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, 756, 308);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 34px "Inter", system-ui, sans-serif';
  ctx.fillText('TRUNG TÂM KIỂM ĐỊNH PHÂN HÓA 18+', 34, 54);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 20px monospace';
  ctx.fillText('ROUSSEAU BIOTECH · IMPERIAL EABO GENETIC REGISTRY', 34, 90);

  // Three bar gauges for Alpha / Beta / Omega
  const bars: [string, string, number][] = [
    ['ALPHA · ĐỘ ỔN ĐỊNH TINH THẦN', '#38bdf8', 0.86],
    ['BETA · CHỈ SỐ CÂN BẰNG TUYẾN THỂ', '#34d399', 0.94],
    ['OMEGA · NỒNG ĐỘ PHEROMONE', '#f472b6', 0.72],
  ];
  bars.forEach(([label, color, pct], idx) => {
    const y = 136 + idx * 58;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(label, 34, y);
    ctx.fillStyle = '#0f1f33';
    ctx.fillRect(34, y + 10, 520, 18);
    ctx.fillStyle = color;
    ctx.fillRect(34, y + 10, Math.round(520 * pct), 18);
    ctx.fillStyle = color;
    ctx.fillText(`${Math.round(pct * 100)}%`, 572, y + 25);
  });

  // Circular DNA seal right
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(682, 195, 54, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('18+', 682, 205);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  rt.trackTex(tex);
  return tex;
}

// ============================================================================
// LIGHTING CONFIGURATION (ANTI-GLARE LUXURY NIGHT BIOTECH CLINIC)
// ============================================================================

export function getGrandHospitalLightingConfig(): ThemeLightingConfig {
  return {
    bgHex: '#060c16',
    fogHex: '#07111e',
    fogDensity: 0.0022,
    hemiSky: '#a8d8f0',
    hemiGround: '#162436',
    hemiIntensity: 1.08,
    sunColor: '#e0f2fe',
    sunIntensity: 1.85,
    sunPos: [26, 48, 30],
    envIntensity: 0.42,
    bloomStrength: 0.14,
    bloomThreshold: 0.92,
  };
}

// ============================================================================
// COMPOSITE MULTI-PART 3D MEDICAL PROP BUILDERS
// ============================================================================

interface HospitalPalette {
  titaniumDark: THREE.MeshStandardMaterial;
  titaniumMid: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  slateWall: THREE.MeshStandardMaterial;
  glassWall: THREE.MeshPhysicalMaterial;
  glassClear: THREE.MeshPhysicalMaterial;
  mattressMat: THREE.MeshStandardMaterial;
  pillowMat: THREE.MeshStandardMaterial;
  emeraldBlanket: THREE.MeshStandardMaterial;
  roseBlanket: THREE.MeshStandardMaterial;
  cyanBlanket: THREE.MeshStandardMaterial;
  goldBlanket: THREE.MeshStandardMaterial;
  walnutMat: THREE.MeshStandardMaterial;
  goldTrim: THREE.MeshStandardMaterial;
  emeraldGlow: THREE.MeshStandardMaterial;
  cyanGlow: THREE.MeshStandardMaterial;
  roseGlow: THREE.MeshStandardMaterial;
  violetGlow: THREE.MeshStandardMaterial;
  amberGlow: THREE.MeshStandardMaterial;
  redGlow: THREE.MeshStandardMaterial;
  chairFabric: THREE.MeshStandardMaterial;
  velvetSofa: THREE.MeshStandardMaterial;
}

function buildHospitalBed(
  rt: ResourceTracker,
  pal: HospitalPalette,
  blanketMat: THREE.Material,
  accentMat: THREE.Material,
  withBioCanopy = false,
  wideVip = false
): THREE.Group {
  const g = new THREE.Group();
  const bw = wideVip ? 1.75 : 1.28;
  const bd = wideVip ? 2.55 : 2.32;

  // Heavy wheeled chassis base
  box(g, rt, bw * 0.78, 0.14, bd * 0.74, pal.titaniumDark, 0, 0.12, 0, true);
  // 4 caster wheels
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      cyl(g, rt, 0.08, 0.08, 0.08, 10, pal.titaniumMid, sx * (bw * 0.36), 0.06, sz * (bd * 0.34), false);
    }
  }
  // Twin hydraulic lift columns
  cyl(g, rt, 0.11, 0.14, 0.42, 12, pal.chrome, 0, 0.34, -bd * 0.18, true);
  cyl(g, rt, 0.11, 0.14, 0.42, 12, pal.chrome, 0, 0.34, bd * 0.18, true);

  // Main articulated bed deck frame
  box(g, rt, bw + 0.08, 0.12, bd + 0.08, pal.titaniumMid, 0, 0.58, 0, true);
  // Subtle glowing under-bed clinical status bar
  box(g, rt, bw * 0.85, 0.04, bd * 0.82, accentMat, 0, 0.51, 0, false);

  // Sculpted mattress
  box(g, rt, bw, 0.22, bd - 0.12, pal.mattressMat, 0, 0.74, 0, true);
  // Folded therapeutic blanket covering lower 65%
  box(g, rt, bw + 0.04, 0.12, bd * 0.62, blanketMat, 0, 0.84, bd * 0.14, true);
  // Ergonomic pillow
  box(g, rt, bw * 0.72, 0.13, 0.46, pal.pillowMat, 0, 0.9, -bd * 0.33, true);

  // Headboard & footboard
  const headMat = wideVip ? pal.walnutMat : pal.titaniumDark;
  box(g, rt, bw + 0.14, 0.92, 0.1, headMat, 0, 0.96, -bd * 0.52, true);
  box(g, rt, bw * 0.86, 0.05, 0.05, accentMat, 0, 1.32, -bd * 0.46, false);
  box(g, rt, bw + 0.1, 0.54, 0.08, headMat, 0, 0.78, bd * 0.52, true);

  // Articulated side safety rails
  for (const sx of [-1, 1]) {
    box(g, rt, 0.05, 0.28, bd * 0.52, pal.chrome, sx * (bw * 0.54), 0.84, -0.08, false);
  }

  // Optional transparent bio-sleep canopy (Post-op ward P.106)
  if (withBioCanopy) {
    const canopyGeo = rt.trackGeo(
      new THREE.CylinderGeometry(bw * 0.56, bw * 0.56, bd * 0.68, 16, 1, true, 0, Math.PI)
    );
    const canopy = new THREE.Mesh(canopyGeo, pal.glassClear);
    canopy.rotation.z = Math.PI / 2;
    canopy.rotation.y = Math.PI / 2;
    canopy.position.set(0, 0.88, -0.15);
    g.add(canopy);
    // Arch frame rib
    const arch = new THREE.Mesh(
      rt.trackGeo(new THREE.TorusGeometry(bw * 0.57, 0.03, 8, 20, Math.PI)),
      accentMat
    );
    arch.position.set(0, 0.88, 0.56);
    g.add(arch);
  }

  return g;
}

function buildVitalMonitor(
  rt: ResourceTracker,
  pal: HospitalPalette,
  screenTex: THREE.Texture
): THREE.Group {
  const g = new THREE.Group();
  // Cross wheeled base
  box(g, rt, 0.46, 0.05, 0.1, pal.titaniumDark, 0, 0.05, 0, false);
  box(g, rt, 0.1, 0.05, 0.46, pal.titaniumDark, 0, 0.05, 0, false);
  // Chrome telemetry mast
  cyl(g, rt, 0.03, 0.04, 1.48, 10, pal.chrome, 0, 0.8, 0, true);
  // Monitor chassis
  box(g, rt, 0.64, 0.44, 0.08, pal.titaniumDark, 0, 1.56, 0.02, true);
  // Glowing vital sign canvas display
  const scrMat = rt.trackMat(
    new THREE.MeshBasicMaterial({ map: screenTex })
  );
  const scr = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(0.58, 0.37)), scrMat);
  scr.position.set(0, 1.56, 0.065);
  g.add(scr);
  return g;
}

function buildIVStand(
  rt: ResourceTracker,
  pal: HospitalPalette,
  bagGlowMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  cyl(g, rt, 0.2, 0.24, 0.06, 10, pal.titaniumDark, 0, 0.04, 0, false);
  cyl(g, rt, 0.022, 0.028, 1.92, 8, pal.chrome, 0, 1.0, 0, false);
  box(g, rt, 0.38, 0.03, 0.03, pal.chrome, 0, 1.95, 0, false);
  // Two glowing nutrient infusion bags
  box(g, rt, 0.1, 0.22, 0.06, bagGlowMat, -0.14, 1.78, 0, false);
  box(g, rt, 0.1, 0.22, 0.06, pal.cyanGlow, 0.14, 1.8, 0, false);
  return g;
}

function buildPheromonePurifier(
  rt: ResourceTracker,
  pal: HospitalPalette
): THREE.Group {
  const g = new THREE.Group();
  cyl(g, rt, 0.42, 0.48, 0.22, 16, pal.titaniumDark, 0, 0.11, 0, true);
  cyl(g, rt, 0.3, 0.34, 1.85, 16, pal.titaniumMid, 0, 1.12, 0, true);
  // Glowing rose-pink airlock purification rings
  for (const y of [0.65, 1.25, 1.85]) {
    const ring = new THREE.Mesh(
      rt.trackGeo(new THREE.TorusGeometry(0.34, 0.035, 8, 20)),
      pal.roseGlow
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    g.add(ring);
  }
  cyl(g, rt, 0.36, 0.28, 0.24, 16, pal.titaniumDark, 0, 2.15, 0, true);
  return g;
}

function buildMentalContainmentPod(
  rt: ResourceTracker,
  pal: HospitalPalette,
  animated: AnimatedProp[],
  phase: number
): THREE.Group {
  const g = new THREE.Group();

  // Floor electromagnetic containment ring
  const floorRing = new THREE.Mesh(
    rt.trackGeo(new THREE.RingGeometry(1.75, 2.08, 32)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#c084fc',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      })
    )
  );
  floorRing.rotation.x = -Math.PI / 2;
  floorRing.position.y = 0.06;
  g.add(floorRing);

  // Armored octagonal plinth
  cyl(g, rt, 1.55, 1.72, 0.42, 8, pal.titaniumDark, 0, 0.21, 0, true);
  cyl(g, rt, 1.48, 1.48, 0.08, 24, pal.violetGlow, 0, 0.44, 0, false);

  // Inner reclined neural-stabilizer cradle chair/bed
  const cradle = new THREE.Group();
  box(cradle, rt, 0.92, 0.18, 1.75, pal.titaniumMid, 0, 0.88, 0, true);
  box(cradle, rt, 0.84, 0.14, 1.62, pal.mattressMat, 0, 1.0, 0, true);
  // Angled backrest
  const back = box(cradle, rt, 0.84, 0.85, 0.14, pal.titaniumDark, 0, 1.38, -0.78, true);
  back.rotation.x = -0.35;
  // Neural halo headrest
  const halo = new THREE.Mesh(
    rt.trackGeo(new THREE.TorusGeometry(0.32, 0.03, 8, 20)),
    pal.cyanGlow
  );
  halo.position.set(0, 1.66, -0.72);
  cradle.add(halo);
  g.add(cradle);

  // Translucent armored cryo-glass cylinder
  const glassCyl = new THREE.Mesh(
    rt.trackGeo(new THREE.CylinderGeometry(1.42, 1.42, 3.2, 24, 1, true)),
    pal.glassClear
  );
  glassCyl.position.y = 2.08;
  g.add(glassCyl);

  // 4 Structural vertical reinforcement ribs around glass cylinder
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    box(
      g,
      rt,
      0.12,
      3.3,
      0.12,
      pal.titaniumDark,
      Math.cos(a) * 1.45,
      2.08,
      Math.sin(a) * 1.45,
      true
    );
  }

  // Top cryogenic emitter crown
  cyl(g, rt, 1.22, 1.56, 0.46, 8, pal.titaniumDark, 0, 3.9, 0, true);
  cyl(g, rt, 0.65, 0.85, 0.14, 16, pal.cyanGlow, 0, 3.66, 0, false);

  // Rotating neural-wave stabilizer halo ring
  const spinRing = new THREE.Group();
  spinRing.position.y = 2.25;
  const r1 = new THREE.Mesh(
    rt.trackGeo(new THREE.TorusGeometry(1.62, 0.038, 8, 32)),
    pal.violetGlow
  );
  r1.rotation.x = Math.PI / 2 + 0.24;
  spinRing.add(r1);
  const r2 = new THREE.Mesh(
    rt.trackGeo(new THREE.TorusGeometry(1.68, 0.028, 8, 32)),
    pal.cyanGlow
  );
  r2.rotation.x = Math.PI / 2 - 0.24;
  spinRing.add(r2);
  g.add(spinRing);

  animated.push({
    kind: 'spin',
    mesh: spinRing,
    speed: 0.72,
    angle: phase,
  });

  return g;
}

function buildMedevacShuttle(
  rt: ResourceTracker,
  pal: HospitalPalette
): THREE.Group {
  const g = new THREE.Group();

  // Heavy aerodynamic landing skids
  for (const sx of [-1.8, 1.8]) {
    box(g, rt, 0.24, 0.16, 6.2, pal.titaniumDark, sx, 0.16, 0, true);
    box(g, rt, 0.16, 0.72, 0.22, pal.titaniumMid, sx * 0.9, 0.54, -1.6, true);
    box(g, rt, 0.16, 0.72, 0.22, pal.titaniumMid, sx * 0.9, 0.54, 1.6, true);
  }

  // Main sleek armored fuselage body (bright matte silver-slate hull for contrast against dark pad)
  const hullMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.36,
      metalness: 0.42,
    })
  );
  const hullAccent = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.42,
      metalness: 0.55,
    })
  );

  // Lower hull belly
  box(g, rt, 3.6, 0.95, 7.6, hullAccent, 0, 1.18, 0.2, true);
  // Main cabin body
  box(g, rt, 3.4, 1.45, 6.8, hullMat, 0, 2.08, 0.35, true);
  // Sloped forward nose cone
  const nose = box(g, rt, 2.75, 1.05, 2.6, hullMat, 0, 1.56, -3.95, true);
  nose.rotation.x = 0.24;
  // Dark tinted panoramic cockpit visor
  const canopy = box(g, rt, 2.55, 0.72, 1.9, pal.glassWall, 0, 2.28, -3.25, false);
  canopy.rotation.x = 0.42;

  // High-visibility RED-EMERALD medical cross & stripe on roof + both sides
  box(g, rt, 0.36, 0.06, 1.45, pal.redGlow, 0, 2.83, 0.4, false);
  box(g, rt, 1.45, 0.06, 0.36, pal.redGlow, 0, 2.83, 0.4, false);
  for (const sx of [-1.72, 1.72]) {
    box(g, rt, 0.05, 0.22, 5.4, pal.emeraldGlow, sx, 1.95, 0.35, false);
    box(g, rt, 0.06, 0.68, 0.22, pal.redGlow, sx, 2.25, 0.8, false);
    box(g, rt, 0.06, 0.22, 0.68, pal.redGlow, sx, 2.25, 0.8, false);
  }

  // Twin stub wings + vectored VTOL engine nacelles with glowing cyan thruster rings
  for (const sx of [-1, 1]) {
    box(g, rt, 1.9, 0.26, 2.2, hullAccent, sx * 2.55, 2.15, 0.2, true);
    cyl(g, rt, 0.62, 0.68, 2.6, 16, pal.titaniumDark, sx * 3.45, 2.1, 0.2, true);
    const thruster = cyl(g, rt, 0.48, 0.48, 0.22, 16, pal.cyanGlow, sx * 3.45, 2.1, 1.52, false);
    thruster.rotation.x = Math.PI / 2;
    const intake = cyl(g, rt, 0.46, 0.46, 0.16, 16, pal.emeraldGlow, sx * 3.45, 2.1, -1.12, false);
    intake.rotation.x = Math.PI / 2;
  }

  // Twin swept tail stabilizers
  for (const sx of [-1.2, 1.2]) {
    const fin = box(g, rt, 0.16, 1.25, 1.65, hullAccent, sx, 3.0, 3.15, true);
    fin.rotation.z = sx > 0 ? -0.22 : 0.22;
  }

  // Rear lowered medical loading ramp + glowing cabin interior light
  const ramp = box(g, rt, 2.4, 0.12, 2.5, pal.titaniumMid, 0, 0.56, 4.75, true);
  ramp.rotation.x = -0.34;
  box(g, rt, 2.2, 1.15, 0.12, pal.emeraldGlow, 0, 1.85, 3.74, false);

  return g;
}

function buildHealingBioTree(
  rt: ResourceTracker,
  pal: HospitalPalette,
  canopyColor: string
): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3b2e2a',
      roughness: 0.82,
      metalness: 0.08,
    })
  );
  // Sculpted tapered trunk + 3 spreading branches
  cyl(g, rt, 0.16, 0.28, 2.4, 10, trunkMat, 0, 1.2, 0, true);
  const branchAngles = [0, 2.1, 4.2];
  // Layered botanical weeping/blossom foliage (7 varied organic clusters + delicate glowing tendrils)
  const leafMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: canopyColor,
      emissive: canopyColor,
      emissiveIntensity: 0.14,
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  const darkLeafMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#0f3d32',
      roughness: 0.82,
      metalness: 0.04,
    })
  );
  for (let i = 0; i < 3; i++) {
    const a = branchAngles[i];
    const br = cyl(
      g,
      rt,
      0.07,
      0.13,
      1.35,
      8,
      trunkMat,
      Math.cos(a) * 0.48,
      2.4,
      Math.sin(a) * 0.48,
      true
    );
    br.rotation.z = -Math.cos(a) * 0.62;
    br.rotation.x = Math.sin(a) * 0.62;

    // Lower dark foliage cushion
    const subLeaf = new THREE.Mesh(
      rt.trackGeo(new THREE.IcosahedronGeometry(0.76, 1)),
      darkLeafMat
    );
    subLeaf.position.set(Math.cos(a) * 0.95, 2.88, Math.sin(a) * 0.95);
    subLeaf.scale.set(1.25, 0.48, 1.25);
    subLeaf.castShadow = true;
    g.add(subLeaf);

    // Upper blossom accent canopy
    const cluster = new THREE.Mesh(
      rt.trackGeo(new THREE.IcosahedronGeometry(0.68, 1)),
      leafMat
    );
    cluster.position.set(Math.cos(a) * 1.05, 3.22 + (i % 2) * 0.18, Math.sin(a) * 1.05);
    cluster.scale.set(1.18, 0.52, 1.18);
    cluster.castShadow = true;
    g.add(cluster);

    // Delicate hanging glowing bioluminescent willow tendril
    cyl(
      g,
      rt,
      0.018,
      0.01,
      1.15,
      6,
      pal.emeraldGlow,
      Math.cos(a) * 1.32,
      2.35,
      Math.sin(a) * 1.32,
      false
    );
  }
  // Sculpted two-tier crown canopy
  const crownBase = new THREE.Mesh(
    rt.trackGeo(new THREE.IcosahedronGeometry(0.95, 1)),
    darkLeafMat
  );
  crownBase.position.set(0, 3.45, 0);
  crownBase.scale.set(1.3, 0.48, 1.3);
  crownBase.castShadow = true;
  g.add(crownBase);

  const crownTop = new THREE.Mesh(
    rt.trackGeo(new THREE.IcosahedronGeometry(0.82, 1)),
    leafMat
  );
  crownTop.position.set(0, 3.78, 0);
  crownTop.scale.set(1.15, 0.52, 1.15);
  crownTop.castShadow = true;
  g.add(crownTop);

  // Subtle dark basalt circular planter & glowing rim
  cyl(g, rt, 0.78, 0.84, 0.24, 16, pal.titaniumDark, 0, 0.12, 0, true);
  const ring = new THREE.Mesh(
    rt.trackGeo(new THREE.TorusGeometry(0.78, 0.045, 8, 20)),
    pal.emeraldGlow
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.24;
  g.add(ring);

  return g;
}

// ============================================================================
// PARTITIONED CUTAWAY ROOM BUILDER (CRYSTAL-CLEAR INDIVIDUAL WARDS!)
// ============================================================================

function buildPartitionedRoomShell(
  parent: THREE.Object3D,
  rt: ResourceTracker,
  pal: HospitalPalette,
  room: HospitalRoomDef,
  floorY: number,
  walkableFloors: THREE.Object3D[],
  subtitle: string
): void {
  const w = room.maxX - room.minX;
  const d = room.maxZ - room.minZ;
  const cx = (room.minX + room.maxX) / 2;
  const cz = (room.minZ + room.maxZ) / 2;
  const accentMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: room.accentHex,
      emissive: room.accentHex,
      emissiveIntensity: 0.65,
      roughness: 0.3,
      metalness: 0.2,
    })
  );

  // Distinct slightly raised room floor tile slab (walkable!)
  const roomFloorMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: room.level === 2 ? '#231b15' : '#152232',
      roughness: 0.5,
      metalness: 0.14,
    })
  );
  const floorSlab = box(
    parent,
    rt,
    w - 0.18,
    0.05,
    d - 0.18,
    roomFloorMat,
    cx,
    floorY + 0.025,
    cz,
    false
  );
  walkableFloors.push(floorSlab);

  // Crisp glowing perimeter floor strip delineating every single room
  const stripT = 0.11;
  box(parent, rt, w - 0.12, 0.025, stripT, accentMat, cx, floorY + 0.055, room.minZ + 0.12, false);
  box(parent, rt, w - 0.12, 0.025, stripT, accentMat, cx, floorY + 0.055, room.maxZ - 0.12, false);
  box(parent, rt, stripT, 0.025, d - 0.12, accentMat, room.minX + 0.12, floorY + 0.055, cz, false);
  box(parent, rt, stripT, 0.025, d - 0.12, accentMat, room.maxX - 0.12, floorY + 0.055, cz, false);

  // Cutaway architectural walls: solid lower acoustic dado (h=0.92m) + clear glass upper pane (h=1.55m)
  const wallT = 0.18;
  const baseH = 0.92;
  const glassH = 1.52;
  const totalH = baseH + glassH;
  const doorW = Math.min(3.2, Math.min(w, d) * 0.42);

  const buildWallSegment = (
    sx: number,
    sz: number,
    segW: number,
    segD: number,
    isGlass = true
  ) => {
    if (segW <= 0.15 || segD <= 0.15) return;
    // Lower solid dado
    box(parent, rt, segW, baseH, segD, pal.slateWall, sx, floorY + baseH / 2, sz, true);
    // Metallic waist trim rail
    box(parent, rt, segW + 0.02, 0.06, segD + 0.02, pal.titaniumMid, sx, floorY + baseH + 0.03, sz, false);
    if (isGlass) {
      // Upper transparent glass partition
      box(
        parent,
        rt,
        segW > segD ? segW - 0.04 : 0.06,
        glassH,
        segD > segW ? segD - 0.04 : 0.06,
        pal.glassWall,
        sx,
        floorY + baseH + glassH / 2 + 0.05,
        sz,
        false
      );
      // Clean top metallic header rail
      box(parent, rt, segW, 0.08, segD, pal.titaniumDark, sx, floorY + totalH + 0.08, sz, false);
    }
  };

  // Helper to build a side wall with or without a centered open doorway
  const addSide = (side: 'north' | 'south' | 'east' | 'west') => {
    const hasDoor = room.doorSide === side;
    if (side === 'north' || side === 'south') {
      const zPos = side === 'north' ? room.minZ : room.maxZ;
      if (!hasDoor) {
        buildWallSegment(cx, zPos, w, wallT, true);
      } else {
        const sideLen = (w - doorW) / 2;
        buildWallSegment(room.minX + sideLen / 2, zPos, sideLen, wallT, true);
        buildWallSegment(room.maxX - sideLen / 2, zPos, sideLen, wallT, true);
        // Doorway glowing top lintel beam
        box(parent, rt, doorW + 0.24, 0.14, wallT + 0.06, accentMat, cx, floorY + totalH + 0.06, zPos, false);
        // Doorway jamb pillars
        box(parent, rt, 0.16, totalH + 0.1, wallT + 0.06, pal.titaniumMid, cx - doorW / 2, floorY + totalH / 2, zPos, true);
        box(parent, rt, 0.16, totalH + 0.1, wallT + 0.06, pal.titaniumMid, cx + doorW / 2, floorY + totalH / 2, zPos, true);
      }
    } else {
      const xPos = side === 'west' ? room.minX : room.maxX;
      if (!hasDoor) {
        buildWallSegment(xPos, cz, wallT, d, true);
      } else {
        const sideLen = (d - doorW) / 2;
        buildWallSegment(xPos, room.minZ + sideLen / 2, wallT, sideLen, true);
        buildWallSegment(xPos, room.maxZ - sideLen / 2, wallT, sideLen, true);
        box(parent, rt, wallT + 0.06, 0.14, doorW + 0.24, accentMat, xPos, floorY + totalH + 0.06, cz, false);
        box(parent, rt, wallT + 0.06, totalH + 0.1, 0.16, pal.titaniumMid, xPos, floorY + totalH / 2, cz - doorW / 2, true);
        box(parent, rt, wallT + 0.06, totalH + 0.1, 0.16, pal.titaniumMid, xPos, floorY + totalH / 2, cz + doorW / 2, true);
      }
    }
  };

  addSide('north');
  addSide('south');
  addSide('east');
  addSide('west');

  // Corner vertical aluminum mullions
  for (const sx of [room.minX, room.maxX]) {
    for (const sz of [room.minZ, room.maxZ]) {
      box(parent, rt, 0.24, totalH + 0.16, 0.24, pal.titaniumDark, sx, floorY + (totalH + 0.16) / 2, sz, true);
    }
  }

  // Overhead Room Number & Name Plaque (facing outward toward the corridor/camera)
  const plaqueTex = createWardPlaqueTexture(rt, room.code, subtitle, room.accentHex);
  const plaqueMat = rt.trackMat(new THREE.MeshBasicMaterial({ map: plaqueTex }));
  const plaqueW = Math.min(3.4, doorW + 0.4);
  const plaqueH = 0.85;
  const plaqueGroup = new THREE.Group();
  box(plaqueGroup, rt, plaqueW + 0.12, plaqueH + 0.1, 0.14, pal.titaniumDark, 0, 0, 0, false);
  const frontPlane = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(plaqueW, plaqueH)), plaqueMat);
  frontPlane.position.z = 0.08;
  plaqueGroup.add(frontPlane);
  const backPlane = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(plaqueW, plaqueH)), plaqueMat);
  backPlane.rotation.y = Math.PI;
  backPlane.position.z = -0.08;
  plaqueGroup.add(backPlane);

  const plaqueY = floorY + totalH + 0.56;
  if (room.doorSide === 'south') {
    plaqueGroup.position.set(cx, plaqueY, room.maxZ);
  } else if (room.doorSide === 'north') {
    plaqueGroup.position.set(cx, plaqueY, room.minZ);
  } else if (room.doorSide === 'west') {
    plaqueGroup.position.set(room.minX, plaqueY, cz);
    plaqueGroup.rotation.y = -Math.PI / 2;
  } else {
    plaqueGroup.position.set(room.maxX, plaqueY, cz);
    plaqueGroup.rotation.y = Math.PI / 2;
  }
  parent.add(plaqueGroup);

  // Crisp Top-Down Floor Threshold Badge right inside the doorway (makes top-down view read like an architectural blueprint!)
  const badgeTex = createFloorBadgeTexture(rt, room.code, room.accentHex);
  const badge = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(2.5, 0.92)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        map: badgeTex,
        transparent: true,
        opacity: 0.95,
      })
    )
  );
  badge.rotation.x = -Math.PI / 2;
  const bx =
    room.doorSide === 'west'
      ? room.minX + 1.4
      : room.doorSide === 'east'
        ? room.maxX - 1.4
        : cx;
  const bz =
    room.doorSide === 'south'
      ? room.maxZ - 1.1
      : room.doorSide === 'north'
        ? room.minZ + 1.1
        : cz;
  badge.position.set(bx, floorY + 0.068, bz);
  parent.add(badge);
}

// ============================================================================
// MAIN BUILDER: BỆNH VIỆN SINH HỌC & TRỊ LIỆU TINH THẦN ĐẾ ĐÔ (84m × 68m)
// ============================================================================

export function buildGrandHospital3D(
  _spec: InteriorSceneSpec,
  charTokens: RealScaleCharacterToken[],
  maxAniso: number,
  isSoftwareGl: boolean
): RealScaleSceneRig {
  const rt = createTracker();
  const root = new THREE.Group();
  const cfg = GRAND_HOSPITAL_CONFIG;
  const W = cfg.width;
  const D = cfg.depth;
  const halfW = W / 2;
  const halfD = D / 2;
  const mezY = cfg.mezzanineY;

  const animated: AnimatedProp[] = [];
  const walkableFloors: THREE.Object3D[] = [];
  const characters: CharacterRig[] = [];
  const buildingHighlightBoxes = new Map<string, THREE.LineSegments>();

  const contactTex = rt.trackTex(createSoftContactShadowTexture());
  const { map: floorMap, bump: floorBump } = createMedicalTerrazzoTextures(rt, maxAniso);
  const walnutTex = createWalnutFloorTexture(rt, maxAniso);

  // Shared PBR Material Palette
  const pal: HospitalPalette = {
    titaniumDark: rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#1b2636', roughness: 0.38, metalness: 0.65 })
    ),
    titaniumMid: rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.34, metalness: 0.58 })
    ),
    chrome: rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.22, metalness: 0.85 })
    ),
    slateWall: rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#1a2736', roughness: 0.54, metalness: 0.22 })
    ),
    glassWall: rt.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#93c5fd',
        transparent: true,
        opacity: 0.22,
        roughness: 0.12,
        metalness: 0.08,
        depthWrite: false,
      })
    ),
    glassClear: rt.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#bae6fd',
        transparent: true,
        opacity: 0.28,
        roughness: 0.08,
        metalness: 0.1,
        depthWrite: false,
      })
    ),
    mattressMat: rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.78, metalness: 0.02 })
    ),
    pillowMat: rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.84, metalness: 0.02 })
    ),
    emeraldBlanket: rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.82, metalness: 0.04 })
    ),
    roseBlanket: rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#9d174d', roughness: 0.82, metalness: 0.04 })
    ),
    cyanBlanket: rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#155e75', roughness: 0.82, metalness: 0.04 })
    ),
    goldBlanket: rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.75, metalness: 0.12 })
    ),
    walnutMat: rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#452c1e', roughness: 0.56, metalness: 0.1 })
    ),
    goldTrim: rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.28, metalness: 0.82 })
    ),
    emeraldGlow: rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#34d399',
        emissive: '#10b981',
        emissiveIntensity: 0.85,
        roughness: 0.25,
      })
    ),
    cyanGlow: rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 0.85,
        roughness: 0.25,
      })
    ),
    roseGlow: rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f472b6',
        emissive: '#db2777',
        emissiveIntensity: 0.85,
        roughness: 0.25,
      })
    ),
    violetGlow: rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#c084fc',
        emissive: '#9333ea',
        emissiveIntensity: 0.88,
        roughness: 0.25,
      })
    ),
    amberGlow: rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fbbf24',
        emissive: '#d97706',
        emissiveIntensity: 0.78,
        roughness: 0.28,
      })
    ),
    redGlow: rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fb7185',
        emissive: '#e11d48',
        emissiveIntensity: 0.92,
        roughness: 0.25,
      })
    ),
    chairFabric: rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.82, metalness: 0.05 })
    ),
    velvetSofa: rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#581c4a', roughness: 0.85, metalness: 0.05 })
    ),
  };

  // ==========================================================================
  // 1. MAIN LEVEL 1 MEGA-FLOOR & EXTERIOR PLATFORM (84m × 68m)
  // ==========================================================================
  const mainFloorMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: floorMap,
      bumpMap: floorBump,
      bumpScale: 0.02,
      roughness: 0.52,
      metalness: 0.14,
    })
  );
  const mainFloor = new THREE.Mesh(
    rt.trackGeo(new THREE.BoxGeometry(W, 0.4, D)),
    mainFloorMat
  );
  mainFloor.position.set(0, -0.2, 0);
  mainFloor.receiveShadow = true;
  root.add(mainFloor);
  walkableFloors.push(mainFloor);

  // Outer night-sky star-empire foundation apron
  const outerApronMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#08101b', roughness: 0.72, metalness: 0.2 })
  );
  box(root, rt, W + 8, 0.6, D + 8, outerApronMat, 0, -0.65, 0, false);

  // Glowing color-coded corridor navigation strips branching from Central Atrium
  // West Ward Corridor Emerald Strip
  box(root, rt, 28, 0.02, 0.22, pal.emeraldGlow, -25, 0.02, 10.5, false);
  // North-West Security Corridor Violet Strip
  box(root, rt, 28, 0.02, 0.22, pal.violetGlow, -25, 0.02, -8.2, false);
  // North-East Lab/Diff Cyan Strip
  box(root, rt, 14, 0.02, 0.22, pal.cyanGlow, 9.5, 0.02, -8.0, false);
  // South-East Medevac Red-Amber Strip
  box(root, rt, 16, 0.02, 0.22, pal.redGlow, 22, 0.02, 5.8, false);
  // Main North-South Entrance Spine
  box(root, rt, 0.28, 0.02, 22, pal.emeraldGlow, 0, 0.02, 21.5, false);

  // ==========================================================================
  // 2. CENTRAL MEDICAL ROTUNDA, DNA DOUBLE-HELIX CORE & TRIAGE RECEPTION
  // ==========================================================================
  // Concentric inlaid emerald/cyan rings on atrium floor
  for (const [rIn, rOut, col] of [
    [4.4, 4.68, '#34d399'],
    [7.4, 7.62, '#22d3ee'],
    [10.8, 11.0, '#1e3a5f'],
  ] as [number, number, string][]) {
    const rMesh = new THREE.Mesh(
      rt.trackGeo(new THREE.RingGeometry(rIn, rOut, 48)),
      rt.trackMat(
        new THREE.MeshBasicMaterial({
          color: col,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.78,
        })
      )
    );
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.set(0, 0.025, 0);
    root.add(rMesh);
  }

  // Sculpted Central Pedestal for DNA Double-Helix
  cyl(root, rt, 3.6, 4.1, 0.36, 32, pal.titaniumDark, 0, 0.18, 0, true);
  cyl(root, rt, 2.8, 3.1, 0.28, 32, pal.titaniumMid, 0, 0.5, 0, true);
  cyl(root, rt, 2.4, 2.4, 0.08, 32, pal.cyanGlow, 0, 0.66, 0, false);
  addContactShadow(root, rt, contactTex, 9.5, 9.5, 0, 0.015, 0, 0.45);

  // Rotating Holographic DNA Double-Helix Sculpture (y = 0.9..9.4m)
  const dnaGroup = new THREE.Group();
  dnaGroup.position.set(0, 0.9, 0);
  const dnaSteps = 22;
  const nodeGeo = rt.trackGeo(new THREE.SphereGeometry(0.18, 12, 12));
  const rungGeo = rt.trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 2.35, 8));
  for (let i = 0; i < dnaSteps; i++) {
    const t = i / (dnaSteps - 1);
    const y = t * 8.2;
    const ang = t * Math.PI * 3.4;
    const rad = 1.2;
    const x1 = Math.cos(ang) * rad;
    const z1 = Math.sin(ang) * rad;

    const n1 = new THREE.Mesh(nodeGeo, pal.emeraldGlow);
    n1.position.set(x1, y, z1);
    dnaGroup.add(n1);

    const n2 = new THREE.Mesh(nodeGeo, pal.cyanGlow);
    n2.position.set(-x1, y, -z1);
    dnaGroup.add(n2);

    if (i % 2 === 0) {
      const rung = new THREE.Mesh(rungGeo, i % 4 === 0 ? pal.emeraldGlow : pal.cyanGlow);
      rung.position.set(0, y, 0);
      rung.rotation.z = Math.PI / 2;
      rung.rotation.y = -ang;
      dnaGroup.add(rung);
    }
  }
  root.add(dnaGroup);
  animated.push({ kind: 'spin', mesh: dnaGroup, speed: 0.42, angle: 0 });

  // Outer Neural-Wave Stabilizer Rings orbiting the DNA Core
  const neuralRingGroup = new THREE.Group();
  neuralRingGroup.position.set(0, 4.9, 0);
  const nr1 = new THREE.Mesh(
    rt.trackGeo(new THREE.TorusGeometry(2.65, 0.055, 10, 48)),
    pal.emeraldGlow
  );
  nr1.rotation.x = Math.PI / 2 + 0.32;
  neuralRingGroup.add(nr1);
  const nr2 = new THREE.Mesh(
    rt.trackGeo(new THREE.TorusGeometry(3.05, 0.045, 10, 48)),
    pal.violetGlow
  );
  nr2.rotation.x = Math.PI / 2 - 0.35;
  neuralRingGroup.add(nr2);
  root.add(neuralRingGroup);
  animated.push({ kind: 'spin', mesh: neuralRingGroup, speed: -0.35, angle: 1.2 });

  // Curved Triage & Reception Desk South of DNA Core (z = +11.2)
  const triageGroup = new THREE.Group();
  triageGroup.position.set(0, 0, 11.4);
  for (let i = -3; i <= 3; i++) {
    const ang = i * 0.22;
    const rx = Math.sin(ang) * 5.8;
    const rz = Math.cos(ang) * 2.2 - 1.2;
    const seg = box(triageGroup, rt, 1.45, 1.08, 0.82, pal.titaniumDark, rx, 0.54, rz, true);
    seg.rotation.y = ang;
    const top = box(triageGroup, rt, 1.5, 0.08, 0.9, pal.titaniumMid, rx, 1.1, rz, false);
    top.rotation.y = ang;
    const strip = box(triageGroup, rt, 1.38, 0.06, 0.06, pal.emeraldGlow, rx, 0.92, rz + 0.42, false);
    strip.rotation.y = ang;
  }
  // 3 glowing triage screens on reception desk
  const triageTex = createVitalMonitorTexture(rt, 'PHÂN LUỒNG 24/7', '#34d399', 'CA CHỜ: 04 · ỔN ĐỊNH');
  for (const sx of [-2.2, 0, 2.2]) {
    const mon = buildVitalMonitor(rt, pal, triageTex);
    mon.scale.setScalar(0.75);
    mon.position.set(sx, 0.38, 0.45);
    triageGroup.add(mon);
  }
  root.add(triageGroup);

  // Atrium Waiting Lounge Seating Rows (South Atrium, x = ±7.2, z = 18..26)
  for (const sx of [-7.5, 7.5]) {
    for (const sz of [18.5, 22.8, 27.0]) {
      box(root, rt, 4.6, 0.14, 0.95, pal.titaniumDark, sx, 0.44, sz, true);
      box(root, rt, 4.4, 0.16, 0.82, pal.chairFabric, sx, 0.56, sz, true);
      box(root, rt, 4.4, 0.54, 0.14, pal.chairFabric, sx, 0.86, sz - 0.36, true);
      box(root, rt, 0.18, 0.42, 0.8, pal.chrome, sx - 2.0, 0.22, sz, false);
      box(root, rt, 0.18, 0.42, 0.8, pal.chrome, sx + 2.0, 0.22, sz, false);
      addContactShadow(root, rt, contactTex, 5.2, 1.5, sx, 0.015, sz, 0.35);
    }
  }

  // Grand South Entrance Portal Arch & Hospital Sign Banner
  const mainBannerTex = createBannerSignTexture(
    rt,
    'BỆNH VIỆN SINH HỌC & TRỊ LIỆU TINH THẦN ĐẾ ĐÔ',
    'KHOA NỘI TRÚ P.101–P.106 · CẤP CỨU BẠO ĐỘNG CẤP S · PHÂN HÓA 18+ · VIP TẦNG 2',
    '#34d399'
  );
  box(root, rt, 13.4, 2.1, 0.42, pal.titaniumDark, 0, 5.4, halfD - 0.6, true);
  const bannerFront = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(12.8, 1.85)),
    rt.trackMat(new THREE.MeshBasicMaterial({ map: mainBannerTex }))
  );
  bannerFront.position.set(0, 5.4, halfD - 0.37);
  root.add(bannerFront);
  const bannerBack = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(12.8, 1.85)),
    rt.trackMat(new THREE.MeshBasicMaterial({ map: mainBannerTex }))
  );
  bannerBack.rotation.y = Math.PI;
  bannerBack.position.set(0, 5.4, halfD - 0.83);
  root.add(bannerBack);
  // Entrance flanking columns
  box(root, rt, 0.85, 6.4, 0.85, pal.titaniumDark, -6.8, 3.2, halfD - 0.6, true);
  box(root, rt, 0.85, 6.4, 0.85, pal.titaniumDark, 6.8, 3.2, halfD - 0.6, true);
  box(root, rt, 0.16, 5.6, 0.16, pal.emeraldGlow, -6.35, 3.0, halfD - 0.6, false);
  box(root, rt, 0.16, 5.6, 0.16, pal.emeraldGlow, 6.35, 3.0, halfD - 0.6, false);

  // ==========================================================================
  // 3. BUILD ALL 14 CLEARLY PARTITIONED INDIVIDUAL ROOMS & SPECIALTY WARDS
  // ==========================================================================
  const roomSubtitles: Record<string, string> = {
    'ward-p101': 'Hồi Sức Đa Khoa A',
    'ward-p102': 'Hồi Sức Đa Khoa B',
    'ward-p103': 'Hồi Phục Sĩ Quan & Cơ Giáp',
    'ward-p104': 'Cách Ly Tuyến Thể Omega A',
    'ward-p105': 'Cách Ly Tuyến Thể Omega B',
    'ward-p106': 'Hậu Phẫu & Dinh Dưỡng',
    'suite-mental-s': 'Cách Ly Tinh Thần Cấp S',
    'suite-surgery-or01': 'Phẫu Thuật Sinh Học Robot',
    'suite-diff-18': 'Kiểm Định Phân Hóa 18+',
    'suite-lab-rx': 'Kho Dược & Mẫu Gen Rousseau',
    'zone-healing-garden': 'Vườn Trị Liệu Ánh Sao',
    'zone-medevac-pad': 'Bãi Đáp Cấp Cứu Y Tế',
    'suite-vip-01': 'Bệnh Phòng VIP Hoàng Gia',
    'suite-vip-02': 'Bệnh Phòng VIP Gia Tộc',
  };

  // Build cutaway glass walls & crisp room plaques for all enclosed rooms
  // (Healing Garden & Medevac Pad stay open-air bordered plazas so shuttle & trees shine!)
  for (const room of GRAND_HOSPITAL_ROOMS) {
    if (room.category === 'healing-garden' || room.category === 'medevac') continue;
    const fy = room.level === 2 ? mezY : 0;
    buildPartitionedRoomShell(
      root,
      rt,
      pal,
      room,
      fy,
      walkableFloors,
      roomSubtitles[room.id] || room.name
    );
  }

  // Shared Vital-Sign Canvas Textures
  const ecgEmeraldTex = createVitalMonitorTexture(rt, 'ECG · SINH HIỆU', '#34d399', 'HR 72 · O2 99% · ỔN ĐỊNH');
  const ecgRoseTex = createVitalMonitorTexture(rt, 'PHEROMONE · OMEGA', '#f472b6', 'ÁP SUẤT ÂM · AN TOÀN');
  const ecgCyanTex = createVitalMonitorTexture(rt, 'NEURAL · CƠ GIÁP', '#22d3ee', 'SYNC 96% · PHỤC HỒI');
  const eegVioletTex = createVitalMonitorTexture(rt, 'SÓNG TINH THẦN CẤP S', '#c084fc', 'BẠO ĐỘNG: ĐANG HẠ ÁP');
  const ecgGoldTex = createVitalMonitorTexture(rt, 'HỒ SƠ BẢO MẬT VIP', '#fbbf24', 'MÃ HÓA · ỔN ĐỊNH');

  // --- 3A. WEST WING NORTH ROW: P.101, P.102 (GENERAL WARDS) & P.103 (REHAB) ---
  const populateGeneralWard = (room: HospitalRoomDef, blanket: THREE.Material, accent: THREE.Material, tex: THREE.Texture, canopy = false) => {
    const cx = (room.minX + room.maxX) / 2;
    const isNorthRow = room.doorSide === 'south';
    const bedZ = isNorthRow ? room.minZ + 3.4 : room.maxZ - 3.4;
    const headWallZ = isNorthRow ? room.minZ + 0.25 : room.maxZ - 0.25;
    const bedRotY = isNorthRow ? 0 : Math.PI;

    for (const bxOffset of [-2.05, 2.05]) {
      const bx = cx + bxOffset;
      // Clinical dark-slate anti-fatigue bedside mat
      box(root, rt, 2.6, 0.02, 3.1, pal.titaniumDark, bx, 0.058, bedZ, false);

      // Wall-mounted Medical Gas / Oxygen & Nurse-Call Headwall Panel behind bed
      box(root, rt, 2.1, 0.56, 0.16, pal.titaniumMid, bx, 1.56, headWallZ, false);
      box(root, rt, 1.85, 0.06, 0.18, accent, bx, 1.8, headWallZ, false);

      const bed = buildHospitalBed(rt, pal, blanket, accent, canopy, false);
      bed.position.set(bx, 0.05, bedZ);
      bed.rotation.y = bedRotY;
      root.add(bed);
      addContactShadow(root, rt, contactTex, 1.9, 2.8, bx, 0.065, bedZ, 0.36);

      // Bedside vital monitor
      const mon = buildVitalMonitor(rt, pal, tex);
      mon.position.set(bx + (bxOffset < 0 ? 0.96 : -0.96), 0.05, bedZ - (isNorthRow ? 0.45 : -0.45));
      mon.rotation.y = bedRotY;
      root.add(mon);

      // Bedside IV nutrient stand
      const iv = buildIVStand(rt, pal, accent);
      iv.position.set(bx + (bxOffset < 0 ? -0.92 : 0.92), 0.05, bedZ - (isNorthRow ? 0.25 : -0.25));
      root.add(iv);

      // Rolling overbed clinical tray table at foot of bed
      const trayZ = bedZ + (isNorthRow ? 1.55 : -1.55);
      box(root, rt, 0.86, 0.05, 0.44, pal.titaniumMid, bx, 0.92, trayZ, true);
      cyl(root, rt, 0.03, 0.03, 0.86, 8, pal.chrome, bx + 0.36, 0.48, trayZ, false);
    }

    // Center privacy glass partition between the 2 beds
    box(root, rt, 0.08, 1.75, 2.8, pal.glassClear, cx, 0.95, bedZ, false);
    box(root, rt, 0.1, 0.06, 2.85, accent, cx, 1.84, bedZ, false);

    // Visitor armchair & bedside medical supply cabinet near doorway
    const frontZ = isNorthRow ? room.maxZ - 2.6 : room.minZ + 2.6;
    box(root, rt, 1.15, 0.96, 0.6, pal.titaniumDark, room.minX + 1.1, 0.53, frontZ, true);
    box(root, rt, 1.05, 0.06, 0.52, accent, room.minX + 1.1, 1.02, frontZ, false);
    // Visitor chair
    box(root, rt, 0.78, 0.44, 0.72, pal.chairFabric, room.maxX - 1.35, 0.27, frontZ, true);
    box(root, rt, 0.78, 0.56, 0.14, pal.chairFabric, room.maxX - 1.35, 0.72, frontZ + (isNorthRow ? 0.3 : -0.3), true);
  };

  const p101 = GRAND_HOSPITAL_ROOMS.find((r) => r.id === 'ward-p101')!;
  const p102 = GRAND_HOSPITAL_ROOMS.find((r) => r.id === 'ward-p102')!;
  const p103 = GRAND_HOSPITAL_ROOMS.find((r) => r.id === 'ward-p103')!;
  const p104 = GRAND_HOSPITAL_ROOMS.find((r) => r.id === 'ward-p104')!;
  const p105 = GRAND_HOSPITAL_ROOMS.find((r) => r.id === 'ward-p105')!;
  const p106 = GRAND_HOSPITAL_ROOMS.find((r) => r.id === 'ward-p106')!;

  populateGeneralWard(p101, pal.emeraldBlanket, pal.emeraldGlow, ecgEmeraldTex, false);
  populateGeneralWard(p102, pal.emeraldBlanket, pal.emeraldGlow, ecgEmeraldTex, false);
  populateGeneralWard(p106, pal.cyanBlanket, pal.cyanGlow, ecgCyanTex, true);

  // P.103 — Specialized Exo-Rehab & Full-Body Bio-Scanner Ward
  {
    const cx = (p103.minX + p103.maxX) / 2;
    const cz = (p103.minZ + p103.maxZ) / 2;
    const bed = buildHospitalBed(rt, pal, pal.cyanBlanket, pal.cyanGlow, false, true);
    bed.position.set(cx - 0.6, 0.05, cz - 1.5);
    root.add(bed);
    addContactShadow(root, rt, contactTex, 2.3, 3.0, cx - 0.6, 0.06, cz - 1.5, 0.4);

    // Overhead Full-Body Diagnostic Scanner Arch straddling the bed
    const scannerArch = new THREE.Mesh(
      rt.trackGeo(new THREE.TorusGeometry(1.55, 0.16, 12, 28, Math.PI)),
      pal.titaniumDark
    );
    scannerArch.position.set(cx - 0.6, 0.75, cz - 1.35);
    root.add(scannerArch);
    const scannerGlow = new THREE.Mesh(
      rt.trackGeo(new THREE.TorusGeometry(1.42, 0.045, 8, 28, Math.PI)),
      pal.cyanGlow
    );
    scannerGlow.position.set(cx - 0.6, 0.75, cz - 1.35);
    root.add(scannerGlow);

    // Neural calibration console desk
    box(root, rt, 1.85, 0.92, 0.85, pal.titaniumDark, cx + 2.2, 0.5, cz - 1.8, true);
    const mon = buildVitalMonitor(rt, pal, ecgCyanTex);
    mon.position.set(cx + 2.2, 0.42, cz - 1.8);
    root.add(mon);

    // Assistive futuristic cyber-wheelchair parked in room
    const wc = new THREE.Group();
    wc.position.set(cx + 1.85, 0.05, cz + 2.5);
    wc.rotation.y = -0.6;
    box(wc, rt, 0.68, 0.1, 0.65, pal.chairFabric, 0, 0.52, 0, true);
    box(wc, rt, 0.68, 0.62, 0.1, pal.chairFabric, 0, 0.85, -0.3, true);
    for (const sx of [-0.38, 0.38]) {
      const wheel = new THREE.Mesh(
        rt.trackGeo(new THREE.TorusGeometry(0.36, 0.04, 8, 20)),
        pal.chrome
      );
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(sx, 0.36, -0.05);
      wc.add(wheel);
    }
    root.add(wc);
  }

  // P.104 & P.105 — Omega Negative-Pressure Pheromone Isolation Wards
  for (const omegaRoom of [p104, p105]) {
    const cx = (omegaRoom.minX + omegaRoom.maxX) / 2;
    const cz = (omegaRoom.minZ + omegaRoom.maxZ) / 2;
    // Sealed centerpiece single recovery bed facing north doorway
    const bed = buildHospitalBed(rt, pal, pal.roseBlanket, pal.roseGlow, true, true);
    bed.position.set(cx, 0.05, omegaRoom.maxZ - 3.6);
    bed.rotation.y = Math.PI;
    root.add(bed);
    addContactShadow(root, rt, contactTex, 2.3, 3.0, cx, 0.06, omegaRoom.maxZ - 3.6, 0.38);

    // Twin Pheromone-Neutralizer Mist Towers flanking the bed
    for (const sx of [-2.45, 2.45]) {
      const purifier = buildPheromonePurifier(rt, pal);
      purifier.position.set(cx + sx, 0.05, omegaRoom.maxZ - 3.2);
      root.add(purifier);
    }

    // Bedside Omega vital monitor & IV stand
    const mon = buildVitalMonitor(rt, pal, ecgRoseTex);
    mon.position.set(cx - 1.5, 0.05, cz - 0.8);
    mon.rotation.y = Math.PI;
    root.add(mon);
    const iv = buildIVStand(rt, pal, pal.roseGlow);
    iv.position.set(cx + 1.45, 0.05, cz - 0.6);
    root.add(iv);

    // Emergency Inhibitor Wall Vault
    box(root, rt, 1.5, 1.45, 0.45, pal.titaniumDark, omegaRoom.minX + 1.2, 0.78, omegaRoom.minZ + 2.2, true);
    box(root, rt, 1.2, 0.1, 0.08, pal.roseGlow, omegaRoom.minX + 1.2, 1.32, omegaRoom.minZ + 2.45, false);
  }

  // --- 3B. CENTRAL WEST NURSING STATION (Between North & South Ward Rows!) ---
  {
    const nx = -17.8;
    const nz = 10.5;
    // U-shaped curved glass-and-slate nursing console
    box(root, rt, 4.4, 1.05, 1.15, pal.titaniumDark, nx, 0.52, nz, true);
    box(root, rt, 4.55, 0.08, 1.25, pal.titaniumMid, nx, 1.08, nz, false);
    box(root, rt, 4.35, 0.06, 0.08, pal.emeraldGlow, nx, 0.88, nz + 0.6, false);
    box(root, rt, 4.35, 0.06, 0.08, pal.emeraldGlow, nx, 0.88, nz - 0.6, false);
    addContactShadow(root, rt, contactTex, 5.2, 2.2, nx, 0.015, nz, 0.4);

    // 3 multi-ward patient telemetry screens on nurse desk
    const nurseTex = createVitalMonitorTexture(rt, 'TRẠM Y TÁ · P.101–P.106', '#5eead4', '6 PHÒNG · TẤT CẢ ỔN ĐỊNH');
    for (const dx of [-1.45, 0, 1.45]) {
      const m = buildVitalMonitor(rt, pal, nurseTex);
      m.scale.setScalar(0.68);
      m.position.set(nx + dx, 0.38, nz);
      root.add(m);
    }

    // Hovering autonomous medication delivery cart nearby
    const cart = new THREE.Group();
    cart.position.set(-28.0, 0.14, 10.5);
    box(cart, rt, 1.25, 0.82, 0.72, pal.titaniumMid, 0, 0.45, 0, true);
    box(cart, rt, 1.15, 0.06, 0.64, pal.emeraldGlow, 0, 0.04, 0, false);
    box(cart, rt, 0.9, 0.18, 0.5, pal.cyanGlow, 0, 0.95, 0, false);
    root.add(cart);
    animated.push({ kind: 'bob', mesh: cart, speed: 1.8, angle: 0.4, baseY: 0.14 });
  }

  // --- 3C. NORTH-WEST WING: S-CLASS MENTAL STORM CONTAINMENT PODS (S-01 ~ S-04) ---
  {
    const mRoom = GRAND_HOSPITAL_ROOMS.find((r) => r.id === 'suite-mental-s')!;
    const podPositions: [number, number][] = [
      [-35.4, -26.4],
      [-28.6, -26.4],
      [-35.4, -18.2],
      [-28.6, -18.2],
    ];
    podPositions.forEach(([px, pz], idx) => {
      const pod = buildMentalContainmentPod(rt, pal, animated, idx * 1.1);
      pod.position.set(px, 0.05, pz);
      root.add(pod);
      addContactShadow(root, rt, contactTex, 4.4, 4.4, px, 0.055, pz, 0.48);
    });

    // Twin Neural-Doctor Control Consoles near the South doorway
    for (const cx of [-35.2, -28.8]) {
      box(root, rt, 2.8, 0.96, 0.82, pal.titaniumDark, cx, 0.52, mRoom.maxZ - 2.4, true);
      box(root, rt, 2.6, 0.06, 0.08, pal.violetGlow, cx, 0.92, mRoom.maxZ - 1.98, false);
      const mon = buildVitalMonitor(rt, pal, eegVioletTex);
      mon.position.set(cx, 0.44, mRoom.maxZ - 2.4);
      mon.rotation.y = Math.PI;
      root.add(mon);
    }
  }

  // --- 3D. NORTH-WEST WING: BIO-SURGERY ROBOTIC OPERATING THEATER (OR-01) ---
  {
    const sRoom = GRAND_HOSPITAL_ROOMS.find((r) => r.id === 'suite-surgery-or01')!;
    const cx = (sRoom.minX + sRoom.maxX) / 2;
    const cz = (sRoom.minZ + sRoom.maxZ) / 2 - 0.8;

    // Floor sterile operating ring
    const orRing = new THREE.Mesh(
      rt.trackGeo(new THREE.RingGeometry(2.7, 2.95, 36)),
      rt.trackMat(
        new THREE.MeshBasicMaterial({
          color: '#2dd4bf',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.72,
        })
      )
    );
    orRing.rotation.x = -Math.PI / 2;
    orRing.position.set(cx, 0.06, cz);
    root.add(orRing);

    // Hydraulic center surgical table
    cyl(root, rt, 0.45, 0.62, 0.72, 16, pal.titaniumDark, cx, 0.4, cz, true);
    box(root, rt, 1.15, 0.14, 2.55, pal.chrome, cx, 0.82, cz, true);
    box(root, rt, 1.05, 0.12, 2.42, pal.cyanBlanket, cx, 0.94, cz, true);
    addContactShadow(root, rt, contactTex, 2.2, 3.2, cx, 0.06, cz, 0.42);

    // Overhead Shadowless Surgical Ring Lamp + 4 Articulated Robotic Micro-Surgery Arms
    const gantry = new THREE.Group();
    gantry.position.set(cx, 3.35, cz);
    // Support column from north surgical wall beam
    box(gantry, rt, 0.24, 0.24, 6.2, pal.titaniumDark, 0, 0.65, -2.8, false);
    cyl(gantry, rt, 0.42, 0.36, 0.6, 16, pal.titaniumMid, 0, 0.35, 0, true);
    // Shadowless bright surgical ring halo
    const lampRing = new THREE.Mesh(
      rt.trackGeo(new THREE.TorusGeometry(1.18, 0.12, 10, 28)),
      pal.cyanGlow
    );
    lampRing.rotation.x = Math.PI / 2;
    gantry.add(lampRing);

    // 4 articulated surgical robot arms angling down toward operating table
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const armPivot = new THREE.Group();
      armPivot.rotation.y = a;
      const upper = box(armPivot, rt, 0.12, 1.35, 0.12, pal.chrome, 1.15, -0.55, 0, true);
      upper.rotation.z = 0.48;
      const lower = box(armPivot, rt, 0.08, 1.15, 0.08, pal.titaniumMid, 0.82, -1.52, 0, true);
      lower.rotation.z = -0.35;
      // Laser scalpel tip
      const tip = cyl(armPivot, rt, 0.03, 0.015, 0.22, 8, pal.emeraldGlow, 0.58, -2.02, 0, false);
      tip.rotation.z = -0.35;
      gantry.add(armPivot);
    }
    root.add(gantry);

    // Twin Anesthesia & Bio-Gel Infusion Towers
    for (const sx of [-2.4, 2.4]) {
      box(root, rt, 0.88, 1.65, 0.72, pal.titaniumDark, cx + sx, 0.86, cz - 0.5, true);
      box(root, rt, 0.76, 0.36, 0.08, pal.cyanGlow, cx + sx, 1.42, cz - 0.12, false);
    }

    // Large North-Wall Holographic Anatomy Scan Screen
    const orScreenTex = createVitalMonitorTexture(rt, 'PHẪU THUẬT SINH HỌC · OR-01', '#2dd4bf', 'ROBOT VI PHẪU: SẴN SÀNG');
    box(root, rt, 4.4, 2.1, 0.14, pal.titaniumDark, cx, 1.85, sRoom.minZ + 0.36, false);
    const orPlane = new THREE.Mesh(
      rt.trackGeo(new THREE.PlaneGeometry(4.1, 1.85)),
      rt.trackMat(new THREE.MeshBasicMaterial({ map: orScreenTex }))
    );
    orPlane.position.set(cx, 1.85, sRoom.minZ + 0.44);
    root.add(orPlane);
  }

  // --- 3E. NORTH-EAST WING: 18+ EABO DIFFERENTIATION CENTER (DIFF-18) ---
  {
    const dRoom = GRAND_HOSPITAL_ROOMS.find((r) => r.id === 'suite-diff-18')!;
    const cx = 25.5;
    const cz = -22.5;

    // Iconic circular raised glowing Differentiation & Gland-Scan Platform
    cyl(root, rt, 4.1, 4.45, 0.28, 36, pal.titaniumDark, cx, 0.16, cz, true);
    cyl(root, rt, 3.85, 3.85, 0.06, 36, pal.cyanGlow, cx, 0.32, cz, false);
    addContactShadow(root, rt, contactTex, 9.5, 9.5, cx, 0.055, cz, 0.42);

    // Center reclining biometric gland-scanner chair
    box(root, rt, 1.08, 0.55, 1.55, pal.titaniumMid, cx, 0.62, cz, true);
    const reclinedBack = box(root, rt, 1.02, 1.12, 0.18, pal.chairFabric, cx, 1.25, cz - 0.72, true);
    reclinedBack.rotation.x = -0.36;
    // Cervical gland sensor halo behind neck
    const glandRing = new THREE.Mesh(
      rt.trackGeo(new THREE.TorusGeometry(0.45, 0.045, 8, 24)),
      pal.roseGlow
    );
    glandRing.position.set(cx, 1.72, cz - 0.72);
    root.add(glandRing);

    // Twin tilted rotating holographic calibration rings around the scanner platform
    const diffRings = new THREE.Group();
    diffRings.position.set(cx, 2.2, cz);
    const dr1 = new THREE.Mesh(
      rt.trackGeo(new THREE.TorusGeometry(3.25, 0.055, 10, 44)),
      pal.cyanGlow
    );
    dr1.rotation.x = Math.PI / 2 + 0.28;
    diffRings.add(dr1);
    const dr2 = new THREE.Mesh(
      rt.trackGeo(new THREE.TorusGeometry(2.75, 0.045, 10, 44)),
      pal.roseGlow
    );
    dr2.rotation.x = Math.PI / 2 - 0.32;
    diffRings.add(dr2);
    root.add(diffRings);
    animated.push({ kind: 'spin', mesh: diffRings, speed: 0.55, angle: 0.7 });

    // Large Genetic Compatibility & 18+ Differentiation Wall Screen (North Wall)
    const diffTex = createDiffWallTexture(rt);
    box(root, rt, 9.2, 3.2, 0.22, pal.titaniumDark, 27.0, 2.0, dRoom.minZ + 0.42, true);
    const diffScr = new THREE.Mesh(
      rt.trackGeo(new THREE.PlaneGeometry(8.8, 2.9)),
      rt.trackMat(new THREE.MeshBasicMaterial({ map: diffTex }))
    );
    diffScr.position.set(27.0, 2.0, dRoom.minZ + 0.55);
    root.add(diffScr);

    // Glowing floor circuit conduits linking scanner platform to genetic screen & certification desks
    box(root, rt, 0.16, 0.02, 5.2, pal.cyanGlow, cx, 0.062, cz - 5.4, false);
    box(root, rt, 6.2, 0.02, 0.16, pal.cyanGlow, cx + 6.4, 0.062, cz, false);

    // Twin upright Biometric Gland-Scan Sensor Pillars flanking platform
    for (const sx of [-4.6, 4.6]) {
      box(root, rt, 0.42, 2.65, 0.42, pal.titaniumDark, cx + sx, 1.35, cz, true);
      box(root, rt, 0.1, 2.2, 0.1, pal.cyanGlow, cx + sx, 1.35, cz + 0.22, false);
    }

    // Long Curved Geneticist Diagnostic & Certification Console (East side of DIFF-18)
    box(root, rt, 1.55, 0.94, 9.2, pal.titaniumDark, 35.4, 0.5, cz, true);
    box(root, rt, 1.68, 0.08, 9.4, pal.titaniumMid, 35.4, 1.0, cz, false);
    box(root, rt, 0.08, 0.06, 9.0, pal.cyanGlow, 34.58, 0.85, cz, false);
    for (const dz of [-25.8, -22.5, -19.2]) {
      const dm = buildVitalMonitor(rt, pal, ecgCyanTex);
      dm.scale.setScalar(0.76);
      dm.position.set(35.3, 0.38, dz);
      dm.rotation.y = -Math.PI / 2;
      root.add(dm);
      // Geneticist chair behind console
      box(root, rt, 0.72, 0.45, 0.72, pal.chairFabric, 37.1, 0.28, dz, true);
    }

    // Patient & Guardian Waiting Sofa Lounge in South-West corner of DIFF-18
    box(root, rt, 4.4, 0.44, 0.95, pal.chairFabric, 19.2, 0.28, dRoom.maxZ - 2.0, true);
    box(root, rt, 4.4, 0.58, 0.18, pal.chairFabric, 19.2, 0.72, dRoom.maxZ - 1.55, true);
    box(root, rt, 2.0, 0.38, 0.82, pal.titaniumDark, 19.2, 0.24, dRoom.maxZ - 3.6, true);
    box(root, rt, 1.85, 0.04, 0.7, pal.cyanGlow, 19.2, 0.45, dRoom.maxZ - 3.6, false);
  }

  // --- 3F. NORTH-EAST WING: ROUSSEAU INHIBITOR PHARMACY & CRYO-DNA LAB (LAB-RX) ---
  {
    const lRoom = GRAND_HOSPITAL_ROOMS.find((r) => r.id === 'suite-lab-rx')!;
    // Illuminated Pharmacy Dispensing Counter on the West entrance side
    box(root, rt, 1.15, 1.06, 7.6, pal.titaniumDark, lRoom.minX + 2.4, 0.55, -4.5, true);
    box(root, rt, 1.25, 0.08, 7.7, pal.titaniumMid, lRoom.minX + 2.4, 1.1, -4.5, false);
    box(root, rt, 0.08, 0.08, 7.4, pal.emeraldGlow, lRoom.minX + 1.82, 0.92, -4.5, false);
    for (const pz of [-6.4, -2.6]) {
      const pm = buildVitalMonitor(rt, pal, ecgEmeraldTex);
      pm.scale.setScalar(0.7);
      pm.position.set(lRoom.minX + 2.4, 0.38, pz);
      pm.rotation.y = -Math.PI / 2;
      root.add(pm);
    }

    // 3 Open-Frame Illuminated Glass Reagent Shelving Racks (thin spine so glowing bio-vials shine from every angle!)
    const vialPositions: [number, number, number, string][] = [];
    const rackXs = [21.6, 26.2, 30.8];
    const rackColors = ['#34d399', '#38bdf8', '#fbbf24'];
    rackXs.forEach((rx, rIdx) => {
      // Thin central dark-titanium spine + end stanchions (NEVER engulfs vials!)
      box(root, rt, 0.14, 2.35, 9.4, pal.titaniumDark, rx, 1.22, -4.5, true);
      box(root, rt, 1.08, 2.4, 0.16, pal.titaniumDark, rx, 1.25, -9.2, true);
      box(root, rt, 1.08, 2.4, 0.16, pal.titaniumDark, rx, 1.25, 0.2, true);
      // Glowing overhead rack light bar
      box(
        root,
        rt,
        0.22,
        0.08,
        9.4,
        rIdx === 0 ? pal.emeraldGlow : rIdx === 1 ? pal.cyanGlow : pal.amberGlow,
        rx,
        2.44,
        -4.5,
        false
      );
      for (const shelfY of [0.64, 1.26, 1.88]) {
        // Open illuminated glass-rimmed shelf deck
        box(root, rt, 1.12, 0.05, 9.2, pal.glassClear, rx, shelfY, -4.5, false);
        box(root, rt, 1.14, 0.04, 0.08, pal.titaniumMid, rx, shelfY, -9.1, false);
        // Populate jewel-bright glowing reagent vials clearly exposed on BOTH sides!
        for (let vz = -8.5; vz <= -0.5; vz += 0.72) {
          vialPositions.push([rx - 0.34, shelfY + 0.19, vz, rackColors[rIdx % 3]]);
          vialPositions.push([rx + 0.34, shelfY + 0.19, vz, rackColors[(rIdx + 1) % 3]]);
        }
      }
      addContactShadow(root, rt, contactTex, 1.6, 10.2, rx, 0.055, -4.5, 0.35);
    });

    // InstancedMesh for all 210+ glowing bio-vials (ultra-fast draw call + computeBoundingSphere!)
    const vialGeo = rt.trackGeo(new THREE.CylinderGeometry(0.105, 0.105, 0.32, 8));
    const vialMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#34d399',
        emissiveIntensity: 0.92,
        roughness: 0.18,
        metalness: 0.12,
      })
    );
    const vialInst = new THREE.InstancedMesh(vialGeo, vialMat, vialPositions.length);
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();
    vialPositions.forEach(([vx, vy, vz, hex], i) => {
      dummy.position.set(vx, vy, vz);
      dummy.updateMatrix();
      vialInst.setMatrixAt(i, dummy.matrix);
      tmpCol.set(hex);
      vialInst.setColorAt(i, tmpCol);
    });
    vialInst.instanceMatrix.needsUpdate = true;
    if (vialInst.instanceColor) vialInst.instanceColor.needsUpdate = true;
    vialInst.computeBoundingSphere();
    root.add(vialInst);

    // Automated Bio-Compounding Lab Bench along the South side of LAB-RX
    box(root, rt, 10.5, 0.92, 1.35, pal.titaniumDark, 26.2, 0.5, 1.9, true);
    box(root, rt, 10.6, 0.08, 1.42, pal.titaniumMid, 26.2, 0.98, 1.9, false);
    box(root, rt, 10.2, 0.05, 0.08, pal.cyanGlow, 26.2, 1.04, 1.24, false);
    for (const bx of [22.5, 26.2, 29.9]) {
      // Glass bio-hood + glowing reagent analyzer dome
      box(root, rt, 1.8, 0.85, 0.9, pal.glassClear, bx, 1.44, 1.9, false);
      cyl(root, rt, 0.22, 0.26, 0.45, 10, pal.emeraldGlow, bx, 1.25, 1.9, false);
    }

    // 4 Vertical Frosted Cryogenic DNA Specimen Vaults along the East wall
    for (let i = 0; i < 4; i++) {
      const vz = -10.0 + i * 3.6;
      const vx = lRoom.maxX - 2.2;
      cyl(root, rt, 1.05, 1.15, 0.34, 14, pal.titaniumDark, vx, 0.2, vz, true);
      const cryoTube = new THREE.Mesh(
        rt.trackGeo(new THREE.CylinderGeometry(0.86, 0.86, 2.5, 18, 1, true)),
        pal.glassClear
      );
      cryoTube.position.set(vx, 1.6, vz);
      root.add(cryoTube);
      // Inner frost-cyan specimen core
      cyl(root, rt, 0.34, 0.34, 2.15, 12, pal.cyanGlow, vx, 1.55, vz, false);
      cyl(root, rt, 1.02, 1.1, 0.32, 14, pal.titaniumDark, vx, 2.98, vz, true);
    }
  }

  // --- 3G. SOUTH-EAST WING: VƯỜN TRỊ LIỆU ÁNH SAO (HEALING ZEN HYDRO-GARDEN) ---
  {
    const gRoom = GRAND_HOSPITAL_ROOMS.find((r) => r.id === 'zone-healing-garden')!;
    const cx = (gRoom.minX + gRoom.maxX) / 2;
    const cz = (gRoom.minZ + gRoom.maxZ) / 2;

    // Open-air stone garden terrace floor
    const gardenFloorMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#132422', roughness: 0.65, metalness: 0.08 })
    );
    const gardenSlab = box(
      root,
      rt,
      gRoom.maxX - gRoom.minX,
      0.06,
      gRoom.maxZ - gRoom.minZ,
      gardenFloorMat,
      cx,
      0.03,
      cz,
      false
    );
    walkableFloors.push(gardenSlab);

    // Tranquil Recessed Bio-Water Pool framed strictly by 4 perimeter stone rim strips (ZERO overlap!)
    const poolW = 7.4;
    const poolD = 12.6;
    const rimT = 0.36;
    const waterMat = rt.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#0e4c5c',
        emissive: '#083344',
        emissiveIntensity: 0.38,
        roughness: 0.08,
        metalness: 0.22,
        transparent: true,
        opacity: 0.9,
      })
    );
    const waterMesh = new THREE.Mesh(
      rt.trackGeo(new THREE.PlaneGeometry(poolW - rimT, poolD - rimT)),
      waterMat
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(cx, 0.09, cz);
    root.add(waterMesh);

    // 4 Perimeter stone rim curbs around water pool
    box(root, rt, poolW, 0.2, rimT, pal.titaniumMid, cx, 0.12, cz - poolD / 2, true);
    box(root, rt, poolW, 0.2, rimT, pal.titaniumMid, cx, 0.12, cz + poolD / 2, true);
    box(root, rt, rimT, 0.2, poolD, pal.titaniumMid, cx - poolW / 2, 0.12, cz, true);
    box(root, rt, rimT, 0.2, poolD, pal.titaniumMid, cx + poolW / 2, 0.12, cz, true);
    // Subtle glowing turquoise underwater rim light strips
    box(root, rt, poolW - 0.5, 0.04, 0.08, pal.emeraldGlow, cx, 0.1, cz - poolD / 2 + 0.22, false);
    box(root, rt, poolW - 0.5, 0.04, 0.08, pal.emeraldGlow, cx, 0.1, cz + poolD / 2 - 0.22, false);

    // Dark-walnut zen stepping bridge crossing over the water pool
    const bridge = box(root, rt, poolW + 0.6, 0.14, 2.2, pal.walnutMat, cx, 0.26, cz, true);
    walkableFloors.push(bridge);
    for (const bz of [-1.02, 1.02]) {
      box(root, rt, poolW + 0.4, 0.05, 0.08, pal.emeraldGlow, cx, 0.34, cz + bz, false);
    }

    // 4 Sculpted Healing Bio-Trees around corners of the zen pool
    const treeSpots: [number, number, string][] = [
      [gRoom.minX + 1.8, gRoom.minZ + 2.4, '#34d399'],
      [gRoom.maxX - 1.8, gRoom.minZ + 2.4, '#f472b6'],
      [gRoom.minX + 1.8, gRoom.maxZ - 2.4, '#38bdf8'],
      [gRoom.maxX - 1.8, gRoom.maxZ - 2.4, '#34d399'],
    ];
    for (const [tx, tz, col] of treeSpots) {
      const tree = buildHealingBioTree(rt, pal, col);
      tree.position.set(tx, 0.05, tz);
      root.add(tree);
      addContactShadow(root, rt, contactTex, 3.2, 3.2, tx, 0.065, tz, 0.38);
    }

    // Calm patient meditation benches along North & South garden edges
    for (const bz of [gRoom.minZ + 1.35, gRoom.maxZ - 1.35]) {
      box(root, rt, 4.2, 0.46, 0.78, pal.walnutMat, cx, 0.28, bz, true);
    }
  }

  // --- 3H. SOUTH-EAST WING: MEDEVAC AIR-AMBULANCE LANDING BAY & SHUTTLE ---
  {
    const padRoom = GRAND_HOSPITAL_ROOMS.find((r) => r.id === 'zone-medevac-pad')!;
    const cx = (padRoom.minX + padRoom.maxX) / 2;
    const cz = (padRoom.minZ + padRoom.maxZ) / 2;

    // Octagonal elevated Medevac landing deck
    const padBase = cyl(root, rt, 6.4, 6.8, 0.22, 8, pal.titaniumDark, cx, 0.11, cz, true);
    walkableFloors.push(padBase);

    // High-contrast procedural "H · MEDEVAC" deck decal
    const padTex = createMedevacPadTexture(rt, maxAniso);
    const padDecal = new THREE.Mesh(
      rt.trackGeo(new THREE.CircleGeometry(6.1, 32)),
      rt.trackMat(new THREE.MeshBasicMaterial({ map: padTex }))
    );
    padDecal.rotation.x = -Math.PI / 2;
    padDecal.position.set(cx, 0.23, cz);
    root.add(padDecal);

    // 8 Perimeter pulsing beacon pylons around the Medevac pad
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const bx = cx + Math.cos(a) * 6.35;
      const bz = cz + Math.sin(a) * 6.35;
      cyl(root, rt, 0.16, 0.22, 0.56, 8, pal.titaniumDark, bx, 0.28, bz, true);
      cyl(
        root,
        rt,
        0.13,
        0.13,
        0.16,
        8,
        i % 2 === 0 ? pal.redGlow : pal.emeraldGlow,
        bx,
        0.62,
        bz,
        false
      );
    }

    // Parked 14-Part Star Empire Medical Air-Ambulance Shuttle!
    const shuttle = buildMedevacShuttle(rt, pal);
    shuttle.position.set(cx + 0.2, 0.22, cz - 0.6);
    shuttle.rotation.y = -0.32;
    root.add(shuttle);
    addContactShadow(root, rt, contactTex, 9.2, 11.2, cx + 0.2, 0.24, cz - 0.6, 0.5);

    // Hovering Bio-Stretcher rolled toward Emergency corridor
    const stretcher = new THREE.Group();
    stretcher.position.set(cx - 4.2, 0.48, cz + 4.8);
    stretcher.rotation.y = 0.55;
    box(stretcher, rt, 0.92, 0.14, 2.15, pal.chrome, 0, 0.35, 0, true);
    box(stretcher, rt, 0.82, 0.14, 1.98, pal.roseBlanket, 0, 0.48, 0, true);
    box(stretcher, rt, 0.86, 0.06, 2.0, pal.emeraldGlow, 0, 0.24, 0, false);
    root.add(stretcher);
    animated.push({ kind: 'bob', mesh: stretcher, speed: 2.0, angle: 0, baseY: 0.48 });
  }

  // ==========================================================================
  // 4. LEVEL 2 WALKABLE MEZZANINE (y = 5.4m) — NOBLE VIP SUITES & SKY BRIDGE
  //    (Positioned cleanly over North-Central zone — ZERO occlusion of Level 1 wards!)
  // ==========================================================================
  {
    const mezFloorMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        map: walnutTex,
        roughness: 0.48,
        metalness: 0.12,
      })
    );
    // Main Level 2 deck spanning x ∈ [-13.6, +13.6], z ∈ [-31.4, -14.2]
    const mezDeck = box(
      root,
      rt,
      27.4,
      0.38,
      17.4,
      mezFloorMat,
      0,
      mezY - 0.19,
      -22.8,
      true
    );
    walkableFloors.push(mezDeck);
    // Gold architectural trim cornice along Level 2 front balcony edge
    box(root, rt, 27.6, 0.16, 0.2, pal.goldTrim, 0, mezY - 0.12, -14.1, false);
    // Glass balustrade overlooking the Central DNA Helix Atrium
    box(root, rt, 25.0, 1.08, 0.08, pal.glassClear, 0, mezY + 0.56, -14.2, false);
    box(root, rt, 25.2, 0.07, 0.12, pal.goldTrim, 0, mezY + 1.12, -14.2, false);

    // 4 Sleek Structural Support Columns under the Level 2 Deck (never blocking corridors!)
    for (const sx of [-12.8, -4.4, 4.4, 12.8]) {
      for (const sz of [-30.6, -15.0]) {
        cyl(root, rt, 0.36, 0.42, mezY - 0.2, 12, pal.titaniumDark, sx, (mezY - 0.2) / 2, sz, true);
        const colGlow = new THREE.Mesh(
          rt.trackGeo(new THREE.TorusGeometry(0.42, 0.035, 8, 18)),
          pal.goldTrim
        );
        colGlow.rotation.x = Math.PI / 2;
        colGlow.position.set(sx, mezY - 0.5, sz);
        root.add(colGlow);
      }
    }

    // Level 1 Ground-Floor North VIP Private Reception Lobby underneath Level 2 (z = -24..-17)
    box(root, rt, 7.6, 0.1, 4.4, pal.walnutMat, 0, 0.05, -22.5, false);
    box(root, rt, 4.2, 0.96, 0.9, pal.titaniumDark, 0, 0.48, -21.0, true);
    box(root, rt, 4.0, 0.06, 0.08, pal.goldTrim, 0, 0.92, -20.52, false);

    // Twin Floating Glass-and-Gold Staircases ascending from Atrium to Level 2 (x = ±12.6)
    const stepCount = 15;
    for (const sx of [-12.6, 12.6]) {
      for (let s = 0; s < stepCount; s++) {
        const t = (s + 1) / stepCount;
        const sy = t * mezY - 0.15;
        const sz = -6.2 - t * 8.2;
        const tread = box(root, rt, 2.35, 0.14, 0.62, pal.titaniumMid, sx, sy, sz, true);
        walkableFloors.push(tread);
        box(root, rt, 2.25, 0.03, 0.06, pal.goldTrim, sx, sy + 0.08, sz + 0.28, false);
      }
      // Sloped stair stringer handrail
      const rail = box(root, rt, 0.08, 0.1, 10.2, pal.goldTrim, sx + (sx > 0 ? 1.15 : -1.15), mezY * 0.5 + 0.85, -10.3, false);
      rail.rotation.x = 0.56;
    }

    // Panoramic Glass Hospital Elevator Shaft at Center North (x = 0, z = -15.4)
    const elevH = mezY + 3.4;
    for (const ex of [-1.4, 1.4]) {
      for (const ez of [-16.6, -14.2]) {
        box(root, rt, 0.14, elevH, 0.14, pal.goldTrim, ex, elevH / 2, ez, true);
      }
    }
    box(root, rt, 2.7, elevH, 2.3, pal.glassWall, 0, elevH / 2, -15.4, false);
    // Moving glass elevator cab
    const elevCab = new THREE.Group();
    elevCab.position.set(0, 2.8, -15.4);
    box(elevCab, rt, 2.35, 0.16, 2.0, pal.titaniumDark, 0, -1.1, 0, false);
    box(elevCab, rt, 2.35, 0.16, 2.0, pal.goldTrim, 0, 1.1, 0, false);
    box(elevCab, rt, 2.2, 2.0, 1.85, pal.glassClear, 0, 0, 0, false);
    root.add(elevCab);
    animated.push({ kind: 'bob', mesh: elevCab, speed: 0.55, angle: 0.2, baseY: 3.1 });

    // Furnish both Level 2 Noble VIP Suites (VIP-01 Hoàng Gia & VIP-02 Gia Tộc)
    for (const vipId of ['suite-vip-01', 'suite-vip-02']) {
      const vRoom = GRAND_HOSPITAL_ROOMS.find((r) => r.id === vipId)!;
      const cx = (vRoom.minX + vRoom.maxX) / 2;
      const cz = (vRoom.minZ + vRoom.maxZ) / 2;

      // Wide Luxury Walnut & Gold Clinical Recovery Bed
      const vipBed = buildHospitalBed(rt, pal, pal.goldBlanket, pal.amberGlow, false, true);
      vipBed.position.set(cx - 2.2, mezY + 0.05, cz - 1.2);
      root.add(vipBed);
      addContactShadow(root, rt, contactTex, 2.4, 3.1, cx - 2.2, mezY + 0.06, cz - 1.2, 0.35);

      // Private encrypted VIP ECG monitor & IV stand
      const mon = buildVitalMonitor(rt, pal, ecgGoldTex);
      mon.position.set(cx - 0.55, mezY + 0.05, cz - 1.9);
      root.add(mon);
      const iv = buildIVStand(rt, pal, pal.amberGlow);
      iv.position.set(cx - 3.6, mezY + 0.05, cz - 1.5);
      root.add(iv);

      // Plush Noble Family Visitor Lounge (Velvet Sofa + Marble/Gold Coffee Table + Rug)
      box(root, rt, 4.4, 0.03, 3.6, pal.velvetSofa, cx + 2.4, mezY + 0.065, cz - 0.6, false);
      // L-Sofa
      box(root, rt, 3.2, 0.45, 0.95, pal.velvetSofa, cx + 2.4, mezY + 0.28, cz - 1.85, true);
      box(root, rt, 3.2, 0.58, 0.22, pal.velvetSofa, cx + 2.4, mezY + 0.72, cz - 2.25, true);
      // Coffee table with gold frame
      box(root, rt, 1.55, 0.42, 0.85, pal.walnutMat, cx + 2.4, mezY + 0.26, cz - 0.35, true);
      box(root, rt, 1.62, 0.05, 0.92, pal.goldTrim, cx + 2.4, mezY + 0.48, cz - 0.35, false);
      // Private consultation credenza
      box(root, rt, 2.4, 0.88, 0.62, pal.walnutMat, cx + 2.6, mezY + 0.48, vRoom.maxZ - 1.5, true);
    }

    // Chief Doctor Holographic Observation Podium on Level 2 Balcony
    box(root, rt, 2.2, 1.02, 0.85, pal.titaniumDark, -4.6, mezY + 0.52, -15.4, true);
    box(root, rt, 2.0, 0.06, 0.72, pal.goldTrim, -4.6, mezY + 1.06, -15.4, false);
  }

  // ==========================================================================
  // 5. PERIMETER CURTAIN GLASS ENVELOPE & HIGH NON-OBSTRUCTING PERIMETER RIBS
  //    (Leaves center completely open for clean unobstructed camera viewing!)
  // ==========================================================================
  const perimH = 4.2;
  // North, West, East outer low-profile curtain glass perimeter walls
  box(root, rt, W, 1.05, 0.45, pal.titaniumDark, 0, 0.52, -halfD + 0.22, true);
  box(root, rt, W, perimH - 1.05, 0.14, pal.glassWall, 0, 1.05 + (perimH - 1.05) / 2, -halfD + 0.22, false);
  box(root, rt, W, 0.24, 0.48, pal.titaniumMid, 0, perimH, -halfD + 0.22, false);

  box(root, rt, 0.45, 1.05, D, pal.titaniumDark, -halfW + 0.22, 0.52, 0, true);
  box(root, rt, 0.14, perimH - 1.05, D, pal.glassWall, -halfW + 0.22, 1.05 + (perimH - 1.05) / 2, 0, false);
  box(root, rt, 0.48, 0.24, D, pal.titaniumMid, -halfW + 0.22, perimH, 0, false);

  // East outer wall leaves South-East Medevac bay open to the sky corridor for landing shuttles!
  box(root, rt, 0.45, 1.05, 40, pal.titaniumDark, halfW - 0.22, 0.52, -14, true);
  box(root, rt, 0.14, perimH - 1.05, 40, pal.glassWall, halfW - 0.22, 1.05 + (perimH - 1.05) / 2, -14, false);
  box(root, rt, 0.48, 0.24, 40, pal.titaniumMid, halfW - 0.22, perimH, -14, false);

  // Perimeter exterior structural columns along North, West, East
  for (let x = -halfW + 4; x <= halfW - 4; x += 12) {
    box(root, rt, 0.55, 11.5, 0.55, pal.titaniumDark, x, 5.75, -halfD + 0.35, true);
    box(root, rt, 0.1, 10.6, 0.1, pal.emeraldGlow, x, 5.6, -halfD + 0.66, false);
  }
  for (let z = -halfD + 6; z <= halfD - 6; z += 14) {
    box(root, rt, 0.55, 8.8, 0.55, pal.titaniumDark, -halfW + 0.35, 4.4, z, true);
    if (z < 6) {
      box(root, rt, 0.55, 8.8, 0.55, pal.titaniumDark, halfW - 0.35, 4.4, z, true);
    }
  }
  // Dramatic High North Skyline Crest Beam (never crosses camera view!)
  box(root, rt, W, 0.55, 0.72, pal.titaniumDark, 0, 11.6, -halfD + 0.35, false);
  box(root, rt, W - 2, 0.14, 0.18, pal.cyanGlow, 0, 11.35, -halfD + 0.72, false);

  // Subtle strategic point lights (only on hardware WebGL to keep SwiftShader crisp & fast)
  if (!isSoftwareGl) {
    const addPt = (hex: string, int: number, dist: number, x: number, y: number, z: number) => {
      const p = new THREE.PointLight(hex, int, dist, 1.6);
      p.position.set(x, y, z);
      root.add(p);
    };
    addPt('#34d399', 5.2, 26, 0, 7.2, 0);        // Central DNA Atrium emerald glow
    addPt('#c084fc', 4.4, 22, -32, 5.2, -22);    // S-Class Mental Containment Pods
    addPt('#38bdf8', 4.2, 22, 26, 5.2, -22);     // 18+ Differentiation Center
    addPt('#f472b6', 3.4, 18, -32, 4.2, 20);     // Omega Isolation Wards
    addPt('#fbbf24', 4.0, 20, 0, 8.6, -24);      // Level 2 VIP Suites warm gold
    addPt('#fb7185', 3.4, 18, 34, 4.5, 20);      // Medevac Bay
  }

  // ==========================================================================
  // 6. INTERACTIVE HOTSPOT ORBS (13 ZONES) + PROJECTED ANCHORS
  // ==========================================================================
  const clickableMeshes: THREE.Object3D[] = [];
  const projectedAnchors: ProjectedAnchor[] = [];
  const hotspotGeo = rt.trackGeo(new THREE.OctahedronGeometry(0.42, 1));
  const ringGeo = rt.trackGeo(new THREE.RingGeometry(0.56, 0.76, 24));

  GRAND_HOSPITAL_HOTSPOTS.forEach((hs: RoomHotspotDef, i: number) => {
    const mat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: hs.color,
        emissive: hs.color,
        emissiveIntensity: 0.85,
        roughness: 0.25,
        metalness: 0.3,
      })
    );
    const orb = new THREE.Mesh(hotspotGeo, mat);
    const baseY = hs.pos[1];
    orb.position.set(hs.pos[0], baseY, hs.pos[2]);
    orb.userData = { kind: 'hotspot', hotspot: hs };
    root.add(orb);
    clickableMeshes.push(orb);

    const isL2 = baseY > mezY;
    const floorRing = new THREE.Mesh(
      ringGeo,
      rt.trackMat(
        new THREE.MeshBasicMaterial({
          color: hs.color,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.62,
          depthWrite: false,
        })
      )
    );
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.set(hs.pos[0], isL2 ? mezY + 0.08 : 0.08, hs.pos[2]);
    root.add(floorRing);

    animated.push({
      kind: 'bob',
      mesh: orb,
      speed: 2.1,
      angle: i * 0.7,
      baseY,
    });

    projectedAnchors.push({
      id: `hs:${hs.id}`,
      kind: 'hotspot',
      hotspot: hs,
      orb,
      baseY,
      worldPos: new THREE.Vector3(hs.pos[0], baseY + 0.75, hs.pos[2]),
    });
  });

  // ==========================================================================
  // 7. CHARACTER TOKENS
  // ==========================================================================
  const charRingGeo = rt.trackGeo(new THREE.RingGeometry(0.42, 0.58, 24));
  const charBodyGeo = rt.trackGeo(new THREE.CapsuleGeometry(0.24, 0.92, 6, 12));
  const charHeadGeo = rt.trackGeo(new THREE.SphereGeometry(0.24, 14, 14));

  for (const tok of charTokens) {
    const cGroup = new THREE.Group();
    const tx = tok.initialPos[0];
    const tz = tok.initialPos[1];
    const isVipLevel = tz < -16 && Math.abs(tx) < 13.5;
    const baseY = isVipLevel ? mezY + 0.06 : 0.06;
    cGroup.position.set(tx, baseY, tz);

    const accentHex = tok.color || '#34d399';
    const bodyMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: accentHex,
        roughness: 0.45,
        metalness: 0.25,
      })
    );
    const body = new THREE.Mesh(charBodyGeo, bodyMat);
    body.position.y = 0.76;
    body.castShadow = true;
    body.userData = { kind: 'character', characterId: tok.character.id };
    cGroup.add(body);

    const head = new THREE.Mesh(
      charHeadGeo,
      rt.trackMat(new THREE.MeshStandardMaterial({ color: '#f1d5c2', roughness: 0.65 }))
    );
    head.position.y = 1.56;
    head.castShadow = true;
    head.userData = { kind: 'character', characterId: tok.character.id };
    cGroup.add(head);

    const baseRing = new THREE.Mesh(
      charRingGeo,
      rt.trackMat(
        new THREE.MeshBasicMaterial({
          color: accentHex,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        })
      )
    );
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = 0.03;
    cGroup.add(baseRing);

    root.add(cGroup);
    clickableMeshes.push(body, head);

    const rigItem: CharacterRig = {
      characterId: tok.character.id,
      group: cGroup,
      baseRing,
      height3D: 1.85,
      targetPos: new THREE.Vector3(tx, baseY, tz),
      color: accentHex,
      token: tok,
    };
    characters.push(rigItem);

    projectedAnchors.push({
      id: `char:${tok.character.id}`,
      kind: 'character',
      characterId: tok.character.id,
      worldPos: new THREE.Vector3(tx, baseY + 2.05, tz),
    });
  }

  // Move Reticle & Move Line for click-to-walk navigation
  const moveReticle = new THREE.Mesh(
    rt.trackGeo(new THREE.RingGeometry(0.36, 0.54, 24)),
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
  moveReticle.position.y = 0.08;
  moveReticle.visible = false;
  root.add(moveReticle);

  const lineGeo = rt.trackGeo(new THREE.BufferGeometry());
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.1, 0, 0, 0.1, 0], 3));
  const moveLine = new THREE.Line(
    lineGeo,
    rt.trackMat(
      new THREE.LineBasicMaterial({
        color: '#34d399',
        transparent: true,
        opacity: 0.78,
      })
    )
  );
  moveLine.visible = false;
  root.add(moveLine);

  return {
    root,
    floorMesh: mainFloor,
    walkableFloors,
    clickableMeshes,
    buildingHighlightBoxes,
    projectedAnchors,
    characterRigs: characters,
    animatedProps: animated,
    moveReticle,
    moveLine,
    sceneTheme: 'imperial-metro',
    boundsHalfW: halfW - 2.0,
    boundsHalfD: halfD - 2.0,
    defaultCamPos: cfg.defaultCamPos,
    defaultCamTarget: cfg.defaultCamTarget,
    topDownCamPos: cfg.topCamPos,
    streetCamPos: cfg.streetCamPos,
    streetCamTarget: cfg.streetCamTarget,
    minDistance: 6,
    maxDistance: 108,
    dispose: () => {
      rt.disposeAll();
    },
  };
}
