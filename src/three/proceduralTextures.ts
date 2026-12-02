import * as THREE from 'three';
import type { Map3DBiomeId } from '../utils/map3dLogic';

export interface BiomeTerrainTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

export interface BuildingFacadeTextureSet {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

interface BiomeSurfaceColors {
  base: string;
  secondary: string;
  road: string;
  grid: string;
  accent: string;
  seed: number;
}

const BIOME_PALETTES: Record<Map3DBiomeId, BiomeSurfaceColors> = {
  'galactic-sector': {
    base: '#0b1426',
    secondary: '#13233f',
    road: '#1e3a5f',
    grid: 'rgba(56, 189, 248, 0.24)',
    accent: 'rgba(245, 197, 66, 0.22)',
    seed: 101,
  },
  'imperial-city': {
    base: '#162033',
    secondary: '#22314b',
    road: '#2d3f5e',
    grid: 'rgba(56, 189, 248, 0.16)',
    accent: 'rgba(245, 197, 66, 0.22)',
    seed: 202,
  },
  'academy-campus': {
    base: '#192a34',
    secondary: '#223c3c',
    road: '#334155',
    grid: 'rgba(125, 211, 252, 0.14)',
    accent: 'rgba(52, 211, 153, 0.24)',
    seed: 303,
  },
  'noble-estate': {
    base: '#1d2738',
    secondary: '#2a374b',
    road: '#475569',
    grid: 'rgba(245, 197, 66, 0.18)',
    accent: 'rgba(253, 224, 71, 0.2)',
    seed: 404,
  },
  undercity: {
    base: '#13131e',
    secondary: '#1f192d',
    road: '#262336',
    grid: 'rgba(244, 63, 94, 0.18)',
    accent: 'rgba(192, 132, 252, 0.2)',
    seed: 505,
  },
  'jungle-m09': {
    base: '#132a20',
    secondary: '#1f422c',
    road: '#3f3a2c',
    grid: 'rgba(74, 222, 128, 0.14)',
    accent: 'rgba(250, 204, 21, 0.16)',
    seed: 606,
  },
  'ocean-azurea': {
    base: '#bda984',
    secondary: '#245947',
    road: '#d6c6a5',
    grid: 'rgba(103, 232, 249, 0.14)',
    accent: 'rgba(254, 240, 138, 0.28)',
    seed: 707,
  },
  'asteroid-k47': {
    base: '#1e1c28',
    secondary: '#2d283c',
    road: '#3f3852',
    grid: 'rgba(168, 85, 247, 0.18)',
    accent: 'rgba(251, 146, 60, 0.18)',
    seed: 808,
  },
  'outer-rim': {
    base: '#2b1f18',
    secondary: '#422e21',
    road: '#5c412d',
    grid: 'rgba(245, 158, 11, 0.18)',
    accent: 'rgba(251, 191, 36, 0.18)',
    seed: 909,
  },
  'red-zone': {
    base: '#261018',
    secondary: '#3f1522',
    road: '#4d1b2a',
    grid: 'rgba(244, 63, 94, 0.24)',
    accent: 'rgba(251, 113, 133, 0.28)',
    seed: 1010,
  },
};

/**
 * Generates biome-matched procedural albedo (sRGB), relief bump (linear), and roughness (linear)
 * textures for the sculpted 3D terrain map.
 */
export function createBiomeTerrainTextures(
  biome: Map3DBiomeId,
  maxAnisotropy: number
): BiomeTerrainTextureSet {
  const size = 512;
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));
  const pal = BIOME_PALETTES[biome];
  const rand = seededRandom(pal.seed);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;

  ctx.fillStyle = pal.base;
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#787878';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#c8c8c8'; // ~0.78 matte ground default
  rctx.fillRect(0, 0, size, size);

  // Organic topographical / urban block patches
  const isUrban =
    biome === 'imperial-city' ||
    biome === 'noble-estate' ||
    biome === 'academy-campus' ||
    biome === 'undercity';

  if (isUrban) {
    // Urban city street blocks, avenues, plazas & courtyard tiles
    const block = 64;
    for (let gx = 0; gx < size; gx += block) {
      for (let gy = 0; gy < size; gy += block) {
        const alt = rand() > 0.45;
        ctx.fillStyle = alt ? pal.secondary : pal.base;
        ctx.fillRect(gx + 4, gy + 4, block - 8, block - 8);

        // Micro sub-blocks inside city tiles
        ctx.fillStyle = pal.road;
        ctx.fillRect(gx + 10, gy + 10, block * 0.34, block * 0.34);
        ctx.fillRect(gx + block * 0.52, gy + block * 0.5, block * 0.34, block * 0.34);

        // Street avenues
        ctx.strokeStyle = pal.road;
        ctx.lineWidth = 4;
        ctx.strokeRect(gx + 2, gy + 2, block - 4, block - 4);

        // Relief bump for raised city blocks
        bctx.fillStyle = alt ? '#a8a8a8' : '#949494';
        bctx.fillRect(gx + 5, gy + 5, block - 10, block - 10);
        bctx.strokeStyle = '#383838';
        bctx.lineWidth = 4;
        bctx.strokeRect(gx + 2, gy + 2, block - 4, block - 4);

        // Slightly glossier paved streets vs matte blocks
        rctx.strokeStyle = '#888888';
        rctx.lineWidth = 5;
        rctx.strokeRect(gx + 2, gy + 2, block - 4, block - 4);
      }
    }
  } else {
    // Natural geological / tactical terrain strata
    for (let i = 0; i < 95; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const r = 18 + rand() * 58;
      const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
      g.addColorStop(0, pal.secondary);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      const bg = bctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
      bg.addColorStop(0, rand() > 0.5 ? 'rgba(210,210,210,0.45)' : 'rgba(65,65,65,0.45)');
      bg.addColorStop(1, 'rgba(120,120,120,0)');
      bctx.fillStyle = bg;
      bctx.beginPath();
      bctx.arc(cx, cy, r, 0, Math.PI * 2);
      bctx.fill();
    }
  }

  // Subtle topographical contour / astrogation survey grid
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  const gridStep = 64;
  for (let p = 0; p <= size; p += gridStep) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Fine accent survey ticks / street lamps
  ctx.fillStyle = pal.accent;
  for (let i = 0; i < 140; i++) {
    const x = Math.floor(rand() * 32) * 16 + 2;
    const y = Math.floor(rand() * 32) * 16 + 2;
    ctx.fillRect(x, y, 2.5, 2.5);
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 3.5);
  map.anisotropy = aniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(5, 3.5);
  bumpMap.anisotropy = aniso;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(5, 3.5);
  roughnessMap.anisotropy = aniso;

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates an architectural skyscraper / campus window grid texture + matching emissive map.
 */
export function createBuildingFacadeTexture(
  accentHex: string,
  maxAnisotropy: number
): BuildingFacadeTextureSet {
  const width = 256;
  const height = 256;
  const rand = seededRandom(5519);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const ctx = albedoCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = width;
  emCanvas.height = height;
  const ectx = emCanvas.getContext('2d')!;

  ctx.fillStyle = '#101a2c';
  ctx.fillRect(0, 0, width, height);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, width, height);

  // Sleek curtain-wall mullions, floor spandrels & illuminated architectural window strips
  const cols = 10;
  const rows = 18;
  const cellW = width / cols;
  const cellH = height / rows;

  for (let r = 0; r < rows; r++) {
    // Structural floor spandrel band
    ctx.fillStyle = '#0a1120';
    ctx.fillRect(0, r * cellH, width, 4);

    // Subtle metallic trim line on every 3rd floor
    if (r % 3 === 0) {
      ctx.fillStyle = '#243550';
      ctx.fillRect(0, r * cellH + 3, width, 1.5);
    }

    const rowActivity = rand();
    for (let c = 0; c < cols; c++) {
      const lit = rand() < (rowActivity > 0.45 ? 0.56 : 0.28);
      const warm = rand() > 0.58;
      const wx = c * cellW + 3;
      const wy = r * cellH + 5.5;
      const ww = cellW - 6;
      const wh = cellH - 7.5;

      ctx.fillStyle = lit ? (warm ? '#f7dfa0' : '#a7dcfa') : '#15233a';
      ctx.fillRect(wx, wy, ww, wh);

      if (lit) {
        ectx.fillStyle = warm ? '#f5b841' : accentHex;
        ectx.fillRect(wx, wy, ww, wh);
      }
    }
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = Math.min(4, Math.max(1, maxAnisotropy));

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.anisotropy = Math.min(4, Math.max(1, maxAnisotropy));

  return {
    map,
    emissiveMap,
    dispose: () => {
      map.dispose();
      emissiveMap.dispose();
    },
  };
}

/**
 * Soft radial contact shadow decal placed flush under 3D landmarks.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(2, 6, 16, 0.78)');
  grad.addColorStop(0.5, 'rgba(2, 6, 16, 0.38)');
  grad.addColorStop(0.82, 'rgba(2, 6, 16, 0.08)');
  grad.addColorStop(1, 'rgba(2, 6, 16, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
