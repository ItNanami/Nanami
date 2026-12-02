import * as THREE from 'three';
import type {
  TechDistrictSpec,
  TechDistrictStyle,
  TechVenueArchetype,
  TechVenueDef,
} from '../utils/techMechaPlazaLogic';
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

interface PbrTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
}

// =============================================================================
// LIGHTING PRESETS (CRISP RESTRAINED BLOOM, ZERO TEXT WASHOUT)
// =============================================================================

export function getTechDistrictLightingConfig(
  style: TechDistrictStyle,
  isInterior: boolean
): ThemeLightingConfig {
  if (isInterior) {
    if (style === 'black-market-tech-alley') {
      return {
        bgHex: '#070a14',
        fogHex: '#070a14',
        fogDensity: 0.011,
        hemiSky: '#7dd3fc',
        hemiGround: '#1b1124',
        hemiIntensity: 0.62,
        sunColor: '#e2e8f0',
        sunIntensity: 1.45,
        sunPos: [9, 15, 11],
        bloomStrength: 0.21,
        bloomThreshold: 0.90,
        envIntensity: 0.68,
      };
    }
    if (style === 'boutique-gallery-avenue') {
      return {
        bgHex: '#15121d',
        fogHex: '#15121d',
        fogDensity: 0.008,
        hemiSky: '#fff7ed',
        hemiGround: '#2d2335',
        hemiIntensity: 0.85,
        sunColor: '#fffbeb',
        sunIntensity: 1.75,
        sunPos: [10, 16, 12],
        bloomStrength: 0.16,
        bloomThreshold: 0.93,
        envIntensity: 0.74,
      };
    }
    if (style === 'starlight-sky-terrace') {
      return {
        bgHex: '#090e1c',
        fogHex: '#090e1c',
        fogDensity: 0.009,
        hemiSky: '#c4b5fd',
        hemiGround: '#161b2e',
        hemiIntensity: 0.72,
        sunColor: '#fef3c7',
        sunIntensity: 1.52,
        sunPos: [10, 16, 11],
        bloomStrength: 0.19,
        bloomThreshold: 0.91,
        envIntensity: 0.72,
      };
    }
    // imperial-tech-plaza interior
    return {
      bgHex: '#0c1220',
      fogHex: '#0c1220',
      fogDensity: 0.0085,
      hemiSky: '#dbeafe',
      hemiGround: '#1e2538',
      hemiIntensity: 0.80,
      sunColor: '#f8fafc',
      sunIntensity: 1.70,
      sunPos: [10, 17, 12],
      bloomStrength: 0.18,
      bloomThreshold: 0.92,
      envIntensity: 0.74,
    };
  }

  // Exterior Layer 5 Plazas
  if (style === 'black-market-tech-alley') {
    return {
      bgHex: '#060914',
      fogHex: '#090e1e',
      fogDensity: 0.0085,
      hemiSky: '#60a5fa',
      hemiGround: '#191024',
      hemiIntensity: 0.64,
      sunColor: '#bae6fd',
      sunIntensity: 1.38,
      sunPos: [18, 28, 16],
      bloomStrength: 0.21,
      bloomThreshold: 0.90,
      envIntensity: 0.66,
    };
  }
  if (style === 'boutique-gallery-avenue') {
    return {
      bgHex: '#131020',
      fogHex: '#191428',
      fogDensity: 0.0068,
      hemiSky: '#fde68a',
      hemiGround: '#241b2e',
      hemiIntensity: 0.84,
      sunColor: '#fff7ed',
      sunIntensity: 1.72,
      sunPos: [20, 30, 18],
      bloomStrength: 0.16,
      bloomThreshold: 0.93,
      envIntensity: 0.74,
    };
  }
  if (style === 'starlight-sky-terrace') {
    return {
      bgHex: '#080d1e',
      fogHex: '#0d142c',
      fogDensity: 0.0072,
      hemiSky: '#a5b4fc',
      hemiGround: '#14192d',
      hemiIntensity: 0.74,
      sunColor: '#e0e7ff',
      sunIntensity: 1.56,
      sunPos: [20, 30, 18],
      bloomStrength: 0.19,
      bloomThreshold: 0.91,
      envIntensity: 0.72,
    };
  }
  // imperial-tech-plaza exterior
  return {
    bgHex: '#0b1222',
    fogHex: '#111a30',
    fogDensity: 0.0065,
    hemiSky: '#bae6fd',
    hemiGround: '#1b2234',
    hemiIntensity: 0.82,
    sunColor: '#f8fafc',
    sunIntensity: 1.72,
    sunPos: [22, 32, 18],
    bloomStrength: 0.18,
    bloomThreshold: 0.92,
    envIntensity: 0.74,
  };
}

// =============================================================================
// PROCEDURAL PBR TEXTURES (ALBEDO + BUMP + ROUGHNESS, ZERO EXTERNAL ASSETS)
// =============================================================================

function createTechPlazaPavingTextures(
  style: TechDistrictStyle,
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

  if (style === 'black-market-tech-alley') {
    ctx.fillStyle = '#0d111a';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#d4d4d4';
    rCtx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 64) {
      for (let x = 0; x < size; x += 64) {
        const hash = (x * 17 + y * 31) % 19;
        const v = 24 + (hash % 12);
        ctx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 12})`;
        ctx.fillRect(x + 2, y + 2, 60, 60);
        // Steel tread studs
        ctx.fillStyle = 'rgba(148,163,184,0.12)';
        bCtx.fillStyle = '#bdbdbd';
        bCtx.fillRect(x + 3, y + 3, 58, 58);
        bCtx.fillStyle = '#eeeeee';
        for (let sx = 12; sx < 56; sx += 18) {
          for (let sy = 12; sy < 56; sy += 18) {
            ctx.fillRect(x + sx, y + sy, 4, 2);
            bCtx.fillRect(x + sx, y + sy, 4, 2);
          }
        }
        const rv = hash % 4 === 0 ? 52 : 118 + (hash % 36);
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fillRect(x + 2, y + 2, 60, 60);
      }
    }
    // Glossy rain puddles
    for (const [px, py, rad] of [
      [150, 170, 92],
      [370, 340, 105],
    ]) {
      const pGrad = rCtx.createRadialGradient(px, py, 8, px, py, rad);
      pGrad.addColorStop(0, 'rgba(16,16,16,0.92)');
      pGrad.addColorStop(0.65, 'rgba(42,42,42,0.5)');
      pGrad.addColorStop(1, 'rgba(130,130,130,0)');
      rCtx.fillStyle = pGrad;
      rCtx.beginPath();
      rCtx.arc(px, py, rad, 0, Math.PI * 2);
      rCtx.fill();
    }
  } else if (style === 'boutique-gallery-avenue') {
    // Cream-gold veined imperial marble tiles
    ctx.fillStyle = '#2d2834';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#2c2c2c';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#c8c8c8';
    rCtx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 64) {
      for (let x = 0; x < size; x += 64) {
        const hash = (x * 7 + y * 13) % 17;
        const tone = 72 + (hash % 14);
        ctx.fillStyle = `rgb(${tone + 14}, ${tone + 8}, ${tone + 12})`;
        ctx.fillRect(x + 2, y + 2, 60, 60);
        // Subtle rose-gold corner diamond
        if ((x / 64 + y / 64) % 2 === 0) {
          ctx.fillStyle = 'rgba(245, 197, 66, 0.22)';
          ctx.fillRect(x + 28, y + 28, 8, 8);
        }
        bCtx.fillStyle = '#d4d4d4';
        bCtx.fillRect(x + 2, y + 2, 60, 60);
        const rv = 78 + (hash % 28);
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fillRect(x + 2, y + 2, 60, 60);
      }
    }
  } else if (style === 'starlight-sky-terrace') {
    // Midnight obsidian-glass terrace tiles with fine silver inlays
    ctx.fillStyle = '#0e1424';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#2a2a2a';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#b4b4b4';
    rCtx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 64) {
      for (let x = 0; x < size; x += 64) {
        const hash = (x * 11 + y * 23) % 19;
        const v = 26 + (hash % 10);
        ctx.fillStyle = `rgb(${v}, ${v + 8}, ${v + 24})`;
        ctx.fillRect(x + 2, y + 2, 60, 60);
        ctx.strokeStyle = 'rgba(165, 180, 252, 0.16)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 6, y + 6, 52, 52);
        bCtx.fillStyle = '#d0d0d0';
        bCtx.fillRect(x + 2, y + 2, 60, 60);
        const rv = 56 + (hash % 24);
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fillRect(x + 2, y + 2, 60, 60);
      }
    }
  } else {
    // Imperial Tech Plaza: precision titanium-granite slabs with subtle brass & cyan circuit lines
    ctx.fillStyle = '#182032';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#262626';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#d0d0d0';
    rCtx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 64) {
      for (let x = 0; x < size; x += 64) {
        const hash = (x * 13 + y * 29) % 23;
        const v = 42 + (hash % 14);
        ctx.fillStyle = `rgb(${v}, ${v + 8}, ${v + 18})`;
        ctx.fillRect(x + 2, y + 2, 60, 60);
        ctx.fillStyle = 'rgba(186, 230, 253, 0.06)';
        ctx.fillRect(x + 2, y + 2, 60, 2);
        if ((x / 64 + y / 64) % 4 === 0) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 8, y + 8, 48, 48);
        }
        const bv = 185 + (hash % 30);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(x + 3, y + 3, 58, 58);
        const rv = 104 + (hash % 36);
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fillRect(x + 2, y + 2, 60, 60);
      }
    }
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 6);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(9, 6);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(9, 6);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, bumpMap, roughnessMap };
}

function createTechFacadeTextureSet(
  archetype: TechVenueArchetype,
  accent: string,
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

  const baseColors: Record<TechVenueArchetype, [string, string]> = {
    'optical-flagship': ['#1b2c46', '#283f62'],
    'mecha-museum': ['#222736', '#333b50'],
    'hobby-workshop': ['#27232c', '#3b3342'],
    'vr-arena-dome': ['#18142e', '#28204c'],
    'chip-foundry': ['#13242b', '#1c3842'],
    'parts-depot': ['#26282d', '#373a42'],
    'tech-book-lounge': ['#322620', '#48372e'],
    'collectors-vault': ['#1c1922', '#2d2738'],
    'luxury-atelier': ['#383044', '#4d425c'],
    'skybar-lounge': ['#181d34', '#242c4d'],
  };

  const [c1, c2] = baseColors[archetype];
  ctx.fillStyle = c1;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);

  if (archetype === 'luxury-atelier' || archetype === 'collectors-vault') {
    // Fluted classical stone / marble columns
    for (let x = 0; x < size; x += 24) {
      ctx.fillStyle = x % 48 === 0 ? c2 : c1;
      ctx.fillRect(x + 2, 0, 20, size);
      bCtx.fillStyle = '#cfcfcf';
      bCtx.fillRect(x + 4, 0, 16, size);
    }
    ctx.strokeStyle = 'rgba(245,197,66,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 16, size - 8, size - 32);
  } else if (archetype === 'parts-depot' || archetype === 'mecha-museum') {
    // Riveted armored alloy panels
    for (let y = 0; y < size; y += 64) {
      for (let x = 0; x < size; x += 64) {
        ctx.fillStyle = (x + y) % 128 === 0 ? c2 : c1;
        ctx.fillRect(x + 2, y + 2, 60, 60);
        bCtx.fillStyle = '#c8c8c8';
        bCtx.fillRect(x + 3, y + 3, 58, 58);
        // Corner rivets
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        bCtx.fillStyle = '#ffffff';
        for (const [rx, ry] of [
          [8, 8],
          [54, 8],
          [8, 54],
          [54, 54],
        ]) {
          ctx.fillRect(x + rx, y + ry, 3, 3);
          bCtx.fillRect(x + rx, y + ry, 3, 3);
        }
      }
    }
  } else if (archetype === 'tech-book-lounge') {
    // Warm architectural timber & brick courses
    for (let y = 0; y < size; y += 32) {
      for (let x = 0; x < size; x += 64) {
        const off = (y / 32) % 2 === 0 ? 0 : 32;
        ctx.fillStyle = (x + y) % 64 === 0 ? c2 : c1;
        ctx.fillRect(((x + off) % size) + 2, y + 2, 60, 28);
        bCtx.fillStyle = '#c0c0c0';
        bCtx.fillRect(((x + off) % size) + 3, y + 3, 58, 26);
      }
    }
  } else {
    // High-tech glass curtain wall & anodized architectural louvers
    for (let y = 0; y < size; y += 48) {
      ctx.fillStyle = c2;
      ctx.fillRect(0, y + 3, size, 42);
      bCtx.fillStyle = '#c4c4c4';
      bCtx.fillRect(0, y + 4, size, 40);
      for (let x = 0; x < size; x += 64) {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.08)';
        ctx.fillRect(x + 6, y + 8, 52, 30);
      }
    }
  }

  // Subtle top accent pinstripe
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(0, 8, size, 4);
  ctx.globalAlpha = 1;

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 1.5);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 1.5);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function createTechInteriorFloorTextures(
  archetype: TechVenueArchetype,
  accent: string,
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

  if (archetype === 'tech-book-lounge') {
    // Warm oiled oak floorboards
    ctx.fillStyle = '#332218';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#363636';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#a8a8a8';
    rCtx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 32) {
      const v = 54 + ((y * 7) % 16);
      ctx.fillStyle = `rgb(${v + 24}, ${v + 8}, ${v - 8})`;
      ctx.fillRect(0, y + 2, size, 28);
      bCtx.fillStyle = '#cccccc';
      bCtx.fillRect(0, y + 2, size, 28);
    }
  } else if (archetype === 'optical-flagship' || archetype === 'luxury-atelier') {
    // Bright polished ivory / pearl marble tiles
    ctx.fillStyle = '#2d3344';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#3c3c3c';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#909090';
    rCtx.fillRect(0, 0, size, size);
    const isLuxury = archetype === 'luxury-atelier';
    for (let y = 0; y < size; y += 64) {
      for (let x = 0; x < size; x += 64) {
        const h = (x * 5 + y * 11) % 14;
        ctx.fillStyle = isLuxury
          ? `rgb(${102 + h}, ${92 + h}, ${106 + h})`
          : `rgb(${84 + h}, ${98 + h}, ${116 + h})`;
        ctx.fillRect(x + 2, y + 2, 60, 60);
        bCtx.fillStyle = '#d8d8d8';
        bCtx.fillRect(x + 2, y + 2, 60, 60);
        rCtx.fillStyle = `rgb(${62 + h},${62 + h},${62 + h})`;
        rCtx.fillRect(x + 2, y + 2, 60, 60);
      }
    }
  } else if (archetype === 'parts-depot' || archetype === 'hobby-workshop') {
    // Industrial workshop concrete + ESD grid
    ctx.fillStyle = '#222630';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#404040';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#cccccc';
    rCtx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 64) {
      for (let x = 0; x < size; x += 64) {
        const h = (x * 13 + y * 17) % 14;
        ctx.fillStyle = `rgb(${46 + h}, ${50 + h}, ${58 + h})`;
        ctx.fillRect(x + 2, y + 2, 60, 60);
        bCtx.fillStyle = '#bdbdbd';
        bCtx.fillRect(x + 3, y + 3, 58, 58);
      }
    }
    ctx.strokeStyle = 'rgba(234, 179, 8, 0.25)';
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, size - 24, size - 24);
  } else {
    // Sleek museum / VR arena / chip foundry / skybar dark slate with subtle accent grid
    ctx.fillStyle = '#121826';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#323232';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#9e9e9e';
    rCtx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 64) {
      for (let x = 0; x < size; x += 64) {
        const h = (x * 11 + y * 19) % 12;
        ctx.fillStyle = `rgb(${28 + h}, ${35 + h}, ${50 + h})`;
        ctx.fillRect(x + 2, y + 2, 60, 60);
        bCtx.fillStyle = '#cecece';
        bCtx.fillRect(x + 2, y + 2, 60, 60);
        rCtx.fillStyle = `rgb(${76 + h * 2},${76 + h * 2},${76 + h * 2})`;
        rCtx.fillRect(x + 2, y + 2, 60, 60);
      }
    }
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 6, size - 12, size - 12);
    ctx.globalAlpha = 1;
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 3);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4, 3);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, bumpMap, roughnessMap };
}

function createTechSignTexture(
  title: string,
  subtitle: string,
  accent: string,
  darkStyle: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 512;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  if (darkStyle) {
    grad.addColorStop(0, '#070b16');
    grad.addColorStop(1, '#11182c');
  } else {
    grad.addColorStop(0, '#0d1629');
    grad.addColorStop(1, '#182542');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural header stripe & crisp border
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = accent;
  ctx.fillRect(20, 20, 10, h - 40);

  // Sharp Vietnamese title (no excessive glow halo!)
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const trimmedTitle = title.length > 26 ? `${title.slice(0, 25)}…` : title;
  ctx.fillText(trimmedTitle, w / 2 + 6, 62);

  ctx.fillStyle = accent;
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  const trimmedSub = subtitle.length > 38 ? `${subtitle.slice(0, 37)}…` : subtitle;
  ctx.fillText(trimmedSub, w / 2 + 6, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createVerticalBladeSignTexture(
  icon: string,
  label: string,
  accent: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#091020';
  ctx.fillRect(0, 0, 128, 384);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 116, 372);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '42px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(icon, 64, 58);

  const words = label.toUpperCase().split(/\s+/).slice(0, 3);
  ctx.fillStyle = accent;
  ctx.font = 'bold 20px system-ui, sans-serif';
  words.forEach((word, i) => {
    ctx.fillText(word.slice(0, 8), 64, 145 + i * 54);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSkyDomeTexture(style: TechDistrictStyle): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);

  if (style === 'black-market-tech-alley') {
    grad.addColorStop(0, '#040710');
    grad.addColorStop(0.55, '#0b1024');
    grad.addColorStop(0.85, '#191430');
    grad.addColorStop(1, '#100c1c');
  } else if (style === 'boutique-gallery-avenue') {
    grad.addColorStop(0, '#100d1c');
    grad.addColorStop(0.5, '#1e1633');
    grad.addColorStop(0.82, '#3a2442');
    grad.addColorStop(1, '#1c1528');
  } else if (style === 'starlight-sky-terrace') {
    grad.addColorStop(0, '#050918');
    grad.addColorStop(0.52, '#0e1736');
    grad.addColorStop(0.85, '#1b244e');
    grad.addColorStop(1, '#0c1228');
  } else {
    grad.addColorStop(0, '#070e1f');
    grad.addColorStop(0.52, '#101d3c');
    grad.addColorStop(0.84, '#1b2b52');
    grad.addColorStop(1, '#0f182e');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle stars in upper hemisphere
  ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
  for (let i = 0; i < 110; i++) {
    const sx = (i * 73 + 19) % 512;
    const sy = (i * 37 + 11) % 135;
    const sz = i % 5 === 0 ? 1.8 : 1.0;
    ctx.fillRect(sx, sy, sz, sz);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// =============================================================================
// REUSABLE COMPOSITE S-CLASS MECHA SCULPTURE (HERO STATUE & MUSEUM DISPLAY!)
// =============================================================================

function buildCompositeMechaModel(
  rt: ResourceTracker,
  scale: number,
  primaryHex: string,
  secondaryHex: string,
  accentHex: string,
  goldHex: string,
  castShadow: boolean
): THREE.Group {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const armorMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.34, metalness: 0.62 })
  );
  const darkFrameMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#1e2433', roughness: 0.48, metalness: 0.78 })
  );
  const trimMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: secondaryHex, roughness: 0.32, metalness: 0.72 })
  );
  const goldMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: goldHex, roughness: 0.25, metalness: 0.88 })
  );
  const glowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 1.05,
      roughness: 0.2,
    })
  );

  // Feet & Armored Legs (bottom grounded at y = 0)
  for (const side of [-1, 1]) {
    const sx = side * 0.36;
    box(g, rt, 0.32, 0.16, 0.56, darkFrameMat, sx, 0.08, 0.06, castShadow);
    box(g, rt, 0.28, 0.74, 0.34, armorMat, sx, 0.54, 0, castShadow);
    box(g, rt, 0.22, 0.22, 0.12, goldMat, sx, 0.92, 0.18, castShadow); // knee guard
    box(g, rt, 0.24, 0.58, 0.28, trimMat, sx, 1.24, 0, castShadow); // thigh
  }

  // Pelvis & Skirt Armor
  box(g, rt, 0.86, 0.32, 0.44, darkFrameMat, 0, 1.62, 0, castShadow);
  box(g, rt, 0.24, 0.42, 0.48, armorMat, 0, 1.56, 0.04, castShadow);
  for (const side of [-1, 1]) {
    box(g, rt, 0.32, 0.36, 0.10, armorMat, side * 0.3, 1.54, 0.22, castShadow);
  }

  // Torso, Cockpit Chest & Glowing Reactor Core
  box(g, rt, 0.66, 0.34, 0.42, darkFrameMat, 0, 1.92, 0, castShadow);
  box(g, rt, 1.02, 0.64, 0.58, armorMat, 0, 2.34, 0, castShadow);
  box(g, rt, 0.46, 0.34, 0.16, trimMat, 0, 2.36, 0.28, castShadow);
  cyl(g, rt, 0.14, 0.14, 0.08, 16, glowMat, 0, 2.36, 0.36, false).rotation.x = Math.PI / 2;

  // Heavy Shoulder Pauldrons & Arms
  for (const side of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(side * 0.74, 2.52, 0);
    box(sh, rt, 0.46, 0.42, 0.52, armorMat, 0, 0.08, 0, castShadow);
    box(sh, rt, 0.50, 0.10, 0.56, goldMat, 0, 0.28, 0, castShadow);
    box(sh, rt, 0.22, 0.50, 0.24, darkFrameMat, side * 0.04, -0.34, 0, castShadow);
    box(sh, rt, 0.26, 0.56, 0.28, armorMat, side * 0.06, -0.84, 0.08, castShadow);
    g.add(sh);
  }

  // Right Hand: Plasma Lance | Left Hand: Imperial Kite Shield
  cyl(g, rt, 0.04, 0.04, 2.65, 10, darkFrameMat, 0.86, 1.85, 0.22, castShadow);
  const spearTip = new THREE.Mesh(rt.trackGeo(new THREE.ConeGeometry(0.11, 0.52, 6)), glowMat);
  spearTip.position.set(0.86, 3.35, 0.22);
  g.add(spearTip);

  const shield = new THREE.Group();
  shield.position.set(-0.92, 1.72, 0.24);
  shield.rotation.y = 0.26;
  box(shield, rt, 0.10, 1.24, 0.56, trimMat, 0, 0, 0, castShadow);
  box(shield, rt, 0.12, 1.12, 0.44, armorMat, 0.02, 0, 0, castShadow);
  box(shield, rt, 0.14, 0.72, 0.10, goldMat, 0.04, 0, 0, false);
  g.add(shield);

  // Sculpted Mecha Head + Glowing Visor + Iconic V-Fin Crest
  box(g, rt, 0.34, 0.34, 0.38, armorMat, 0, 2.86, 0.02, castShadow);
  box(g, rt, 0.28, 0.08, 0.12, glowMat, 0, 2.86, 0.19, false);
  for (const side of [-1, 1]) {
    const fin = box(g, rt, 0.34, 0.06, 0.05, goldMat, side * 0.16, 3.08, 0.18, false);
    fin.rotation.z = side * 0.46;
  }

  // Twin Swept Thruster Wing Backpack
  box(g, rt, 0.56, 0.56, 0.28, darkFrameMat, 0, 2.38, -0.40, castShadow);
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(side * 0.34, 2.52, -0.46);
    wing.rotation.z = -side * 0.36;
    wing.rotation.y = side * 0.22;
    box(wing, rt, 1.18, 0.34, 0.08, armorMat, side * 0.58, 0.22, 0, castShadow);
    box(wing, rt, 1.04, 0.08, 0.10, glowMat, side * 0.55, 0.06, 0.02, false);
    box(wing, rt, 0.86, 0.22, 0.07, trimMat, side * 0.46, -0.14, 0, castShadow);
    g.add(wing);
  }

  return g;
}

// =============================================================================
// REUSABLE 1:1m CHARACTER RIGS & HOTSPOTS
// =============================================================================

function buildCharacterRig(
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

  // Grounded contact shadow disc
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
  shadow.position.y = 0.015;
  group.add(shadow);

  // Selection ring on floor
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
  baseRing.position.y = 0.025;
  group.add(baseRing);

  const ud = { kind: 'character', characterId: token.character.id };

  // Legs, Torso, Jacket Collar, Head
  for (const side of [-1, 1]) {
    cyl(group, rt, 0.075 * scale, 0.065 * scale, 0.78 * scale, 10, darkMat, side * 0.1 * scale, 0.39 * scale, 0, castShadow, clickables, ud);
  }
  cyl(group, rt, 0.19 * scale, 0.16 * scale, 0.58 * scale, 12, bodyMat, 0, 1.07 * scale, 0, castShadow, clickables, ud);
  const head = new THREE.Mesh(rt.trackGeo(new THREE.SphereGeometry(0.145 * scale, 14, 12)), skinMat);
  head.position.set(0, 1.54 * scale, 0);
  head.castShadow = castShadow;
  head.userData = ud;
  clickables.push(head);
  group.add(head);

  // Invisible generous click cylinder for effortless mobile taps
  const hitCyl = new THREE.Mesh(
    rt.trackGeo(new THREE.CylinderGeometry(0.34, 0.34, h + 0.15, 10)),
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

function buildHotspotOrb(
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
      emissiveIntensity: 1.0,
      roughness: 0.2,
      metalness: 0.15,
    })
  );
  const core = new THREE.Mesh(rt.trackGeo(new THREE.OctahedronGeometry(0.16, 0)), orbMat);
  core.userData = { kind: 'hotspot', hotspot: hs };
  clickables.push(core);
  orbGroup.add(core);

  const ring = new THREE.Mesh(
    rt.trackGeo(new THREE.TorusGeometry(0.24, 0.02, 8, 24)),
    rt.trackMat(new THREE.MeshBasicMaterial({ color: hs.color, transparent: true, opacity: 0.8 }))
  );
  ring.rotation.x = Math.PI / 2;
  orbGroup.add(ring);

  const hitSphere = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(0.45, 10, 8)),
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
    worldPos: new THREE.Vector3(hs.pos[0], hs.pos[1] + 0.42, hs.pos[2]),
  });
}

function buildMoveIndicators(
  parent: THREE.Object3D,
  rt: ResourceTracker
): { moveReticle: THREE.Mesh; moveLine: THREE.Line } {
  const moveReticle = new THREE.Mesh(
    rt.trackGeo(new THREE.RingGeometry(0.26, 0.4, 24)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      })
    )
  );
  moveReticle.rotation.x = -Math.PI / 2;
  moveReticle.position.y = 0.04;
  moveReticle.visible = false;
  parent.add(moveReticle);

  const lineGeo = rt.trackGeo(new THREE.BufferGeometry());
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.06, 0, 0, 0.06, 0], 3));
  const moveLine = new THREE.Line(
    lineGeo,
    rt.trackMat(new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.72 }))
  );
  moveLine.visible = false;
  parent.add(moveLine);

  return { moveReticle, moveLine };
}

// =============================================================================
// LAYER 5 CENTRAL PLAZA HERO MONUMENTS (PER DISTRICT STYLE)
// =============================================================================

function buildPlazaCenterpiece(
  parent: THREE.Object3D,
  rt: ResourceTracker,
  style: TechDistrictStyle,
  animatedProps: AnimatedProp[],
  castShadow: boolean
): void {
  const hub = new THREE.Group();
  hub.position.set(0, 0, 0);

  const stoneMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#273147', roughness: 0.52, metalness: 0.35 })
  );
  const goldMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#f5c542', roughness: 0.28, metalness: 0.85 })
  );

  if (style === 'imperial-tech-plaza') {
    // Stepped octagonal imperial granite plinth + 12-part S-Class Mecha Statue + spinning holo telemetry ring
    cyl(hub, rt, 3.1, 3.35, 0.34, 8, stoneMat, 0, 0.17, 0, castShadow);
    cyl(hub, rt, 2.3, 2.5, 0.56, 8, stoneMat, 0, 0.62, 0, castShadow);
    cyl(hub, rt, 2.38, 2.38, 0.08, 8, goldMat, 0, 0.92, 0, false);

    const mechaStatue = buildCompositeMechaModel(
      rt,
      1.65,
      '#e2e8f0',
      '#1e3a5f',
      '#38bdf8',
      '#f5c542',
      castShadow
    );
    mechaStatue.position.set(0, 0.94, 0);
    hub.add(mechaStatue);

    // Rotating holographic data ring around the statue
    const holoRing = new THREE.Mesh(
      rt.trackGeo(new THREE.TorusGeometry(2.65, 0.045, 10, 48)),
      rt.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#38bdf8',
          emissive: '#38bdf8',
          emissiveIntensity: 0.85,
          roughness: 0.2,
        })
      )
    );
    holoRing.rotation.x = Math.PI / 2 - 0.16;
    holoRing.position.y = 3.2;
    hub.add(holoRing);
    animatedProps.push({ kind: 'spin', mesh: holoRing, speed: 0.45, angle: 0 });
  } else if (style === 'black-market-tech-alley') {
    // Salvaged Mecha Frame hanging from an industrial yellow gantry crane
    const craneMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.45, metalness: 0.65 })
    );
    const steelMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#1f242e', roughness: 0.6, metalness: 0.72 })
    );
    box(hub, rt, 5.2, 0.22, 3.8, steelMat, 0, 0.11, 0, castShadow);
    for (const sx of [-2.3, 2.3]) {
      box(hub, rt, 0.26, 5.4, 0.26, craneMat, sx, 2.7, -1.4, castShadow);
      box(hub, rt, 0.26, 5.4, 0.26, craneMat, sx, 2.7, 1.4, castShadow);
      box(hub, rt, 0.24, 0.24, 3.1, craneMat, sx, 5.3, 0, castShadow);
    }
    box(hub, rt, 5.0, 0.34, 0.34, craneMat, 0, 5.3, 0, castShadow);
    // Hanging salvaged mecha chassis
    const scrapMecha = buildCompositeMechaModel(
      rt,
      1.25,
      '#475569',
      '#292524',
      '#f97316',
      '#eab308',
      castShadow
    );
    scrapMecha.position.set(0, 0.42, 0);
    hub.add(scrapMecha);
    // Hazard crates flanking the gantry
    box(hub, rt, 0.9, 0.75, 0.8, steelMat, -1.6, 0.6, 1.1, castShadow);
    box(hub, rt, 0.85, 0.65, 0.85, craneMat, 1.6, 0.55, -1.0, castShadow);
  } else if (style === 'boutique-gallery-avenue') {
    // Crystal Perfume Diffuser Fountain with rotating golden filigree rings
    const marbleMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#e7e2ec', roughness: 0.28, metalness: 0.12 })
    );
    const waterMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f9a8d4',
        emissive: '#f472b6',
        emissiveIntensity: 0.35,
        roughness: 0.12,
        metalness: 0.3,
        transparent: true,
        opacity: 0.82,
      })
    );
    const crystalMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fdf2f8',
        emissive: '#e879f9',
        emissiveIntensity: 0.55,
        roughness: 0.12,
        metalness: 0.2,
      })
    );
    cyl(hub, rt, 2.9, 3.1, 0.42, 24, marbleMat, 0, 0.21, 0, castShadow);
    cyl(hub, rt, 2.6, 2.6, 0.08, 24, waterMat, 0, 0.44, 0, false);
    cyl(hub, rt, 0.95, 1.25, 1.1, 16, marbleMat, 0, 0.95, 0, castShadow);
    const crystal = new THREE.Mesh(rt.trackGeo(new THREE.OctahedronGeometry(0.92, 0)), crystalMat);
    crystal.scale.set(0.85, 1.55, 0.85);
    crystal.position.set(0, 2.65, 0);
    crystal.castShadow = castShadow;
    hub.add(crystal);
    animatedProps.push({ kind: 'spin', mesh: crystal, speed: 0.35, angle: 0 });

    const goldRing = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(1.55, 0.05, 10, 36)), goldMat);
    goldRing.rotation.x = Math.PI / 2 - 0.35;
    goldRing.position.set(0, 2.65, 0);
    hub.add(goldRing);
    animatedProps.push({ kind: 'spin', mesh: goldRing, speed: -0.5, angle: 1 });
  } else {
    // Starlight Glass Observatory Chandelier Pavilion
    const darkGoldMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.3, metalness: 0.84 })
    );
    const starGlassMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#c4b5fd',
        emissive: '#818cf8',
        emissiveIntensity: 0.72,
        roughness: 0.15,
      })
    );
    cyl(hub, rt, 2.8, 3.0, 0.32, 20, stoneMat, 0, 0.16, 0, castShadow);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      cyl(hub, rt, 0.08, 0.09, 4.1, 10, darkGoldMat, Math.cos(a) * 2.3, 2.2, Math.sin(a) * 2.3, castShadow);
    }
    const dome = new THREE.Mesh(
      rt.trackGeo(new THREE.SphereGeometry(2.45, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.46)),
      rt.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#312e81',
          roughness: 0.18,
          metalness: 0.4,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
        })
      )
    );
    dome.position.y = 4.1;
    hub.add(dome);
    const orb = new THREE.Mesh(rt.trackGeo(new THREE.IcosahedronGeometry(0.68, 1)), starGlassMat);
    orb.position.set(0, 3.1, 0);
    hub.add(orb);
    animatedProps.push({ kind: 'spin', mesh: orb, speed: 0.4, angle: 0 });
    const astroRing = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(1.35, 0.04, 8, 32)), darkGoldMat);
    astroRing.rotation.x = 1.1;
    astroRing.position.set(0, 3.1, 0);
    hub.add(astroRing);
    animatedProps.push({ kind: 'spin', mesh: astroRing, speed: -0.6, angle: 0.5 });
  }

  parent.add(hub);
}

// =============================================================================
// LAYER 5 COMPOSITE BUILDING ARCHITECTURES (ALL 10 ARCHETYPES)
// =============================================================================

function buildTechDistrictBuilding(
  parent: THREE.Object3D,
  rt: ResourceTracker,
  venue: TechVenueDef,
  style: TechDistrictStyle,
  contactShadowTex: THREE.CanvasTexture,
  maxAnisotropy: number,
  clickables: THREE.Object3D[],
  highlightBoxes: Map<string, THREE.LineSegments>,
  anchors: ProjectedAnchor[],
  animatedProps: AnimatedProp[],
  castShadow: boolean
): void {
  const bGroup = new THREE.Group();
  bGroup.position.set(venue.pos.x, 0, venue.pos.z);
  const rotY = venue.facing === 'north' ? Math.PI : venue.facing === 'west' ? -Math.PI / 2 : 0;
  bGroup.rotation.y = rotY;

  const { w, d, h } = venue.size;
  const ud = { kind: 'venue', venueId: venue.id };
  const isDark = style === 'black-market-tech-alley';

  // Grounded radial contact shadow beneath building footprint
  const cShadow = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(w + 2.4, d + 2.4)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    )
  );
  cShadow.rotation.x = -Math.PI / 2;
  cShadow.position.y = 0.014;
  bGroup.add(cShadow);

  const facadePbr = createTechFacadeTextureSet(venue.archetype, venue.accent, maxAnisotropy);
  rt.trackTex(facadePbr.map);
  rt.trackTex(facadePbr.bumpMap);

  const wallMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: facadePbr.map,
      bumpMap: facadePbr.bumpMap,
      bumpScale: 0.055,
      roughness: 0.55,
      metalness: 0.25,
    })
  );
  const trimMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: venue.archetype === 'luxury-atelier' || venue.archetype === 'collectors-vault' ? '#d4af37' : '#334155',
      roughness: 0.34,
      metalness: 0.72,
    })
  );
  const accentMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: venue.accent,
      emissive: venue.accent,
      emissiveIntensity: 0.72,
      roughness: 0.25,
    })
  );
  const glassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: venue.accent,
      emissiveIntensity: 0.26,
      roughness: 0.14,
      metalness: 0.35,
      transparent: true,
      opacity: 0.72,
    })
  );

  // 1) Architectural Stone Foundation Plinth + Main Volume
  box(bGroup, rt, w + 0.36, 0.32, d + 0.36, trimMat, 0, 0.16, 0, castShadow, clickables, ud);
  box(bGroup, rt, w, h, d, wallMat, 0, 0.32 + h * 0.5, 0, castShadow, clickables, ud);

  // Corner pilasters & horizontal cornice bands
  for (const sx of [-w * 0.5 + 0.18, w * 0.5 - 0.18]) {
    box(bGroup, rt, 0.34, h + 0.1, 0.34, trimMat, sx, 0.32 + h * 0.5, d * 0.5 - 0.06, castShadow);
  }
  box(bGroup, rt, w + 0.3, 0.26, d + 0.3, trimMat, 0, 0.32 + h + 0.13, 0, castShadow);
  // Subtle crisp accent strip along roofline
  box(bGroup, rt, w + 0.16, 0.1, 0.12, accentMat, 0, 0.32 + h + 0.06, d * 0.5 + 0.12, false);

  // 2) Ground-Floor Recessed Glass Storefront + Mullions + Double Entrance Doors
  const frontZ = d * 0.5 + 0.04;
  box(bGroup, rt, w * 0.84, 2.5, 0.16, glassMat, 0, 1.58, frontZ, false, clickables, ud);
  // Vertical window mullions & door frame
  for (const mx of [-w * 0.42, -1.1, 1.1, w * 0.42]) {
    box(bGroup, rt, 0.12, 2.6, 0.22, trimMat, mx, 1.62, frontZ + 0.03, false);
  }
  // Entrance canopy awning
  box(bGroup, rt, w * 0.86, 0.16, 1.18, trimMat, 0, 3.04, d * 0.5 + 0.54, castShadow, clickables, ud);
  box(bGroup, rt, w * 0.86, 0.06, 0.08, accentMat, 0, 2.98, d * 0.5 + 1.12, false);

  // Second-floor architectural window band
  if (h >= 6.4) {
    box(bGroup, rt, w * 0.78, 1.65, 0.12, glassMat, 0, 4.95, frontZ, false, clickables, ud);
    for (let i = -2; i <= 2; i++) {
      box(bGroup, rt, 0.1, 1.72, 0.18, trimMat, i * (w * 0.18), 4.95, frontZ + 0.03, false);
    }
  }

  // 3) Crisp Vietnamese Front Signboard (low emissive so text stays 100% legible!)
  const signTex = rt.trackTex(
    createTechSignTexture(venue.shortName, venue.categoryLabel, venue.accent, isDark, maxAnisotropy)
  );
  const signMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.42,
      roughness: 0.32,
      metalness: 0.12,
    })
  );
  box(bGroup, rt, w * 0.74, 1.12, 0.22, trimMat, 0, 3.74, d * 0.5 + 0.16, false, clickables, ud);
  const signFace = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(w * 0.7, 0.98)), signMat);
  signFace.position.set(0, 3.74, d * 0.5 + 0.285);
  signFace.userData = ud;
  clickables.push(signFace);
  bGroup.add(signFace);

  // 4) Projecting Vertical Blade Sign ("Biển vẫy")
  const bladeTex = rt.trackTex(
    createVerticalBladeSignTexture(venue.icon, venue.shortName, venue.accent, maxAnisotropy)
  );
  const bladeMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: bladeTex,
      emissiveMap: bladeTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.44,
      roughness: 0.35,
    })
  );
  box(bGroup, rt, 0.12, 0.12, 0.72, trimMat, w * 0.5 - 0.15, 4.9, d * 0.5 + 0.36, false);
  box(bGroup, rt, 0.12, 2.2, 0.72, bladeMat, w * 0.5 - 0.15, 4.5, d * 0.5 + 0.78, false, clickables, ud);

  // 5) Sidewalk A-frame Display Stand flanking the door
  const standGroup = new THREE.Group();
  standGroup.position.set(-w * 0.36, 0, d * 0.5 + 1.05);
  standGroup.rotation.y = 0.25;
  box(standGroup, rt, 0.62, 1.02, 0.08, trimMat, 0, 0.52, 0, castShadow);
  box(standGroup, rt, 0.52, 0.84, 0.1, accentMat, 0, 0.54, 0.02, false);
  bGroup.add(standGroup);

  // 6) UNIQUE ROOFTOP HERO SCULPTURE PER ARCHETYPE (instant silhouette recognition!)
  const roofY = 0.32 + h + 0.26;
  const heroMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: venue.secondaryAccent, roughness: 0.3, metalness: 0.76 })
  );

  switch (venue.archetype) {
    case 'optical-flagship': {
      // Giant rotating holographic Quang Não bracelet & floating dial on roof
      cyl(bGroup, rt, 1.4, 1.6, 0.36, 16, trimMat, 0, roofY + 0.18, 0, castShadow);
      const qnGroup = new THREE.Group();
      qnGroup.position.set(0, roofY + 1.55, 0);
      const band = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(1.18, 0.16, 12, 32)), heroMat);
      band.rotation.x = Math.PI / 2 - 0.38;
      qnGroup.add(band);
      const holoDial = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(0.84, 0.06, 8, 28)), accentMat);
      holoDial.rotation.x = Math.PI / 2 - 0.38;
      qnGroup.add(holoDial);
      bGroup.add(qnGroup);
      animatedProps.push({ kind: 'spin', mesh: qnGroup, speed: 0.55, angle: 0.4 });
      break;
    }
    case 'mecha-museum': {
      // Monumental armored Mecha Bust + Horned V-Fin Crest crowning the museum
      box(bGroup, rt, 3.2, 0.45, 2.2, trimMat, 0, roofY + 0.22, 0.2, castShadow);
      box(bGroup, rt, 2.4, 1.25, 1.4, wallMat, 0, roofY + 1.05, 0.2, castShadow);
      box(bGroup, rt, 1.1, 1.05, 1.15, heroMat, 0, roofY + 2.15, 0.3, castShadow);
      box(bGroup, rt, 0.92, 0.24, 0.18, accentMat, 0, roofY + 2.18, 0.88, false);
      for (const side of [-1, 1]) {
        const horn = box(bGroup, rt, 1.25, 0.18, 0.14, heroMat, side * 0.62, roofY + 2.95, 0.72, false);
        horn.rotation.z = side * 0.45;
      }
      break;
    }
    case 'hobby-workshop': {
      // Sawtooth skylight roof + articulated gantry frame & glowing craft cube
      for (let i = -1; i <= 1; i++) {
        const sky = box(bGroup, rt, 2.2, 0.9, d * 0.72, glassMat, i * 2.4, roofY + 0.42, 0, false);
        sky.rotation.z = 0.22;
      }
      box(bGroup, rt, 0.22, 2.1, 0.22, heroMat, -1.5, roofY + 1.05, 0.8, castShadow);
      box(bGroup, rt, 0.22, 2.1, 0.22, heroMat, 1.5, roofY + 1.05, 0.8, castShadow);
      box(bGroup, rt, 3.4, 0.24, 0.28, heroMat, 0, roofY + 2.05, 0.8, castShadow);
      break;
    }
    case 'vr-arena-dome': {
      // Ribbed Geodesic VR Dome + spinning telemetry ring
      const dome = new THREE.Mesh(
        rt.trackGeo(new THREE.SphereGeometry(2.65, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        glassMat
      );
      dome.position.set(0, roofY, 0);
      bGroup.add(dome);
      const wireDome = new THREE.LineSegments(
        rt.trackGeo(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(2.72, 1))),
        rt.trackMat(new THREE.LineBasicMaterial({ color: venue.accent, transparent: true, opacity: 0.6 }))
      );
      wireDome.position.set(0, roofY + 0.1, 0);
      wireDome.scale.set(1, 0.55, 1);
      bGroup.add(wireDome);
      animatedProps.push({ kind: 'spin', mesh: wireDome, speed: 0.32, angle: 0 });
      break;
    }
    case 'chip-foundry': {
      // Silicon Processor Core Cube + Copper Heatsink Fin Array
      const copperMat = rt.trackMat(
        new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.28, metalness: 0.86 })
      );
      box(bGroup, rt, 2.4, 1.2, 2.4, trimMat, 0, roofY + 0.6, 0, castShadow);
      box(bGroup, rt, 1.5, 0.22, 1.5, accentMat, 0, roofY + 1.24, 0, false);
      for (let i = -3; i <= 3; i++) {
        box(bGroup, rt, 0.14, 1.15, 2.8, copperMat, i * 0.48, roofY + 0.58, -1.3, castShadow);
      }
      break;
    }
    case 'parts-depot': {
      // Yellow I-beam Rooftop Crane Overhang + Industrial Exhaust Stacks
      const yellowMat = rt.trackMat(
        new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.42, metalness: 0.68 })
      );
      box(bGroup, rt, 0.34, 0.38, d + 2.1, yellowMat, 0, roofY + 0.95, 0.85, castShadow);
      box(bGroup, rt, 0.24, 1.0, 0.24, yellowMat, 0, roofY + 0.5, -1.6, castShadow);
      box(bGroup, rt, 0.24, 1.0, 0.24, yellowMat, 0, roofY + 0.5, 1.6, castShadow);
      cyl(bGroup, rt, 0.35, 0.35, 1.7, 10, trimMat, -2.4, roofY + 0.85, -1.2, castShadow);
      cyl(bGroup, rt, 0.35, 0.35, 1.4, 10, trimMat, -1.4, roofY + 0.7, -1.2, castShadow);
      break;
    }
    case 'tech-book-lounge': {
      // Sloped Mansard Glass Loft + Warm Lantern Roofline
      const mansard = new THREE.Mesh(
        rt.trackGeo(new THREE.CylinderGeometry(w * 0.38, w * 0.52, 1.65, 4)),
        trimMat
      );
      mansard.rotation.y = Math.PI / 4;
      mansard.scale.set(1.12, 1, d / w);
      mansard.position.set(0, roofY + 0.82, 0);
      mansard.castShadow = castShadow;
      bGroup.add(mansard);
      box(bGroup, rt, 2.2, 0.95, 0.6, glassMat, 0, roofY + 0.75, d * 0.36, false);
      break;
    }
    case 'collectors-vault': {
      // Classical Gilded Cupola Pavilion housing a spinning Golden Crown Crystal
      cyl(bGroup, rt, 2.0, 2.2, 0.4, 12, trimMat, 0, roofY + 0.2, 0, castShadow);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        cyl(bGroup, rt, 0.12, 0.14, 1.7, 8, heroMat, Math.cos(a) * 1.65, roofY + 1.2, Math.sin(a) * 1.65, castShadow);
      }
      const cupola = new THREE.Mesh(
        rt.trackGeo(new THREE.SphereGeometry(1.8, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48)),
        heroMat
      );
      cupola.position.set(0, roofY + 2.0, 0);
      bGroup.add(cupola);
      const trophy = new THREE.Mesh(rt.trackGeo(new THREE.OctahedronGeometry(0.56, 0)), accentMat);
      trophy.position.set(0, roofY + 1.25, 0);
      bGroup.add(trophy);
      animatedProps.push({ kind: 'spin', mesh: trophy, speed: 0.75, angle: 0.2 });
      break;
    }
    case 'luxury-atelier': {
      // Sculpted Faceted Crystal Perfume Dome + Golden Finial
      cyl(bGroup, rt, 1.8, 2.1, 0.36, 16, heroMat, 0, roofY + 0.18, 0, castShadow);
      const flacon = new THREE.Mesh(rt.trackGeo(new THREE.OctahedronGeometry(1.15, 1)), glassMat);
      flacon.scale.set(1, 1.35, 1);
      flacon.position.set(0, roofY + 1.45, 0);
      bGroup.add(flacon);
      animatedProps.push({ kind: 'spin', mesh: flacon, speed: 0.42, angle: 0 });
      break;
    }
    case 'skybar-lounge': {
      // Upper Glass Sky-Conservatory Pergola with warm string beams
      box(bGroup, rt, w * 0.84, 1.9, d * 0.78, glassMat, 0, roofY + 0.95, 0, false);
      for (let i = -3; i <= 3; i++) {
        box(bGroup, rt, 0.14, 0.14, d * 0.82, heroMat, i * (w * 0.12), roofY + 1.96, 0, false);
      }
      box(bGroup, rt, w * 0.88, 0.12, 0.14, accentMat, 0, roofY + 1.96, d * 0.4, false);
      break;
    }
  }

  // Selection wireframe highlight box
  const hlGeo = rt.trackGeo(new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.65, h + 1.6, d + 0.65)));
  const hlMat = rt.trackMat(new THREE.LineBasicMaterial({ color: venue.accent }));
  const hlBox = new THREE.LineSegments(hlGeo, hlMat);
  hlBox.position.set(0, (h + 1.6) * 0.5, 0);
  hlBox.visible = false;
  bGroup.add(hlBox);
  highlightBoxes.set(venue.id, hlBox);

  parent.add(bGroup);

  anchors.push({
    id: `bld:${venue.id}`,
    kind: 'building',
    buildingId: venue.id,
    worldPos: new THREE.Vector3(venue.pos.x, h + 2.8, venue.pos.z),
  });
}

// =============================================================================
// EXPORT 1: LAYER 5 MULTI-BUILDING DISTRICT EXTERIOR BUILDER
// =============================================================================

export function buildTechDistrictExterior3D(
  spec: TechDistrictSpec,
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

  const len = spec.streetLength;
  const wid = spec.streetWidth;
  const isDark = spec.style === 'black-market-tech-alley';

  // 1) Atmospheric Sky Dome + Open Horizon Apron
  const skyDome = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(145, 24, 16)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        map: rt.trackTex(createSkyDomeTexture(spec.style)),
        side: THREE.BackSide,
        depthWrite: false,
      })
    )
  );
  root.add(skyDome);

  const apron = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(260, 260)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: isDark ? '#070b14' : '#0d1526',
        roughness: 0.92,
        metalness: 0.1,
      })
    )
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.14;
  root.add(apron);

  // Distant Imperial Skyline Towers via InstancedMesh (1 draw call!)
  const towerCount = 28;
  const towerGeo = rt.trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const towerMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: isDark ? '#12182b' : '#18243e',
      roughness: 0.72,
      metalness: 0.35,
    })
  );
  const towers = new THREE.InstancedMesh(towerGeo, towerMat, towerCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < towerCount; i++) {
    const a = (i / towerCount) * Math.PI * 2;
    const rad = 46 + (i % 4) * 11;
    const tw = 4.5 + (i % 3) * 2.4;
    const th = 16 + ((i * 7) % 24);
    dummy.position.set(Math.cos(a) * rad, th * 0.5 - 0.14, Math.sin(a) * rad);
    dummy.scale.set(tw, th, tw);
    dummy.rotation.y = (i % 5) * 0.3;
    dummy.updateMatrix();
    towers.setMatrixAt(i, dummy.matrix);
  }
  towers.instanceMatrix.needsUpdate = true;
  root.add(towers);

  // 2) Main District Plaza Paving (PBR map + bumpMap + roughnessMap)
  const pavingPbr = createTechPlazaPavingTextures(spec.style, maxAnisotropy);
  rt.trackTex(pavingPbr.map);
  rt.trackTex(pavingPbr.bumpMap);
  if (pavingPbr.roughnessMap) rt.trackTex(pavingPbr.roughnessMap);

  const floorMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(len + 6, wid + 6)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        map: pavingPbr.map,
        bumpMap: pavingPbr.bumpMap,
        bumpScale: 0.04,
        roughnessMap: pavingPbr.roughnessMap,
        roughness: isDark ? 0.55 : 0.72,
        metalness: isDark ? 0.25 : 0.16,
      })
    )
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Raised North & South Sidewalk Curbs + Center Promenade Accent Strips
  const curbMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: spec.style === 'boutique-gallery-avenue' ? '#4b4056' : '#253147',
      roughness: 0.55,
      metalness: 0.28,
    })
  );
  const stripColor =
    spec.style === 'black-market-tech-alley'
      ? '#f97316'
      : spec.style === 'boutique-gallery-avenue'
        ? '#f472b6'
        : spec.style === 'starlight-sky-terrace'
          ? '#a855f7'
          : '#38bdf8';
  const stripMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: stripColor,
      emissive: stripColor,
      emissiveIntensity: 0.62,
      roughness: 0.25,
    })
  );

  for (const sz of [-1, 1]) {
    box(root, rt, len + 2, 0.12, 9.6, curbMat, 0, 0.06, sz * (wid * 0.5 - 4.6), false);
    box(root, rt, len, 0.04, 0.16, stripMat, 0, 0.03, sz * 5.2, false);
  }

  // 3) Ceremonial West Entry Archway Gate (with readable Vietnamese district banner!)
  const gateX = -len * 0.5 - 0.6;
  const gateMetalMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#27324a', roughness: 0.35, metalness: 0.78 })
  );
  for (const gz of [-5.2, 5.2]) {
    box(root, rt, 0.75, 7.6, 0.75, gateMetalMat, gateX, 3.8, gz, castShadow);
    box(root, rt, 0.85, 0.14, 0.85, stripMat, gateX, 7.2, gz, false);
  }
  box(root, rt, 0.82, 1.55, 11.4, gateMetalMat, gateX, 7.35, 0, castShadow);
  const gateTex = rt.trackTex(
    createTechSignTexture(spec.gateTitle, spec.gateSubtitle, stripColor, isDark, maxAnisotropy)
  );
  const gateSignMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: gateTex,
      emissiveMap: gateTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.44,
      roughness: 0.35,
    })
  );
  for (const dir of [-1, 1]) {
    const face = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(9.6, 1.32)), gateSignMat);
    face.position.set(gateX + dir * 0.43, 7.35, 0);
    face.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
    root.add(face);
  }

  // 4) Central Plaza Hero Monument (S-Class Mecha Statue / Salvaged Crane / Crystal Fountain / Observatory)
  buildPlazaCenterpiece(root, rt, spec.style, animatedProps, castShadow);

  // 5) Architectural Street Lamps, Benches & Holo-Directory Kiosks along the Promenade
  const poleMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35, metalness: 0.78 })
  );
  const lampBulbMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fffbeb',
      emissive: spec.style === 'boutique-gallery-avenue' ? '#fde68a' : '#bae6fd',
      emissiveIntensity: 0.95,
      roughness: 0.18,
    })
  );
  const lampXs = len >= 46 ? [-17, -7, 7, 17] : [-13, -5, 5, 13];
  for (const lx of lampXs) {
    for (const sz of [-5.1, 5.1]) {
      cyl(root, rt, 0.08, 0.11, 4.4, 8, poleMat, lx, 2.2, sz, castShadow);
      box(root, rt, 0.1, 0.1, 0.95, poleMat, lx, 4.35, sz - Math.sign(sz) * 0.42, false);
      box(root, rt, 0.24, 0.12, 0.42, lampBulbMat, lx, 4.26, sz - Math.sign(sz) * 0.78, false);
    }
  }
  // Plaza benches & info kiosks flanking the centerpiece
  for (const bx of [-8.8, 8.8]) {
    for (const bz of [-3.6, 3.6]) {
      box(root, rt, 2.1, 0.46, 0.66, curbMat, bx, 0.23, bz, castShadow);
      box(root, rt, 2.1, 0.08, 0.1, stripMat, bx, 0.48, bz, false);
    }
  }
  // Subtle non-shadowed local atmosphere pool lights (max 3 for crisp perf)
  const localColor =
    spec.style === 'black-market-tech-alley'
      ? '#fb923c'
      : spec.style === 'boutique-gallery-avenue'
        ? '#f9a8d4'
        : spec.style === 'starlight-sky-terrace'
          ? '#a5b4fc'
          : '#7dd3fc';
  for (const px of [-12, 0, 12]) {
    const pt = new THREE.PointLight(localColor, 2.1, 18, 1.8);
    pt.position.set(px, 4.6, 0);
    root.add(pt);
  }

  // 6) Overhead Delivery / Patrol Drones orbiting cleanly above the plaza
  const droneMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.3, metalness: 0.7 })
  );
  for (let i = 0; i < 3; i++) {
    const drone = new THREE.Group();
    box(drone, rt, 1.2, 0.32, 0.64, droneMat, 0, 0, 0, false);
    box(drone, rt, 0.18, 0.12, 0.72, stripMat, 0.56, 0, 0, false);
    root.add(drone);
    animatedProps.push({
      kind: 'orbitCar',
      mesh: drone,
      radius: 20 + i * 4.5,
      height: 11.5 + i * 2.1,
      speed: (i % 2 === 0 ? 1 : -1) * (0.28 + i * 0.06),
      angle: i * 2.1,
    });
  }

  // 7) Build all 6–8 Clickable Composite Buildings
  for (const venue of spec.venues) {
    buildTechDistrictBuilding(
      root,
      rt,
      venue,
      spec.style,
      contactShadowTex,
      maxAnisotropy,
      clickableMeshes,
      buildingHighlightBoxes,
      projectedAnchors,
      animatedProps,
      castShadow
    );
  }

  // 8) Build 1:1m Walkable Characters on the Promenade
  for (const tok of charTokens) {
    characterRigs.push(
      buildCharacterRig(root, rt, tok, contactShadowTex, clickableMeshes, projectedAnchors, castShadow)
    );
  }

  const { moveReticle, moveLine } = buildMoveIndicators(root, rt);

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
    sceneTheme: isDark ? 'cyber-undercity' : 'imperial-metro',
    boundsHalfW: len * 0.5 - 2.2,
    boundsHalfD: 4.5,
    defaultCamPos: [len * 0.52, 18.5, wid * 0.74],
    defaultCamTarget: [0, 1.6, 0],
    topDownCamPos: [0, 42, 0.1],
    streetCamPos: [-len * 0.42, 3.2, 1.5],
    streetCamTarget: [8, 2.2, 0],
    minDistance: 6.5,
    maxDistance: 58,
    dispose: () => rt.disposeAll(),
  };
}

// =============================================================================
// EXPORT 2: LAYER 6 BESPOKE 1:1m BUILDING INTERIOR BUILDER (ALL 10 ARCHETYPES)
// =============================================================================

export function buildTechVenueInterior3D(
  spec: TechDistrictSpec,
  venue: TechVenueDef,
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

  const w = venue.interiorSize.w;
  const d = venue.interiorSize.d;
  const wallH = 4.6;
  const isDark = spec.style === 'black-market-tech-alley';

  // 1) Procedural PBR Interior Floor
  const floorPbr = createTechInteriorFloorTextures(venue.archetype, venue.accent, maxAnisotropy);
  rt.trackTex(floorPbr.map);
  rt.trackTex(floorPbr.bumpMap);
  if (floorPbr.roughnessMap) rt.trackTex(floorPbr.roughnessMap);

  const floorMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(w, d)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        map: floorPbr.map,
        bumpMap: floorPbr.bumpMap,
        bumpScale: 0.032,
        roughnessMap: floorPbr.roughnessMap,
        roughness: 0.56,
        metalness: 0.18,
      })
    )
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Exterior dark base slab framing the cutaway room
  box(
    root,
    rt,
    w + 0.6,
    0.34,
    d + 0.6,
    rt.trackMat(new THREE.MeshStandardMaterial({ color: '#0b101d', roughness: 0.85, metalness: 0.15 })),
    0,
    -0.18,
    0,
    false
  );

  // 2) Cutaway Back Wall & Left Wall with Baseboards, Crown Molding, Side Street Window & Framed Signboard
  const wallPbr = createTechFacadeTextureSet(venue.archetype, venue.accent, maxAnisotropy);
  rt.trackTex(wallPbr.map);
  rt.trackTex(wallPbr.bumpMap);

  const wallMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: wallPbr.map,
      bumpMap: wallPbr.bumpMap,
      bumpScale: 0.035,
      roughness: 0.62,
      metalness: 0.16,
    })
  );
  const trimMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: venue.archetype === 'luxury-atelier' || venue.archetype === 'collectors-vault' ? '#d4af37' : '#334155',
      roughness: 0.34,
      metalness: 0.72,
    })
  );
  const accentMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: venue.accent,
      emissive: venue.accent,
      emissiveIntensity: 0.75,
      roughness: 0.24,
    })
  );
  const glassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: '#38bdf8',
      emissiveIntensity: 0.18,
      roughness: 0.12,
      metalness: 0.35,
      transparent: true,
      opacity: 0.42,
    })
  );
  const metalMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.36, metalness: 0.78 })
  );
  const woodMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#6b4730', roughness: 0.58, metalness: 0.08 })
  );
  const marbleMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.24, metalness: 0.14 })
  );

  // Back wall (-Z) & Left wall (-X)
  box(root, rt, w + 0.32, wallH, 0.26, wallMat, 0, wallH * 0.5, -d * 0.5 - 0.13, false);
  box(root, rt, 0.26, wallH, d + 0.32, wallMat, -w * 0.5 - 0.13, wallH * 0.5, 0, false);

  // Baseboards & crown moldings
  box(root, rt, w + 0.3, 0.16, 0.08, trimMat, 0, 0.08, -d * 0.5 + 0.02, false);
  box(root, rt, w + 0.3, 0.14, 0.12, trimMat, 0, wallH - 0.07, -d * 0.5 + 0.04, false);
  box(root, rt, 0.08, 0.16, d + 0.3, trimMat, -w * 0.5 + 0.02, 0.08, 0, false);
  box(root, rt, 0.12, 0.14, d + 0.3, trimMat, -w * 0.5 + 0.04, wallH - 0.07, 0, false);

  // Recessed illuminated street window on left wall
  box(root, rt, 0.08, 2.2, 4.4, glassMat, -w * 0.5 + 0.03, 2.25, 0.8, false);
  box(root, rt, 0.12, 0.12, 4.5, trimMat, -w * 0.5 + 0.05, 1.15, 0.8, false);
  box(root, rt, 0.12, 0.12, 4.5, trimMat, -w * 0.5 + 0.05, 3.35, 0.8, false);

  // Back-wall framed venue signboard
  const backSignTex = rt.trackTex(
    createTechSignTexture(venue.shortName, venue.tagline, venue.accent, isDark, maxAnisotropy)
  );
  const backSignMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: backSignTex,
      emissiveMap: backSignTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.42,
      roughness: 0.32,
    })
  );
  box(root, rt, 4.8, 1.24, 0.12, trimMat, 0, 3.68, -d * 0.5 + 0.06, false);
  const backSignFace = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(4.56, 1.06)), backSignMat);
  backSignFace.position.set(0, 3.68, -d * 0.5 + 0.13);
  root.add(backSignFace);

  // Hanging Architectural Pendant Lamps (3 fixtures)
  for (const px of [-w * 0.26, 0, w * 0.26]) {
    cyl(root, rt, 0.02, 0.02, 0.72, 6, metalMat, px, wallH - 0.36, -0.5, false);
    cyl(root, rt, 0.16, 0.32, 0.22, 12, trimMat, px, wallH - 0.78, -0.5, false);
    cyl(root, rt, 0.12, 0.12, 0.08, 10, accentMat, px, wallH - 0.9, -0.5, false);
  }

  // Local warm/cool interior accent point light
  const intPt = new THREE.PointLight(venue.accent, 2.2, 16, 1.6);
  intPt.position.set(0, 3.6, -0.5);
  root.add(intPt);

  // ===========================================================================
  // 3) BESPOKE 1:1m INTERIOR FURNISHINGS PER ARCHETYPE (10 DISTINCT INTERIORS!)
  // ===========================================================================
  switch (venue.archetype) {
    case 'optical-flagship': {
      // Center floating Quang Não Holo-Ring Pedestal
      cyl(root, rt, 1.15, 1.32, 0.86, 20, marbleMat, 0, 0.43, -0.4, castShadow);
      cyl(root, rt, 1.22, 1.22, 0.06, 20, accentMat, 0, 0.88, -0.4, false);
      const qnHero = new THREE.Group();
      qnHero.position.set(0, 1.85, -0.4);
      const ringA = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(0.68, 0.09, 12, 32)), trimMat);
      ringA.rotation.x = Math.PI / 2 - 0.35;
      qnHero.add(ringA);
      const ringB = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(0.46, 0.035, 8, 28)), accentMat);
      ringB.rotation.x = Math.PI / 2 - 0.35;
      qnHero.add(ringB);
      root.add(qnHero);
      animatedProps.push({ kind: 'spin', mesh: qnHero, speed: 0.65, angle: 0 });

      // Marble Try-On Bar & Display Vitrines on Left
      box(root, rt, 4.4, 0.95, 1.0, marbleMat, -3.6, 0.475, -3.2, castShadow);
      for (let i = -1; i <= 1; i++) {
        box(root, rt, 0.72, 0.36, 0.56, glassMat, -3.6 + i * 1.25, 1.13, -3.2, false);
        cyl(root, rt, 0.24, 0.24, 0.62, 12, metalMat, -3.6 + i * 1.25, 0.31, -2.1, castShadow);
      }

      // Neural Calibration Glass Booth on Right
      box(root, rt, 2.6, 0.16, 2.4, trimMat, 4.2, 0.08, -2.8, false);
      box(root, rt, 2.5, 2.7, 0.08, glassMat, 4.2, 1.5, -1.65, false);
      box(root, rt, 0.08, 2.7, 2.3, glassMat, 2.95, 1.5, -2.8, false);
      cyl(root, rt, 0.55, 0.62, 0.52, 14, metalMat, 4.2, 0.42, -2.8, castShadow);
      box(root, rt, 0.8, 1.05, 0.18, marbleMat, 4.2, 1.05, -3.25, castShadow);
      break;
    }

    case 'mecha-museum': {
      // HERO 3.2m S-Class Mecha Display Model on a Rotating Anti-Grav Turntable!
      cyl(root, rt, 1.95, 2.15, 0.42, 24, metalMat, 0, 0.21, -0.4, castShadow);
      cyl(root, rt, 2.02, 2.02, 0.06, 24, accentMat, 0, 0.44, -0.4, false);
      const displayMecha = buildCompositeMechaModel(
        rt,
        0.96,
        isDark ? '#64748b' : '#f1f5f9',
        '#1e3a5f',
        venue.accent,
        '#f5c542',
        castShadow
      );
      displayMecha.position.set(0, 0.45, -0.4);
      root.add(displayMecha);
      animatedProps.push({ kind: 'spin', mesh: displayMecha, speed: 0.28, angle: 0 });

      // 6 Lit Museum Glass Vitrines lining Left & Back-Right
      const vitrinePos: [number, number][] = [
        [-5.4, -3.6],
        [-5.4, -1.2],
        [-5.4, 1.2],
        [-2.8, -4.6],
        [2.8, -4.6],
        [5.4, -1.2],
      ];
      vitrinePos.forEach(([vx, vz], idx) => {
        box(root, rt, 1.15, 0.92, 1.15, trimMat, vx, 0.46, vz, castShadow);
        box(root, rt, 1.05, 1.45, 1.05, glassMat, vx, 1.65, vz, false);
        const mini = buildCompositeMechaModel(
          rt,
          0.34,
          idx % 2 === 0 ? '#e2e8f0' : '#94a3b8',
          '#1e293b',
          idx % 2 === 0 ? venue.accent : venue.secondaryAccent,
          '#f5c542',
          false
        );
        mini.position.set(vx, 0.94, vz);
        root.add(mini);
      });

      // Holographic Anatomy Wall Display on Right
      box(root, rt, 2.8, 1.85, 0.14, trimMat, 4.9, 1.7, -4.4, false);
      box(root, rt, 2.55, 1.62, 0.16, glassMat, 4.9, 1.7, -4.36, false);
      break;
    }

    case 'hobby-workshop': {
      // 4 Precision Hobby Assembly Workbenches with Cutting Mats & Tools
      const benchPos: [number, number][] = [
        [-3.2, -0.4],
        [-3.2, 2.0],
        [0.4, -0.4],
        [0.4, 2.0],
      ];
      const matGreen = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.65 }));
      for (const [bx, bz] of benchPos) {
        box(root, rt, 2.4, 0.08, 1.1, woodMat, bx, 0.82, bz, castShadow);
        for (const lx of [-1.05, 1.05]) {
          box(root, rt, 0.08, 0.8, 0.95, metalMat, bx + lx, 0.4, bz, castShadow);
        }
        box(root, rt, 1.6, 0.02, 0.75, matGreen, bx, 0.87, bz, false); // cutting mat
        box(root, rt, 0.35, 0.28, 0.28, accentMat, bx + 0.45, 1.01, bz - 0.1, false); // WIP mecha part
        cyl(root, rt, 0.22, 0.22, 0.56, 10, metalMat, bx, 0.28, bz + 0.82, castShadow); // stool
      }

      // Spray-Paint Booth & Multi-Color Paint Bottle Rack against Back Wall
      box(root, rt, 3.6, 2.4, 1.35, metalMat, 0.4, 1.2, -4.3, castShadow);
      box(root, rt, 3.1, 1.3, 0.08, glassMat, 0.4, 1.65, -3.62, false);
      const paintColors = ['#ef4444', '#38bdf8', '#f5c542', '#a855f7', '#22c55e', '#f97316'];
      paintColors.forEach((col, i) => {
        const pMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.3, metalness: 0.5 }));
        cyl(root, rt, 0.08, 0.08, 0.24, 8, pMat, -3.8 + i * 0.34, 1.32, -4.6, false);
        cyl(root, rt, 0.08, 0.08, 0.24, 8, pMat, -3.8 + i * 0.34, 1.72, -4.6, false);
      });

      // Student Prize Showcase Cabinet on Right
      box(root, rt, 1.3, 2.5, 3.4, trimMat, 5.2, 1.25, -1.2, castShadow);
      box(root, rt, 0.12, 2.1, 3.1, glassMat, 4.54, 1.35, -1.2, false);
      break;
    }

    case 'vr-arena-dome': {
      // Central Hexagonal Holographic Duel Pit + Hovering Mini Holo Mechas
      cyl(root, rt, 2.45, 2.65, 0.34, 6, trimMat, 0, 0.17, 0.2, castShadow);
      cyl(root, rt, 2.15, 2.15, 0.08, 6, glassMat, 0, 0.36, 0.2, false);
      const holoDuel = new THREE.Group();
      holoDuel.position.set(0, 0.5, 0.2);
      const m1 = buildCompositeMechaModel(rt, 0.42, '#22d3ee', '#0e7490', '#38bdf8', '#22d3ee', false);
      m1.position.set(-0.85, 0, 0);
      m1.rotation.y = Math.PI * 0.4;
      const m2 = buildCompositeMechaModel(rt, 0.42, '#f43f5e', '#881337', '#fb7185', '#f5c542', false);
      m2.position.set(0.85, 0, 0);
      m2.rotation.y = -Math.PI * 0.6;
      holoDuel.add(m1, m2);
      root.add(holoDuel);
      animatedProps.push({ kind: 'spin', mesh: holoDuel, speed: 0.42, angle: 0 });

      // 4 Hydraulic 360° VR Mecha Cockpit Pods angled toward the Duel Pit
      const podPositions: [number, number, number][] = [
        [-4.5, -2.5, 0.55],
        [4.5, -2.5, -0.55],
        [-4.5, 2.4, 2.45],
        [4.5, 2.4, -2.45],
      ];
      for (const [px, pz, ry] of podPositions) {
        const pod = new THREE.Group();
        pod.position.set(px, 0, pz);
        pod.rotation.y = ry;
        cyl(pod, rt, 0.95, 1.08, 0.28, 12, metalMat, 0, 0.14, 0, castShadow);
        cyl(pod, rt, 0.22, 0.28, 0.62, 10, accentMat, 0, 0.56, 0, false); // hydraulic piston
        box(pod, rt, 1.25, 1.25, 1.45, trimMat, 0, 1.38, 0, castShadow); // seat shell
        box(pod, rt, 1.05, 0.85, 0.14, glassMat, 0, 1.56, 0.72, false); // visor canopy
        root.add(pod);
      }

      // Live E-Sports Leaderboard Screen on Back Wall
      box(root, rt, 5.2, 1.8, 0.16, trimMat, 0, 2.05, -d * 0.5 + 0.15, false);
      box(root, rt, 4.9, 1.54, 0.18, glassMat, 0, 2.05, -d * 0.5 + 0.18, false);
      break;
    }

    case 'chip-foundry': {
      // 4 Liquid-Cooled Copper-Piped Server Racks on Back-Left
      const copperMat = rt.trackMat(
        new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.26, metalness: 0.88 })
      );
      for (let i = 0; i < 4; i++) {
        const rx = -5.1 + i * 1.35;
        box(root, rt, 1.0, 2.8, 1.0, metalMat, rx, 1.4, -3.9, castShadow);
        box(root, rt, 0.72, 2.3, 0.08, glassMat, rx, 1.4, -3.38, false);
        cyl(root, rt, 0.07, 0.07, 2.9, 8, copperMat, rx + 0.36, 1.45, -3.36, false);
      }

      // Central Cleanroom Laser Micro-Soldering Bench
      box(root, rt, 3.8, 0.92, 1.55, marbleMat, 0, 0.46, -1.2, castShadow);
      box(root, rt, 1.1, 0.06, 0.85, accentMat, 0, 0.95, -1.2, false); // glowing wafer pad
      cyl(root, rt, 0.06, 0.08, 0.95, 8, metalMat, -0.8, 1.38, -1.5, castShadow);
      box(root, rt, 0.95, 0.14, 0.16, metalMat, -0.35, 1.82, -1.4, false); // microscope arm
      cyl(root, rt, 0.12, 0.08, 0.36, 10, accentMat, 0, 1.62, -1.2, false); // laser optics

      // Quantum Battery Test Rig on Right
      box(root, rt, 1.6, 1.45, 2.8, metalMat, 4.6, 0.725, 1.0, castShadow);
      for (let i = -1; i <= 1; i++) {
        cyl(root, rt, 0.22, 0.22, 0.75, 12, accentMat, 4.6, 1.82, 1.0 + i * 0.78, false);
      }
      break;
    }

    case 'parts-depot': {
      // Heavy Steel Industrial Armor Racks on Left
      const yellowMat = rt.trackMat(
        new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.42, metalness: 0.65 })
      );
      for (let i = 0; i < 3; i++) {
        const rz = -3.4 + i * 2.5;
        box(root, rt, 1.45, 2.75, 2.0, metalMat, -5.2, 1.375, rz, castShadow);
        box(root, rt, 1.52, 0.12, 2.05, yellowMat, -5.2, 0.95, rz, false);
        box(root, rt, 1.52, 0.12, 2.05, yellowMat, -5.2, 1.95, rz, false);
        box(root, rt, 0.85, 0.55, 1.1, trimMat, -5.1, 1.32, rz, castShadow); // armor plates
      }

      // Hydraulic Servo Testing Bench
      box(root, rt, 3.2, 0.92, 1.35, metalMat, 1.8, 0.46, 0.8, castShadow);
      box(root, rt, 0.45, 0.95, 0.45, yellowMat, 1.8, 1.38, 0.8, castShadow);
      box(root, rt, 1.25, 0.26, 0.28, accentMat, 2.35, 1.75, 0.8, false);

      // Overhead Yellow Bridge Crane + Suspended Mecha Engine Block
      box(root, rt, w - 0.8, 0.34, 0.38, yellowMat, 0, wallH - 0.55, -3.5, castShadow);
      cyl(root, rt, 0.04, 0.04, 1.35, 6, metalMat, 0, wallH - 1.3, -3.5, false);
      const engine = new THREE.Group();
      engine.position.set(0, 2.3, -3.5);
      cyl(engine, rt, 0.68, 0.82, 1.25, 12, metalMat, 0, 0, 0, castShadow);
      cyl(engine, rt, 0.48, 0.48, 0.18, 12, accentMat, 0, -0.65, 0, false);
      root.add(engine);
      animatedProps.push({ kind: 'bob', mesh: engine, speed: 1, angle: 0, baseY: 2.3 });
      break;
    }

    case 'tech-book-lounge': {
      // Floor-to-ceiling Oak Blueprint Bookshelf Wall along Back-Left
      box(root, rt, 6.2, 3.4, 0.72, woodMat, -2.8, 1.7, -4.65, castShadow);
      const bookCols = ['#38bdf8', '#f59e0b', '#10b981', '#e11d48', '#a855f7', '#cbd5e1'];
      for (let row = 0; row < 4; row++) {
        for (let b = 0; b < 11; b++) {
          const bMat = rt.trackMat(
            new THREE.MeshStandardMaterial({ color: bookCols[(row * 3 + b) % bookCols.length], roughness: 0.65 })
          );
          box(root, rt, 0.38, 0.46, 0.45, bMat, -5.3 + b * 0.5, 0.55 + row * 0.78, -4.55, false);
        }
      }

      // 2 Angled Illuminated Hologram Drafting Tables
      for (const tx of [-1.2, 1.8]) {
        box(root, rt, 1.85, 0.86, 1.15, woodMat, tx, 0.43, 0.8, castShadow);
        const top = box(root, rt, 1.75, 0.08, 1.05, glassMat, tx, 0.94, 0.8, false);
        top.rotation.x = 0.24;
        cyl(root, rt, 0.24, 0.24, 0.58, 10, metalMat, tx, 0.29, 1.75, castShadow);
      }

      // Warm Espresso & Herbal Tea Bar on Back-Right
      box(root, rt, 3.6, 1.02, 1.25, woodMat, 4.4, 0.51, -3.2, castShadow);
      box(root, rt, 3.7, 0.08, 1.35, marbleMat, 4.4, 1.04, -3.2, false);
      box(root, rt, 0.92, 0.58, 0.56, metalMat, 4.8, 1.36, -3.3, castShadow); // espresso machine
      break;
    }

    case 'collectors-vault': {
      // Stepped Marble Dais + Bulletproof Glass Vault housing Rotating Golden Lion Mecha #001
      box(root, rt, 3.6, 0.32, 3.2, marbleMat, 0, 0.16, -2.6, castShadow);
      box(root, rt, 1.9, 0.95, 1.9, trimMat, 0, 0.78, -2.6, castShadow);
      box(root, rt, 1.75, 2.05, 1.75, glassMat, 0, 2.28, -2.6, false);
      const goldMecha = buildCompositeMechaModel(
        rt,
        0.55,
        '#f5c542',
        '#b45309',
        '#fef08a',
        '#fbbf24',
        castShadow
      );
      goldMecha.position.set(0, 1.26, -2.6);
      root.add(goldMecha);
      animatedProps.push({ kind: 'spin', mesh: goldMecha, speed: 0.48, angle: 0 });

      // Gold-Trimmed Auctioneer Podium
      box(root, rt, 1.15, 1.3, 0.85, trimMat, -3.2, 0.65, -3.5, castShadow);
      box(root, rt, 1.22, 0.1, 0.92, accentMat, -3.2, 1.32, -3.5, false);

      // 2 Rows of Crimson Velvet VIP Auction Chairs
      const velvetMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.72 }));
      for (let row = 0; row < 2; row++) {
        for (let col = -2; col <= 2; col++) {
          const cx = col * 1.45;
          const cz = 1.4 + row * 1.8;
          box(root, rt, 0.82, 0.5, 0.78, velvetMat, cx, 0.25, cz, castShadow);
          box(root, rt, 0.82, 0.76, 0.18, velvetMat, cx, 0.82, cz + 0.3, castShadow);
        }
      }
      break;
    }

    case 'luxury-atelier': {
      // Stepped 100-Bottle Illuminated Scent Organ / Silver Collar Vitrine on Back Wall
      box(root, rt, 5.4, 1.05, 1.1, marbleMat, 0, 0.525, -3.8, castShadow);
      const bottleCols = ['#f472b6', '#c084fc', '#fbbf24', '#38bdf8', '#fdf2f8'];
      for (let tier = 0; tier < 3; tier++) {
        box(root, rt, 4.8, 0.14, 0.34, trimMat, 0, 1.15 + tier * 0.44, -4.15 + tier * 0.22, false);
        for (let b = -5; b <= 5; b++) {
          const bMat = rt.trackMat(
            new THREE.MeshStandardMaterial({
              color: bottleCols[(Math.abs(b) + tier) % bottleCols.length],
              emissive: bottleCols[(Math.abs(b) + tier) % bottleCols.length],
              emissiveIntensity: 0.35,
              roughness: 0.18,
            })
          );
          cyl(root, rt, 0.08, 0.09, 0.28, 8, bMat, b * 0.42, 1.36 + tier * 0.44, -4.15 + tier * 0.22, false);
        }
      }

      // Curved Marble Fitting / Testing Island on Left
      box(root, rt, 3.2, 0.94, 1.35, marbleMat, -3.6, 0.47, 0.8, castShadow);
      for (let i = -1; i <= 1; i++) {
        cyl(root, rt, 0.24, 0.28, 0.44, 14, glassMat, -3.6 + i * 0.95, 1.16, 0.8, false);
      }

      // Draped Velvet VIP Privacy Pavilion on Right
      const curtainMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#4c1d95', roughness: 0.78 }));
      box(root, rt, 2.8, 0.14, 2.6, marbleMat, 4.0, 0.07, 1.2, false);
      box(root, rt, 0.16, 2.9, 2.5, curtainMat, 2.65, 1.5, 1.2, castShadow);
      box(root, rt, 2.6, 2.9, 0.16, curtainMat, 4.0, 1.5, -0.05, castShadow);
      cyl(root, rt, 0.48, 0.48, 0.48, 14, curtainMat, 4.0, 0.31, 1.2, castShadow);
      break;
    }

    case 'skybar-lounge': {
      // Backlit Onyx Cocktail Skybar Counter along Back Wall
      const onyxMat = rt.trackMat(
        new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.24, metalness: 0.38 })
      );
      box(root, rt, 6.2, 1.12, 1.25, onyxMat, 0, 0.56, -3.5, castShadow);
      box(root, rt, 6.3, 0.08, 1.34, accentMat, 0, 1.14, -3.5, false);
      for (let i = -2; i <= 2; i++) {
        cyl(root, rt, 0.24, 0.22, 0.74, 12, trimMat, i * 1.2, 0.37, -2.35, castShadow);
      }

      // Plush Velvet Lounge Booths & Glowing Starlight Tables on Left
      const sofaMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#312e81', roughness: 0.72 }));
      for (const sz of [-0.2, 2.5]) {
        box(root, rt, 2.6, 0.52, 0.86, sofaMat, -3.8, 0.26, sz - 0.85, castShadow);
        box(root, rt, 2.6, 0.84, 0.2, sofaMat, -3.8, 0.68, sz - 1.22, castShadow);
        cyl(root, rt, 0.72, 0.62, 0.56, 16, glassMat, -3.8, 0.28, sz + 0.15, false);
      }

      // Sleek Dark-Gloss Grand Piano on Right
      const pianoMat = rt.trackMat(
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.14, metalness: 0.45 })
      );
      box(root, rt, 1.85, 0.36, 2.25, pianoMat, 4.3, 0.88, 1.2, castShadow);
      box(root, rt, 1.65, 0.12, 0.36, marbleMat, 4.3, 0.78, 2.38, false); // keyboard
      for (const [lx, lz] of [
        [-0.75, -0.9],
        [0.75, -0.9],
        [-0.75, 0.9],
        [0.75, 0.9],
      ]) {
        cyl(root, rt, 0.06, 0.05, 0.74, 8, pianoMat, 4.3 + lx, 0.37, 1.2 + lz, castShadow);
      }
      break;
    }
  }

  // 4) Interactive 3D Hotspots
  for (const hs of venue.hotspots) {
    buildHotspotOrb(root, rt, hs, clickableMeshes, projectedAnchors);
  }

  // 5) 1:1m Walkable Characters inside the Venue
  for (const tok of charTokens) {
    characterRigs.push(
      buildCharacterRig(root, rt, tok, contactShadowTex, clickableMeshes, projectedAnchors, castShadow)
    );
  }

  const { moveReticle, moveLine } = buildMoveIndicators(root, rt);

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
    sceneTheme: isDark ? 'cyber-undercity' : 'imperial-metro',
    boundsHalfW: w * 0.5 - 1.1,
    boundsHalfD: d * 0.5 - 1.1,
    defaultCamPos: [w * 0.68, 9.4, d * 0.92],
    defaultCamTarget: [0, 1.15, -0.6],
    topDownCamPos: [0, 18.5, 0.1],
    streetCamPos: [2.8, 2.25, d * 0.42],
    streetCamTarget: [0, 1.35, -1.6],
    minDistance: 3.5,
    maxDistance: 28,
    dispose: () => rt.disposeAll(),
  };
}
