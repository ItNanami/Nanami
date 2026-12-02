import * as THREE from 'three';
import type {
  FoodStreetSpec,
  FoodVenueArchetype,
  FoodVenueDef,
} from '../utils/foodStreetLogic';
import type {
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
  castShadow: boolean,
  clickables?: THREE.Object3D[],
  userData?: Record<string, unknown>
): THREE.Mesh {
  const mesh = new THREE.Mesh(rt.trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  if (userData) {
    mesh.userData = userData;
    clickables?.push(mesh);
  }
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
  castShadow: boolean,
  clickables?: THREE.Object3D[],
  userData?: Record<string, unknown>
): THREE.Mesh {
  const mesh = new THREE.Mesh(rt.trackGeo(new THREE.CylinderGeometry(rTop, rBot, h, seg)), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  if (userData) {
    mesh.userData = userData;
    clickables?.push(mesh);
  }
  parent.add(mesh);
  return mesh;
}

// =============================================================================
// PROCEDURAL CANVAS TEXTURES (ZERO EXTERNAL ASSETS, SRGB + MAX ANISOTROPY)
// =============================================================================

interface PbrTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
}

function createFoodStreetPavingTextureSet(
  isUndercity: boolean,
  maxAnisotropy: number
): PbrTextureSet {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  if (isUndercity) {
    // Deep mortar grooves
    ctx.fillStyle = '#0c101a';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#d4d4d4'; // rough grout
    rCtx.fillRect(0, 0, size, size);

    // Rain-slicked wet basalt slabs with micro-grain and subtle puddles
    for (let y = 0; y < size; y += 32) {
      for (let x = 0; x < size; x += 64) {
        const off = (y / 32) % 2 === 0 ? 0 : 32;
        const px = (x + off) % size;
        const hash = (x * 13 + y * 29) % 23;
        const shade = 22 + (hash % 14);
        ctx.fillStyle = `rgb(${shade}, ${shade + 5}, ${shade + 15})`;
        ctx.fillRect(px + 2, y + 2, 60, 28);
        // Subtle bevel highlight on top edge of stone
        ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.fillRect(px + 2, y + 2, 60, 2);

        const bumpVal = 175 + (hash % 35);
        bCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
        bCtx.fillRect(px + 3, y + 3, 58, 26);

        // Damp basalt roughness varies between damp (145) and glossy wet (65)
        const roughVal = hash % 5 === 0 ? 52 : 122 + (hash % 36);
        rCtx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
        rCtx.fillRect(px + 2, y + 2, 60, 28);
      }
    }
    // Glossy rain puddles across the alley
    for (const [px, py, rad] of [
      [140, 180, 95],
      [370, 340, 110],
      [260, 85, 70],
    ]) {
      const pGrad = rCtx.createRadialGradient(px, py, 8, px, py, rad);
      pGrad.addColorStop(0, 'rgba(18,18,18,0.92)');
      pGrad.addColorStop(0.65, 'rgba(42,42,42,0.55)');
      pGrad.addColorStop(1, 'rgba(140,140,140,0)');
      rCtx.fillStyle = pGrad;
      rCtx.beginPath();
      rCtx.arc(px, py, rad, 0, Math.PI * 2);
      rCtx.fill();
    }
    // Subtle iridescent oil/neon sheen tint
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.05)');
    grad.addColorStop(0.5, 'rgba(192, 132, 252, 0.045)');
    grad.addColorStop(1, 'rgba(251, 146, 60, 0.05)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else {
    // Imperial twilight stone cobblestones with bevels, grain & subtle brass diamond inlays
    ctx.fillStyle = '#1f1d28';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#282828';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#e0e0e0';
    rCtx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 32) {
      for (let x = 0; x < size; x += 48) {
        const off = (y / 32) % 2 === 0 ? 0 : 24;
        const px = (x + off) % size;
        const hash = (x * 11 + y * 19) % 29;
        const v = 50 + (hash % 18);
        ctx.fillStyle = `rgb(${v + 10}, ${v + 6}, ${v + 2})`;
        ctx.fillRect(px + 2, y + 2, 44, 28);
        ctx.fillStyle = 'rgba(255, 248, 232, 0.06)';
        ctx.fillRect(px + 2, y + 2, 44, 2);

        const bumpVal = 185 + (hash % 30);
        bCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
        bCtx.fillRect(px + 3, y + 3, 42, 26);

        const roughVal = 148 + (hash % 42);
        rCtx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
        rCtx.fillRect(px + 2, y + 2, 44, 28);
      }
    }
    // Fine mineral speckle grain
    for (let i = 0; i < 420; i++) {
      const sx = (i * 73) % size;
      const sy = (i * 137) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,240,0.045)' : 'rgba(10,10,16,0.08)';
      ctx.fillRect(sx, sy, 2, 2);
    }
    // Warm inlaid antique brass border
    ctx.strokeStyle = 'rgba(218, 175, 68, 0.28)';
    ctx.lineWidth = 3;
    ctx.strokeRect(5, 5, size - 10, size - 10);
    rCtx.strokeStyle = '#383838';
    rCtx.lineWidth = 4;
    rCtx.strokeRect(5, 5, size - 10, size - 10);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, bumpMap, roughnessMap };
}

function createArchitecturalWallTextureSet(
  archetype: FoodVenueArchetype,
  isUndercity: boolean,
  maxAnisotropy: number
): PbrTextureSet {
  const size = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  if (archetype === 'patisserie-cafe' || archetype === 'milk-tea-house') {
    // Ashlar limestone blocks / fine warm plaster stucco
    ctx.fillStyle = isUndercity
      ? archetype === 'patisserie-cafe'
        ? '#2d2633'
        : '#1d2d39'
      : archetype === 'patisserie-cafe'
        ? '#e8e1d3'
        : '#dfe6df';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#b8b8b8';
    bCtx.fillRect(0, 0, size, size);

    ctx.strokeStyle = isUndercity ? 'rgba(0,0,0,0.28)' : 'rgba(110,98,82,0.18)';
    bCtx.strokeStyle = '#555555';
    ctx.lineWidth = 2;
    bCtx.lineWidth = 2;
    for (let y = 0; y < size; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      bCtx.beginPath();
      bCtx.moveTo(0, y);
      bCtx.lineTo(size, y);
      bCtx.stroke();
      const offset = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = offset; x < size; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 32);
        ctx.stroke();
        bCtx.beginPath();
        bCtx.moveTo(x, y);
        bCtx.lineTo(x, y + 32);
        bCtx.stroke();
      }
    }
  } else if (archetype === 'hotpot-mansion' || archetype === 'noodle-dimsum') {
    // Traditional carved red-lacquer / warm brick & timber cladding
    ctx.fillStyle = archetype === 'hotpot-mansion' ? '#581921' : '#7d5036';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#a0a0a0';
    bCtx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 16) {
      const off = (y / 16) % 2 === 0 ? 0 : 16;
      for (let x = 0; x < size; x += 32) {
        const shade = ((x * 7 + y * 13) % 15) - 7;
        ctx.fillStyle =
          archetype === 'hotpot-mansion'
            ? `rgb(${90 + shade}, ${26 + Math.floor(shade * 0.3)}, ${34 + Math.floor(shade * 0.3)})`
            : `rgb(${128 + shade}, ${82 + shade}, ${56 + Math.floor(shade * 0.5)})`;
        ctx.fillRect((x + off) % size + 1, y + 1, 30, 14);
        bCtx.fillStyle = `rgb(${168 + shade * 2},${168 + shade * 2},${168 + shade * 2})`;
        bCtx.fillRect((x + off) % size + 1, y + 1, 30, 14);
      }
    }
  } else if (archetype === 'bbq-izakaya' || archetype === 'zen-teahouse') {
    // Vertical charred cedar (shou sugi ban) or refined cypress timber slats
    ctx.fillStyle = archetype === 'bbq-izakaya' ? '#3d281f' : '#3a352f';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#404040';
    bCtx.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += 16) {
      const d = ((x * 11) % 14) - 7;
      ctx.fillStyle =
        archetype === 'bbq-izakaya'
          ? `rgb(${68 + d}, ${44 + d}, ${34 + d})`
          : `rgb(${66 + d}, ${60 + d}, ${52 + d})`;
      ctx.fillRect(x + 1, 0, 14, size);
      bCtx.fillStyle = `rgb(${180 + d * 2},${180 + d * 2},${180 + d * 2})`;
      bCtx.fillRect(x + 1, 0, 14, size);
    }
  } else if (archetype === 'organic-market-hall') {
    // Botanical sage masonry & vertical botanical greenhouse seams
    ctx.fillStyle = '#2f4c3f';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#9e9e9e';
    bCtx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(0, y, size, 30);
      bCtx.fillStyle = '#505050';
      bCtx.fillRect(0, y + 30, size, 2);
    }
  } else {
    // Architectural brushed dark slate & anodized aluminum panels (Food Hall Plaza)
    ctx.fillStyle = '#222d40';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#b4b4b4';
    bCtx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    bCtx.strokeStyle = '#383838';
    ctx.lineWidth = 2;
    bCtx.lineWidth = 2;
    for (let y = 0; y < size; y += 64) {
      for (let x = 0; x < size; x += 64) {
        ctx.strokeRect(x + 2, y + 2, 60, 60);
        bCtx.strokeRect(x + 2, y + 2, 60, 60);
      }
    }
  }

  // Subtle ambient occlusion gradient near base of wall
  const aoGrad = ctx.createLinearGradient(0, size * 0.72, 0, size);
  aoGrad.addColorStop(0, 'rgba(0,0,0,0)');
  aoGrad.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = aoGrad;
  ctx.fillRect(0, size * 0.72, size, size * 0.28);

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function createSkylineWindowTexture(
  isUndercity: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 256, 512);

  const colors = isUndercity
    ? ['#38bdf8', '#c084fc', '#fb923c', '#f43f5e']
    : ['#fde68a', '#bae6fd', '#fed7aa', '#fef3c7'];

  for (let y = 12; y < 496; y += 18) {
    for (let x = 10; x < 244; x += 16) {
      const seed = (x * 37 + y * 53) % 19;
      if (seed < 7) {
        ctx.fillStyle = colors[seed % colors.length];
        ctx.globalAlpha = 0.42 + (seed % 4) * 0.14;
        ctx.fillRect(x, y, 8, 9);
      }
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createAtmosphericSkyDome(isUndercity: boolean, rt: ResourceTracker): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  if (isUndercity) {
    grad.addColorStop(0, '#04030a');
    grad.addColorStop(0.35, '#0b0818');
    grad.addColorStop(0.52, '#1a112c');
    grad.addColorStop(0.62, '#0a0714');
    grad.addColorStop(1, '#06050c');
  } else {
    grad.addColorStop(0, '#070b1a');
    grad.addColorStop(0.32, '#111936');
    grad.addColorStop(0.49, '#26213c');
    grad.addColorStop(0.55, '#3b2838');
    grad.addColorStop(0.64, '#151828');
    grad.addColorStop(1, '#0d101b');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 512);

  // Subtle pinpoint stars near zenith
  ctx.fillStyle = 'rgba(255, 250, 240, 0.55)';
  for (let i = 0; i < 42; i++) {
    const sx = (i * 19 + 7) % 62;
    const sy = 14 + ((i * 41) % 190);
    ctx.fillRect(sx, sy, 1, 1);
  }

  const tex = rt.trackTex(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;

  const dome = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(118, 28, 18)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        map: tex,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      })
    )
  );
  dome.renderOrder = -10;
  return dome;
}

function createChalkboardMenuTexture(
  venue: FoodVenueDef,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#14171f';
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = venue.accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 236, 300);

  ctx.fillStyle = venue.accent;
  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THỰC ĐƠN', 128, 52);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(venue.shortName.slice(0, 18), 128, 86);

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(32, 106);
  ctx.lineTo(224, 106);
  ctx.stroke();

  ctx.font = '600 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#e2e8f0';
  for (let i = 0; i < Math.min(3, venue.menuHighlights.length); i++) {
    ctx.fillText(`• ${venue.menuHighlights[i].slice(0, 20)}`, 128, 146 + i * 44);
  }

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(venue.openHours, 128, 286);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createVenueSignboardTexture(
  title: string,
  subtitle: string,
  accent: string,
  darkBg: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = darkBg ? '#0b0e18' : '#18141e';
  ctx.fillRect(0, 0, 512, 144);

  const grad = ctx.createLinearGradient(0, 0, 512, 144);
  grad.addColorStop(0, `${accent}26`);
  grad.addColorStop(0.5, '#090c1600');
  grad.addColorStop(1, `${accent}1e`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 144);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 8, 496, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16, 16, 480, 112);

  // Razor-sharp Vietnamese signboard lettering (restrained shadow blur so Bloom never washes out text!)
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = accent;
  ctx.shadowBlur = 5;
  ctx.fillText(title.slice(0, 26), 256, 56);

  ctx.shadowBlur = 2;
  ctx.fillStyle = accent;
  ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(subtitle.slice(0, 42), 256, 102);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createAwningStripeTexture(
  colorA: string,
  colorB: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const stripes = 8;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.fillRect(i * sw, 0, sw, 128);
  }
  // Woven canvas fold shading
  const foldGrad = ctx.createLinearGradient(0, 0, 0, 128);
  foldGrad.addColorStop(0, 'rgba(0,0,0,0.16)');
  foldGrad.addColorStop(0.5, 'rgba(255,255,255,0.05)');
  foldGrad.addColorStop(0.88, 'rgba(0,0,0,0.14)');
  foldGrad.addColorStop(1, 'rgba(0,0,0,0.3)');
  ctx.fillStyle = foldGrad;
  ctx.fillRect(0, 0, 256, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createVenueInteriorFloorTextureSet(
  archetype: FoodVenueArchetype,
  maxAnisotropy: number
): PbrTextureSet {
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

  bCtx.fillStyle = '#c8c8c8';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#909090';
  rCtx.fillRect(0, 0, size, size);

  if (archetype === 'patisserie-cafe') {
    // Classic Parisian cream & espresso veined checkerboard marble
    const step = 64;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const light = ((x / step + y / step) % 2) === 0;
        ctx.fillStyle = light ? '#ddd3c4' : '#262029';
        ctx.fillRect(x, y, step, step);
        // Subtle marble veining
        ctx.strokeStyle = light ? 'rgba(130,115,96,0.16)' : 'rgba(215,195,165,0.1)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 8, y + 10);
        ctx.quadraticCurveTo(x + 34, y + 28, x + 56, y + 52);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(180,150,95,0.22)';
        ctx.strokeRect(x + 1, y + 1, step - 2, step - 2);
        bCtx.strokeStyle = '#404040';
        bCtx.lineWidth = 2;
        bCtx.strokeRect(x, y, step, step);
        // Polished marble face (low roughness) vs matte grout
        rCtx.fillStyle = '#383838';
        rCtx.fillRect(x + 2, y + 2, step - 4, step - 4);
      }
    }
  } else if (archetype === 'zen-teahouse') {
    // Woven warm straw tatami mats with dark green silk borders
    ctx.fillStyle = '#a69a6e';
    ctx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#d4d4d4';
    rCtx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(255,248,220,0.12)' : 'rgba(60,52,28,0.08)';
      ctx.fillRect(0, y, size, 2);
      bCtx.fillStyle = y % 8 === 0 ? '#dcdcdc' : '#969696';
      bCtx.fillRect(0, y, size, 2);
    }
    ctx.strokeStyle = '#1f3628';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 246, 502);
    ctx.strokeRect(261, 5, 246, 246);
    ctx.strokeRect(261, 261, 246, 246);
    bCtx.strokeStyle = '#484848';
    bCtx.lineWidth = 10;
    bCtx.strokeRect(5, 5, 246, 502);
    bCtx.strokeRect(261, 5, 246, 246);
    bCtx.strokeRect(261, 261, 246, 246);
  } else if (archetype === 'milk-tea-house') {
    // Pale warm oak planks with subtle satin sheen
    ctx.fillStyle = '#c4af90';
    ctx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#7e7e7e';
    rCtx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? 'rgba(135,102,68,0.15)' : 'rgba(255,245,230,0.08)';
      ctx.fillRect(0, y, size, 30);
      ctx.fillStyle = 'rgba(80,58,38,0.28)';
      ctx.fillRect(0, y + 30, size, 2);
      bCtx.fillStyle = '#484848';
      bCtx.fillRect(0, y + 30, size, 2);
    }
  } else if (archetype === 'hotpot-mansion' || archetype === 'noodle-dimsum') {
    // Rich warm terracotta & imperial slate tile with polished glaze
    ctx.fillStyle = archetype === 'hotpot-mansion' ? '#26181a' : '#35261e';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#383838';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#d0d0d0';
    rCtx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 64) {
      for (let x = 0; x < size; x += 64) {
        const shift = ((x * 7 + y * 13) % 10) - 5;
        ctx.fillStyle =
          archetype === 'hotpot-mansion'
            ? `rgb(${58 + shift}, ${36 + shift}, ${40 + shift})`
            : `rgb(${76 + shift}, ${56 + shift}, ${44 + shift})`;
        ctx.fillRect(x + 3, y + 3, 58, 58);
        bCtx.fillStyle = '#d2d2d2';
        bCtx.fillRect(x + 4, y + 4, 56, 56);
        rCtx.fillStyle = '#686868';
        rCtx.fillRect(x + 3, y + 3, 58, 58);
      }
    }
  } else if (archetype === 'organic-market-hall') {
    // Natural garden stone pavers with soft moss grout
    ctx.fillStyle = '#2d3d32';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#303030';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#dcdcdc';
    rCtx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 64) {
      for (let x = 0; x < size; x += 64) {
        const s = ((x * 5 + y * 11) % 14) - 7;
        ctx.fillStyle = `rgb(${144 + s}, ${156 + s}, ${145 + s})`;
        ctx.fillRect(x + 4, y + 4, 56, 56);
        bCtx.fillStyle = '#d8d8d8';
        bCtx.fillRect(x + 5, y + 5, 54, 54);
        rCtx.fillStyle = '#a4a4a4';
        rCtx.fillRect(x + 4, y + 4, 56, 56);
      }
    }
  } else {
    // Warm timber & charcoal izakaya / food hall planks
    ctx.fillStyle = '#211d24';
    ctx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#8a8a8a';
    rCtx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 28) {
      ctx.fillStyle = y % 56 === 0 ? '#2f2520' : '#281f1b';
      ctx.fillRect(0, y + 2, size, 24);
      bCtx.fillStyle = '#404040';
      bCtx.fillRect(0, y, size, 2);
    }
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, bumpMap, roughnessMap };
}

// =============================================================================
// SHARED REAL-SCALE HUMANOID & INTERACTIVE MARKERS (1:1M)
// =============================================================================

function spawnStreetHumanoid(
  parent: THREE.Group,
  rt: ResourceTracker,
  clickables: THREE.Object3D[],
  charRigs: CharacterRig[],
  projectedAnchors: ProjectedAnchor[],
  contactShadowTex: THREE.CanvasTexture,
  token: RealScaleCharacterToken,
  isSoftwareGl: boolean
): void {
  const s = token.heightM / 1.8;
  const g = new THREE.Group();
  g.position.set(token.initialPos[0], 0, token.initialPos[1]);

  const shadow = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(0.95 * s, 0.95 * s)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    )
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.018;
  g.add(shadow);

  const ring = new THREE.Mesh(
    rt.trackGeo(new THREE.RingGeometry(0.38 * s, 0.48 * s, 28)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        color: token.color,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.032;
  g.add(ring);

  const skinMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#e6c6b0', roughness: 0.68 }));
  const coatMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.56, metalness: 0.16 })
  );
  const accentMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: token.color,
      emissive: token.color,
      emissiveIntensity: 0.85,
      roughness: 0.35,
    })
  );
  const pantsMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.78 }));

  // Boots & legs
  for (const sx of [-0.11, 0.11]) {
    cyl(g, rt, 0.065 * s, 0.055 * s, 0.78 * s, 10, pantsMat, sx * s, 0.41 * s, 0, !isSoftwareGl);
    box(g, rt, 0.12 * s, 0.09 * s, 0.21 * s, coatMat, sx * s, 0.045 * s, 0.03 * s, !isSoftwareGl);
  }
  // Torso jacket + collar accent
  cyl(g, rt, 0.2 * s, 0.15 * s, 0.56 * s, 12, coatMat, 0, 1.08 * s, 0, !isSoftwareGl);
  box(g, rt, 0.24 * s, 0.08 * s, 0.22 * s, accentMat, 0, 1.32 * s, 0.02 * s, false);
  // Arms
  for (const sx of [-0.24, 0.24]) {
    cyl(g, rt, 0.05 * s, 0.045 * s, 0.52 * s, 8, coatMat, sx * s, 1.06 * s, 0, !isSoftwareGl);
  }
  // Head & hair cap
  const head = new THREE.Mesh(rt.trackGeo(new THREE.SphereGeometry(0.135 * s, 14, 12)), skinMat);
  head.position.set(0, 1.54 * s, 0);
  head.castShadow = !isSoftwareGl;
  g.add(head);
  const hair = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(0.145 * s, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    rt.trackMat(new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.82 }))
  );
  hair.position.set(0, 1.56 * s, -0.01 * s);
  g.add(hair);

  // Raycast hit cylinder
  const hitMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.CylinderGeometry(0.36 * s, 0.36 * s, 1.85 * s, 8)),
    rt.trackMat(new THREE.MeshBasicMaterial({ visible: false }))
  );
  hitMesh.position.y = 0.92 * s;
  hitMesh.userData = { kind: 'character', characterId: token.character.id };
  g.add(hitMesh);
  clickables.push(hitMesh);

  parent.add(g);
  charRigs.push({
    characterId: token.character.id,
    group: g,
    baseRing: ring,
    height3D: token.heightM,
    targetPos: new THREE.Vector3(token.initialPos[0], 0, token.initialPos[1]),
    color: token.color,
    token,
  });
  projectedAnchors.push({
    id: `char:${token.character.id}`,
    kind: 'character',
    characterId: token.character.id,
    worldPos: new THREE.Vector3(token.initialPos[0], token.heightM + 0.36, token.initialPos[1]),
  });
}

function createStreetMoveGuides(root: THREE.Group, rt: ResourceTracker) {
  const moveReticle = new THREE.Mesh(
    rt.trackGeo(new THREE.RingGeometry(0.32, 0.44, 28)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#2dd4bf',
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  moveReticle.rotation.x = -Math.PI / 2;
  moveReticle.position.y = 0.05;
  moveReticle.visible = false;
  root.add(moveReticle);

  const lineGeo = rt.trackGeo(new THREE.BufferGeometry());
  lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0.06, 0, 0, 0.06, 0]), 3));
  const moveLine = new THREE.Line(
    lineGeo,
    rt.trackMat(new THREE.LineBasicMaterial({ color: '#2dd4bf', transparent: true, opacity: 0.85 }))
  );
  moveLine.visible = false;
  root.add(moveLine);

  return { moveReticle, moveLine };
}

function addHotspotOrb(
  root: THREE.Group,
  rt: ResourceTracker,
  clickables: THREE.Object3D[],
  anchors: ProjectedAnchor[],
  hs: RoomHotspotDef
): void {
  const mat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: hs.color,
      emissive: hs.color,
      emissiveIntensity: 1.05,
      roughness: 0.22,
      metalness: 0.3,
    })
  );
  const orb = new THREE.Mesh(rt.trackGeo(new THREE.OctahedronGeometry(0.2, 1)), mat);
  orb.position.set(hs.pos[0], hs.pos[1], hs.pos[2]);
  orb.userData = { kind: 'hotspot', hotspot: hs };
  root.add(orb);
  clickables.push(orb);

  anchors.push({
    id: `hs:${hs.id}`,
    kind: 'hotspot',
    hotspot: hs,
    orb,
    baseY: hs.pos[1],
    worldPos: new THREE.Vector3(hs.pos[0], hs.pos[1] + 0.42, hs.pos[2]),
  });
}

// =============================================================================
// LAYER 5: COMPOSITE ARCHITECTURAL VENUES ON THE CULINARY STREET (8 ARCHETYPES!)
// =============================================================================

function buildCompositeFoodVenueBuilding(
  venue: FoodVenueDef,
  isUndercity: boolean,
  rt: ResourceTracker,
  clickables: THREE.Object3D[],
  highlightBoxes: Map<string, THREE.LineSegments>,
  anchors: ProjectedAnchor[],
  animatedProps: AnimatedProp[],
  maxAnisotropy: number,
  isSoftwareGl: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(venue.pos.x, 0, venue.pos.z);
  // Rotate so local +Z ALWAYS faces the central pedestrian promenade!
  const rotY = venue.facing === 'north' ? Math.PI : venue.facing === 'west' ? -Math.PI / 2 : 0;
  group.rotation.y = rotY;

  const { w, d, h } = venue.size;
  const clickData = { kind: 'venue', venueId: venue.id };
  const cast = !isSoftwareGl;

  // Shared accent / glass / wood / metal materials per venue (varied roughness >= 0.25, restrained emissives!)
  const trimMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: venue.archetype === 'patisserie-cafe' ? '#d4af37' : '#2c2733',
      metalness: venue.archetype === 'patisserie-cafe' ? 0.88 : 0.68,
      roughness: 0.24,
    })
  );
  const brassSconceMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#c8a248', metalness: 0.86, roughness: 0.24 })
  );
  const warmWoodMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.78, metalness: 0.06 })
  );
  const darkWoodMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#3b2418', roughness: 0.74, metalness: 0.08 })
  );
  const glowingWinMat = rt.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#ffefd2',
      emissive: '#f7b96b',
      emissiveIntensity: 0.56,
      roughness: 0.1,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })
  );
  const accentGlowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: venue.accent,
      emissive: venue.accent,
      emissiveIntensity: 0.96,
      roughness: 0.28,
    })
  );
  const secondGlowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: venue.secondaryAccent,
      emissive: venue.secondaryAccent,
      emissiveIntensity: 0.85,
      roughness: 0.3,
    })
  );

  // Tactile bump-mapped architectural facade wall finish per archetype
  const wallTexSet = createArchitecturalWallTextureSet(venue.archetype, isUndercity, maxAnisotropy);
  rt.trackTex(wallTexSet.map);
  rt.trackTex(wallTexSet.bumpMap);
  wallTexSet.map.repeat.set(Math.max(1, Math.round(w / 3.5)), Math.max(1, Math.round(h / 3.2)));
  wallTexSet.bumpMap.repeat.set(Math.max(1, Math.round(w / 3.5)), Math.max(1, Math.round(h / 3.2)));

  const wallMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: wallTexSet.map,
      bumpMap: wallTexSet.bumpMap,
      bumpScale: 0.06,
      roughness: venue.archetype === 'food-hall-plaza' ? 0.34 : 0.76,
      metalness: venue.archetype === 'food-hall-plaza' ? 0.56 : 0.06,
    })
  );

  // 1. Stepped Stone / Granite Plinth Base + Recessed Entry Threshold
  box(group, rt, w + 0.42, 0.28, d + 0.42, trimMat, 0, 0.14, 0, false, clickables, clickData);
  box(group, rt, w * 0.38, 0.14, 0.58, trimMat, 0, 0.07, d * 0.5 + 0.38, false);

  // 2. Main Ground-Floor & Upper-Floor Structural Massing + Mid-Cornice Belt
  box(group, rt, w, h, d, wallMat, 0, h * 0.5 + 0.28, 0, cast, clickables, clickData);
  box(group, rt, w + 0.26, 0.16, d + 0.26, trimMat, 0, 3.25, 0, false);

  // 3. Corner Architectural Pilasters (4 distinct vertical columns with capitals)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pMat = venue.archetype === 'patisserie-cafe' ? trimMat : darkWoodMat;
      box(group, rt, 0.36, h + 0.18, 0.36, pMat, sx * (w * 0.5 - 0.08), h * 0.5 + 0.28, sz * (d * 0.5 - 0.08), cast);
      box(group, rt, 0.46, 0.18, 0.46, trimMat, sx * (w * 0.5 - 0.08), h + 0.26, sz * (d * 0.5 - 0.08), false);
    }
  }

  // 4. Framed Storefront Display Windows with Mullions & Double Entrance Doorway (2.3m tall!)
  box(group, rt, w * 0.34, 2.38, 0.2, darkWoodMat, 0, 1.46, d * 0.5 + 0.04, false, clickables, clickData);
  box(group, rt, w * 0.28, 2.12, 0.24, glowingWinMat, 0, 1.4, d * 0.5 + 0.05, false);
  // Central door divider & twin brass handles
  box(group, rt, 0.08, 2.18, 0.27, darkWoodMat, 0, 1.42, d * 0.5 + 0.06, false);
  for (const hx of [-0.14, 0.14]) {
    cyl(group, rt, 0.025, 0.025, 0.38, 8, brassSconceMat, hx, 1.18, d * 0.5 + 0.22, false);
  }
  // Flanking display bay windows with window sills & cross mullions
  for (const sx of [-1, 1]) {
    const wx = sx * (w * 0.32);
    box(group, rt, w * 0.25, 1.82, 0.2, trimMat, wx, 1.5, d * 0.5 + 0.03, false);
    box(group, rt, w * 0.21, 1.54, 0.24, glowingWinMat, wx, 1.5, d * 0.5 + 0.04, false);
    // Window sill ledge + horizontal & vertical mullions
    box(group, rt, w * 0.28, 0.1, 0.34, trimMat, wx, 0.58, d * 0.5 + 0.11, false);
    box(group, rt, w * 0.22, 0.05, 0.27, darkWoodMat, wx, 1.52, d * 0.5 + 0.06, false);
    box(group, rt, 0.05, 1.58, 0.27, darkWoodMat, wx, 1.5, d * 0.5 + 0.06, false);

    // Wall-mounted warm architectural sconce lantern flanking entrance
    const sconceX = sx * (w * 0.19);
    box(group, rt, 0.1, 0.26, 0.14, brassSconceMat, sconceX, 2.15, d * 0.5 + 0.12, false);
    const bulb = new THREE.Mesh(
      rt.trackGeo(new THREE.SphereGeometry(0.09, 10, 8)),
      rt.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#fef3c7',
          emissive: '#fbbf24',
          emissiveIntensity: 0.95,
          roughness: 0.2,
        })
      )
    );
    bulb.position.set(sconceX, 2.15, d * 0.5 + 0.21);
    group.add(bulb);
  }

  // 5. Crisp Procedural Vietnamese Storefront Signboard (Restrained emissive = zero bloom washout!)
  const signTex = rt.trackTex(
    createVenueSignboardTexture(
      `${venue.icon} ${venue.shortName}`,
      venue.categoryLabel,
      venue.accent,
      isUndercity,
      maxAnisotropy
    )
  );
  const signMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: '#ffffff',
      emissiveIntensity: 0.48,
      roughness: 0.32,
    })
  );
  box(group, rt, Math.min(w * 0.88, 6.2), 1.25, 0.22, trimMat, 0, 3.88, d * 0.5 + 0.22, false, clickables, clickData);
  const signPlane = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(Math.min(w * 0.84, 6.0), 1.15)),
    signMat
  );
  signPlane.position.set(0, 3.88, d * 0.5 + 0.34);
  signPlane.userData = clickData;
  group.add(signPlane);
  clickables.push(signPlane);

  // 5b. Projecting Vertical Shop Blade Sign (Biển vẫy treo bên hông mặt tiền!)
  const bladeX = w * 0.5 + 0.08;
  box(group, rt, 0.16, 0.06, 0.72, brassSconceMat, bladeX, 4.45, d * 0.5 + 0.32, false);
  box(group, rt, 0.16, 0.06, 0.72, brassSconceMat, bladeX, 3.15, d * 0.5 + 0.32, false);
  box(group, rt, 0.12, 1.55, 0.62, trimMat, bladeX, 3.8, d * 0.5 + 0.56, false, clickables, clickData);
  box(group, rt, 0.15, 1.38, 0.46, accentGlowMat, bladeX, 3.8, d * 0.5 + 0.56, false);

  // 5c. Sidewalk A-Frame Chalkboard Menu Stand near Entrance!
  const menuTex = rt.trackTex(createChalkboardMenuTexture(venue, maxAnisotropy));
  const menuGroup = new THREE.Group();
  menuGroup.position.set(-w * 0.36, 0, d * 0.5 + 1.05);
  menuGroup.rotation.y = 0.22;
  const boardFront = new THREE.Mesh(
    rt.trackGeo(new THREE.BoxGeometry(0.62, 0.94, 0.05)),
    [
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
      rt.trackMat(new THREE.MeshStandardMaterial({ map: menuTex, roughness: 0.75 })),
      darkWoodMat,
    ]
  );
  boardFront.position.set(0, 0.47, 0.12);
  boardFront.rotation.x = -0.18;
  boardFront.castShadow = cast;
  const boardBack = box(menuGroup, rt, 0.62, 0.94, 0.05, darkWoodMat, 0, 0.47, -0.12, false);
  boardBack.rotation.x = 0.18;
  menuGroup.add(boardFront);
  group.add(menuGroup);

  // 6. ARCHETYPE-SPECIFIC HERO ARCHITECTURE (Distinct roofs, sculptures, balconies & street patios!)
  if (venue.archetype === 'milk-tea-house') {
    // Striped Mint & Cream Fabric Awning
    const awnTex = rt.trackTex(createAwningStripeTexture(venue.accent, '#fff8ec', maxAnisotropy));
    const awn = new THREE.Mesh(
      rt.trackGeo(new THREE.BoxGeometry(w * 0.94, 0.14, 1.45)),
      rt.trackMat(new THREE.MeshStandardMaterial({ map: awnTex, roughness: 0.82 }))
    );
    awn.position.set(0, 2.88, d * 0.5 + 0.65);
    awn.rotation.x = 0.24;
    awn.castShadow = cast;
    group.add(awn);

    // Sculptural Giant Boba Milk-Tea Cup Sign on Roof (LatheGeometry + tilted straw!)
    const cupPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.58, 0),
      new THREE.Vector2(0.76, 1.55),
      new THREE.Vector2(0.84, 1.62),
      new THREE.Vector2(0.7, 2.15),
      new THREE.Vector2(0.08, 2.28),
    ];
    const bobaCup = new THREE.Mesh(
      rt.trackGeo(new THREE.LatheGeometry(cupPts, 20)),
      rt.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#fef3c7',
          emissive: venue.accent,
          emissiveIntensity: 0.65,
          roughness: 0.24,
          metalness: 0.12,
        })
      )
    );
    bobaCup.position.set(0, h + 0.35, 0.4);
    bobaCup.userData = clickData;
    group.add(bobaCup);
    clickables.push(bobaCup);
    animatedProps.push({ kind: 'spin', mesh: bobaCup, speed: 0.45, angle: 0 });

    // Oversized straw sticking out of cup
    const straw = cyl(group, rt, 0.08, 0.08, 1.15, 10, accentGlowMat, 0.18, h + 2.65, 0.4, false);
    straw.rotation.z = -0.25;

    // 2 Outdoor Bistro Round Tables + Parasols on the sidewalk
    for (const sx of [-2.2, 2.2]) {
      cyl(group, rt, 0.56, 0.56, 0.07, 16, rt.trackMat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 })), sx, 0.78, d * 0.5 + 1.55, cast);
      cyl(group, rt, 0.06, 0.16, 0.78, 10, trimMat, sx, 0.39, d * 0.5 + 1.55, false);
      const parasol = new THREE.Mesh(
        rt.trackGeo(new THREE.ConeGeometry(1.1, 0.38, 12)),
        rt.trackMat(new THREE.MeshStandardMaterial({ map: awnTex, roughness: 0.85 }))
      );
      parasol.position.set(sx, 2.25, d * 0.5 + 1.55);
      group.add(parasol);
      cyl(group, rt, 0.035, 0.035, 1.45, 8, trimMat, sx, 1.5, d * 0.5 + 1.55, false);
    }
  } else if (venue.archetype === 'hotpot-mansion') {
    // Double-Tiered Curved Pagoda Eaves + Gold Ridge + Steam Chimney!
    const roofMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#1b1d26', roughness: 0.48, metalness: 0.42 })
    );
    const goldMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#f5c542', metalness: 0.88, roughness: 0.22 })
    );
    // Mid-level overhanging pagoda cornice
    box(group, rt, w + 1.3, 0.24, d + 1.3, roofMat, 0, h * 0.52, 0, cast);
    box(group, rt, w + 1.36, 0.08, d + 1.36, goldMat, 0, h * 0.52 - 0.12, 0, false);

    // Upper stepped tiered pavilion roof
    box(group, rt, w * 0.76, 1.6, d * 0.74, wallMat, 0, h + 1.0, 0, cast, clickables, clickData);
    const topRoof = new THREE.Mesh(rt.trackGeo(new THREE.ConeGeometry(w * 0.64, 1.85, 4)), roofMat);
    topRoof.rotation.y = Math.PI / 4;
    topRoof.position.set(0, h + 2.65, 0);
    topRoof.castShadow = cast;
    group.add(topRoof);
    box(group, rt, w * 0.9, 0.14, d * 0.86, goldMat, 0, h + 1.78, 0, false);

    // Balcony railing + glowing crimson lanterns
    box(group, rt, w * 0.84, 0.75, 0.12, darkWoodMat, 0, h * 0.52 + 0.52, d * 0.5 + 0.35, false);
    for (const lx of [-2.8, -1.4, 1.4, 2.8]) {
      const lantern = new THREE.Mesh(
        rt.trackGeo(new THREE.SphereGeometry(0.24, 12, 10)),
        accentGlowMat
      );
      lantern.scale.set(1, 1.28, 1);
      lantern.position.set(lx, 2.82, d * 0.5 + 0.58);
      group.add(lantern);
    }

    // Copper Chimney + Animated Rising Steam Rings
    cyl(
      group,
      rt,
      0.34,
      0.42,
      2.0,
      12,
      rt.trackMat(new THREE.MeshStandardMaterial({ color: '#b87333', metalness: 0.84, roughness: 0.28 })),
      w * 0.28,
      h + 1.8,
      -d * 0.22,
      cast
    );
    const steamMat = rt.trackMat(
      new THREE.MeshBasicMaterial({ color: '#ffe4c4', transparent: true, opacity: 0.36 })
    );
    for (let sIdx = 0; sIdx < 3; sIdx++) {
      const puff = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(0.32 + sIdx * 0.12, 0.1, 8, 14)), steamMat);
      puff.rotation.x = Math.PI / 2;
      puff.position.set(w * 0.28, h + 3.1 + sIdx * 0.65, -d * 0.22);
      group.add(puff);
      animatedProps.push({
        kind: 'bob',
        mesh: puff,
        speed: 1.5,
        angle: sIdx * 2.1,
        baseY: h + 3.1 + sIdx * 0.65,
      });
    }
  } else if (venue.archetype === 'bbq-izakaya') {
    // Sloped corrugated metal overhang + street-facing glowing charcoal grill counter + noren curtains!
    const roofPlate = box(
      group,
      rt,
      w + 0.9,
      0.24,
      d + 1.4,
      rt.trackMat(new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.72, roughness: 0.4 })),
      0,
      h + 0.45,
      0.2,
      cast
    );
    roofPlate.rotation.x = 0.14;

    // Hanging Fabric Noren Curtains across entrance
    const norenMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.88 })
    );
    for (let n = -2; n <= 2; n++) {
      box(group, rt, 0.42, 0.85, 0.05, norenMat, n * 0.48, 2.38, d * 0.5 + 0.36, false);
    }

    // Outdoor Sizzling Charcoal Grill Counter + glowing ember bed
    box(group, rt, 2.5, 0.96, 0.85, darkWoodMat, -2.0, 0.62, d * 0.5 + 0.95, cast);
    box(
      group,
      rt,
      2.1,
      0.1,
      0.52,
      rt.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#ea580c',
          emissive: '#f97316',
          emissiveIntensity: 1.18,
          roughness: 0.35,
        })
      ),
      -2.0,
      1.13,
      d * 0.5 + 0.95,
      false
    );
    // Copper exhaust hood over sidewalk grill
    const hood = new THREE.Mesh(
      rt.trackGeo(new THREE.ConeGeometry(1.1, 0.85, 4)),
      rt.trackMat(new THREE.MeshStandardMaterial({ color: '#b45309', metalness: 0.82, roughness: 0.3 }))
    );
    hood.rotation.y = Math.PI / 4;
    hood.position.set(-2.0, 2.48, d * 0.5 + 0.95);
    group.add(hood);

    // Wooden beer barrels & orange chochin lanterns
    for (const bx of [1.8, 2.5]) {
      cyl(group, rt, 0.32, 0.32, 0.82, 12, warmWoodMat, bx, 0.55, d * 0.5 + 0.92, cast);
    }
    for (const lx of [-2.8, 0, 2.8]) {
      cyl(group, rt, 0.18, 0.18, 0.56, 12, accentGlowMat, lx, 2.86, d * 0.5 + 0.65, false);
    }
  } else if (venue.archetype === 'patisserie-cafe') {
    // Parisian Imperial Conservatory Glass Dome (LatheGeometry) + Gold Balconies + Scalloped Awning!
    const domePts = [
      new THREE.Vector2(2.6, 0),
      new THREE.Vector2(2.55, 0.45),
      new THREE.Vector2(2.2, 1.25),
      new THREE.Vector2(1.45, 2.0),
      new THREE.Vector2(0.55, 2.42),
      new THREE.Vector2(0, 2.55),
    ];
    const domeMat = rt.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#fef08a',
        emissive: '#f472b6',
        emissiveIntensity: 0.38,
        roughness: 0.12,
        metalness: 0.1,
        transparent: true,
        opacity: 0.82,
      })
    );
    const dome = new THREE.Mesh(rt.trackGeo(new THREE.LatheGeometry(domePts, 20)), domeMat);
    dome.position.set(0, h + 0.3, 0);
    dome.userData = clickData;
    group.add(dome);
    clickables.push(dome);

    // Gold dome ribs & crown finial
    cyl(group, rt, 0.12, 0.25, 0.65, 10, trimMat, 0, h + 3.05, 0, false);
    box(group, rt, w + 0.5, 0.24, d + 0.5, trimMat, 0, h + 0.32, 0, false);

    // Blue & Gold striped Parisian awning
    const awnTex = rt.trackTex(createAwningStripeTexture('#1e3a8a', '#f5c542', maxAnisotropy));
    const awn = box(
      group,
      rt,
      w * 0.92,
      0.14,
      1.35,
      rt.trackMat(new THREE.MeshStandardMaterial({ map: awnTex, roughness: 0.78 })),
      0,
      2.88,
      d * 0.5 + 0.62,
      cast
    );
    awn.rotation.x = 0.24;

    // 2nd-floor Juliet balcony + pink blooming flower boxes
    box(group, rt, w * 0.68, 0.14, 0.72, trimMat, 0, 5.1, d * 0.5 + 0.36, false);
    box(group, rt, w * 0.68, 0.68, 0.08, trimMat, 0, 5.5, d * 0.5 + 0.68, false);
    for (const fx of [-1.6, 0, 1.6]) {
      box(
        group,
        rt,
        1.1,
        0.34,
        0.32,
        rt.trackMat(new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.85 })),
        fx,
        5.52,
        d * 0.5 + 0.82,
        false
      );
      const bloom = new THREE.Mesh(
        rt.trackGeo(new THREE.SphereGeometry(0.22, 10, 8)),
        accentGlowMat
      );
      bloom.position.set(fx, 5.78, d * 0.5 + 0.84);
      group.add(bloom);
    }
  } else if (venue.archetype === 'noodle-dimsum') {
    // Circular Glowing Moon Window upstairs + Sculptural Bamboo Dimsum Steamer Stack + Slats!
    const moonFrame = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(1.15, 0.14, 10, 24)), darkWoodMat);
    moonFrame.position.set(0, 5.65, d * 0.5 + 0.12);
    group.add(moonFrame);
    const moonGlass = new THREE.Mesh(rt.trackGeo(new THREE.CircleGeometry(1.06, 24)), glowingWinMat);
    moonGlass.position.set(0, 5.65, d * 0.5 + 0.08);
    group.add(moonGlass);

    // Vertical bamboo louver slats flanking upper facade
    const bambooMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#c89d54', roughness: 0.72 }));
    for (const sx of [-2.8, -2.3, -1.8, 1.8, 2.3, 2.8]) {
      box(group, rt, 0.12, 2.6, 0.18, bambooMat, sx, 5.5, d * 0.5 + 0.12, false);
    }

    // Giant Stacked Bamboo Steamer Sculpture on Awning Roof!
    for (let tier = 0; tier < 3; tier++) {
      cyl(group, rt, 0.78, 0.78, 0.42, 18, bambooMat, 0, h + 0.55 + tier * 0.44, 0.35, cast);
      cyl(group, rt, 0.8, 0.8, 0.06, 18, darkWoodMat, 0, h + 0.74 + tier * 0.44, 0.35, false);
    }
    const lid = new THREE.Mesh(rt.trackGeo(new THREE.SphereGeometry(0.76, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48)), bambooMat);
    lid.position.set(0, h + 1.85, 0.35);
    group.add(lid);

    // Terracotta tiled canopy over entrance
    const canopy = box(
      group,
      rt,
      w * 0.94,
      0.2,
      1.3,
      rt.trackMat(new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.72 })),
      0,
      2.9,
      d * 0.5 + 0.58,
      cast
    );
    canopy.rotation.x = 0.22;
  } else if (venue.archetype === 'organic-market-hall') {
    // Arched Steel-and-Glass Botanical Greenhouse Vault (TubeGeometry ribs) + Overflowing Fruit Crates!
    const archMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#14532d', metalness: 0.78, roughness: 0.3 })
    );
    const glassVault = new THREE.Mesh(
      rt.trackGeo(new THREE.CylinderGeometry(w * 0.46, w * 0.46, d * 0.92, 18, 1, false, 0, Math.PI)),
      rt.trackMat(
        new THREE.MeshPhysicalMaterial({
          color: '#bbf7d0',
          emissive: '#10b981',
          emissiveIntensity: 0.28,
          roughness: 0.12,
          transparent: true,
          opacity: 0.78,
        })
      )
    );
    glassVault.rotation.z = Math.PI / 2;
    glassVault.rotation.y = Math.PI / 2;
    glassVault.position.set(0, h + 0.2, 0);
    group.add(glassVault);

    // 4 Exterior Steel Arch Ribs
    for (const rz of [-d * 0.42, -d * 0.14, d * 0.14, d * 0.42]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-w * 0.47, h + 0.2, rz),
        new THREE.Vector3(-w * 0.34, h + 2.4, rz),
        new THREE.Vector3(0, h + 3.4, rz),
        new THREE.Vector3(w * 0.34, h + 2.4, rz),
        new THREE.Vector3(w * 0.47, h + 0.2, rz),
      ]);
      const rib = new THREE.Mesh(rt.trackGeo(new THREE.TubeGeometry(curve, 18, 0.1, 6, false)), archMat);
      group.add(rib);
    }

    // Outdoor Stepped Wooden Fruit Market Stalls loaded with colorful organic fruits!
    const fruitColors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#a855f7'];
    for (let c = 0; c < 4; c++) {
      const cx = -2.4 + c * 1.6;
      box(group, rt, 1.25, 0.72, 0.95, warmWoodMat, cx, 0.5, d * 0.5 + 1.1, cast);
      const fMat = rt.trackMat(
        new THREE.MeshStandardMaterial({ color: fruitColors[c % fruitColors.length], roughness: 0.42 })
      );
      for (let f = 0; f < 5; f++) {
        const fruit = new THREE.Mesh(rt.trackGeo(new THREE.SphereGeometry(0.16, 8, 8)), fMat);
        fruit.position.set(cx - 0.38 + (f % 3) * 0.36, 0.94 + Math.floor(f / 3) * 0.14, d * 0.5 + 0.9 + Math.floor(f / 3) * 0.32);
        group.add(fruit);
      }
    }
  } else if (venue.archetype === 'zen-teahouse') {
    // Low Gabled Slate Roof + Glowing Koi Pond + Curved Wooden Footbridge + Bonsai!
    const gable = new THREE.Mesh(
      rt.trackGeo(new THREE.ConeGeometry(w * 0.72, 1.9, 4)),
      rt.trackMat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65 }))
    );
    gable.rotation.y = Math.PI / 4;
    gable.position.set(0, h + 1.2, 0);
    gable.castShadow = cast;
    group.add(gable);

    // Glowing Shoji Paper Screen Wall Paneling
    for (const sx of [-2.2, 0, 2.2]) {
      box(group, rt, 1.7, 2.0, 0.08, glowingWinMat, sx, 1.4, d * 0.5 + 0.06, false);
      box(group, rt, 1.75, 0.07, 0.12, darkWoodMat, sx, 1.4, d * 0.5 + 0.09, false);
    }

    // Outdoor Glowing Turquoise Koi Pond + Wooden Curved Footbridge
    box(
      group,
      rt,
      w * 0.92,
      0.16,
      2.1,
      rt.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#0d9488',
          emissive: '#14b8a6',
          emissiveIntensity: 0.7,
          roughness: 0.12,
        })
      ),
      0,
      0.08,
      d * 0.5 + 1.35,
      false
    );
    // Bridge deck & red lacquer rails
    box(group, rt, 1.85, 0.14, 2.3, warmWoodMat, 0, 0.38, d * 0.5 + 1.35, cast);
    for (const bx of [-0.88, 0.88]) {
      box(
        group,
        rt,
        0.1,
        0.65,
        2.3,
        rt.trackMat(new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.45 })),
        bx,
        0.72,
        d * 0.5 + 1.35,
        false
      );
    }
    // Sculpted Corner Bonsai Tree in Ceramic Planter
    cyl(group, rt, 0.45, 0.38, 0.5, 10, darkWoodMat, 2.8, 0.4, d * 0.5 + 1.35, cast);
    cyl(group, rt, 0.1, 0.15, 1.2, 8, darkWoodMat, 2.8, 1.1, d * 0.5 + 1.35, cast);
    const canopy = new THREE.Mesh(
      rt.trackGeo(new THREE.DodecahedronGeometry(0.75, 1)),
      rt.trackMat(new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.78 }))
    );
    canopy.scale.set(1.3, 0.72, 1.2);
    canopy.position.set(2.8, 1.9, d * 0.5 + 1.35);
    group.add(canopy);
  } else {
    // food-hall-plaza: Stepped Modern 3-Story Glass & Copper Atrium + Rotating Hologram Culinary Crown!
    const glassMat = rt.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#38bdf8',
        emissive: venue.accent,
        emissiveIntensity: 0.35,
        roughness: 0.12,
        metalness: 0.25,
        transparent: true,
        opacity: 0.75,
      })
    );
    const copperMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#d97706', metalness: 0.86, roughness: 0.24 })
    );
    // Cantilevered 2nd-floor Sky Terrace & Glass Curtain Wall
    box(group, rt, w + 0.8, 0.24, d + 1.1, copperMat, 0, 4.6, 0.25, cast);
    box(group, rt, w * 0.88, 2.6, d * 0.84, glassMat, 0, 6.2, 0, false, clickables, clickData);
    box(group, rt, w * 0.94, 0.22, d * 0.9, copperMat, 0, h + 0.35, 0, false);

    // Neon accent cornice strips
    box(group, rt, w + 0.86, 0.12, 0.14, accentGlowMat, 0, 4.62, d * 0.5 + 0.82, false);
    box(group, rt, w * 0.94, 0.12, 0.14, secondGlowMat, 0, h + 0.48, d * 0.5, false);

    // Rotating Holographic Culinary Crown on Roof
    const holoGroup = new THREE.Group();
    holoGroup.position.set(0, h + 2.1, 0);
    const knot = new THREE.Mesh(
      rt.trackGeo(new THREE.TorusKnotGeometry(0.85, 0.16, 48, 8)),
      accentGlowMat
    );
    const halo = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(1.45, 0.06, 8, 28)), secondGlowMat);
    halo.rotation.x = Math.PI / 2;
    holoGroup.add(knot, halo);
    group.add(holoGroup);
    animatedProps.push({ kind: 'spin', mesh: holoGroup, speed: 0.85, angle: 0 });
  }

  // 7. Hover / Selection Wireframe Outline Box
  const hlGeo = rt.trackGeo(new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.6, h + 1.4, d + 0.6)));
  const hlMat = rt.trackMat(
    new THREE.LineBasicMaterial({ color: venue.accent, transparent: true, opacity: 0.95 })
  );
  const hlBox = new THREE.LineSegments(hlGeo, hlMat);
  hlBox.position.set(0, (h + 1.4) * 0.5 + 0.1, 0);
  hlBox.visible = false;
  group.add(hlBox);
  highlightBoxes.set(venue.id, hlBox);

  // Projected label anchor floating cleanly above roof
  anchors.push({
    id: `venue:${venue.id}`,
    kind: 'building',
    buildingId: venue.id,
    worldPos: new THREE.Vector3(venue.pos.x, h + 2.5, venue.pos.z),
  });

  return group;
}

// =============================================================================
// LAYER 5 BUILDER: EXPANSIVE OPEN-AIR FOOD STREET (46m x 30m + HORIZON SKYLINE)
// =============================================================================

export function getFoodStreetLightingConfig(
  isUndercity: boolean,
  isInterior: boolean
): ThemeLightingConfig {
  if (isUndercity) {
    return {
      bgHex: isInterior ? '#0c0914' : '#080611',
      fogHex: isInterior ? '#0c0914' : '#090714',
      fogDensity: isInterior ? 0.0065 : 0.0102,
      hemiSky: '#c4b5fd',
      hemiGround: '#1a1124',
      hemiIntensity: isInterior ? 0.78 : 0.74,
      sunColor: '#fed7aa',
      sunIntensity: isInterior ? 1.08 : 1.18,
      sunPos: [18, 28, 16],
      bloomStrength: isInterior ? 0.18 : 0.23,
      bloomThreshold: 0.9,
      envIntensity: 0.65,
    };
  }
  return {
    bgHex: isInterior ? '#16121b' : '#131628',
    fogHex: isInterior ? '#16121b' : '#16182c',
    fogDensity: isInterior ? 0.0055 : 0.0076,
    hemiSky: '#fef3c7',
    hemiGround: '#1f1c2e',
    hemiIntensity: isInterior ? 0.92 : 0.88,
    sunColor: '#fff2d8',
    sunIntensity: isInterior ? 1.18 : 1.42,
    sunPos: [20, 32, 18],
    bloomStrength: isInterior ? 0.16 : 0.2,
    bloomThreshold: 0.92,
    envIntensity: 0.72,
  };
}

export function buildFoodStreetExterior3D(
  spec: FoodStreetSpec,
  charTokens: RealScaleCharacterToken[],
  maxAnisotropy: number,
  isSoftwareGl: boolean
): RealScaleSceneRig {
  const rt = createTracker();
  const root = new THREE.Group();
  const clickables: THREE.Object3D[] = [];
  const buildingHighlightBoxes = new Map<string, THREE.LineSegments>();
  const projectedAnchors: ProjectedAnchor[] = [];
  const characterRigs: CharacterRig[] = [];
  const animatedProps: AnimatedProp[] = [];

  const isUndercity = spec.style === 'undercity-neon-alley';
  const L = spec.streetLength;
  const W = spec.streetWidth;
  const cast = !isSoftwareGl;

  // 0. Procedural Twilight / Undercity Atmospheric Sky Dome
  root.add(createAtmosphericSkyDome(isUndercity, rt));

  // 1. Open-Horizon Urban Ground Shelf (Natural outdoor perimeter, NO boxed indoor wall!)
  const outerGround = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(180, 160)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: isUndercity ? '#0a0912' : '#161824',
        roughness: 0.92,
        metalness: 0.08,
      })
    )
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.06;
  outerGround.receiveShadow = true;
  root.add(outerGround);

  // 2. Main Cobblestone / Rain-Slick Wet-Basalt Pedestrian Boulevard Floor (Albedo + Bump + Roughness!)
  const pavingSet = createFoodStreetPavingTextureSet(isUndercity, maxAnisotropy);
  rt.trackTex(pavingSet.map);
  rt.trackTex(pavingSet.bumpMap);
  if (pavingSet.roughnessMap) rt.trackTex(pavingSet.roughnessMap);
  const repX = Math.round(L / 4);
  const repY = Math.round(W / 4);
  pavingSet.map.repeat.set(repX, repY);
  pavingSet.bumpMap.repeat.set(repX, repY);
  pavingSet.roughnessMap?.repeat.set(repX, repY);

  const floorMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(L + 8, W + 4)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        map: pavingSet.map,
        bumpMap: pavingSet.bumpMap,
        bumpScale: isUndercity ? 0.045 : 0.065,
        roughnessMap: pavingSet.roughnessMap,
        roughness: isUndercity ? 0.82 : 0.94,
        metalness: isUndercity ? 0.28 : 0.1,
      })
    )
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = 0;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Raised Sidewalk Curbs lining North & South Building Frontages
  const curbMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: isUndercity ? '#282c3e' : '#5e5668',
      roughness: 0.72,
      metalness: 0.16,
    })
  );
  for (const sz of [-1, 1]) {
    box(root, rt, L + 2, 0.12, 8.8, curbMat, 0, 0.06, sz * 8.6, false);
    // Warm recessed LED curb guide strip (restrained emissive!)
    box(
      root,
      rt,
      L + 1.8,
      0.04,
      0.1,
      rt.trackMat(
        new THREE.MeshStandardMaterial({
          color: isUndercity ? '#38bdf8' : '#f59e0b',
          emissive: isUndercity ? '#0ea5e9' : '#f59e0b',
          emissiveIntensity: 0.78,
          roughness: 0.25,
        })
      ),
      0,
      0.13,
      sz * 4.22,
      false
    );
  }

  // 3. Build ALL 6–8 Diverse Composite Architectural Venues + Ground Contact Shadows
  const contactShadowTex = rt.trackTex(createSoftContactShadowTexture());
  for (const venue of spec.venues) {
    const bGroup = buildCompositeFoodVenueBuilding(
      venue,
      isUndercity,
      rt,
      clickables,
      buildingHighlightBoxes,
      projectedAnchors,
      animatedProps,
      maxAnisotropy,
      isSoftwareGl
    );
    root.add(bGroup);

    // Soft radial ambient occlusion shadow beneath building plinth
    const bShadow = new THREE.Mesh(
      rt.trackGeo(new THREE.PlaneGeometry(venue.size.w + 2.8, venue.size.d + 2.8)),
      rt.trackMat(
        new THREE.MeshBasicMaterial({
          map: contactShadowTex,
          transparent: true,
          opacity: 0.44,
          depthWrite: false,
        })
      )
    );
    bShadow.rotation.x = -Math.PI / 2;
    bShadow.position.set(venue.pos.x, 0.13, venue.pos.z);
    root.add(bShadow);
  }

  // 4. Ceremonial Entry Archway at West End (Cổng Chào Phố Ẩm Thực!)
  const archX = -(L * 0.5 + 1.2);
  const archMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: isUndercity ? '#1e293b' : '#7f1d1d',
      roughness: 0.42,
      metalness: isUndercity ? 0.78 : 0.25,
    })
  );
  const archTrimMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: isUndercity ? '#e879f9' : '#e5b842',
      emissive: isUndercity ? '#c084fc' : '#d97706',
      emissiveIntensity: 0.72,
      metalness: 0.82,
      roughness: 0.24,
    })
  );
  for (const sz of [-4.2, 4.2]) {
    cyl(root, rt, 0.38, 0.46, 6.8, 12, archMat, archX, 3.4, sz, cast);
    box(root, rt, 1.1, 0.65, 1.1, curbMat, archX, 0.32, sz, cast);
  }
  box(root, rt, 0.9, 0.72, 10.6, archMat, archX, 6.65, 0, cast);
  box(root, rt, 1.1, 0.16, 11.2, archTrimMat, archX, 7.1, 0, false);
  const gateBannerTex = rt.trackTex(
    createVenueSignboardTexture(
      isUndercity ? '⚡ PHỐ ĐÈN NEON & LẨU' : '🍜 PHỐ ẨM THỰC SINH HỌC',
      isUndercity ? 'KHU TẦNG DƯỚI · MỞ XUYÊN ĐÊM' : 'ĐẠI LỘ HOLOGRAM · THỰC PHẨM THẬT 100%',
      isUndercity ? '#38bdf8' : '#fbbf24',
      true,
      maxAnisotropy
    )
  );
  const gateBanner = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(7.2, 1.4)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        map: gateBannerTex,
        emissiveMap: gateBannerTex,
        emissive: '#ffffff',
        emissiveIntensity: 0.5,
        roughness: 0.32,
        side: THREE.DoubleSide,
      })
    )
  );
  gateBanner.rotation.y = Math.PI / 2;
  gateBanner.position.set(archX + 0.52, 6.6, 0);
  root.add(gateBanner);

  // 5. Central Plaza Landmark + 3 Street-Food Pushcarts + Public Wooden Benches
  const plazaGroup = new THREE.Group();
  plazaGroup.position.set(0, 0, 0);
  if (isUndercity) {
    // Undercity Neon Steam Pylon & Hologram Totem
    cyl(plazaGroup, rt, 1.45, 1.65, 0.38, 8, curbMat, 0, 0.19, 0, cast);
    cyl(plazaGroup, rt, 0.32, 0.45, 3.6, 10, archMat, 0, 2.0, 0, cast);
    const ring = new THREE.Mesh(
      rt.trackGeo(new THREE.TorusGeometry(1.1, 0.08, 10, 24)),
      archTrimMat
    );
    ring.position.set(0, 3.4, 0);
    plazaGroup.add(ring);
    animatedProps.push({ kind: 'spin', mesh: ring, speed: 1.1, angle: 0 });
  } else {
    // Imperial Sculpted Lotus Fountain with Glowing Water Basin
    cyl(plazaGroup, rt, 2.1, 2.25, 0.45, 20, curbMat, 0, 0.22, 0, cast);
    cyl(
      plazaGroup,
      rt,
      1.85,
      1.85,
      0.12,
      20,
      rt.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#38bdf8',
          emissive: '#0284c7',
          emissiveIntensity: 0.9,
          roughness: 0.08,
        })
      ),
      0,
      0.42,
      0,
      false
    );
    cyl(plazaGroup, rt, 0.26, 0.38, 1.5, 12, curbMat, 0, 1.05, 0, cast);
    const bowlPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.85, 0.15),
      new THREE.Vector2(1.05, 0.48),
      new THREE.Vector2(0.92, 0.5),
    ];
    const bowl = new THREE.Mesh(rt.trackGeo(new THREE.LatheGeometry(bowlPts, 18)), curbMat);
    bowl.position.set(0, 1.48, 0);
    plazaGroup.add(bowl);
    const waterJet = new THREE.Mesh(
      rt.trackGeo(new THREE.OctahedronGeometry(0.32, 1)),
      rt.trackMat(
        new THREE.MeshPhysicalMaterial({
          color: '#7dd3fc',
          emissive: '#38bdf8',
          emissiveIntensity: 0.92,
          roughness: 0.08,
          clearcoat: 1.0,
        })
      )
    );
    waterJet.position.set(0, 2.38, 0);
    plazaGroup.add(waterJet);
    animatedProps.push({ kind: 'bob', mesh: waterJet, speed: 2.2, angle: 0, baseY: 2.38 });
  }
  root.add(plazaGroup);

  // 3 Composite Street-Food Pushcarts along the central promenade!
  const cartSpecs: { x: number; z: number; color: string; rot: number }[] = [
    { x: -9.8, z: -2.2, color: '#f97316', rot: 0.08 },
    { x: 9.8, z: 2.2, color: '#2dd4bf', rot: Math.PI - 0.08 },
    { x: -9.6, z: 2.4, color: '#f472b6', rot: Math.PI + 0.05 },
  ];
  const cartWoodMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#784828', roughness: 0.78 }));
  const cartMetalMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.8, roughness: 0.32 }));
  for (const cs of cartSpecs) {
    const cg = new THREE.Group();
    cg.position.set(cs.x, 0, cs.z);
    cg.rotation.y = cs.rot;
    box(cg, rt, 1.9, 0.92, 0.95, cartWoodMat, 0, 0.68, 0, cast);
    // 2 spoked wheels
    for (const wx of [-0.72, 0.72]) {
      const wheel = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(0.28, 0.05, 8, 16)), cartMetalMat);
      wheel.position.set(wx, 0.3, 0.5);
      cg.add(wheel);
    }
    // 4 canopy posts + colorful striped awning
    for (const px of [-0.88, 0.88]) {
      for (const pz of [-0.42, 0.42]) {
        cyl(cg, rt, 0.03, 0.03, 1.25, 6, cartMetalMat, px, 1.72, pz, false);
      }
    }
    const cTex = rt.trackTex(createAwningStripeTexture(cs.color, '#fffbeb', maxAnisotropy));
    box(cg, rt, 2.25, 0.14, 1.35, rt.trackMat(new THREE.MeshStandardMaterial({ map: cTex, roughness: 0.8 })), 0, 2.38, 0, cast);
    // Glowing warm food warmer lamp (restrained glow)
    const bulb = new THREE.Mesh(
      rt.trackGeo(new THREE.SphereGeometry(0.11, 8, 8)),
      rt.trackMat(new THREE.MeshStandardMaterial({ color: cs.color, emissive: cs.color, emissiveIntensity: 1.05 }))
    );
    bulb.position.set(0, 2.15, 0);
    cg.add(bulb);
    root.add(cg);
  }

  // 5b. Cast-Iron Heritage Swan-Neck Street Lamps & Timber Promenade Benches!
  const lampIronMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0.84, roughness: 0.3 })
  );
  const lampGlobeMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fff7d6',
      emissive: isUndercity ? '#38bdf8' : '#fbbf24',
      emissiveIntensity: 0.96,
      roughness: 0.18,
    })
  );
  const lampXs = isUndercity ? [-14, -5, 5, 14] : [-17, -6.5, 6.5, 17];
  for (const lx of lampXs) {
    for (const sz of [-1, 1]) {
      const lg = new THREE.Group();
      lg.position.set(lx, 0.12, sz * 3.85);
      cyl(lg, rt, 0.16, 0.22, 0.55, 8, lampIronMat, 0, 0.27, 0, cast);
      cyl(lg, rt, 0.06, 0.085, 3.85, 8, lampIronMat, 0, 2.25, 0, cast);
      // Curved lamp arm pointing toward promenade center
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 4.1, 0),
        new THREE.Vector3(0, 4.55, -sz * 0.35),
        new THREE.Vector3(0, 4.32, -sz * 0.72),
      ]);
      lg.add(new THREE.Mesh(rt.trackGeo(new THREE.TubeGeometry(armCurve, 10, 0.035, 6, false)), lampIronMat));
      // Lantern hood & warm glowing globe
      const cap = new THREE.Mesh(rt.trackGeo(new THREE.ConeGeometry(0.24, 0.16, 8)), lampIronMat);
      cap.position.set(0, 4.26, -sz * 0.72);
      lg.add(cap);
      const globe = new THREE.Mesh(rt.trackGeo(new THREE.SphereGeometry(0.16, 10, 8)), lampGlobeMat);
      globe.position.set(0, 4.08, -sz * 0.72);
      lg.add(globe);
      root.add(lg);
    }
  }

  // Timber & Wrought-Iron Promenade Benches framing the Central Plaza
  const benchPositions: [number, number, number][] = [
    [-4.2, 2.55, 0],
    [4.2, 2.55, 0],
    [-4.2, -2.55, Math.PI],
    [4.2, -2.55, Math.PI],
  ];
  for (const [bx, bz, brot] of benchPositions) {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    bg.rotation.y = brot;
    box(bg, rt, 1.75, 0.07, 0.5, cartWoodMat, 0, 0.46, 0, cast);
    box(bg, rt, 1.75, 0.36, 0.06, cartWoodMat, 0, 0.74, -0.22, cast);
    for (const sx of [-0.72, 0.72]) {
      box(bg, rt, 0.08, 0.46, 0.48, lampIronMat, sx, 0.23, 0, false);
    }
    root.add(bg);
  }

  // Warm Local Promenade Accent PointLights (non-shadowed, pool warm golden/neon bounce onto bump cobblestones!)
  const streetPoolLights: [string, number, number, number, number, number][] = isUndercity
    ? [
        ['#38bdf8', 22, 18, -14, 4.6, 0],
        ['#fb923c', 26, 20, 0, 4.8, 0],
        ['#c084fc', 22, 18, 14, 4.6, 0],
      ]
    : [
        ['#fde68a', 24, 20, -16, 4.8, 0],
        ['#fbbf24', 28, 22, 0, 5.2, 0],
        ['#fed7aa', 24, 20, 16, 4.8, 0],
      ];
  for (const [col, inten, dist, px, py, pz] of streetPoolLights) {
    const pl = new THREE.PointLight(col, inten, dist, 1.8);
    pl.position.set(px, py, pz);
    root.add(pl);
  }

  // 6. Overhead Catenary String Lanterns (TubeGeometry cables + InstancedMesh 48 warm glowing lanterns!)
  const cableMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 }));
  const lanternPositions: THREE.Vector3[] = [];
  const spanXs = [-16, -10, -4, 2, 8, 14];
  for (let i = 0; i < spanXs.length; i++) {
    const sx = spanXs[i];
    const ex = sx + (i % 2 === 0 ? 3.5 : -3.5);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 5.8, -5.4),
      new THREE.Vector3((sx + ex) * 0.5, 4.75, 0),
      new THREE.Vector3(ex, 5.8, 5.4),
    ]);
    root.add(new THREE.Mesh(rt.trackGeo(new THREE.TubeGeometry(curve, 14, 0.025, 5, false)), cableMat));
    for (let k = 1; k <= 8; k++) {
      lanternPositions.push(curve.getPoint(k / 9));
    }
  }

  const lanternGeo = rt.trackGeo(new THREE.SphereGeometry(0.22, 10, 8));
  lanternGeo.scale(1, 1.28, 1);
  const lanternMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#ffffff',
      emissiveIntensity: 0.88,
      roughness: 0.35,
    })
  );
  const lanternInst = new THREE.InstancedMesh(lanternGeo, lanternMat, lanternPositions.length);
  const palette = isUndercity
    ? ['#38bdf8', '#e879f9', '#fb923c', '#f43f5e', '#fbbf24']
    : ['#fbbf24', '#fb7185', '#f97316', '#fde047', '#2dd4bf'];
  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  for (let i = 0; i < lanternPositions.length; i++) {
    const pt = lanternPositions[i];
    dummy.position.set(pt.x, pt.y - 0.25, pt.z);
    dummy.scale.setScalar(0.88 + (i % 3) * 0.12);
    dummy.updateMatrix();
    lanternInst.setMatrixAt(i, dummy.matrix);
    colorTmp.set(palette[i % palette.length]);
    lanternInst.setColorAt(i, colorTmp);
  }
  lanternInst.instanceMatrix.needsUpdate = true;
  if (lanternInst.instanceColor) lanternInst.instanceColor.needsUpdate = true;
  lanternInst.computeBoundingSphere();
  root.add(lanternInst);

  // 7. Blooming Bio-Trees (Upper City) + Distant Illuminated Urban Skyline
  if (!isUndercity) {
    const treeCoords: [number, number][] = [
      [-19.5, -3.5],
      [-19.5, 3.5],
      [-4.8, -3.6],
      [4.8, 3.6],
      [19.5, -3.5],
      [19.5, 3.5],
    ];
    const trunkMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#4a3222', roughness: 0.88 }));
    const foliageGeo = rt.trackGeo(new THREE.DodecahedronGeometry(0.95, 1));
    const foliageMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82 }));
    const foliageInst = new THREE.InstancedMesh(foliageGeo, foliageMat, treeCoords.length * 4);
    let fIdx = 0;
    const leafColors = ['#f9a8d4', '#fbcfe8', '#fde68a', '#86efac'];
    for (let t = 0; t < treeCoords.length; t++) {
      const [tx, tz] = treeCoords[t];
      box(root, rt, 1.3, 0.35, 1.3, curbMat, tx, 0.2, tz, cast);
      cyl(root, rt, 0.14, 0.22, 2.8, 8, trunkMat, tx, 1.65, tz, cast);
      for (let c = 0; c < 4; c++) {
        const ang = (c / 4) * Math.PI * 2 + t;
        dummy.position.set(tx + Math.cos(ang) * 0.65, 3.2 + (c % 2) * 0.55, tz + Math.sin(ang) * 0.65);
        dummy.scale.set(1.0 + (c % 2) * 0.22, 0.75, 1.0 + ((c + 1) % 2) * 0.2);
        dummy.updateMatrix();
        foliageInst.setMatrixAt(fIdx, dummy.matrix);
        colorTmp.set(leafColors[(t + c) % leafColors.length]);
        foliageInst.setColorAt(fIdx, colorTmp);
        fIdx++;
      }
    }
    foliageInst.instanceMatrix.needsUpdate = true;
    if (foliageInst.instanceColor) foliageInst.instanceColor.needsUpdate = true;
    foliageInst.computeBoundingSphere();
    root.add(foliageInst);
  }

  // Distant Perimeter Skyline Silhouette Towers with subtle twinkling lit windows!
  const skyWinTex = rt.trackTex(createSkylineWindowTexture(isUndercity, maxAnisotropy));
  skyWinTex.repeat.set(1, 2);
  const skyGeo = rt.trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const skyMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: isUndercity ? '#11101d' : '#181e32',
      emissiveMap: skyWinTex,
      emissive: '#ffffff',
      emissiveIntensity: 0.42,
      roughness: 0.72,
      metalness: 0.32,
    })
  );
  const skyCount = 28;
  const skyInst = new THREE.InstancedMesh(skyGeo, skyMat, skyCount);
  for (let i = 0; i < skyCount; i++) {
    const ang = (i / skyCount) * Math.PI * 2;
    const radX = 36 + (i % 4) * 6;
    const radZ = 24 + ((i + 2) % 3) * 6;
    const bh = 12 + (i % 5) * 6;
    dummy.position.set(Math.cos(ang) * radX, bh * 0.5 - 0.1, Math.sin(ang) * radZ);
    dummy.scale.set(5 + (i % 3) * 2.5, bh, 5 + ((i + 1) % 3) * 2);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    skyInst.setMatrixAt(i, dummy.matrix);
  }
  skyInst.instanceMatrix.needsUpdate = true;
  skyInst.computeBoundingSphere();
  root.add(skyInst);

  // 8. Hovering Food Delivery Drones cruising smoothly above the avenue!
  const droneMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.72, roughness: 0.25 })
  );
  for (let dIdx = 0; dIdx < 2; dIdx++) {
    const dg = new THREE.Group();
    box(dg, rt, 0.7, 0.26, 0.55, droneMat, 0, 0, 0, false);
    box(
      dg,
      rt,
      0.46,
      0.34,
      0.46,
      rt.trackMat(
        new THREE.MeshStandardMaterial({
          color: dIdx === 0 ? '#fbbf24' : '#2dd4bf',
          emissive: dIdx === 0 ? '#f59e0b' : '#14b8a6',
          emissiveIntensity: 0.85,
        })
      ),
      0,
      -0.25,
      0,
      false
    );
    root.add(dg);
    animatedProps.push({
      kind: 'orbitCar',
      mesh: dg,
      radius: 13 + dIdx * 5,
      height: 8.6 + dIdx * 1.4,
      speed: dIdx === 0 ? 0.34 : -0.28,
      angle: dIdx * Math.PI,
    });
  }

  // 9. Spawn Real Scale Characters walking along the Food Street
  for (const tok of charTokens) {
    spawnStreetHumanoid(
      root,
      rt,
      clickables,
      characterRigs,
      projectedAnchors,
      contactShadowTex,
      tok,
      isSoftwareGl
    );
  }

  const { moveReticle, moveLine } = createStreetMoveGuides(root, rt);

  return {
    root,
    floorMesh,
    clickableMeshes: clickables,
    buildingHighlightBoxes,
    projectedAnchors,
    characterRigs,
    animatedProps,
    moveReticle,
    moveLine,
    sceneTheme: isUndercity ? 'cyber-undercity' : 'imperial-metro',
    boundsHalfW: L * 0.5 - 1.4,
    boundsHalfD: W * 0.5 - 1.4,
    defaultCamPos: [-23, 17.5, 22],
    defaultCamTarget: [0, 1.4, 0],
    topDownCamPos: [0.01, 38, 0.01],
    streetCamPos: [-12, 3.2, 2.2],
    streetCamTarget: [6, 2.2, 0],
    minDistance: 5.5,
    maxDistance: 68,
    dispose: () => rt.disposeAll(),
  };
}

// =============================================================================
// LAYER 6 BUILDER: BESPOKE 1:1M INTERIORS FOR ALL 8 FOOD VENUE ARCHETYPES!
// =============================================================================

export function buildFoodVenueInterior3D(
  spec: FoodStreetSpec,
  venue: FoodVenueDef,
  charTokens: RealScaleCharacterToken[],
  maxAnisotropy: number,
  isSoftwareGl: boolean
): RealScaleSceneRig {
  const rt = createTracker();
  const root = new THREE.Group();
  const clickables: THREE.Object3D[] = [];
  const buildingHighlightBoxes = new Map<string, THREE.LineSegments>();
  const projectedAnchors: ProjectedAnchor[] = [];
  const characterRigs: CharacterRig[] = [];
  const animatedProps: AnimatedProp[] = [];

  const W = venue.interiorSize.w;
  const D = venue.interiorSize.d;
  const H = 3.5;
  const cast = !isSoftwareGl;
  const isUndercity = spec.style === 'undercity-neon-alley';

  // 1. Custom Tactile Floor per Archetype (Albedo + Bump + Roughness Maps!)
  const floorSet = createVenueInteriorFloorTextureSet(venue.archetype, maxAnisotropy);
  rt.trackTex(floorSet.map);
  rt.trackTex(floorSet.bumpMap);
  if (floorSet.roughnessMap) rt.trackTex(floorSet.roughnessMap);
  const fRepX = Math.max(2, Math.round(W / 3));
  const fRepY = Math.max(2, Math.round(D / 3));
  floorSet.map.repeat.set(fRepX, fRepY);
  floorSet.bumpMap.repeat.set(fRepX, fRepY);
  floorSet.roughnessMap?.repeat.set(fRepX, fRepY);

  const floorMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(W, D)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        map: floorSet.map,
        bumpMap: floorSet.bumpMap,
        bumpScale: 0.04,
        roughnessMap: floorSet.roughnessMap,
        roughness: venue.archetype === 'patisserie-cafe' ? 0.52 : 0.88,
        metalness: venue.archetype === 'patisserie-cafe' ? 0.12 : 0.06,
      })
    )
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Subtle 1m scale grid overlay (polygonOffset prevents Z-fighting!)
  const grid = new THREE.GridHelper(Math.max(W, D), Math.max(W, D), venue.accent, '#334155');
  grid.position.y = 0.012;
  (grid.material as THREE.Material).transparent = true;
  (grid.material as THREE.Material).opacity = 0.11;
  root.add(grid);

  // 2. Cutaway Back & Left Architectural Walls with Procedural Relief + Crown Molding + Exposed Ceiling Beams!
  const wallSet = createArchitecturalWallTextureSet(venue.archetype, isUndercity, maxAnisotropy);
  rt.trackTex(wallSet.map);
  rt.trackTex(wallSet.bumpMap);
  wallSet.map.repeat.set(Math.max(2, Math.round(W / 3.2)), 1.5);
  wallSet.bumpMap.repeat.set(Math.max(2, Math.round(W / 3.2)), 1.5);

  const wallMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: wallSet.map,
      bumpMap: wallSet.bumpMap,
      bumpScale: 0.05,
      roughness: 0.78,
      metalness: 0.06,
    })
  );
  const darkWoodMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#3b2418', roughness: 0.72 }));
  const warmWoodMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#8a5a36', roughness: 0.7 }));
  const marbleMat = rt.trackMat(
    new THREE.MeshPhysicalMaterial({ color: '#f1f5f9', roughness: 0.16, metalness: 0.08, clearcoat: 0.8 })
  );
  const brassMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.9, roughness: 0.2 }));
  const copperMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#b87333', metalness: 0.86, roughness: 0.24 }));
  const steelMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.78, roughness: 0.32 }));
  const accentGlowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: venue.accent,
      emissive: venue.accent,
      emissiveIntensity: 0.92,
      roughness: 0.28,
    })
  );

  // Back wall (-Z) & Left wall (-X) + Baseboards + Crown Molding Cornice
  box(root, rt, W + 0.3, H, 0.28, wallMat, 0, H * 0.5, -D * 0.5 - 0.14, false);
  box(root, rt, 0.28, H, D + 0.3, wallMat, -W * 0.5 - 0.14, H * 0.5, 0, false);
  box(root, rt, W + 0.32, 0.24, 0.32, darkWoodMat, 0, 0.12, -D * 0.5 - 0.12, false);
  box(root, rt, 0.32, 0.24, D + 0.32, darkWoodMat, -W * 0.5 - 0.12, 0.12, 0, false);
  box(root, rt, W + 0.36, 0.18, 0.36, darkWoodMat, 0, H - 0.06, -D * 0.5 - 0.1, false);
  box(root, rt, 0.36, 0.18, D + 0.36, darkWoodMat, -W * 0.5 - 0.1, H - 0.06, 0, false);

  // Recessed Glowing Street-View Windows on Left Wall (-X) with Wooden Mullions!
  const sideWinGlowMat = rt.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#ffefd6',
      emissive: '#f5b969',
      emissiveIntensity: 0.45,
      roughness: 0.12,
      clearcoat: 1.0,
    })
  );
  for (const wz of [-D * 0.22, D * 0.22]) {
    box(root, rt, 0.14, 1.55, 2.25, darkWoodMat, -W * 0.5 + 0.03, 1.85, wz, false);
    box(root, rt, 0.16, 1.32, 2.02, sideWinGlowMat, -W * 0.5 + 0.04, 1.85, wz, false);
    box(root, rt, 0.18, 0.05, 2.06, darkWoodMat, -W * 0.5 + 0.05, 1.85, wz, false);
    box(root, rt, 0.18, 1.36, 0.05, darkWoodMat, -W * 0.5 + 0.05, 1.85, wz, false);
  }

  // Partial Perimeter Hanging Pendant Lamps near Back Wall (Warm dining ambiance without blocking camera!)
  const pendantBulbMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fffbeb',
      emissive: '#fbbf24',
      emissiveIntensity: 0.92,
      roughness: 0.2,
    })
  );
  for (const px of [-W * 0.26, 0, W * 0.26]) {
    cyl(root, rt, 0.015, 0.015, 0.72, 6, darkWoodMat, px, H - 0.36, -D * 0.34, false);
    const shade = new THREE.Mesh(rt.trackGeo(new THREE.ConeGeometry(0.24, 0.18, 12)), brassMat);
    shade.position.set(px, H - 0.76, -D * 0.34);
    root.add(shade);
    const pBulb = new THREE.Mesh(rt.trackGeo(new THREE.SphereGeometry(0.08, 10, 8)), pendantBulbMat);
    pBulb.position.set(px, H - 0.86, -D * 0.34);
    root.add(pBulb);
  }

  // Crisp Framed Back-Wall Venue Menu Board (restrained emissive so Vietnamese text stays razor-sharp!)
  const menuTex = rt.trackTex(
    createVenueSignboardTexture(
      `${venue.icon} ${venue.shortName}`,
      venue.menuHighlights[0] || venue.tagline,
      venue.accent,
      true,
      maxAnisotropy
    )
  );
  box(root, rt, 5.82, 1.42, 0.08, darkWoodMat, 0, 2.55, -D * 0.5 + 0.01, false);
  const menuPlane = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(5.6, 1.25)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        map: menuTex,
        emissiveMap: menuTex,
        emissive: '#ffffff',
        emissiveIntensity: 0.46,
        roughness: 0.34,
      })
    )
  );
  menuPlane.position.set(0, 2.55, -D * 0.5 + 0.06);
  root.add(menuPlane);

  // Helper to place warm interior point lights
  const addLight = (hex: string, intensity: number, dist: number, x: number, y: number, z: number) => {
    const pt = new THREE.PointLight(hex, intensity, dist, 1.8);
    pt.position.set(x, y, z);
    root.add(pt);
  };

  // ===========================================================================
  // BESPOKE 1:1M INTERIOR PROPS FOR ALL 8 ARCHETYPES!
  // ===========================================================================
  if (venue.archetype === 'milk-tea-house') {
    // Marble-Topped Tea Bar + Brass Tea Brewers + Glowing Topping Jars!
    box(root, rt, 7.6, 1.02, 1.15, warmWoodMat, 0, 0.51, -3.4, cast);
    box(root, rt, 7.8, 0.08, 1.28, marbleMat, 0, 1.06, -3.4, false);
    // Twin brass tea brewing towers
    for (const bx of [-2.0, 1.6]) {
      box(root, rt, 0.95, 0.72, 0.58, brassMat, bx, 1.44, -3.55, cast);
      cyl(root, rt, 0.08, 0.08, 0.45, 10, copperMat, bx - 0.2, 1.98, -3.55, false);
    }
    // Row of 6 glowing glass topping jars (boba, matcha jelly, pudding)
    const jarColors = ['#3b2418', '#10b981', '#fbbf24', '#f472b6', '#f97316', '#e2e8f0'];
    for (let j = 0; j < 6; j++) {
      cyl(
        root,
        rt,
        0.13,
        0.13,
        0.34,
        12,
        rt.trackMat(
          new THREE.MeshStandardMaterial({
            color: jarColors[j],
            emissive: jarColors[j],
            emissiveIntensity: 0.45,
            roughness: 0.15,
          })
        ),
        -0.9 + j * 0.36,
        1.27,
        -3.1,
        false
      );
    }
    // Mint Velvet Banquette Sofas + Marble Tables on Left
    const velvetMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#14b8a6', roughness: 0.88 }));
    for (const tz of [-0.4, 2.6]) {
      box(root, rt, 1.6, 0.46, 0.78, velvetMat, -4.6, 0.23, tz - 0.9, cast);
      box(root, rt, 1.6, 0.95, 0.18, velvetMat, -4.6, 0.48, tz - 1.28, cast);
      cyl(root, rt, 0.62, 0.62, 0.06, 16, marbleMat, -4.6, 0.76, tz, cast);
      cyl(root, rt, 0.06, 0.22, 0.74, 10, brassMat, -4.6, 0.37, tz, false);
    }
    // Window High Bar Counter + Stools on Right
    box(root, rt, 1.1, 1.05, 5.4, warmWoodMat, 5.2, 0.52, 1.4, cast);
    for (const sz of [-0.4, 1.4, 3.2]) {
      cyl(root, rt, 0.24, 0.24, 0.08, 12, velvetMat, 4.1, 0.72, sz, cast);
      cyl(root, rt, 0.04, 0.16, 0.7, 8, brassMat, 4.1, 0.35, sz, false);
    }
    addLight('#fde68a', 26, 15, 0, 3.1, -2.0);
    addLight(venue.accent, 18, 12, -3.5, 2.8, 1.8);
  } else if (venue.archetype === 'hotpot-mansion') {
    // 4 Round Red-Lacquer Hotpot Tables with Recessed Glowing Dual-Flavor Yin-Yang Copper Pots!
    const lacquerMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.32, metalness: 0.18 }));
    const spicyMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: '#ef4444', emissiveIntensity: 0.78, roughness: 0.15 })
    );
    const milkyMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#fde68a', emissiveIntensity: 0.48, roughness: 0.18 })
    );
    const potPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.32, 0),
      new THREE.Vector2(0.38, 0.24),
      new THREE.Vector2(0.42, 0.26),
    ];
    const tableSpots: [number, number][] = [
      [-3.4, -1.2],
      [-3.4, 2.8],
      [3.8, -1.2],
      [4.2, 2.6],
    ];
    for (let t = 0; t < tableSpots.length; t++) {
      const [tx, tz] = tableSpots[t];
      cyl(root, rt, 1.15, 1.15, 0.09, 20, lacquerMat, tx, 0.76, tz, cast);
      cyl(root, rt, 0.32, 0.42, 0.74, 12, darkWoodMat, tx, 0.37, tz, false);
      // Copper Yin-Yang Hotpot in center
      const pot = new THREE.Mesh(rt.trackGeo(new THREE.LatheGeometry(potPts, 18)), copperMat);
      pot.position.set(tx, 0.8, tz);
      root.add(pot);
      // Red Spicy Half & Milky Bone Broth Half
      const redHalf = new THREE.Mesh(rt.trackGeo(new THREE.CircleGeometry(0.34, 14, 0, Math.PI)), spicyMat);
      redHalf.rotation.x = -Math.PI / 2;
      redHalf.position.set(tx, 1.03, tz);
      root.add(redHalf);
      const whiteHalf = new THREE.Mesh(rt.trackGeo(new THREE.CircleGeometry(0.34, 14, Math.PI, Math.PI)), milkyMat);
      whiteHalf.rotation.x = -Math.PI / 2;
      whiteHalf.position.set(tx, 1.03, tz);
      root.add(whiteHalf);
      // 4 cushioned dining chairs around table
      for (let c = 0; c < 4; c++) {
        const ang = (c / 4) * Math.PI * 2 + 0.4;
        box(root, rt, 0.48, 0.46, 0.48, darkWoodMat, tx + Math.cos(ang) * 1.48, 0.23, tz + Math.sin(ang) * 1.48, cast);
      }
      // Rising steam wisp above pot
      const steam = new THREE.Mesh(
        rt.trackGeo(new THREE.TorusGeometry(0.2, 0.05, 6, 12)),
        rt.trackMat(new THREE.MeshBasicMaterial({ color: '#ffedd5', transparent: true, opacity: 0.34 }))
      );
      steam.rotation.x = Math.PI / 2;
      steam.position.set(tx, 1.38, tz);
      root.add(steam);
      animatedProps.push({ kind: 'bob', mesh: steam, speed: 2.0, angle: t * 1.5, baseY: 1.38 });
    }
    // Back Dipping-Sauce & Fresh Mushroom Bar
    box(root, rt, 6.2, 0.96, 1.1, darkWoodMat, 0, 0.48, -4.6, cast);
    box(root, rt, 6.3, 0.08, 1.2, marbleMat, 0, 0.98, -4.6, false);
    // VIP Carved Wooden Partition Screen around bottom-right table
    box(root, rt, 0.14, 2.2, 4.4, lacquerMat, 1.6, 1.1, 2.6, cast);
    box(root, rt, 0.18, 0.1, 4.4, brassMat, 1.6, 2.2, 2.6, false);
    addLight('#fb923c', 32, 16, -2.4, 3.1, 0.8);
    addLight('#f43f5e', 24, 14, 3.8, 3.0, 1.2);
  } else if (venue.archetype === 'bbq-izakaya') {
    // U-Shaped Charred-Cedar Chef Counter + Active Glowing Charcoal Robata Grill + Copper Hood!
    box(root, rt, 5.6, 1.0, 0.85, warmWoodMat, 0, 0.5, -1.2, cast);
    box(root, rt, 0.85, 1.0, 3.2, warmWoodMat, -2.4, 0.5, -2.6, cast);
    box(root, rt, 0.85, 1.0, 3.2, warmWoodMat, 2.4, 0.5, -2.6, cast);
    // Active Glowing Ember Pit + Skewers
    box(root, rt, 3.2, 0.72, 0.95, steelMat, 0, 0.36, -2.55, cast);
    box(
      root,
      rt,
      2.8,
      0.12,
      0.66,
      rt.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#ea580c',
          emissive: '#f97316',
          emissiveIntensity: 1.15,
          roughness: 0.35,
        })
      ),
      0,
      0.75,
      -2.55,
      false
    );
    // Copper Exhaust Hood suspended above Robata Grill
    const hood = new THREE.Mesh(rt.trackGeo(new THREE.ConeGeometry(1.8, 1.1, 4)), copperMat);
    hood.rotation.y = Math.PI / 4;
    hood.position.set(0, 2.55, -2.55);
    root.add(hood);
    cyl(root, rt, 0.28, 0.28, 0.9, 10, steelMat, 0, 3.25, -2.55, false);
    // Bar Stools along counter
    for (const sx of [-1.8, -0.9, 0, 0.9, 1.8]) {
      cyl(root, rt, 0.21, 0.21, 0.08, 12, darkWoodMat, sx, 0.74, -0.35, cast);
      cyl(root, rt, 0.05, 0.08, 0.72, 8, steelMat, sx, 0.36, -0.35, false);
    }
    // Stacked Oak Sake/Beer Barrels along Left Wall
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const b = cyl(root, rt, 0.34, 0.34, 0.72, 12, warmWoodMat, -5.6, 0.42 + r * 0.74, -4.0 + c * 0.95, cast);
        b.rotation.z = Math.PI / 2;
      }
    }
    // Cozy Wooden Booth Tables on Right
    for (const tz of [1.6, 3.8]) {
      box(root, rt, 2.1, 0.08, 1.0, warmWoodMat, 4.2, 0.74, tz, cast);
      box(root, rt, 1.8, 0.45, 0.5, darkWoodMat, 4.2, 0.22, tz - 0.85, cast);
      box(root, rt, 1.8, 0.45, 0.5, darkWoodMat, 4.2, 0.22, tz + 0.85, cast);
    }
    addLight('#fb923c', 34, 15, 0, 2.6, -2.2);
    addLight('#f59e0b', 18, 12, 3.8, 2.8, 2.2);
  } else if (venue.archetype === 'patisserie-cafe') {
    // Curved Glass Refrigerated Pastry Showcase filled with Multi-Tiered Cakes & Macarons!
    box(root, rt, 5.8, 0.85, 1.15, marbleMat, 0, 0.42, -3.2, cast);
    box(
      root,
      rt,
      5.7,
      0.85,
      1.05,
      rt.trackMat(
        new THREE.MeshPhysicalMaterial({
          color: '#ffffff',
          roughness: 0.08,
          transparent: true,
          opacity: 0.32,
          depthWrite: false,
        })
      ),
      0,
      1.28,
      -3.2,
      false
    );
    box(root, rt, 5.8, 0.06, 1.15, brassMat, 0, 1.72, -3.2, false);
    // Colorful layered pastries & cakes inside the showcase
    const cakeColors = ['#f472b6', '#fde047', '#fb7185', '#a78bfa', '#fef3c7', '#34d399'];
    for (let k = 0; k < 6; k++) {
      const kx = -2.2 + k * 0.88;
      cyl(root, rt, 0.24, 0.14, 0.12, 14, brassMat, kx, 0.92, -3.15, false);
      cyl(
        root,
        rt,
        0.22,
        0.22,
        0.26,
        14,
        rt.trackMat(new THREE.MeshStandardMaterial({ color: cakeColors[k], roughness: 0.38 })),
        kx,
        1.1,
        -3.15,
        false
      );
    }
    // Brass Espresso Machine Counter on Left
    box(root, rt, 2.2, 0.96, 1.1, marbleMat, -4.6, 0.48, -3.2, cast);
    box(root, rt, 1.1, 0.68, 0.6, brassMat, -4.6, 1.32, -3.2, cast);
    // 3 Marble Bistro Tables with Pink Velvet Chairs & 3-Tier Afternoon Tea Stands
    const pinkMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#ec4899', roughness: 0.82 }));
    for (const [bx, bz] of [
      [-3.5, 1.6],
      [0.2, 2.6],
      [3.8, 1.6],
    ]) {
      cyl(root, rt, 0.72, 0.72, 0.07, 18, marbleMat, bx, 0.76, bz, cast);
      cyl(root, rt, 0.06, 0.24, 0.74, 10, brassMat, bx, 0.37, bz, false);
      // 3-tier tea stand
      cyl(root, rt, 0.22, 0.22, 0.04, 12, brassMat, bx, 0.95, bz, false);
      cyl(root, rt, 0.16, 0.16, 0.04, 12, brassMat, bx, 1.15, bz, false);
      cyl(root, rt, 0.02, 0.02, 0.42, 8, brassMat, bx, 1.0, bz, false);
      // 2 chairs
      for (const sx of [-0.95, 0.95]) {
        cyl(root, rt, 0.24, 0.22, 0.46, 12, pinkMat, bx + sx, 0.23, bz, cast);
      }
    }
    addLight('#fffbeb', 32, 16, 0, 3.2, -1.5);
    addLight('#f472b6', 18, 12, 2.5, 2.9, 1.8);
  } else if (venue.archetype === 'noodle-dimsum') {
    // Open Show-Kitchen + Boiling Noodle Cauldron + Stacked Bamboo Steamer Towers + Lazy-Susan Tables!
    box(root, rt, 7.2, 1.02, 1.3, warmWoodMat, 0, 0.51, -3.6, cast);
    cyl(root, rt, 0.55, 0.5, 0.46, 16, steelMat, -1.8, 1.18, -3.6, cast);
    // 3 Towers of Bamboo Dimsum Steamers with animated steam
    const bambooMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#d4a359', roughness: 0.75 }));
    for (let st = 0; st < 3; st++) {
      const sx = 0.2 + st * 0.95;
      for (let tier = 0; tier < 3 + (st % 2); tier++) {
        cyl(root, rt, 0.28, 0.28, 0.18, 14, bambooMat, sx, 1.12 + tier * 0.19, -3.55, cast);
      }
      const puff = new THREE.Mesh(
        rt.trackGeo(new THREE.TorusGeometry(0.18, 0.05, 6, 12)),
        rt.trackMat(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.36 }))
      );
      puff.rotation.x = Math.PI / 2;
      puff.position.set(sx, 2.05, -3.55);
      root.add(puff);
      animatedProps.push({ kind: 'bob', mesh: puff, speed: 2.2, angle: st * 1.9, baseY: 2.05 });
    }
    // 2 Large Round Lazy-Susan Family Dining Tables + Tea Station
    for (const [tx, tz] of [
      [-3.4, 1.5],
      [2.6, 1.6],
    ]) {
      cyl(root, rt, 1.25, 1.25, 0.08, 22, darkWoodMat, tx, 0.76, tz, cast);
      cyl(root, rt, 0.65, 0.65, 0.05, 18, marbleMat, tx, 0.84, tz, false);
      cyl(root, rt, 0.28, 0.38, 0.74, 12, darkWoodMat, tx, 0.37, tz, false);
      cyl(root, rt, 0.2, 0.2, 0.16, 12, bambooMat, tx + 0.2, 0.94, tz, false);
      for (let c = 0; c < 4; c++) {
        const ang = (c / 4) * Math.PI * 2;
        cyl(root, rt, 0.22, 0.22, 0.45, 10, warmWoodMat, tx + Math.cos(ang) * 1.55, 0.22, tz + Math.sin(ang) * 1.55, cast);
      }
    }
    // Tea station on right
    box(root, rt, 1.4, 0.92, 2.2, darkWoodMat, 5.2, 0.46, 1.4, cast);
    addLight('#fde68a', 30, 16, 0, 3.1, -1.8);
    addLight('#fb923c', 22, 14, -2.5, 2.9, 1.6);
  } else if (venue.archetype === 'organic-market-hall') {
    // Stepped Wooden Produce Islands Loaded with Organic Fruits + Juice Bar + Hydroponic Herb Wall!
    const fruitColors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#a855f7', '#fb7185'];
    for (let i = 0; i < 2; i++) {
      const ix = -3.4 + i * 3.6;
      box(root, rt, 2.4, 0.78, 3.8, warmWoodMat, ix, 0.39, 0.2, cast);
      box(root, rt, 1.5, 0.38, 3.4, warmWoodMat, ix, 0.96, 0.2, cast);
      for (let f = 0; f < 12; f++) {
        const fMat = rt.trackMat(
          new THREE.MeshStandardMaterial({ color: fruitColors[(f + i * 2) % fruitColors.length], roughness: 0.42 })
        );
        const orb = new THREE.Mesh(rt.trackGeo(new THREE.SphereGeometry(0.18, 8, 8)), fMat);
        orb.position.set(ix - 0.55 + (f % 3) * 0.55, 1.24, -1.1 + Math.floor(f / 3) * 0.75);
        root.add(orb);
      }
    }
    // Cold-Pressed Juice & Smoothie Bar Counter on Right
    box(root, rt, 2.2, 1.0, 4.4, marbleMat, 4.8, 0.5, -1.6, cast);
    box(root, rt, 0.38, 0.58, 0.38, accentGlowMat, 4.6, 1.32, -2.6, false);
    box(root, rt, 0.38, 0.58, 0.38, rt.trackMat(new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#eab308', emissiveIntensity: 0.65 })), 4.6, 1.32, -1.6, false);
    // Hydroponic Vertical Herb Wall on Back-Left
    const herbMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.8 }));
    for (let row = 0; row < 3; row++) {
      box(root, rt, 4.4, 0.38, 0.36, herbMat, -4.2, 1.0 + row * 0.72, -D * 0.5 + 0.24, false);
      box(root, rt, 4.4, 0.05, 0.12, accentGlowMat, -4.2, 1.32 + row * 0.72, -D * 0.5 + 0.24, false);
    }
    addLight('#ecfccb', 34, 17, 0, 3.2, 0);
    addLight('#34d399', 22, 14, -4.0, 2.8, -2.5);
  } else if (venue.archetype === 'zen-teahouse') {
    // Raised Tatami Platform + Low Hinoki Tables + Cast-Iron Kettle Hearth + Indoor Pebble Koi Stream!
    box(root, rt, 8.6, 0.18, 7.6, warmWoodMat, -1.6, 0.09, -0.6, false);
    // Low Hinoki Tea Table + Cast-Iron Kettle + Floor Zabuton Cushions
    box(root, rt, 2.4, 0.38, 1.35, darkWoodMat, -1.2, 0.38, -1.4, cast);
    const kettle = new THREE.Mesh(
      rt.trackGeo(new THREE.SphereGeometry(0.24, 12, 10)),
      rt.trackMat(new THREE.MeshStandardMaterial({ color: '#1c1917', metalness: 0.78, roughness: 0.42 }))
    );
    kettle.position.set(-1.2, 0.72, -1.4);
    root.add(kettle);
    const cushionMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.9 }));
    for (const [cx, cz] of [
      [-1.8, -0.25],
      [-0.6, -0.25],
      [-1.8, -2.55],
      [-0.6, -2.55],
    ]) {
      box(root, rt, 0.62, 0.12, 0.62, cushionMat, cx, 0.24, cz, false);
    }
    // Indoor Glowing Turquoise Pebble Stream along Right Flank + Stepping Stones
    box(
      root,
      rt,
      2.6,
      0.08,
      D - 1.4,
      rt.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#0d9488',
          emissive: '#14b8a6',
          emissiveIntensity: 0.65,
          roughness: 0.1,
        })
      ),
      4.5,
      0.05,
      0,
      false
    );
    for (const sz of [-2.8, -0.8, 1.2, 3.2]) {
      cyl(root, rt, 0.42, 0.45, 0.14, 10, steelMat, 4.5, 0.09, sz, false);
    }
    // Tokonoma Alcove with Ikebana Ceramic Vase
    box(root, rt, 2.8, 0.24, 0.95, darkWoodMat, -4.4, 0.3, -4.5, cast);
    cyl(root, rt, 0.14, 0.22, 0.56, 12, marbleMat, -4.4, 0.7, -4.5, cast);
    addLight('#fef3c7', 26, 15, -1.5, 3.0, -1.0);
    addLight('#2dd4bf', 18, 12, 4.5, 2.2, 1.2);
  } else {
    // food-hall-plaza: Raised Corner Acoustic Stage + 3 Themed Kiosk Stalls + Communal Tables + Floating Hologram!
    // Acoustic Wooden Stage (Back-Left)
    box(root, rt, 4.6, 0.42, 3.6, warmWoodMat, -5.6, 0.21, -3.4, cast);
    box(root, rt, 4.7, 0.06, 3.7, accentGlowMat, -5.6, 0.44, -3.4, false);
    // Mic stand & acoustic guitar prop
    cyl(root, rt, 0.025, 0.025, 1.45, 8, steelMat, -5.4, 1.14, -2.5, false);
    cyl(root, rt, 0.16, 0.16, 0.04, 12, steelMat, -5.4, 0.45, -2.5, false);
    // 3 Themed Mini-Kiosks along Back-Right Wall
    const kioskColors = ['#f97316', '#38bdf8', '#c084fc'];
    for (let k = 0; k < 3; k++) {
      const kx = 0.2 + k * 3.1;
      box(root, rt, 2.6, 1.0, 1.2, steelMat, kx, 0.5, -4.8, cast);
      box(
        root,
        rt,
        2.6,
        0.55,
        0.2,
        rt.trackMat(
          new THREE.MeshStandardMaterial({
            color: kioskColors[k],
            emissive: kioskColors[k],
            emissiveIntensity: 0.78,
          })
        ),
        kx,
        2.4,
        -4.3,
        false
      );
    }
    // Central Floating Hologram Culinary Emblem
    const holo = new THREE.Mesh(
      rt.trackGeo(new THREE.TorusKnotGeometry(0.68, 0.14, 42, 8)),
      accentGlowMat
    );
    holo.position.set(0.4, 2.6, 0.6);
    root.add(holo);
    animatedProps.push({ kind: 'spin', mesh: holo, speed: 0.9, angle: 0 });
    // Communal Long Tables
    for (const tz of [0.8, 3.6]) {
      box(root, rt, 4.8, 0.09, 1.1, warmWoodMat, 0.8, 0.76, tz, cast);
      box(root, rt, 4.6, 0.45, 0.42, darkWoodMat, 0.8, 0.22, tz - 0.88, cast);
      box(root, rt, 4.6, 0.45, 0.42, darkWoodMat, 0.8, 0.22, tz + 0.88, cast);
    }
    addLight('#a855f7', 28, 16, -5.2, 3.1, -3.2);
    addLight('#38bdf8', 28, 16, 3.2, 3.1, -3.2);
    addLight('#fde68a', 24, 15, 0.5, 3.2, 2.2);
  }

  // 3. Spawn Interactive Hotspots & Real-Scale Characters (1:1m)
  for (const hs of venue.hotspots) {
    addHotspotOrb(root, rt, clickables, projectedAnchors, hs);
  }

  const contactShadowTex = rt.trackTex(createSoftContactShadowTexture());
  for (const tok of charTokens) {
    spawnStreetHumanoid(
      root,
      rt,
      clickables,
      characterRigs,
      projectedAnchors,
      contactShadowTex,
      tok,
      isSoftwareGl
    );
  }

  const { moveReticle, moveLine } = createStreetMoveGuides(root, rt);

  return {
    root,
    floorMesh,
    clickableMeshes: clickables,
    buildingHighlightBoxes,
    projectedAnchors,
    characterRigs,
    animatedProps,
    moveReticle,
    moveLine,
    sceneTheme: isUndercity ? 'cyber-undercity' : 'imperial-metro',
    boundsHalfW: W * 0.5 - 0.85,
    boundsHalfD: D * 0.5 - 0.85,
    defaultCamPos: [W * 0.68, 10.6, D * 0.92],
    defaultCamTarget: [0, 0.9, -0.4],
    topDownCamPos: [0.01, Math.max(W, D) * 1.25, 0.01],
    streetCamPos: [4.2, 2.5, 4.8],
    streetCamTarget: [0, 1.2, -1.0],
    minDistance: 3.4,
    maxDistance: 36,
    dispose: () => rt.disposeAll(),
  };
}
