import * as THREE from 'three';
import type {
  InteriorSceneSpec,
  RealScaleCharacterToken,
  RoomHotspotDef,
} from '../utils/map3dRealScaleLogic';
import {
  CRYSTAL_OPERA_CONFIG,
  CRYSTAL_OPERA_HOTSPOTS,
  RELIC_MUSEUM_CONFIG,
  RELIC_MUSEUM_HOTSPOTS,
  type CrystalArtsVenueKind,
} from '../utils/crystalArtsLogic';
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

// =============================================================================
// LIGHTING CONFIG (OPERA: CHAMPAGNE GOLD & CRYSTAL · MUSEUM: NOCTURNAL OBSIDIAN)
// =============================================================================

export function getGrandCrystalArtsLightingConfig(
  kind: CrystalArtsVenueKind
): ThemeLightingConfig {
  if (kind === 'opera') {
    return {
      bgHex: '#070914',
      fogHex: '#0a0d1c',
      fogDensity: 0.0046,
      hemiSky: '#fde68a',
      hemiGround: '#1a0c18',
      hemiIntensity: 0.56,
      sunColor: '#ffebc2',
      sunIntensity: 1.32,
      sunPos: [20, 34, 16],
      bloomStrength: 0.14,
      bloomThreshold: 0.92,
      envIntensity: 0.44,
    };
  }
  return {
    bgHex: '#060912',
    fogHex: '#080c18',
    fogDensity: 0.0044,
    hemiSky: '#cbd5e1',
    hemiGround: '#141118',
    hemiIntensity: 0.54,
    sunColor: '#ffe7c2',
    sunIntensity: 1.28,
    sunPos: [22, 34, 18],
    bloomStrength: 0.15,
    bloomThreshold: 0.92,
    envIntensity: 0.44,
  };
}

// =============================================================================
// PROCEDURAL CANVAS TEXTURES (100% PROCEDURAL · SRGB ALBEDO · LINEAR BUMP)
// =============================================================================

function createDarkImperialMarbleTextures(
  rt: ResourceTracker,
  variant: 'opera' | 'museum',
  maxAnisotropy: number
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const bc = document.createElement('canvas');
  bc.width = size;
  bc.height = size;
  const bctx = bc.getContext('2d')!;

  // Deep anti-glare obsidian-slate marble base
  ctx.fillStyle = variant === 'opera' ? '#12131f' : '#10141e';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Large architectural marble slabs (4x4 grid per repeat)
  const step = size / 4;
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const shade = ((gx * 7 + gy * 13) % 5) * 2;
      ctx.fillStyle =
        variant === 'opera'
          ? `rgb(${17 + shade}, ${18 + shade}, ${30 + shade})`
          : `rgb(${15 + shade}, ${20 + shade}, ${30 + shade})`;
      ctx.fillRect(gx * step + 2, gy * step + 2, step - 4, step - 4);
    }
  }

  // Subtle organic marble veins (gold-champagne & silver-blue)
  for (let i = 0; i < 42; i++) {
    ctx.beginPath();
    bctx.beginPath();
    let x = ((i * 197) % size);
    let y = ((i * 313) % size);
    ctx.moveTo(x, y);
    bctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += Math.sin(i * 1.7 + s) * 65 + 24;
      y += Math.cos(i * 1.3 + s) * 58 + 18;
      ctx.lineTo(x, y);
      bctx.lineTo(x, y);
    }
    ctx.strokeStyle =
      i % 4 === 0
        ? 'rgba(218, 178, 92, 0.14)'
        : 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = i % 4 === 0 ? 1.4 : 2.1;
    ctx.stroke();

    bctx.strokeStyle = 'rgba(110, 110, 110, 0.35)';
    bctx.lineWidth = 2;
    bctx.stroke();
  }

  // Fine inlaid brass grout lines
  ctx.strokeStyle =
    variant === 'opera' ? 'rgba(217, 175, 85, 0.24)' : 'rgba(180, 150, 90, 0.2)';
  ctx.lineWidth = 2;
  bctx.strokeStyle = '#555555';
  bctx.lineWidth = 3;
  for (let i = 0; i <= 4; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();

    bctx.beginPath();
    bctx.moveTo(p, 0);
    bctx.lineTo(p, size);
    bctx.moveTo(0, p);
    bctx.lineTo(size, p);
    bctx.stroke();
  }

  const map = rt.trackTex(new THREE.CanvasTexture(c));
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(7, 5.5);
  map.anisotropy = maxAnisotropy;

  const bumpMap = rt.trackTex(new THREE.CanvasTexture(bc));
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(7, 5.5);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function createStageWoodTexture(
  rt: ResourceTracker,
  tone: 'ebony' | 'mahogany',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = tone === 'ebony' ? '#231712' : '#4a2115';
  ctx.fillRect(0, 0, 512, 512);

  const planks = 12;
  const pw = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const v = (i % 3) * 6;
    ctx.fillStyle =
      tone === 'ebony'
        ? `rgb(${32 + v}, ${21 + v}, ${16 + Math.floor(v / 2)})`
        : `rgb(${78 + v * 2}, ${34 + v}, ${20 + Math.floor(v / 2)})`;
    ctx.fillRect(i * pw + 1, 0, pw - 2, 512);

    ctx.strokeStyle =
      tone === 'ebony' ? 'rgba(14, 8, 6, 0.45)' : 'rgba(35, 14, 8, 0.35)';
    ctx.lineWidth = 1.2;
    for (let g = 0; g < 6; g++) {
      ctx.beginPath();
      const gx = i * pw + ((g + 0.5) / 6) * pw;
      ctx.moveTo(gx, 0);
      ctx.bezierCurveTo(gx + 3, 170, gx - 3, 340, gx, 512);
      ctx.stroke();
    }
  }

  const tex = rt.trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createVelvetTexture(
  rt: ResourceTracker,
  baseHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle woven velvet sheen
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,220,220,0.04)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, y, 256, 1.5);
  }
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 150);
  grad.addColorStop(0, 'rgba(255, 180, 180, 0.08)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = rt.trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createOldEarthGlobeTexture(
  rt: ResourceTracker,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Deep ancient Earth ocean gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, 512);
  oceanGrad.addColorStop(0, '#0e3c5c');
  oceanGrad.addColorStop(0.5, '#0c527a');
  oceanGrad.addColorStop(1, '#0b3554');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, 1024, 512);

  // Stylized Old Earth continents (Americas, Eurasia-Africa, Australia, Polar ice)
  ctx.fillStyle = '#2d8a68';
  const blobs: [number, number, number, number, number][] = [
    // North America
    [220, 165, 92, 62, -0.2],
    [255, 220, 48, 36, 0.3],
    // South America
    [305, 325, 52, 78, 0.18],
    // Europe & Asia
    [545, 155, 68, 42, -0.1],
    [685, 175, 138, 66, 0.08],
    [740, 245, 58, 38, 0.25],
    // Africa
    [560, 275, 68, 86, 0.06],
    // Australia
    [810, 345, 54, 36, -0.15],
  ];
  for (const [cx, cy, rx, ry, rot] of blobs) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    // Golden highland ridge highlights
    ctx.fillStyle = 'rgba(217, 178, 98, 0.35)';
    ctx.beginPath();
    ctx.ellipse(rx * 0.1, -ry * 0.12, rx * 0.52, ry * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#2d8a68';
  }

  // Polar ice caps
  ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
  ctx.fillRect(0, 0, 1024, 28);
  ctx.fillRect(0, 482, 1024, 30);

  // Subtle holographic latitude / longitude grid
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
  ctx.lineWidth = 1.2;
  for (let lat = 64; lat < 512; lat += 64) {
    ctx.beginPath();
    ctx.moveTo(0, lat);
    ctx.lineTo(1024, lat);
    ctx.stroke();
  }
  for (let lon = 0; lon < 1024; lon += 64) {
    ctx.beginPath();
    ctx.moveTo(lon, 0);
    ctx.lineTo(lon, 512);
    ctx.stroke();
  }

  const tex = rt.trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createClassicalPaintingTexture(
  rt: ResourceTracker,
  theme: 'starry' | 'sunset' | 'sea',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, 384);
  if (theme === 'starry') {
    g.addColorStop(0, '#0c1b42');
    g.addColorStop(0.65, '#1d3c72');
    g.addColorStop(1, '#101828');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 384);
    // Swirling golden stars & crescent moon
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
    ctx.lineWidth = 6;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(130 + i * 90, 115 + (i % 2) * 35, 22 + i * 4, 0, Math.PI * 1.5);
      ctx.stroke();
    }
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(410, 92, 26, 0, Math.PI * 2);
    ctx.fill();
    // Dark hills silhouette
    ctx.fillStyle = '#090e1c';
    ctx.beginPath();
    ctx.moveTo(0, 315);
    ctx.quadraticCurveTo(160, 235, 310, 295);
    ctx.quadraticCurveTo(420, 255, 512, 280);
    ctx.lineTo(512, 384);
    ctx.lineTo(0, 384);
    ctx.closePath();
    ctx.fill();
  } else if (theme === 'sunset') {
    g.addColorStop(0, '#3a1d3e');
    g.addColorStop(0.45, '#b45309');
    g.addColorStop(0.75, '#f59e0b');
    g.addColorStop(1, '#1f1621');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 384);
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(256, 220, 44, 0, Math.PI * 2);
    ctx.fill();
    // Classical aqueduct silhouette
    ctx.fillStyle = '#1d121c';
    ctx.fillRect(0, 255, 512, 129);
    for (let x = 32; x < 480; x += 68) {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(x + 22, 295, 20, Math.PI, 0);
      ctx.lineTo(x + 42, 330);
      ctx.lineTo(x + 2, 330);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    g.addColorStop(0, '#13314c');
    g.addColorStop(0.55, '#1d5b7a');
    g.addColorStop(1, '#0c2338');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 384);
    // Great waves
    for (let w = 0; w < 5; w++) {
      ctx.strokeStyle = w % 2 === 0 ? '#bae6fd' : '#38bdf8';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(0, 210 + w * 32);
      ctx.bezierCurveTo(140, 155 + w * 24, 320, 260 + w * 22, 512, 195 + w * 28);
      ctx.stroke();
    }
  }

  const tex = rt.trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createParchmentMapTexture(
  rt: ResourceTracker,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d4b483';
  ctx.fillRect(0, 0, 512, 384);

  // Aged edges
  const grad = ctx.createRadialGradient(256, 192, 60, 256, 192, 290);
  grad.addColorStop(0, 'rgba(255,245,220,0.2)');
  grad.addColorStop(1, 'rgba(92,58,28,0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 384);

  // Antique compass rose & coastlines
  ctx.strokeStyle = '#5c3a1c';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 476, 348);
  ctx.beginPath();
  ctx.arc(256, 192, 92, 0, Math.PI * 2);
  ctx.stroke();
  for (let a = 0; a < 8; a++) {
    const rad = (a * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(256, 192);
    ctx.lineTo(256 + Math.cos(rad) * 140, 192 + Math.sin(rad) * 140);
    ctx.stroke();
  }

  const tex = rt.trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

// =============================================================================
// SHARED INTERACTIVE HOTSPOT ORB & WALKABLE CHARACTER RIG
// =============================================================================

function buildHotspotOrb(
  root: THREE.Group,
  rt: ResourceTracker,
  hs: RoomHotspotDef,
  clickableMeshes: THREE.Object3D[],
  projectedAnchors: ProjectedAnchor[]
): void {
  const g = new THREE.Group();
  g.position.set(hs.pos[0], hs.pos[1], hs.pos[2]);

  const orbMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: hs.color,
      emissive: hs.color,
      emissiveIntensity: 0.78,
      roughness: 0.22,
      metalness: 0.18,
    })
  );
  const orb = new THREE.Mesh(rt.trackGeo(new THREE.OctahedronGeometry(0.28, 1)), orbMat);
  orb.userData = { kind: 'hotspot', hotspot: hs };
  g.add(orb);
  clickableMeshes.push(orb);

  const ring = new THREE.Mesh(
    rt.trackGeo(new THREE.TorusGeometry(0.42, 0.03, 8, 24)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        color: hs.color,
        transparent: true,
        opacity: 0.82,
      })
    )
  );
  ring.rotation.x = Math.PI / 2;
  g.add(ring);

  // Transparent raycastable hit sphere for effortless clicking
  const hitSphere = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(0.75, 10, 8)),
    rt.trackMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
  );
  hitSphere.userData = { kind: 'hotspot', hotspot: hs };
  g.add(hitSphere);
  clickableMeshes.push(hitSphere);

  root.add(g);
  projectedAnchors.push({
    id: `hs:${hs.id}`,
    kind: 'hotspot',
    hotspot: hs,
    orb: g,
    baseY: hs.pos[1],
    worldPos: new THREE.Vector3(hs.pos[0], hs.pos[1] + 0.72, hs.pos[2]),
  });
}

function buildHallCharacterRig(
  root: THREE.Group,
  rt: ResourceTracker,
  tok: RealScaleCharacterToken,
  contactShadowTex: THREE.Texture,
  clickableMeshes: THREE.Object3D[],
  projectedAnchors: ProjectedAnchor[],
  castShadow: boolean
): CharacterRig {
  const h = tok.heightM;
  const g = new THREE.Group();
  g.position.set(tok.initialPos[0], 0, tok.initialPos[1]);

  addContactShadow(g, rt, contactShadowTex, 0.95, 0.95, 0, 0.025, 0, 0.48);

  const ringMat = rt.trackMat(
    new THREE.MeshBasicMaterial({
      color: tok.color,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    })
  );
  const baseRing = new THREE.Mesh(rt.trackGeo(new THREE.RingGeometry(0.32, 0.44, 24)), ringMat);
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.035;
  g.add(baseRing);

  const outfitMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: tok.color,
      roughness: 0.52,
      metalness: 0.16,
    })
  );
  const darkPantsMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1b2234',
      roughness: 0.72,
      metalness: 0.1,
    })
  );
  const skinMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f1d3be',
      roughness: 0.62,
      metalness: 0.02,
    })
  );

  const ud = { kind: 'character', characterId: tok.character.id };

  // Articulated legs
  const legH = h * 0.46;
  const leftLeg = cyl(g, rt, 0.075, 0.065, legH, 10, darkPantsMat, -0.095, legH / 2, 0, castShadow);
  const rightLeg = cyl(g, rt, 0.075, 0.065, legH, 10, darkPantsMat, 0.095, legH / 2, 0, castShadow);
  leftLeg.userData = ud;
  rightLeg.userData = ud;
  clickableMeshes.push(leftLeg, rightLeg);

  // Tailored torso
  const torsoH = h * 0.34;
  const torso = cyl(g, rt, 0.18, 0.145, torsoH, 12, outfitMat, 0, legH + torsoH / 2, 0, castShadow);
  torso.userData = ud;
  clickableMeshes.push(torso);

  // Arms
  const armH = h * 0.31;
  cyl(g, rt, 0.055, 0.048, armH, 8, outfitMat, -0.23, legH + torsoH - armH / 2, 0, castShadow);
  cyl(g, rt, 0.055, 0.048, armH, 8, outfitMat, 0.23, legH + torsoH - armH / 2, 0, castShadow);

  // Head
  const headR = h * 0.105;
  const head = new THREE.Mesh(rt.trackGeo(new THREE.SphereGeometry(headR, 14, 14)), skinMat);
  head.position.set(0, legH + torsoH + headR * 1.05, 0);
  head.castShadow = castShadow;
  head.userData = ud;
  g.add(head);
  clickableMeshes.push(head);

  // Transparent click capsule
  const hitMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.CylinderGeometry(0.42, 0.42, h + 0.3, 10)),
    rt.trackMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
  );
  hitMesh.position.y = h / 2;
  hitMesh.userData = ud;
  g.add(hitMesh);
  clickableMeshes.push(hitMesh);

  root.add(g);

  projectedAnchors.push({
    id: `char:${tok.character.id}`,
    kind: 'character',
    characterId: tok.character.id,
    worldPos: new THREE.Vector3(tok.initialPos[0], h + 0.42, tok.initialPos[1]),
  });

  return {
    characterId: tok.character.id,
    group: g,
    baseRing,
    height3D: h,
    targetPos: new THREE.Vector3(tok.initialPos[0], 0, tok.initialPos[1]),
    color: tok.color,
    token: tok,
  };
}

// =============================================================================
// COMPOSITE HERO PROP: CONCERT / ANTIQUE GRAND PIANO (10+ PARTS)
// =============================================================================

function buildCompositeGrandPiano(
  parent: THREE.Object3D,
  rt: ResourceTracker,
  contactShadowTex: THREE.Texture,
  style: 'concert-ebony' | 'antique-mahogany',
  x: number,
  y: number,
  z: number,
  rotY: number,
  scale: number,
  castShadow: boolean
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);

  addContactShadow(g, rt, contactShadowTex, 3.2, 3.6, 0, 0.018, 0.1, 0.46);

  const bodyMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: style === 'concert-ebony' ? '#141318' : '#5b2615',
      roughness: style === 'concert-ebony' ? 0.22 : 0.34,
      metalness: style === 'concert-ebony' ? 0.18 : 0.1,
    })
  );
  const goldMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d9ae52',
      roughness: 0.28,
      metalness: 0.88,
    })
  );
  const ivoryMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f7f3e8',
      roughness: 0.36,
      metalness: 0.04,
    })
  );
  const blackKeyMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#111216',
      roughness: 0.32,
      metalness: 0.08,
    })
  );

  // Curved grand piano silhouette extruded horizontally
  const shape = new THREE.Shape();
  shape.moveTo(-0.85, -0.95);
  shape.lineTo(0.85, -0.95);
  shape.lineTo(0.85, 0.15);
  shape.bezierCurveTo(0.85, 0.85, 0.35, 1.35, -0.15, 1.55);
  shape.bezierCurveTo(-0.62, 1.7, -0.85, 1.35, -0.85, 0.95);
  shape.closePath();

  const bodyGeo = rt.trackGeo(
    new THREE.ExtrudeGeometry(shape, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 })
  );
  bodyGeo.rotateX(Math.PI / 2);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.position.set(0, 1.04, 0);
  bodyMesh.castShadow = castShadow;
  bodyMesh.receiveShadow = true;
  g.add(bodyMesh);

  // Golden soundboard & strings inside open case
  const harpGeo = rt.trackGeo(new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false }));
  harpGeo.rotateX(Math.PI / 2);
  const harpMesh = new THREE.Mesh(harpGeo, goldMat);
  harpMesh.scale.set(0.86, 1, 0.86);
  harpMesh.position.set(0, 1.05, 0.02);
  g.add(harpMesh);

  // Propped open lid (angled dramatically at 34 deg)
  const lidGeo = rt.trackGeo(new THREE.ExtrudeGeometry(shape, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1 }));
  lidGeo.rotateX(Math.PI / 2);
  const lidPivot = new THREE.Group();
  lidPivot.position.set(-0.82, 1.07, 0);
  lidPivot.rotation.z = 0.56;
  const lidMesh = new THREE.Mesh(lidGeo, bodyMat);
  lidMesh.position.set(0.82, 0, 0);
  lidMesh.castShadow = castShadow;
  lidPivot.add(lidMesh);
  g.add(lidPivot);

  // Brass lid prop stick
  const propStick = cyl(g, rt, 0.016, 0.016, 0.92, 8, goldMat, 0.55, 1.46, 0.15, false);
  propStick.rotation.z = -0.25;

  // Keyboard bed + ivory white keys + ebony sharps
  box(g, rt, 1.62, 0.14, 0.34, bodyMat, 0, 0.78, -0.92, castShadow);
  box(g, rt, 1.48, 0.05, 0.24, ivoryMat, 0, 0.86, -0.96, false);
  for (let k = -6; k <= 6; k++) {
    if (k % 7 === 0 || k % 7 === 3) continue;
    box(g, rt, 0.036, 0.045, 0.13, blackKeyMat, k * 0.105, 0.895, -0.9, false);
  }

  // Sheet music desk
  const desk = box(g, rt, 0.76, 0.28, 0.025, bodyMat, 0, 1.18, -0.78, false);
  desk.rotation.x = -0.28;
  const sheet = box(g, rt, 0.44, 0.22, 0.01, ivoryMat, 0, 1.19, -0.8, false);
  sheet.rotation.x = -0.28;

  // 3 turned legs + pedal lyre with 3 brass pedals
  const legCoords: [number, number][] = [
    [-0.68, -0.74],
    [0.68, -0.74],
    [-0.18, 1.24],
  ];
  for (const [lx, lz] of legCoords) {
    cyl(g, rt, 0.068, 0.042, 0.72, 10, bodyMat, lx, 0.36, lz, castShadow);
    cyl(g, rt, 0.046, 0.046, 0.07, 10, goldMat, lx, 0.035, lz, false);
  }
  box(g, rt, 0.32, 0.07, 0.12, bodyMat, 0, 0.12, -0.45, false);
  cyl(g, rt, 0.016, 0.016, 0.58, 8, goldMat, -0.1, 0.42, -0.45, false);
  cyl(g, rt, 0.016, 0.016, 0.58, 8, goldMat, 0.1, 0.42, -0.45, false);
  for (let p = -1; p <= 1; p++) {
    box(g, rt, 0.035, 0.02, 0.16, goldMat, p * 0.08, 0.11, -0.53, false);
  }

  // Tufted piano bench
  box(g, rt, 0.96, 0.1, 0.42, bodyMat, 0, 0.5, -1.55, castShadow);
  for (const [bx, bz] of [
    [-0.4, -1.7],
    [0.4, -1.7],
    [-0.4, -1.4],
    [0.4, -1.4],
  ]) {
    cyl(g, rt, 0.03, 0.022, 0.48, 8, bodyMat, bx, 0.24, bz, false);
  }

  parent.add(g);
}

// =============================================================================
// MAP 1: GRAND CRYSTAL OPERA HOUSE (58m × 44m · ZERO BUILDINGS INSIDE)
// =============================================================================

export function buildGrandCrystalOpera3D(
  _spec: InteriorSceneSpec,
  charTokens: RealScaleCharacterToken[],
  maxAnisotropy: number,
  isSoftwareGl: boolean
): RealScaleSceneRig {
  const castShadow = !isSoftwareGl;
  const rt = createTracker();
  const root = new THREE.Group();
  const clickableMeshes: THREE.Object3D[] = [];
  const buildingHighlightBoxes = new Map<string, THREE.LineSegments>();
  const projectedAnchors: ProjectedAnchor[] = [];
  const characterRigs: CharacterRig[] = [];
  const animatedProps: AnimatedProp[] = [];

  const W = CRYSTAL_OPERA_CONFIG.width; // 58m
  const D = CRYSTAL_OPERA_CONFIG.depth; // 44m
  const domeH = CRYSTAL_OPERA_CONFIG.domeHeight; // 22.5m
  const mezzY = CRYSTAL_OPERA_CONFIG.mezzanineY; // 6.2m
  const stageY = CRYSTAL_OPERA_CONFIG.stageY; // 1.15m

  const contactShadowTex = rt.trackTex(createSoftContactShadowTexture());
  const { map: marbleMap, bumpMap: marbleBump } = createDarkImperialMarbleTextures(
    rt,
    'opera',
    maxAnisotropy
  );
  const stageWoodTex = createStageWoodTexture(rt, 'ebony', maxAnisotropy);
  const crimsonVelvetTex = createVelvetTexture(rt, '#7a1126', maxAnisotropy);

  // Core PBR Materials (anti-glare dark floor + champagne gold + translucent crystal)
  const floorMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: marbleMap,
      bumpMap: marbleBump,
      bumpScale: 0.02,
      roughness: 0.87,
      metalness: 0.06,
      envMapIntensity: 0.25,
    })
  );
  const goldMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d8ad54',
      roughness: 0.28,
      metalness: 0.86,
      envMapIntensity: 0.9,
    })
  );
  const darkMarbleMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#171928',
      roughness: 0.62,
      metalness: 0.14,
      envMapIntensity: 0.45,
    })
  );
  const velvetMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: crimsonVelvetTex,
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.22,
    })
  );
  const stageWoodMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: stageWoodTex,
      roughness: 0.64,
      metalness: 0.06,
      envMapIntensity: 0.35,
    })
  );
  const crystalShellMat = rt.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#cfe9ff',
      roughness: 0.12,
      metalness: 0.06,
      transmission: 0.65,
      transparent: true,
      opacity: 0.32,
      thickness: 0.8,
      ior: 1.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const crystalGlowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fff6da',
      emissive: '#fbbf24',
      emissiveIntensity: 0.82,
      roughness: 0.2,
      metalness: 0.2,
    })
  );
  const softCyanAccentMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: '#38bdf8',
      emissiveIntensity: 0.58,
      roughness: 0.25,
      metalness: 0.15,
    })
  );

  // =========================================================================
  // 1) EXPANSIVE DARK IMPERIAL MARBLE FLOOR + RED AISLE CARPET (NO BUILDINGS!)
  // =========================================================================
  const floorGeo = rt.trackGeo(new THREE.PlaneGeometry(W, D));
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  floorMesh.userData = { clickKind: 'floor', floorLevel: 1 };
  root.add(floorMesh);

  // Outer perimeter base plinth curb (keeps wide hall framed crisply)
  box(root, rt, W + 1.2, 0.45, 0.7, darkMarbleMat, 0, 0.22, -D / 2 - 0.35, false);
  box(root, rt, W + 1.2, 0.45, 0.7, darkMarbleMat, 0, 0.22, D / 2 + 0.35, false);
  box(root, rt, 0.7, 0.45, D, darkMarbleMat, -W / 2 - 0.35, 0.22, 0, false);
  box(root, rt, 0.7, 0.45, D, darkMarbleMat, W / 2 + 0.35, 0.22, 0, false);

  // Crimson red grand aisle runner carpet from foyer to orchestra pit
  const aisleCarpet = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(3.4, 24.5)), velvetMat);
  aisleCarpet.rotation.x = -Math.PI / 2;
  aisleCarpet.position.set(0, 0.025, 8.2);
  aisleCarpet.receiveShadow = true;
  root.add(aisleCarpet);
  // Gold carpet trim edges
  for (const sx of [-1.72, 1.72]) {
    box(root, rt, 0.09, 0.03, 24.5, goldMat, sx, 0.025, 8.2, false);
  }

  // Concentric brass floor inlay arcs radiating from the stage
  for (const r of [11.5, 16.5, 21.5]) {
    const arcGeo = rt.trackGeo(new THREE.RingGeometry(r - 0.06, r + 0.06, 48, 1, Math.PI * 0.12, Math.PI * 0.76));
    const arc = new THREE.Mesh(arcGeo, goldMat);
    arc.rotation.x = -Math.PI / 2;
    arc.position.set(0, 0.02, -5.5);
    root.add(arc);
  }

  // =========================================================================
  // 2) SOARING CRYSTAL VAULTED DOME & 12 GOLD STRUCTURAL ARCH RIBS
  // =========================================================================
  const domeRadiusX = W * 0.51;
  const domeRadiusZ = D * 0.51;

  // Translucent faceted crystal dome canopy overhead
  const domeGeo = rt.trackGeo(
    new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.48)
  );
  const domeMesh = new THREE.Mesh(domeGeo, crystalShellMat);
  domeMesh.scale.set(domeRadiusX, domeH, domeRadiusZ);
  domeMesh.position.set(0, 0.8, 0);
  root.add(domeMesh);

  // 12 soaring champagne-gold arch ribs converging on a glowing crystal oculus crown
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 14; s++) {
      const phi = (s / 14) * (Math.PI * 0.46);
      const rFactor = Math.cos(phi);
      const yVal = 0.8 + Math.sin(phi) * domeH;
      pts.push(
        new THREE.Vector3(
          Math.cos(a) * domeRadiusX * rFactor,
          yVal,
          Math.sin(a) * domeRadiusZ * rFactor
        )
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const rib = new THREE.Mesh(rt.trackGeo(new THREE.TubeGeometry(curve, 22, 0.22, 8, false)), goldMat);
    root.add(rib);

    // Fluted perimeter crystal pilaster column where each rib touches down
    const px = Math.cos(a) * (domeRadiusX - 0.5);
    const pz = Math.sin(a) * (domeRadiusZ - 0.5);
    cyl(root, rt, 0.48, 0.56, 8.6, 12, darkMarbleMat, px, 4.3, pz, castShadow);
    cyl(root, rt, 0.62, 0.48, 0.45, 12, goldMat, px, 8.75, pz, false);
    cyl(root, rt, 0.64, 0.68, 0.42, 12, goldMat, px, 0.22, pz, false);
    // Warm sconce uplight on each pilaster
    box(root, rt, 0.24, 0.85, 0.24, crystalGlowMat, px * 0.96, 4.8, pz * 0.96, false);
  }

  // Overhead horizontal golden tension rings + apex crystal oculus
  for (const hFrac of [0.42, 0.74]) {
    const phi = hFrac * Math.PI * 0.46;
    const ringPts: THREE.Vector3[] = [];
    for (let s = 0; s <= 48; s++) {
      const a = (s / 48) * Math.PI * 2;
      ringPts.push(
        new THREE.Vector3(
          Math.cos(a) * domeRadiusX * Math.cos(phi),
          0.8 + Math.sin(phi) * domeH,
          Math.sin(a) * domeRadiusZ * Math.cos(phi)
        )
      );
    }
    const ringCurve = new THREE.CatmullRomCurve3(ringPts, true);
    const ringMesh = new THREE.Mesh(
      rt.trackGeo(new THREE.TubeGeometry(ringCurve, 56, 0.14, 6, true)),
      goldMat
    );
    root.add(ringMesh);
  }

  const oculusRing = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(3.8, 0.26, 10, 32)), goldMat);
  oculusRing.rotation.x = Math.PI / 2;
  oculusRing.position.set(0, domeH + 0.45, 0);
  root.add(oculusRing);

  // =========================================================================
  // 3) MONUMENTAL ORCHESTRAL STAGE, CRYSTAL ACOUSTIC SHELL & CONCERT PIANO
  // =========================================================================
  // Semi-elliptical raised ebony stage deck (z = -18.5 .. -6.5)
  const stageShape = new THREE.Shape();
  stageShape.moveTo(-13.8, -11.5);
  stageShape.lineTo(13.8, -11.5);
  stageShape.lineTo(13.8, -2.0);
  stageShape.quadraticCurveTo(0, 2.2, -13.8, -2.0);
  stageShape.closePath();

  const stageGeo = rt.trackGeo(
    new THREE.ExtrudeGeometry(stageShape, {
      depth: stageY,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 2,
    })
  );
  stageGeo.rotateX(Math.PI / 2);
  const stageMesh = new THREE.Mesh(stageGeo, stageWoodMat);
  stageMesh.position.set(0, stageY, -8.5);
  stageMesh.receiveShadow = true;
  stageMesh.castShadow = castShadow;
  stageMesh.userData = { clickKind: 'floor', floorLevel: 1 };
  root.add(stageMesh);

  // Golden curved footlight apron along the front of the stage
  const footPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const fx = -13.6 + t * 27.2;
    const fz = -6.6 + Math.sin(t * Math.PI) * 2.1;
    footPts.push(new THREE.Vector3(fx, stageY + 0.06, fz));
  }
  const footRibbon = new THREE.Mesh(
    rt.trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(footPts), 28, 0.075, 8, false)),
    crystalGlowMat
  );
  root.add(footRibbon);

  // Grand golden proscenium arch framing the orchestra stage (no solid wall blocking view!)
  const proscPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI;
    proscPts.push(
      new THREE.Vector3(-Math.cos(a) * 14.5, stageY + Math.sin(a) * 12.2, -9.2)
    );
  }
  const proscArch = new THREE.Mesh(
    rt.trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(proscPts), 36, 0.42, 10, false)),
    goldMat
  );
  root.add(proscArch);

  // Draped crimson royal stage curtains flanking the proscenium arch
  for (const side of [-1, 1]) {
    for (let fold = 0; fold < 4; fold++) {
      const cx = side * (13.6 - fold * 0.55);
      const curtain = cyl(
        root,
        rt,
        0.38,
        0.52,
        10.2,
        10,
        velvetMat,
        cx,
        stageY + 5.1,
        -9.3 + fold * 0.14,
        castShadow
      );
      curtain.scale.set(0.85, 1, 0.72);
    }
    // Golden curtain tieback ring
    const tie = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(0.95, 0.08, 8, 18)), goldMat);
    tie.rotation.x = Math.PI / 2;
    tie.position.set(side * 12.9, stageY + 3.6, -9.0);
    root.add(tie);
  }

  // Sculpted Crystal Acoustic Shell — 9 fanned translucent prism blades behind the orchestra
  for (let b = 0; b < 9; b++) {
    const t = b / 8;
    const angle = -Math.PI * 0.38 + t * Math.PI * 0.76;
    const bladeH = 7.4 + Math.cos((t - 0.5) * Math.PI) * 3.8;
    const bx = Math.sin(angle) * 11.2;
    const bz = -10.8 - Math.cos(angle) * 8.2;

    const bladeGroup = new THREE.Group();
    bladeGroup.position.set(bx, stageY, bz);
    bladeGroup.rotation.y = -angle;
    bladeGroup.rotation.x = 0.2;

    const panel = new THREE.Mesh(rt.trackGeo(new THREE.BoxGeometry(2.35, bladeH, 0.18)), crystalShellMat);
    panel.position.y = bladeH / 2;
    bladeGroup.add(panel);
    box(bladeGroup, rt, 0.11, bladeH + 0.15, 0.24, goldMat, -1.18, bladeH / 2, 0, false);
    box(bladeGroup, rt, 0.11, bladeH + 0.15, 0.24, goldMat, 1.18, bladeH / 2, 0, false);
    box(bladeGroup, rt, 2.36, 0.1, 0.24, crystalGlowMat, 0, bladeH, 0, false);
    root.add(bladeGroup);
  }

  // Hero Concert Grand Piano on center-left of the stage
  buildCompositeGrandPiano(
    root,
    rt,
    contactShadowTex,
    'concert-ebony',
    -2.8,
    stageY,
    -11.2,
    Math.PI * 0.18,
    1.18,
    castShadow
  );

  // Conductor Podium + gilded lectern at front center of stage
  box(root, rt, 1.8, 0.34, 1.4, darkMarbleMat, 0.4, stageY + 0.17, -8.8, castShadow);
  box(root, rt, 1.84, 0.06, 1.44, goldMat, 0.4, stageY + 0.35, -8.8, false);
  cyl(root, rt, 0.04, 0.06, 1.12, 8, goldMat, 0.4, stageY + 0.9, -9.2, false);
  const lectern = box(root, rt, 0.64, 0.4, 0.04, goldMat, 0.4, stageY + 1.46, -9.2, false);
  lectern.rotation.x = -0.45;

  // InstancedMesh: 36 Orchestral Chairs + Illuminated Brass Music Stands in semicircles
  const orchSeatGeo = rt.trackGeo(new THREE.BoxGeometry(0.48, 0.46, 0.46));
  const orchStandGeo = rt.trackGeo(new THREE.BoxGeometry(0.46, 0.3, 0.04));
  const orchPositions: { x: number; z: number; rotY: number }[] = [];
  for (let row = 0; row < 3; row++) {
    const r = 4.2 + row * 2.15;
    const count = 9 + row * 3;
    for (let j = 0; j < count; j++) {
      const a = -Math.PI * 0.42 + (j / (count - 1)) * Math.PI * 0.84;
      const ox = Math.sin(a) * r;
      const oz = -8.6 - Math.cos(a) * r * 0.82;
      if (Math.hypot(ox + 2.8, oz + 11.2) < 2.6) continue; // Keep clear of Concert Grand Piano
      orchPositions.push({ x: ox, z: oz, rotY: -a });
    }
  }
  const orchSeatsInst = new THREE.InstancedMesh(orchSeatGeo, darkMarbleMat, orchPositions.length);
  const orchStandsInst = new THREE.InstancedMesh(orchStandGeo, crystalGlowMat, orchPositions.length);
  const dummy = new THREE.Object3D();
  orchPositions.forEach((p, idx) => {
    dummy.position.set(p.x, stageY + 0.25, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    orchSeatsInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(
      p.x - Math.sin(-p.rotY) * 0.55,
      stageY + 1.05,
      p.z + Math.cos(-p.rotY) * 0.55
    );
    dummy.rotation.set(-0.35, p.rotY, 0);
    dummy.updateMatrix();
    orchStandsInst.setMatrixAt(idx, dummy.matrix);
  });
  orchSeatsInst.instanceMatrix.needsUpdate = true;
  orchStandsInst.instanceMatrix.needsUpdate = true;
  orchSeatsInst.computeBoundingSphere();
  orchStandsInst.computeBoundingSphere();
  root.add(orchSeatsInst, orchStandsInst);

  // =========================================================================
  // 4) FLOATING 3-TIER CRYSTAL CHANDELIER (ANIMATED SLOW MAJESTIC SPIN)
  // =========================================================================
  const chandelier = new THREE.Group();
  chandelier.position.set(0, 14.2, 0.8);

  // Suspension crystal spindle from dome oculus
  cyl(chandelier, rt, 0.08, 0.14, 8.2, 10, goldMat, 0, 4.1, 0, false);

  const ringRadii = [4.4, 3.0, 1.7];
  const ringYs = [0.7, -0.5, -1.65];
  ringRadii.forEach((rad, rIdx) => {
    const torus = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(rad, 0.11, 10, 36)), goldMat);
    torus.rotation.x = Math.PI / 2;
    torus.position.y = ringYs[rIdx];
    chandelier.add(torus);
  });

  // 48 faceted glowing crystal prisms hung from the 3 rings via InstancedMesh
  const prismGeo = rt.trackGeo(new THREE.OctahedronGeometry(0.28, 0));
  const prismInst = new THREE.InstancedMesh(prismGeo, crystalGlowMat, 48);
  let pIdx = 0;
  ringRadii.forEach((rad, rIdx) => {
    const n = rIdx === 0 ? 22 : rIdx === 1 ? 16 : 10;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * rad, ringYs[rIdx] - 0.55, Math.sin(a) * rad);
      dummy.rotation.set(0, a, 0);
      dummy.scale.set(0.75, 2.2, 0.75);
      dummy.updateMatrix();
      prismInst.setMatrixAt(pIdx++, dummy.matrix);
    }
  });
  prismInst.instanceMatrix.needsUpdate = true;
  prismInst.computeBoundingSphere();
  chandelier.add(prismInst);

  // Central diamond drop crystal
  const dropCore = new THREE.Mesh(rt.trackGeo(new THREE.OctahedronGeometry(0.95, 1)), crystalGlowMat);
  dropCore.scale.set(0.85, 1.5, 0.85);
  dropCore.position.y = -2.2;
  chandelier.add(dropCore);
  root.add(chandelier);
  animatedProps.push({ kind: 'spin', mesh: chandelier, speed: 0.16, angle: 0 });

  // =========================================================================
  // 5) HORSESHOE TIERED CRIMSON-VELVET AUDITORIUM SEATING (INSTANCEDMESH)
  // =========================================================================
  const seatSpots: { x: number; y: number; z: number; rotY: number }[] = [];
  for (let row = 0; row < 6; row++) {
    const r = 8.4 + row * 1.95;
    const tierY = row < 2 ? 0.0 : row < 4 ? 0.35 : 0.7;
    const count = 20 + row * 4;
    for (let j = 0; j < count; j++) {
      const a = -Math.PI * 0.42 + (j / (count - 1)) * Math.PI * 0.84;
      const sx = Math.sin(a) * r;
      const sz = -4.2 + Math.cos(a) * r * 0.92;
      // Leave central crimson aisle open (|x| < 2.2)
      if (Math.abs(sx) < 2.25) continue;
      if (sz > 12.6 || Math.abs(sx) > 21.5) continue;
      seatSpots.push({ x: sx, y: tierY, z: sz, rotY: Math.atan2(-sx, -11.5 - sz) });
    }
  }

  // Gentle stepped horseshoe seating risers
  for (const [rInner, rOuter, hVal] of [
    [11.6, 15.5, 0.35],
    [15.5, 19.6, 0.7],
  ]) {
    const riserShape = new THREE.Shape();
    riserShape.absarc(0, 0, rOuter, Math.PI * 0.09, Math.PI * 0.91, false);
    riserShape.absarc(0, 0, rInner, Math.PI * 0.91, Math.PI * 0.09, true);
    riserShape.closePath();
    const riserGeo = rt.trackGeo(new THREE.ExtrudeGeometry(riserShape, { depth: hVal, bevelEnabled: false }));
    riserGeo.rotateX(Math.PI / 2);
    const riser = new THREE.Mesh(riserGeo, darkMarbleMat);
    riser.position.set(0, hVal, -4.2);
    riser.receiveShadow = true;
    root.add(riser);
  }

  const cushionInst = new THREE.InstancedMesh(
    rt.trackGeo(new THREE.BoxGeometry(0.68, 0.32, 0.62)),
    velvetMat,
    seatSpots.length
  );
  const backInst = new THREE.InstancedMesh(
    rt.trackGeo(new THREE.BoxGeometry(0.68, 0.68, 0.16)),
    velvetMat,
    seatSpots.length
  );
  const trimInst = new THREE.InstancedMesh(
    rt.trackGeo(new THREE.BoxGeometry(0.74, 0.08, 0.18)),
    goldMat,
    seatSpots.length
  );
  seatSpots.forEach((s, idx) => {
    dummy.position.set(s.x, s.y + 0.36, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    cushionInst.setMatrixAt(idx, dummy.matrix);

    const bx = s.x - Math.sin(s.rotY) * 0.25;
    const bz = s.z - Math.cos(s.rotY) * 0.25;
    dummy.position.set(bx, s.y + 0.74, bz);
    dummy.updateMatrix();
    backInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(bx, s.y + 1.11, bz);
    dummy.updateMatrix();
    trimInst.setMatrixAt(idx, dummy.matrix);
  });
  cushionInst.instanceMatrix.needsUpdate = true;
  backInst.instanceMatrix.needsUpdate = true;
  trimInst.instanceMatrix.needsUpdate = true;
  cushionInst.computeBoundingSphere();
  backInst.computeBoundingSphere();
  trimInst.computeBoundingSphere();
  root.add(cushionInst, backInst, trimInst);

  // =========================================================================
  // 6) WALKABLE CURVED MEZZANINE BALCONY (LEVEL 2 AT Y = 6.2m) + ROYAL BOX
  // =========================================================================
  const mezzShape = new THREE.Shape();
  // Horseshoe U-shape curving around West, South, and East (completely open in the center!)
  mezzShape.absarc(0, 0, 23.2, -Math.PI * 0.12, Math.PI * 1.12, false);
  mezzShape.absarc(0, 0, 16.4, Math.PI * 1.12, -Math.PI * 0.12, true);
  mezzShape.closePath();

  const mezzGeo = rt.trackGeo(
    new THREE.ExtrudeGeometry(mezzShape, {
      depth: 0.55,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 2,
    })
  );
  mezzGeo.rotateX(Math.PI / 2);
  const mezzDeckMesh = new THREE.Mesh(mezzGeo, floorMat);
  mezzDeckMesh.position.set(0, mezzY, -2.5);
  mezzDeckMesh.receiveShadow = true;
  mezzDeckMesh.castShadow = castShadow;
  mezzDeckMesh.userData = { clickKind: 'floor', floorLevel: 2 };
  root.add(mezzDeckMesh);

  // Golden sculptural fascia + crystal glass balustrade curving along inner Mezzanine edge
  const railPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const a = -Math.PI * 0.12 + (i / 40) * (Math.PI * 1.24);
    const rx = Math.cos(a) * 16.55;
    const rz = -2.5 + Math.sin(a) * 16.55;
    railPts.push(new THREE.Vector3(rx, mezzY + 1.08, rz));
    if (i % 4 === 0) {
      cyl(root, rt, 0.055, 0.065, 1.05, 8, goldMat, rx, mezzY + 0.54, rz, false);
    }
    if (i % 6 === 0) {
      // Slender golden support columns under the mezzanine balcony (perimeter only)
      const colX = Math.cos(a) * 18.2;
      const colZ = -2.5 + Math.sin(a) * 18.2;
      cyl(root, rt, 0.24, 0.28, mezzY - 0.55, 10, darkMarbleMat, colX, (mezzY - 0.55) / 2, colZ, castShadow);
      cyl(root, rt, 0.34, 0.26, 0.28, 10, goldMat, colX, mezzY - 0.65, colZ, false);
    }
  }
  const railCurve = new THREE.CatmullRomCurve3(railPts);
  root.add(
    new THREE.Mesh(rt.trackGeo(new THREE.TubeGeometry(railCurve, 48, 0.09, 8, false)), goldMat)
  );
  // Warm LED fascia glow strip under mezzanine overhang
  const fasciaPts = railPts.map((p) => new THREE.Vector3(p.x, mezzY - 0.28, p.z));
  root.add(
    new THREE.Mesh(
      rt.trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fasciaPts), 48, 0.06, 6, false)),
      crystalGlowMat
    )
  );

  // IMPERIAL ROYAL BOX centered on the South Mezzanine facing the stage (x=0, y=6.2, z=15.4)
  const royalBox = new THREE.Group();
  royalBox.position.set(0, mezzY, 15.8);
  // Plush crimson dais & velvet parapet drape
  box(royalBox, rt, 7.6, 0.24, 3.8, velvetMat, 0, 0.12, 0, false);
  box(royalBox, rt, 7.8, 0.09, 3.9, goldMat, 0, 0.25, 0, false);
  // Royal gilded canopy pillars + draped crimson curtains
  for (const sx of [-3.5, 3.5]) {
    cyl(royalBox, rt, 0.16, 0.2, 4.4, 10, goldMat, sx, 2.2, -1.5, castShadow);
    cyl(royalBox, rt, 0.32, 0.42, 4.2, 10, velvetMat, sx * 0.92, 2.1, -1.4, false);
  }
  // Crown arch over Royal Box
  const rbArchPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI;
    rbArchPts.push(new THREE.Vector3(-Math.cos(a) * 3.5, 4.2 + Math.sin(a) * 1.45, -1.5));
  }
  royalBox.add(
    new THREE.Mesh(
      rt.trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rbArchPts), 20, 0.16, 8, false)),
      goldMat
    )
  );
  // Valois Star Crest emblem at apex of Royal Box
  const crest = new THREE.Mesh(rt.trackGeo(new THREE.OctahedronGeometry(0.45, 0)), crystalGlowMat);
  crest.position.set(0, 5.7, -1.5);
  royalBox.add(crest);
  // 4 Imperial Velvet Armchairs inside Royal Box
  for (const rx of [-2.1, -0.7, 0.7, 2.1]) {
    box(royalBox, rt, 0.84, 0.45, 0.78, velvetMat, rx, 0.48, 0.2, false);
    box(royalBox, rt, 0.84, 0.85, 0.18, velvetMat, rx, 0.92, 0.56, false);
    box(royalBox, rt, 0.9, 0.08, 0.2, goldMat, rx, 1.36, 0.56, false);
  }
  root.add(royalBox);

  // EAST MEZZANINE VIP TEA SALON CORNER (tables + champagne glasses on open gallery)
  for (const tz of [-1.5, 2.5, 6.5]) {
    const tx = 18.8;
    cyl(root, rt, 0.75, 0.75, 0.07, 16, darkMarbleMat, tx, mezzY + 0.86, tz, false);
    cyl(root, rt, 0.78, 0.78, 0.04, 16, goldMat, tx, mezzY + 0.84, tz, false);
    cyl(root, rt, 0.09, 0.34, 0.84, 10, goldMat, tx, mezzY + 0.42, tz, false);
    cyl(root, rt, 0.12, 0.14, 0.32, 8, crystalGlowMat, tx, mezzY + 1.05, tz, false);
  }

  // TWIN SWEEPING CRYSTAL FOYER STAIRCASES (West & East South corners connecting L1 -> L2)
  for (const side of [-1, 1]) {
    const stepCount = 16;
    for (let s = 0; s < stepCount; s++) {
      const frac = s / (stepCount - 1);
      const ang = (side === -1 ? Math.PI * 0.78 : Math.PI * 0.22) + side * frac * 0.36;
      const rad = 20.6;
      const stX = Math.cos(ang) * rad;
      const stZ = -2.5 + Math.sin(ang) * rad;
      const stY = 0.25 + frac * (mezzY - 0.35);

      const stepMesh = new THREE.Mesh(
        rt.trackGeo(new THREE.BoxGeometry(2.6, 0.18, 0.82)),
        s % 2 === 0 ? darkMarbleMat : softCyanAccentMat
      );
      stepMesh.position.set(stX, stY, stZ);
      stepMesh.rotation.y = -ang;
      stepMesh.receiveShadow = true;
      root.add(stepMesh);
    }
  }

  // Local warm architectural point lights for opera drama
  const stageSpot = new THREE.PointLight('#ffdf9e', 1.85, 32, 1.7);
  stageSpot.position.set(0, 9.2, -11.5);
  const chandelierLight = new THREE.PointLight('#fde68a', 1.65, 34, 1.6);
  chandelierLight.position.set(0, 12.2, 0.8);
  const royalBoxLight = new THREE.PointLight('#f9a8d4', 1.05, 22, 1.8);
  royalBoxLight.position.set(0, 10.2, 15.2);
  root.add(stageSpot, chandelierLight, royalBoxLight);

  // =========================================================================
  // 7) 6 INTERACTIVE HOTSPOTS + WALKABLE CHARACTERS (LEVEL 1 & MEZZANINE L2!)
  // =========================================================================
  for (const hs of CRYSTAL_OPERA_HOTSPOTS) {
    buildHotspotOrb(root, rt, hs, clickableMeshes, projectedAnchors);
  }
  for (const tok of charTokens) {
    characterRigs.push(
      buildHallCharacterRig(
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

  // Move reticle & path line
  const moveReticle = new THREE.Mesh(
    rt.trackGeo(new THREE.RingGeometry(0.34, 0.5, 24)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#f5c542',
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
    rt.trackMat(new THREE.LineBasicMaterial({ color: '#f5c542', transparent: true, opacity: 0.72 }))
  );
  moveLine.visible = false;
  root.add(moveLine);

  return {
    root,
    floorMesh,
    walkableFloors: [floorMesh, stageMesh, mezzDeckMesh],
    clickableMeshes,
    buildingHighlightBoxes,
    projectedAnchors,
    characterRigs,
    animatedProps,
    moveReticle,
    moveLine,
    sceneTheme: 'imperial-metro',
    boundsHalfW: W / 2 - 2.0,
    boundsHalfD: D / 2 - 2.0,
    // Majestic 3/4 view framing the crystal dome, chandelier, curved mezzanine & orchestra stage
    defaultCamPos: [0, 19.5, 33.5],
    defaultCamTarget: [0, 3.8, -4.5],
    topDownCamPos: [0, 50, 0.5],
    // Royal Box eye-level perspective gazing across the chandelier toward the Concert Grand Piano
    streetCamPos: [0, mezzY + 2.2, 15.2],
    streetCamTarget: [0, 3.2, -10.5],
    minDistance: 5,
    maxDistance: 72,
    dispose: () => rt.disposeAll(),
  };
}

// =============================================================================
// MAP 2: GRAND ANCIENT EARTH RELICS MUSEUM (58m × 46m · ZERO BUILDINGS INSIDE)
// =============================================================================

function buildGen1MechaSculpture(
  parent: THREE.Object3D,
  rt: ResourceTracker,
  contactShadowTex: THREE.Texture,
  x: number,
  z: number,
  castShadow: boolean
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = -Math.PI * 0.42;

  addContactShadow(g, rt, contactShadowTex, 6.2, 6.2, 0, 0.025, 0, 0.48);

  const plinthMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#181c2c', roughness: 0.52, metalness: 0.25 })
  );
  const armorMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#6b778c', roughness: 0.42, metalness: 0.76 })
  );
  const vintageTrimMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#c89b44', roughness: 0.34, metalness: 0.84 })
  );
  const jointMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#272c3a', roughness: 0.58, metalness: 0.65 })
  );
  const visorMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: '#38bdf8',
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.2,
    })
  );

  // Hexagonal stepped museum plinth
  cyl(g, rt, 2.85, 3.15, 0.55, 6, plinthMat, 0, 0.275, 0, castShadow);
  cyl(g, rt, 2.45, 2.65, 0.42, 6, plinthMat, 0, 0.76, 0, castShadow);
  const plinthRing = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(2.55, 0.045, 8, 6)), visorMat);
  plinthRing.rotation.x = Math.PI / 2;
  plinthRing.position.y = 0.98;
  g.add(plinthRing);

  const baseY = 0.97;

  // Heavy articulated Mecha legs (boots, calves, knees, thighs)
  for (const sx of [-0.78, 0.78]) {
    box(g, rt, 0.72, 0.36, 1.18, jointMat, sx, baseY + 0.18, 0.12, castShadow);
    box(g, rt, 0.56, 1.48, 0.64, armorMat, sx, baseY + 1.08, 0, castShadow);
    box(g, rt, 0.62, 0.34, 0.72, vintageTrimMat, sx, baseY + 1.88, 0.08, false);
    box(g, rt, 0.54, 1.28, 0.6, armorMat, sx, baseY + 2.62, 0, castShadow);
  }

  // Pelvis & exposed antique hydraulic waist pistons
  box(g, rt, 2.05, 0.62, 1.05, jointMat, 0, baseY + 3.45, 0, castShadow);
  for (const px of [-0.45, 0.45]) {
    cyl(g, rt, 0.09, 0.09, 0.85, 8, vintageTrimMat, px, baseY + 3.92, 0.32, false);
  }

  // Broad armored chest + glowing antique Generation-I core reactor
  box(g, rt, 2.48, 1.65, 1.38, armorMat, 0, baseY + 4.68, 0.04, castShadow);
  box(g, rt, 1.72, 0.95, 0.25, vintageTrimMat, 0, baseY + 4.78, 0.76, false);
  cyl(g, rt, 0.32, 0.32, 0.22, 16, visorMat, 0, baseY + 4.82, 0.86, false).rotation.x = Math.PI / 2;

  // Twin dorsal thruster backpack pods
  for (const bx of [-0.62, 0.62]) {
    box(g, rt, 0.64, 1.45, 0.65, jointMat, bx, baseY + 4.82, -0.82, castShadow);
    cyl(g, rt, 0.18, 0.26, 0.4, 10, vintageTrimMat, bx, baseY + 3.98, -0.86, false);
  }

  // Massive shoulder pauldrons & articulated arms
  for (const sx of [-1, 1]) {
    box(g, rt, 0.96, 0.86, 1.08, armorMat, sx * 1.66, baseY + 5.22, 0, castShadow);
    box(g, rt, 1.0, 0.16, 1.12, vintageTrimMat, sx * 1.66, baseY + 5.66, 0, false);
    cyl(g, rt, 0.24, 0.22, 1.25, 10, jointMat, sx * 1.72, baseY + 4.22, 0.08, castShadow);
    box(g, rt, 0.52, 1.24, 0.58, armorMat, sx * 1.78, baseY + 3.18, 0.24, castShadow);
  }

  // Ceremonial Founding War Rail-Halberd held upright in right hand
  cyl(g, rt, 0.065, 0.065, 6.2, 8, jointMat, 1.92, baseY + 3.2, 0.52, castShadow);
  box(g, rt, 0.14, 1.35, 0.42, vintageTrimMat, 1.92, baseY + 6.1, 0.62, false);

  // Vintage Mecha Head with glowing panoramic blue optic visor & V-crest antenna
  box(g, rt, 0.86, 0.78, 0.92, armorMat, 0, baseY + 5.96, 0.06, castShadow);
  box(g, rt, 0.72, 0.22, 0.14, visorMat, 0, baseY + 5.98, 0.51, false);
  for (const sx of [-1, 1]) {
    const fin = box(g, rt, 0.65, 0.08, 0.08, vintageTrimMat, sx * 0.34, baseY + 6.52, 0.25, false);
    fin.rotation.z = sx * 0.45;
  }

  parent.add(g);
}

function buildSuspendedWhaleFossil(
  parent: THREE.Object3D,
  rt: ResourceTracker
): void {
  const g = new THREE.Group();
  g.position.set(0, 11.4, -3.2);

  const boneMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e8dfc9',
      roughness: 0.76,
      metalness: 0.04,
      envMapIntensity: 0.35,
    })
  );
  const wireMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d8ad54',
      roughness: 0.3,
      metalness: 0.88,
    })
  );

  // Graceful 18-meter curving spine arcing overhead
  const spinePts = [
    new THREE.Vector3(-8.8, 0.4, -1.6),
    new THREE.Vector3(-4.5, 1.5, -0.3),
    new THREE.Vector3(0.0, 2.0, 0.6),
    new THREE.Vector3(4.8, 1.2, 0.2),
    new THREE.Vector3(9.0, -0.4, -1.2),
  ];
  const spineCurve = new THREE.CatmullRomCurve3(spinePts);
  const spineMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.TubeGeometry(spineCurve, 36, 0.24, 8, false)),
    boneMat
  );
  g.add(spineMesh);

  // Sculpted Whale Leviathan Skull & Mandible at the front (-X end)
  const skull = new THREE.Group();
  skull.position.set(-9.4, 0.15, -1.75);
  skull.rotation.set(0, -0.25, -0.15);
  const cranium = new THREE.Mesh(rt.trackGeo(new THREE.ConeGeometry(1.05, 3.6, 8)), boneMat);
  cranium.rotation.z = Math.PI / 2;
  cranium.scale.set(0.65, 1.0, 1.0);
  skull.add(cranium);
  for (const sz of [-0.55, 0.55]) {
    const jaw = box(skull, rt, 3.3, 0.18, 0.22, boneMat, -0.2, -0.58, sz, false);
    jaw.rotation.y = sz * 0.24;
  }
  g.add(skull);

  // 18 paired curving ribs along the thoracic section via procedural Tubes
  for (let i = 0; i < 14; i++) {
    const t = 0.14 + (i / 13) * 0.56;
    const p = spineCurve.getPoint(t);
    const span = Math.sin(((i + 0.5) / 14) * Math.PI) * 2.15 + 0.55;
    for (const side of [-1, 1]) {
      const ribCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(p.x, p.y, p.z),
        new THREE.Vector3(p.x + 0.18, p.y - span * 0.45, p.z + side * span),
        new THREE.Vector3(p.x + 0.25, p.y - span * 1.12, p.z + side * span * 0.38)
      );
      const rib = new THREE.Mesh(
        rt.trackGeo(new THREE.TubeGeometry(ribCurve, 10, 0.085, 6, false)),
        boneMat
      );
      g.add(rib);
    }
  }

  // Tail flukes at the +X end
  for (const sz of [-1, 1]) {
    const fluke = box(g, rt, 1.35, 0.12, 1.75, boneMat, 9.5, -0.55, -1.2 + sz * 0.95, false);
    fluke.rotation.y = sz * 0.35;
  }

  // 4 thin golden suspension cables anchoring the skeleton to the crystal dome overhead
  for (const t of [0.1, 0.38, 0.66, 0.92]) {
    const p = spineCurve.getPoint(t);
    cyl(g, rt, 0.025, 0.025, 8.8, 6, wireMat, p.x, p.y + 4.4, p.z, false);
  }

  parent.add(g);
}

export function buildGrandRelicMuseum3D(
  _spec: InteriorSceneSpec,
  charTokens: RealScaleCharacterToken[],
  maxAnisotropy: number,
  isSoftwareGl: boolean
): RealScaleSceneRig {
  const castShadow = !isSoftwareGl;
  const rt = createTracker();
  const root = new THREE.Group();
  const clickableMeshes: THREE.Object3D[] = [];
  const buildingHighlightBoxes = new Map<string, THREE.LineSegments>();
  const projectedAnchors: ProjectedAnchor[] = [];
  const characterRigs: CharacterRig[] = [];
  const animatedProps: AnimatedProp[] = [];

  const W = RELIC_MUSEUM_CONFIG.width; // 58m
  const D = RELIC_MUSEUM_CONFIG.depth; // 46m
  const vaultH = RELIC_MUSEUM_CONFIG.vaultHeight; // 21.5m

  const contactShadowTex = rt.trackTex(createSoftContactShadowTexture());
  const { map: marbleMap, bumpMap: marbleBump } = createDarkImperialMarbleTextures(
    rt,
    'museum',
    maxAnisotropy
  );
  const earthTex = createOldEarthGlobeTexture(rt, maxAnisotropy);
  const paintingStarryTex = createClassicalPaintingTexture(rt, 'starry', maxAnisotropy);
  const paintingSunsetTex = createClassicalPaintingTexture(rt, 'sunset', maxAnisotropy);
  const paintingSeaTex = createClassicalPaintingTexture(rt, 'sea', maxAnisotropy);
  const parchmentTex = createParchmentMapTexture(rt, maxAnisotropy);
  const velvetTex = createVelvetTexture(rt, '#6d1222', maxAnisotropy);

  // Core PBR Materials
  const floorMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: marbleMap,
      bumpMap: marbleBump,
      bumpScale: 0.02,
      roughness: 0.87,
      metalness: 0.06,
      envMapIntensity: 0.25,
    })
  );
  const goldMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d8ab50',
      roughness: 0.28,
      metalness: 0.88,
      envMapIntensity: 0.9,
    })
  );
  const darkMarbleMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#161b2a',
      roughness: 0.56,
      metalness: 0.16,
      envMapIntensity: 0.45,
    })
  );
  const creamMarbleMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e5dfd3',
      roughness: 0.42,
      metalness: 0.04,
      envMapIntensity: 0.4,
    })
  );
  const velvetMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: velvetTex,
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.2,
    })
  );
  const glassCaseMat = rt.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#d9f2ff',
      roughness: 0.1,
      metalness: 0.05,
      transmission: 0.72,
      transparent: true,
      opacity: 0.34,
      ior: 1.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const warmGlowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fff4d2',
      emissive: '#f59e0b',
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.15,
    })
  );
  const cyanGlowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#cffafe',
      emissive: '#38bdf8',
      emissiveIntensity: 0.78,
      roughness: 0.22,
      metalness: 0.15,
    })
  );
  const laserMat = rt.trackMat(
    new THREE.MeshBasicMaterial({
      color: '#fb7185',
      transparent: true,
      opacity: 0.62,
    })
  );

  // =========================================================================
  // 1) EXPANSIVE DARK MUSEUM FLOOR + COMPASS INLAY (ZERO BUILDINGS INSIDE!)
  // =========================================================================
  const floorMesh = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  floorMesh.userData = { clickKind: 'floor', floorLevel: 1 };
  root.add(floorMesh);

  // Crisp low perimeter stone frame
  box(root, rt, W + 1.2, 0.45, 0.7, darkMarbleMat, 0, 0.22, -D / 2 - 0.35, false);
  box(root, rt, W + 1.2, 0.45, 0.7, darkMarbleMat, 0, 0.22, D / 2 + 0.35, false);
  box(root, rt, 0.7, 0.45, D, darkMarbleMat, -W / 2 - 0.35, 0.22, 0, false);
  box(root, rt, 0.7, 0.45, D, darkMarbleMat, W / 2 + 0.35, 0.22, 0, false);

  // Grand central brass celestial compass rose mosaic inlaid flush in floor
  for (const r of [6.8, 10.6, 17.8]) {
    const ring = new THREE.Mesh(rt.trackGeo(new THREE.RingGeometry(r - 0.08, r + 0.08, 64)), goldMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.022;
    root.add(ring);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spoke = box(root, rt, 0.1, 0.02, 17.6, goldMat, 0, 0.02, 0, false);
    spoke.rotation.y = a;
  }

  // =========================================================================
  // 2) SOARING CRYSTAL ROTUNDA VAULT & 24 FLUTED PERIMETER COLUMNS (INSTANCED)
  // =========================================================================
  const domeMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.48)),
    glassCaseMat
  );
  domeMesh.scale.set(W * 0.51, vaultH, D * 0.51);
  domeMesh.position.set(0, 0.8, 0);
  root.add(domeMesh);

  // 12 architectural gold arch ribs + apex skylight ring
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 14; s++) {
      const phi = (s / 14) * (Math.PI * 0.46);
      pts.push(
        new THREE.Vector3(
          Math.cos(a) * W * 0.51 * Math.cos(phi),
          0.8 + Math.sin(phi) * vaultH,
          Math.sin(a) * D * 0.51 * Math.cos(phi)
        )
      );
    }
    root.add(
      new THREE.Mesh(
        rt.trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.2, 8, false)),
        goldMat
      )
    );
  }
  const topRing = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(4.2, 0.24, 10, 32)), goldMat);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.set(0, vaultH + 0.35, 0);
  root.add(topRing);

  // InstancedMesh: 24 grand perimeter fluted marble & gold-capital columns (completely open center!)
  const colShaftInst = new THREE.InstancedMesh(
    rt.trackGeo(new THREE.CylinderGeometry(0.46, 0.54, 9.4, 14)),
    darkMarbleMat,
    24
  );
  const colCapInst = new THREE.InstancedMesh(
    rt.trackGeo(new THREE.CylinderGeometry(0.68, 0.48, 0.48, 14)),
    goldMat,
    24
  );
  const colBaseInst = new THREE.InstancedMesh(
    rt.trackGeo(new THREE.CylinderGeometry(0.62, 0.72, 0.5, 14)),
    goldMat,
    24
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const cx = Math.cos(a) * (W * 0.47);
    const cz = Math.sin(a) * (D * 0.46);
    dummy.position.set(cx, 4.95, cz);
    dummy.rotation.set(0, a, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    colShaftInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(cx, 9.85, cz);
    dummy.updateMatrix();
    colCapInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(cx, 0.25, cz);
    dummy.updateMatrix();
    colBaseInst.setMatrixAt(i, dummy.matrix);
  }
  colShaftInst.instanceMatrix.needsUpdate = true;
  colCapInst.instanceMatrix.needsUpdate = true;
  colBaseInst.instanceMatrix.needsUpdate = true;
  colShaftInst.computeBoundingSphere();
  colCapInst.computeBoundingSphere();
  colBaseInst.computeBoundingSphere();
  root.add(colShaftInst, colCapInst, colBaseInst);

  // =========================================================================
  // 3) CENTERPIECE: MONUMENTAL OLD EARTH BRASS & HOLOGRAM GRAND ORRERY (0, 0)
  // =========================================================================
  addContactShadow(root, rt, contactShadowTex, 11.5, 11.5, 0, 0.025, 0, 0.46);
  cyl(root, rt, 4.6, 5.1, 0.46, 32, darkMarbleMat, 0, 0.23, 0, castShadow);
  cyl(root, rt, 3.6, 3.9, 0.44, 32, darkMarbleMat, 0, 0.68, 0, castShadow);
  cyl(root, rt, 3.7, 3.7, 0.07, 32, goldMat, 0, 0.91, 0, false);

  // Luminous projection emitter pedestal under Old Earth globe
  cyl(root, rt, 1.35, 1.65, 0.55, 24, goldMat, 0, 1.18, 0, castShadow);
  const emitRing = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(1.42, 0.06, 8, 28)), cyanGlowMat);
  emitRing.rotation.x = Math.PI / 2;
  emitRing.position.y = 1.46;
  root.add(emitRing);

  // Rotating Old Earth Globe (2.35m radius)
  const earthGlobe = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(2.35, 32, 24)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        map: earthTex,
        emissiveMap: earthTex,
        emissive: '#38bdf8',
        emissiveIntensity: 0.42,
        roughness: 0.35,
        metalness: 0.12,
      })
    )
  );
  earthGlobe.position.set(0, 4.55, 0);
  root.add(earthGlobe);
  animatedProps.push({ kind: 'spin', mesh: earthGlobe, speed: 0.22, angle: 0 });

  // 3 inclined counter-rotating brass astronomical meridian rings around Earth
  const orreryOuter = new THREE.Group();
  orreryOuter.position.set(0, 4.55, 0);
  const ring1 = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(3.15, 0.08, 10, 48)), goldMat);
  ring1.rotation.set(0.42, 0.2, 0);
  const ring2 = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(3.62, 0.065, 10, 48)), goldMat);
  ring2.rotation.set(-0.55, 0.6, 0.4);
  const ring3 = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(4.05, 0.055, 10, 48)), cyanGlowMat);
  ring3.rotation.set(Math.PI / 2.2, 0, 0.28);
  orreryOuter.add(ring1, ring2, ring3);
  // Miniature orbiting brass Moon
  const moon = new THREE.Mesh(rt.trackGeo(new THREE.SphereGeometry(0.32, 14, 14)), creamMarbleMat);
  moon.position.set(3.62, 0.65, 0);
  orreryOuter.add(moon);
  root.add(orreryOuter);
  animatedProps.push({ kind: 'spin', mesh: orreryOuter, speed: -0.18, angle: 0 });

  // =========================================================================
  // 4) SUSPENDED GIANT ANCIENT EARTH WHALE LEVIATHAN FOSSIL (OVERHEAD)
  // =========================================================================
  buildSuspendedWhaleFossil(root, rt);

  // =========================================================================
  // 5) WEST ISLAND (-16, -2): CLASSICAL ART, MARBLE STATUES & ANTIQUE PIANO
  // =========================================================================
  // Low open gallery dais (zero enclosed walls!)
  box(root, rt, 11.4, 0.24, 14.2, darkMarbleMat, -16.4, 0.12, -2.0, false);
  box(root, rt, 11.5, 0.05, 14.3, goldMat, -16.4, 0.25, -2.0, false);

  // Antique Mahogany Wooden Grand Piano on center of West Island
  buildCompositeGrandPiano(
    root,
    rt,
    contactShadowTex,
    'antique-mahogany',
    -15.4,
    0.26,
    -1.2,
    Math.PI * 0.42,
    1.08,
    castShadow
  );

  // 3 Free-Standing Gold-Framed Classical Oil Paintings on dark-marble monolith easels
  const paintings: { x: number; z: number; rotY: number; tex: THREE.CanvasTexture }[] = [
    { x: -20.2, z: -6.2, rotY: Math.PI * 0.36, tex: paintingStarryTex },
    { x: -20.8, z: -1.6, rotY: Math.PI * 0.5, tex: paintingSunsetTex },
    { x: -20.2, z: 3.0, rotY: Math.PI * 0.64, tex: paintingSeaTex },
  ];
  for (const pt of paintings) {
    const pg = new THREE.Group();
    pg.position.set(pt.x, 0.26, pt.z);
    pg.rotation.y = pt.rotY;
    // Open freestanding easel monolith (low & slim, never blocks the hall)
    box(pg, rt, 3.3, 3.6, 0.34, darkMarbleMat, 0, 1.8, 0, castShadow);
    box(pg, rt, 2.75, 2.15, 0.14, goldMat, 0, 2.2, 0.16, false);
    const canvasMesh = new THREE.Mesh(
      rt.trackGeo(new THREE.PlaneGeometry(2.45, 1.85)),
      rt.trackMat(new THREE.MeshStandardMaterial({ map: pt.tex, roughness: 0.6, metalness: 0.05 }))
    );
    canvasMesh.position.set(0, 2.2, 0.24);
    pg.add(canvasMesh);
    // Warm museum picture lamp bar
    box(pg, rt, 1.4, 0.08, 0.28, warmGlowMat, 0, 3.45, 0.32, false);
    root.add(pg);
  }

  // 2 Classical Sculpted Marble Busts/Statues on fluted pedestals
  for (const [sx, sz] of [
    [-13.5, -6.5],
    [-13.5, 3.2],
  ]) {
    cyl(root, rt, 0.55, 0.62, 1.5, 12, darkMarbleMat, sx, 1.0, sz, castShadow);
    cyl(root, rt, 0.62, 0.62, 0.08, 12, goldMat, sx, 1.78, sz, false);
    // Sculpted winged classical statue silhouette
    cyl(root, rt, 0.28, 0.36, 1.25, 12, creamMarbleMat, sx, 2.45, sz, castShadow);
    const statueHead = new THREE.Mesh(rt.trackGeo(new THREE.SphereGeometry(0.24, 14, 14)), creamMarbleMat);
    statueHead.position.set(sx, 3.32, sz);
    root.add(statueHead);
    // Sculpted marble wings
    for (const side of [-1, 1]) {
      const wing = box(root, rt, 0.12, 0.95, 0.55, creamMarbleMat, sx + side * 0.34, 2.85, sz - 0.15, false);
      wing.rotation.z = side * -0.35;
      wing.rotation.y = side * 0.4;
    }
  }

  // =========================================================================
  // 6) EAST ISLAND (+16, -2): GEN-I MECHA FRAME & FOUNDING FLEET MEMORIAL
  // =========================================================================
  box(root, rt, 11.4, 0.24, 14.2, darkMarbleMat, 16.4, 0.12, -2.0, false);
  box(root, rt, 11.5, 0.05, 14.3, goldMat, 16.4, 0.25, -2.0, false);

  buildGen1MechaSculpture(root, rt, contactShadowTex, 16.2, -1.8, castShadow);

  // Founding Fleet Memorial Hologram Stele behind Mecha
  const stele = new THREE.Group();
  stele.position.set(20.4, 0.26, -2.0);
  stele.rotation.y = -Math.PI / 2;
  box(stele, rt, 6.4, 0.5, 0.9, darkMarbleMat, 0, 0.25, 0, castShadow);
  box(stele, rt, 5.8, 3.8, 0.18, glassCaseMat, 0, 2.4, 0, false);
  box(stele, rt, 5.9, 0.12, 0.24, goldMat, 0, 4.32, 0, false);
  for (let row = 0; row < 5; row++) {
    box(stele, rt, 4.4, 0.07, 0.05, warmGlowMat, 0, 1.25 + row * 0.56, 0.12, false);
  }
  root.add(stele);

  // 2 Medal & Antique Pilot Helmet Vacuum Display Cases flanking the Mecha
  for (const cz of [-6.8, 2.8]) {
    box(root, rt, 1.5, 1.05, 1.5, darkMarbleMat, 13.4, 0.78, cz, castShadow);
    box(root, rt, 1.38, 1.35, 1.38, glassCaseMat, 13.4, 1.98, cz, false);
    box(root, rt, 1.44, 0.07, 1.44, goldMat, 13.4, 2.68, cz, false);
    const relic = new THREE.Mesh(rt.trackGeo(new THREE.SphereGeometry(0.32, 14, 14)), goldMat);
    relic.position.set(13.4, 1.72, cz);
    root.add(relic);
  }

  // =========================================================================
  // 7) NORTH-WEST ISLAND (-13, -14.5): ANCIENT SPACE CAPSULE & PAPER ARCHIVE
  // =========================================================================
  box(root, rt, 11.2, 0.24, 8.2, darkMarbleMat, -13.0, 0.12, -14.5, false);
  box(root, rt, 11.3, 0.05, 8.3, goldMat, -13.0, 0.25, -14.5, false);

  // Composite Pre-Collapse Orbital Re-entry Space Capsule on steel exhibition cradle
  const capsule = new THREE.Group();
  capsule.position.set(-14.6, 0.26, -14.8);
  capsule.rotation.y = 0.42;
  addContactShadow(capsule, rt, contactShadowTex, 4.8, 4.8, 0, 0.02, 0, 0.44);
  // Cradle legs
  for (const sx of [-1.2, 1.2]) {
    box(capsule, rt, 0.22, 0.85, 2.2, goldMat, sx, 0.42, 0, false);
  }
  const capsuleShellMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#7a8494', roughness: 0.48, metalness: 0.74 })
  );
  const scorchMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#2b221e', roughness: 0.85, metalness: 0.2 })
  );
  // Heat shield base + conical hull + docking collar + glowing porthole
  cyl(capsule, rt, 1.88, 1.68, 0.36, 20, scorchMat, 0, 0.92, 0, castShadow);
  cyl(capsule, rt, 0.78, 1.86, 2.65, 20, capsuleShellMat, 0, 2.42, 0, castShadow);
  cyl(capsule, rt, 0.86, 0.86, 0.42, 16, goldMat, 0, 3.88, 0, false);
  const porthole = new THREE.Mesh(rt.trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 16)), cyanGlowMat);
  porthole.rotation.x = Math.PI / 2 - 0.38;
  porthole.position.set(0, 2.45, 1.32);
  capsule.add(porthole);
  root.add(capsule);

  // 2 Climate-Controlled Vacuum Cases displaying Ancient Earth Parchment World Maps
  for (const [mx, mz] of [
    [-9.8, -12.6],
    [-9.8, -16.2],
  ]) {
    box(root, rt, 2.3, 0.98, 1.65, darkMarbleMat, mx, 0.75, mz, castShadow);
    const mapMesh = new THREE.Mesh(
      rt.trackGeo(new THREE.PlaneGeometry(1.92, 1.32)),
      rt.trackMat(new THREE.MeshStandardMaterial({ map: parchmentTex, roughness: 0.78 }))
    );
    mapMesh.rotation.x = -Math.PI / 2 + 0.18;
    mapMesh.position.set(mx, 1.35, mz);
    root.add(mapMesh);
    box(root, rt, 2.18, 0.82, 1.54, glassCaseMat, mx, 1.65, mz, false);
    box(root, rt, 2.24, 0.06, 1.6, goldMat, mx, 2.08, mz, false);
  }

  // =========================================================================
  // 8) NORTH-EAST ISLAND (+13, -14.5): LASER-PROTECTED IMPERIAL CROWN VAULT
  // (100% OPEN SEE-THROUGH LASER GRID — ZERO ENCLOSED BUILDING!)
  // =========================================================================
  box(root, rt, 10.6, 0.24, 8.2, darkMarbleMat, 13.0, 0.12, -14.5, false);
  box(root, rt, 10.7, 0.05, 8.3, goldMat, 13.0, 0.25, -14.5, false);

  const vaultG = new THREE.Group();
  vaultG.position.set(13.0, 0.26, -14.5);

  // Obsidian-gold central pedestal
  cyl(vaultG, rt, 1.2, 1.5, 1.35, 8, darkMarbleMat, 0, 0.675, 0, castShadow);
  cyl(vaultG, rt, 1.24, 1.24, 0.08, 8, goldMat, 0, 1.38, 0, false);

  // Rotating Composite Ancient Imperial Star Crown & Scepter
  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, 1.95, 0);
  const crownBand = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(0.46, 0.09, 10, 24)), goldMat);
  crownBand.rotation.x = Math.PI / 2;
  crownGroup.add(crownBand);
  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    const spike = new THREE.Mesh(rt.trackGeo(new THREE.ConeGeometry(0.09, 0.42, 6)), goldMat);
    spike.position.set(Math.cos(a) * 0.44, 0.24, Math.sin(a) * 0.44);
    crownGroup.add(spike);
  }
  const starGem = new THREE.Mesh(rt.trackGeo(new THREE.OctahedronGeometry(0.24, 0)), cyanGlowMat);
  starGem.position.set(0, 0.56, 0);
  crownGroup.add(starGem);
  vaultG.add(crownGroup);
  animatedProps.push({ kind: 'spin', mesh: crownGroup, speed: 0.48, angle: 0 });

  // 4 slender laser emitter pillars + translucent crisscross laser beam grid
  const cornerCoords: [number, number][] = [
    [-2.4, -2.4],
    [2.4, -2.4],
    [2.4, 2.4],
    [-2.4, 2.4],
  ];
  for (const [lx, lz] of cornerCoords) {
    cyl(vaultG, rt, 0.11, 0.14, 3.6, 8, darkMarbleMat, lx, 1.8, lz, false);
    cyl(vaultG, rt, 0.14, 0.14, 0.12, 8, goldMat, lx, 3.62, lz, false);
  }
  for (const ly of [0.95, 1.85, 2.75, 3.4]) {
    box(vaultG, rt, 4.8, 0.025, 0.025, laserMat, 0, ly, -2.4, false);
    box(vaultG, rt, 4.8, 0.025, 0.025, laserMat, 0, ly, 2.4, false);
    box(vaultG, rt, 0.025, 0.025, 4.8, laserMat, -2.4, ly, 0, false);
    box(vaultG, rt, 0.025, 0.025, 4.8, laserMat, 2.4, ly, 0, false);
  }
  root.add(vaultG);

  // =========================================================================
  // 9) SOUTH GRAND PROMENADE: VIEWING BENCHES, HOLOGRAM KIOSKS & STANCHIONS
  // =========================================================================
  // Curved museum viewing benches facing the Old Earth Orrery & Leviathan Fossil
  for (const bx of [-7.5, 0, 7.5]) {
    const bz = bx === 0 ? 13.8 : 12.6;
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    bg.rotation.y = bx === 0 ? 0 : bx < 0 ? 0.28 : -0.28;
    box(bg, rt, 3.6, 0.18, 1.05, velvetMat, 0, 0.52, 0, castShadow);
    box(bg, rt, 3.66, 0.06, 1.1, goldMat, 0, 0.42, 0, false);
    for (const lx of [-1.45, 1.45]) {
      box(bg, rt, 0.16, 0.42, 0.9, darkMarbleMat, lx, 0.21, 0, false);
    }
    root.add(bg);
  }

  // InstancedMesh: 32 Brass Stanchion Posts encircling the Central Orrery & Exhibition Islands
  const stanchionPos: [number, number][] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    stanchionPos.push([Math.cos(a) * 6.5, Math.sin(a) * 6.5]);
  }
  for (let i = 0; i < 8; i++) {
    stanchionPos.push([-10.2, -8.5 + i * 2.0]);
    stanchionPos.push([10.2, -8.5 + i * 2.0]);
  }
  const postInst = new THREE.InstancedMesh(
    rt.trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 0.98, 8)),
    goldMat,
    stanchionPos.length
  );
  const knobInst = new THREE.InstancedMesh(
    rt.trackGeo(new THREE.SphereGeometry(0.075, 8, 8)),
    goldMat,
    stanchionPos.length
  );
  stanchionPos.forEach(([sx, sz], idx) => {
    dummy.position.set(sx, 0.49, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    postInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(sx, 1.0, sz);
    dummy.updateMatrix();
    knobInst.setMatrixAt(idx, dummy.matrix);
  });
  postInst.instanceMatrix.needsUpdate = true;
  knobInst.instanceMatrix.needsUpdate = true;
  postInst.computeBoundingSphere();
  knobInst.computeBoundingSphere();
  root.add(postInst, knobInst);

  // Museum Gallery Spotlights (warm amber over artifacts, cool cyan on Orrery & Mecha)
  const orreryLight = new THREE.PointLight('#38bdf8', 1.65, 28, 1.7);
  orreryLight.position.set(0, 7.2, 0);
  const artLight = new THREE.PointLight('#fde68a', 1.35, 26, 1.8);
  artLight.position.set(-16, 8.8, -2);
  const mechaLight = new THREE.PointLight('#93c5fd', 1.35, 26, 1.8);
  mechaLight.position.set(16, 9.6, -2);
  const vaultLight = new THREE.PointLight('#fda4af', 1.15, 22, 1.8);
  vaultLight.position.set(13, 6.2, -14.5);
  root.add(orreryLight, artLight, mechaLight, vaultLight);

  // =========================================================================
  // 10) 6 INTERACTIVE HOTSPOTS + WALKABLE CHARACTERS
  // =========================================================================
  for (const hs of RELIC_MUSEUM_HOTSPOTS) {
    buildHotspotOrb(root, rt, hs, clickableMeshes, projectedAnchors);
  }
  for (const tok of charTokens) {
    characterRigs.push(
      buildHallCharacterRig(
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

  const moveReticle = new THREE.Mesh(
    rt.trackGeo(new THREE.RingGeometry(0.34, 0.5, 24)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#f59e0b',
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
    rt.trackMat(new THREE.LineBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.72 }))
  );
  moveLine.visible = false;
  root.add(moveLine);

  return {
    root,
    floorMesh,
    walkableFloors: [floorMesh],
    clickableMeshes,
    buildingHighlightBoxes,
    projectedAnchors,
    characterRigs,
    animatedProps,
    moveReticle,
    moveLine,
    sceneTheme: 'imperial-metro',
    boundsHalfW: W / 2 - 2.0,
    boundsHalfD: D / 2 - 2.0,
    // Sweeping 3/4 rotunda vista showing Orrery, overhead Leviathan Fossil, Art Wing & Gen-I Mecha!
    defaultCamPos: [0, 21.5, 36.5],
    defaultCamTarget: [0, 3.8, -2.5],
    topDownCamPos: [0, 52, 0.5],
    // Visitor eye-level walk looking up at the rotating Earth Orrery & Leviathan Fossil overhead
    streetCamPos: [0, 2.3, 15.8],
    streetCamTarget: [0, 5.2, -3.5],
    minDistance: 5,
    maxDistance: 74,
    dispose: () => rt.disposeAll(),
  };
}
