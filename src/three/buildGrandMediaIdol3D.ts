import * as THREE from 'three';
import type {
  InteriorSceneSpec,
  RealScaleCharacterToken,
  RoomHotspotDef,
} from '../utils/map3dRealScaleLogic';
import {
  BROADCAST_TOWER_CONFIG,
  BROADCAST_TOWER_HOTSPOTS,
  IDOL_STAGE_CONFIG,
  IDOL_STAGE_HOTSPOTS,
  type MediaIdolVenueKind,
} from '../utils/mediaIdolLogic';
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
  opacity = 0.44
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
// LIGHTING CONFIG (ANTI-GLARE DARK FLOORS · RESTRAINED BLOOM)
// =============================================================================

export function getGrandMediaIdolLightingConfig(
  kind: MediaIdolVenueKind
): ThemeLightingConfig {
  if (kind === 'broadcast') {
    return {
      bgHex: '#050a16',
      fogHex: '#070e1f',
      fogDensity: 0.0044,
      hemiSky: '#7dd3fc',
      hemiGround: '#0b1224',
      hemiIntensity: 0.56,
      sunColor: '#e0f2fe',
      sunIntensity: 1.24,
      sunPos: [20, 34, 16],
      bloomStrength: 0.14,
      bloomThreshold: 0.92,
      envIntensity: 0.44,
    };
  }
  return {
    bgHex: '#070614',
    fogHex: '#0b081e',
    fogDensity: 0.0042,
    hemiSky: '#f472b6',
    hemiGround: '#100a22',
    hemiIntensity: 0.54,
    sunColor: '#fce7f3',
    sunIntensity: 1.18,
    sunPos: [22, 36, 18],
    bloomStrength: 0.15,
    bloomThreshold: 0.92,
    envIntensity: 0.42,
  };
}

// =============================================================================
// PROCEDURAL CANVAS TEXTURES (100% PROCEDURAL · SRGB ALBEDO · LINEAR BUMP)
// =============================================================================

function createNocturnalTechFloorTextures(
  rt: ResourceTracker,
  variant: MediaIdolVenueKind,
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

  ctx.fillStyle = variant === 'broadcast' ? '#0f1626' : '#110e1f';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  const step = size / 4;
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const shade = ((gx * 5 + gy * 11) % 4) * 2;
      ctx.fillStyle =
        variant === 'broadcast'
          ? `rgb(${15 + shade}, ${22 + shade}, ${38 + shade})`
          : `rgb(${18 + shade}, ${14 + shade}, ${32 + shade})`;
      ctx.fillRect(gx * step + 2, gy * step + 2, step - 4, step - 4);
    }
  }

  // Subtle brushed micro-texture & panel bevel lines
  ctx.strokeStyle =
    variant === 'broadcast'
      ? 'rgba(56, 189, 248, 0.16)'
      : 'rgba(244, 114, 182, 0.14)';
  ctx.lineWidth = 2;
  bctx.strokeStyle = '#585858';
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
  map.repeat.set(7, 6);
  map.anisotropy = maxAnisotropy;

  const bumpMap = rt.trackTex(new THREE.CanvasTexture(bc));
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(7, 6);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function createBroadcastWallTexture(
  rt: ResourceTracker,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 1024, 384);
  g.addColorStop(0, '#07142b');
  g.addColorStop(0.5, '#0b2244');
  g.addColorStop(1, '#08152e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 384);

  // Grid backdrop
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 1024; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 384);
    ctx.stroke();
  }
  for (let y = 0; y < 384; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Left panel: Live Quang Não Rating Bars
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fillRect(28, 36, 250, 245);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 36, 250, 245);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('LIVE QUANG NÃO', 44, 68);
  for (let b = 0; b < 7; b++) {
    const bh = 55 + ((b * 37) % 125);
    ctx.fillStyle = b % 2 === 0 ? '#22d3ee' : '#a855f7';
    ctx.fillRect(46 + b * 31, 258 - bh, 20, bh);
  }

  // Center hero panel: STAR EMPIRE NEWS LIVE
  ctx.fillStyle = 'rgba(12, 24, 48, 0.8)';
  ctx.fillRect(304, 36, 416, 245);
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(304, 36, 416, 245);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(326, 56, 78, 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('ON AIR', 338, 76);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('ĐÀI TRUYỀN THÔNG ĐẾ ĐÔ', 326, 134);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '18px monospace';
  ctx.fillText('UPLINK: 99.98% · 14.2B VIEWERS', 326, 174);
  // Stylized signal waveform
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= 360; x += 8) {
    const wy = 232 + Math.sin(x * 0.08) * 18 * Math.cos(x * 0.02);
    if (x === 0) ctx.moveTo(326 + x, wy);
    else ctx.lineTo(326 + x, wy);
  }
  ctx.stroke();

  // Right panel: Top Idol & Mecha Trending
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fillRect(746, 36, 250, 245);
  ctx.strokeStyle = '#f472b6';
  ctx.lineWidth = 2;
  ctx.strokeRect(746, 36, 250, 245);
  ctx.fillStyle = '#f9a8d4';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('TRENDING #1', 764, 68);
  const rows = ['#1 IDOL NOVA 360', '#2 PRENN CUP S-RANK', '#3 DE TINH GALA', '#4 SKYPORT EXPRESS'];
  ctx.font = '15px monospace';
  rows.forEach((lbl, idx) => {
    ctx.fillStyle = idx === 0 ? '#fde047' : '#cbd5e1';
    ctx.fillText(lbl, 764, 112 + idx * 38);
  });

  // Bottom Breaking News ticker ribbon
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 314, 1024, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('✦ TIN NÓNG ĐẾ TINH · PHÁT SÓNG TRỰC TIẾP TOÀN TINH HỆ · ĐÊM DIỄN IDOL 360° ĐẠT KỶ LỤC DONATE ✦', 36, 344);

  const tex = rt.trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createIdolStageLedTexture(
  rt: ResourceTracker,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#120b24';
  ctx.fillRect(0, 0, 512, 512);

  // Concentric neon concert stage rings
  const rings: [number, string][] = [
    [235, '#ec4899'],
    [182, '#38bdf8'],
    [125, '#f59e0b'],
    [72, '#f472b6'],
  ];
  for (const [r, col] of rings) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Starburst radial beams
  ctx.strokeStyle = 'rgba(244, 114, 182, 0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * 56, 256 + Math.sin(a) * 56);
    ctx.lineTo(256 + Math.cos(a) * 242, 256 + Math.sin(a) * 242);
    ctx.stroke();
  }

  const tex = rt.trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createIdolDonateBannerTexture(
  rt: ResourceTracker,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 1024, 0);
  g.addColorStop(0, '#3b0764');
  g.addColorStop(0.33, '#831843');
  g.addColorStop(0.66, '#0c4a6e');
  g.addColorStop(1, '#3b0764');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle = '#f472b6';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 8, 1016, 240);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('★ IDOL 360° LIVE · DONATE: 88,450,000 CR ★', 84, 96);

  ctx.fillStyle = '#bae6fd';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('TOP FANCLUB: #1 STARLIGHT  ·  #2 VALOIS VIP  ·  #3 NOVA WING', 72, 168);

  // Equalizer bars along bottom
  for (let i = 0; i < 42; i++) {
    const h = 14 + ((i * 19) % 42);
    ctx.fillStyle = i % 3 === 0 ? '#f472b6' : i % 3 === 1 ? '#22d3ee' : '#fbbf24';
    ctx.fillRect(18 + i * 24, 242 - h, 14, h);
  }

  const tex = rt.trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

// =============================================================================
// SHARED HOTSPOT ORB & WALKABLE CHARACTER RIG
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
      emissiveIntensity: 0.8,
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
        opacity: 0.84,
      })
    )
  );
  ring.rotation.x = Math.PI / 2;
  g.add(ring);

  const hitSphere = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(0.76, 10, 8)),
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

function buildVenueCharacterRig(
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

  const baseRing = new THREE.Mesh(
    rt.trackGeo(new THREE.RingGeometry(0.32, 0.44, 24)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        color: tok.color,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      })
    )
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.035;
  g.add(baseRing);

  const outfitMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: tok.color, roughness: 0.5, metalness: 0.18 })
  );
  const darkPantsMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#171d2f', roughness: 0.74, metalness: 0.1 })
  );
  const skinMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#f1d3be', roughness: 0.62, metalness: 0.02 })
  );

  const ud = { kind: 'character', characterId: tok.character.id };

  const legH = h * 0.46;
  const leftLeg = cyl(g, rt, 0.075, 0.065, legH, 10, darkPantsMat, -0.095, legH / 2, 0, castShadow);
  const rightLeg = cyl(g, rt, 0.075, 0.065, legH, 10, darkPantsMat, 0.095, legH / 2, 0, castShadow);
  leftLeg.userData = ud;
  rightLeg.userData = ud;
  clickableMeshes.push(leftLeg, rightLeg);

  const torsoH = h * 0.34;
  const torso = cyl(g, rt, 0.18, 0.145, torsoH, 12, outfitMat, 0, legH + torsoH / 2, 0, castShadow);
  torso.userData = ud;
  clickableMeshes.push(torso);

  const armH = h * 0.31;
  cyl(g, rt, 0.055, 0.048, armH, 8, outfitMat, -0.23, legH + torsoH - armH / 2, 0, castShadow);
  cyl(g, rt, 0.055, 0.048, armH, 8, outfitMat, 0.23, legH + torsoH - armH / 2, 0, castShadow);

  const headR = h * 0.105;
  const head = new THREE.Mesh(rt.trackGeo(new THREE.SphereGeometry(headR, 14, 14)), skinMat);
  head.position.set(0, legH + torsoH + headR * 1.05, 0);
  head.castShadow = castShadow;
  head.userData = ud;
  g.add(head);
  clickableMeshes.push(head);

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
// COMPOSITE HERO PROP: ROBOTIC BROADCAST STUDIO CAMERA JIB CRANE
// =============================================================================

function buildBroadcastCameraJib(
  parent: THREE.Object3D,
  rt: ResourceTracker,
  x: number,
  z: number,
  rotY: number,
  castShadow: boolean
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const steelMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#273248', roughness: 0.42, metalness: 0.78 })
  );
  const chromeMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.25, metalness: 0.9 })
  );
  const tallyMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fda4af',
      emissive: '#ef4444',
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );

  // Rolling studio dolly base + tripod column
  cyl(g, rt, 0.68, 0.76, 0.26, 12, steelMat, 0, 0.13, 0, castShadow);
  cyl(g, rt, 0.16, 0.22, 1.55, 10, chromeMat, 0, 0.95, 0, castShadow);

  // Angled jib boom arm + counterweight
  const arm = box(g, rt, 0.14, 0.16, 3.6, steelMat, 0, 2.15, 0.65, castShadow);
  arm.rotation.x = -0.32;
  box(g, rt, 0.44, 0.34, 0.48, steelMat, 0, 1.52, -0.98, false);

  // Studio 8K broadcast camera head + matte lens + glowing red ON-AIR tally light
  box(g, rt, 0.42, 0.36, 0.62, steelMat, 0, 2.75, 2.25, castShadow);
  cyl(g, rt, 0.14, 0.11, 0.36, 12, chromeMat, 0, 2.75, 2.68, false).rotation.x = Math.PI / 2;
  box(g, rt, 0.16, 0.08, 0.08, tallyMat, 0, 2.98, 2.38, false);

  parent.add(g);
}

// =============================================================================
// MAP 1: GRAND BROADCAST TOWER & NEWSROOM (58m × 46m · ZERO BUILDINGS INSIDE)
// =============================================================================

export function buildGrandBroadcastTower3D(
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

  const W = BROADCAST_TOWER_CONFIG.width; // 58m
  const D = BROADCAST_TOWER_CONFIG.depth; // 46m
  const domeH = BROADCAST_TOWER_CONFIG.domeHeight; // 22m
  const mezzY = BROADCAST_TOWER_CONFIG.mezzanineY; // 5.8m

  const contactShadowTex = rt.trackTex(createSoftContactShadowTexture());
  const { map: floorMap, bumpMap: floorBump } = createNocturnalTechFloorTextures(
    rt,
    'broadcast',
    maxAnisotropy
  );
  const wallScreenTex = createBroadcastWallTexture(rt, maxAnisotropy);

  // Core PBR Materials (anti-glare dark floor + titanium + glowing cyan/amber broadcast cues)
  const floorMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: floorMap,
      bumpMap: floorBump,
      bumpScale: 0.02,
      roughness: 0.87,
      metalness: 0.06,
      envMapIntensity: 0.25,
    })
  );
  const titaniumMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#1b2438', roughness: 0.42, metalness: 0.72 })
  );
  const chromeMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.26, metalness: 0.86 })
  );
  const cyanGlowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#cffafe',
      emissive: '#22d3ee',
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.15,
    })
  );
  const violetGlowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e9d5ff',
      emissive: '#a855f7',
      emissiveIntensity: 0.78,
      roughness: 0.22,
      metalness: 0.15,
    })
  );
  const amberGlowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: '#f59e0b',
      emissiveIntensity: 0.82,
      roughness: 0.22,
      metalness: 0.15,
    })
  );
  const glassDomeMat = rt.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#bae6fd',
      roughness: 0.14,
      metalness: 0.08,
      transmission: 0.62,
      transparent: true,
      opacity: 0.28,
      ior: 1.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  // =========================================================================
  // 1) EXPANSIVE DARK TECH FLOOR + CAMERA TRACK RINGS (ZERO BUILDINGS INSIDE)
  // =========================================================================
  const floorMesh = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Crisp low perimeter titanium framing curb
  box(root, rt, W + 1.2, 0.42, 0.7, titaniumMat, 0, 0.21, -D / 2 - 0.35, false);
  box(root, rt, W + 1.2, 0.42, 0.7, titaniumMat, 0, 0.21, D / 2 + 0.35, false);
  box(root, rt, 0.7, 0.42, D, titaniumMat, -W / 2 - 0.35, 0.21, 0, false);
  box(root, rt, 0.7, 0.42, D, titaniumMat, W / 2 + 0.35, 0.21, 0, false);

  // Glowing floor broadcast guide rings & circular dolly rail around the central News Desk
  for (const [r, mat] of [
    [6.6, cyanGlowMat],
    [9.4, chromeMat],
    [15.8, cyanGlowMat],
  ] as [number, THREE.Material][]) {
    const ring = new THREE.Mesh(rt.trackGeo(new THREE.RingGeometry(r - 0.07, r + 0.07, 64)), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.025, -1.2);
    root.add(ring);
  }

  // =========================================================================
  // 2) SOARING GLASS-TITANIUM BROADCAST ROTUNDA DOME & ORBITAL ANTENNA HALO
  // =========================================================================
  const domeMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.48)),
    glassDomeMat
  );
  domeMesh.scale.set(W * 0.51, domeH, D * 0.51);
  domeMesh.position.set(0, 0.8, 0);
  root.add(domeMesh);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 14; s++) {
      const phi = (s / 14) * (Math.PI * 0.46);
      pts.push(
        new THREE.Vector3(
          Math.cos(a) * W * 0.51 * Math.cos(phi),
          0.8 + Math.sin(phi) * domeH,
          Math.sin(a) * D * 0.51 * Math.cos(phi)
        )
      );
    }
    root.add(
      new THREE.Mesh(
        rt.trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.2, 8, false)),
        titaniumMat
      )
    );
    const px = Math.cos(a) * (W * 0.48);
    const pz = Math.sin(a) * (D * 0.47);
    cyl(root, rt, 0.42, 0.5, 8.6, 10, titaniumMat, px, 4.3, pz, castShadow);
    box(root, rt, 0.14, 7.6, 0.14, cyanGlowMat, px * 0.96, 4.4, pz * 0.96, false);
  }

  // Spinning Orbital Broadcast Signal Halo suspended beneath the dome apex
  const signalHalo = new THREE.Group();
  signalHalo.position.set(0, 15.8, -1.2);
  const halo1 = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(6.8, 0.14, 10, 48)), chromeMat);
  halo1.rotation.x = Math.PI / 2;
  const halo2 = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(5.2, 0.08, 8, 40)), cyanGlowMat);
  halo2.rotation.set(Math.PI / 2 + 0.16, 0, 0);
  const halo3 = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(3.4, 0.08, 8, 36)), violetGlowMat);
  halo3.rotation.set(Math.PI / 2 - 0.18, 0, 0);
  signalHalo.add(halo1, halo2, halo3);
  root.add(signalHalo);
  animatedProps.push({ kind: 'spin', mesh: signalHalo, speed: 0.24, angle: 0 });

  // =========================================================================
  // 3) PANORAMIC CURVED 28M BROADCAST LED WALL (NORTH ARC — OPEN CONCAVE)
  // =========================================================================
  const ledWallGeo = rt.trackGeo(
    new THREE.CylinderGeometry(20.5, 20.5, 7.4, 36, 1, true, Math.PI * 0.72, Math.PI * 0.56)
  );
  const ledWallMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: wallScreenTex,
      emissiveMap: wallScreenTex,
      emissive: '#ffffff',
      emissiveIntensity: 0.65,
      roughness: 0.35,
      metalness: 0.1,
      side: THREE.DoubleSide,
    })
  );
  const ledWall = new THREE.Mesh(ledWallGeo, ledWallMat);
  ledWall.position.set(0, 4.4, 2.2);
  root.add(ledWall);

  // Curved titanium LED bezel ribs top & bottom
  for (const by of [0.65, 8.15]) {
    const bezel = new THREE.Mesh(
      rt.trackGeo(new THREE.TorusGeometry(20.5, 0.18, 8, 36, Math.PI * 0.56)),
      titaniumMat
    );
    bezel.rotation.x = Math.PI / 2;
    bezel.rotation.z = Math.PI * 1.22;
    bezel.position.set(0, by, 2.2);
    root.add(bezel);
  }

  // =========================================================================
  // 4) CENTERPIECE: 360° IMPERIAL NEWS ANCHOR DESK, HOLOGRAM GLOBE & 4 JIB CAMERAS
  // =========================================================================
  addContactShadow(root, rt, contactShadowTex, 12.2, 12.2, 0, 0.025, -1.2, 0.48);
  // Multi-tiered circular studio stage plinth
  cyl(root, rt, 5.4, 5.8, 0.36, 36, titaniumMat, 0, 0.18, -1.2, castShadow);
  cyl(root, rt, 4.5, 4.8, 0.32, 36, titaniumMat, 0, 0.52, -1.2, castShadow);
  const daisRing = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(5.45, 0.06, 8, 48)), cyanGlowMat);
  daisRing.rotation.x = Math.PI / 2;
  daisRing.position.set(0, 0.38, -1.2);
  root.add(daisRing);

  // Sweeping curved obsidian-glass News Anchor Desk (240° arc)
  const deskGeo = rt.trackGeo(
    new THREE.CylinderGeometry(3.25, 3.05, 0.92, 28, 1, false, -Math.PI * 0.65, Math.PI * 1.3)
  );
  const desk = new THREE.Mesh(deskGeo, titaniumMat);
  desk.position.set(0, 1.14, -1.2);
  desk.castShadow = castShadow;
  root.add(desk);
  const deskTop = new THREE.Mesh(
    rt.trackGeo(new THREE.TorusGeometry(3.18, 0.075, 8, 32, Math.PI * 1.3)),
    cyanGlowMat
  );
  deskTop.rotation.x = Math.PI / 2;
  deskTop.rotation.z = Math.PI * 0.85;
  deskTop.position.set(0, 1.62, -1.2);
  root.add(deskTop);

  // 3 Anchor broadcast swivel chairs + desk glass teleprompter tablets
  for (const ang of [-0.55, 0, 0.55]) {
    const cx = Math.sin(ang) * 1.95;
    const cz = -1.2 - Math.cos(ang) * 1.95;
    cyl(root, rt, 0.36, 0.38, 0.14, 12, titaniumMat, cx, 1.12, cz, false);
    cyl(root, rt, 0.06, 0.14, 0.45, 8, chromeMat, cx, 0.88, cz, false);
    box(root, rt, 0.68, 0.72, 0.12, titaniumMat, cx - Math.sin(ang) * 0.3, 1.54, cz + Math.cos(ang) * 0.3, false);
  }

  // Rotating Holographic Breaking-News Empire Globe floating above the center of the desk
  const newsGlobe = new THREE.Group();
  newsGlobe.position.set(0, 3.6, -1.2);
  const coreWire = new THREE.Mesh(
    rt.trackGeo(new THREE.IcosahedronGeometry(1.18, 2)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 0.75,
        wireframe: true,
        transparent: true,
        opacity: 0.72,
      })
    )
  );
  const tickerRing = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(1.75, 0.055, 8, 36)), amberGlowMat);
  tickerRing.rotation.set(Math.PI / 2.3, 0.2, 0);
  newsGlobe.add(coreWire, tickerRing);
  root.add(newsGlobe);
  animatedProps.push({ kind: 'spin', mesh: newsGlobe, speed: 0.36, angle: 0 });

  // 4 Composite Robotic Studio Jib Camera Cranes orbiting the circular dolly rail
  const jibAngles = [Math.PI * 0.22, Math.PI * 0.78, Math.PI * 1.22, Math.PI * 1.78];
  for (const a of jibAngles) {
    const jx = Math.cos(a) * 9.4;
    const jz = -1.2 + Math.sin(a) * 9.4;
    buildBroadcastCameraJib(root, rt, jx, jz, Math.atan2(-jx, -1.2 - jz), castShadow);
  }

  // =========================================================================
  // 5) OPEN THEMATIC MEDIA ISLANDS (TALKSHOW · SATELLITE UPLINK · PRESS)
  // =========================================================================
  // West Island (-16.8, -2.5): Live Talkshow & Podcast Lounge (open curved glass baffle)
  cyl(root, rt, 4.8, 5.1, 0.24, 24, titaniumMat, -16.8, 0.12, -2.5, false);
  const talkRing = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(4.85, 0.05, 8, 32)), violetGlowMat);
  talkRing.rotation.x = Math.PI / 2;
  talkRing.position.set(-16.8, 0.26, -2.5);
  root.add(talkRing);
  // Semicircular plush sofa + glass coffee table + glowing studio ring lights
  const sofaMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: '#4c1d58', roughness: 0.85 }));
  for (let s = 0; s < 5; s++) {
    const a = -Math.PI * 0.4 + (s / 4) * Math.PI * 0.8;
    const sx = -16.8 - Math.cos(a) * 2.55;
    const sz = -2.5 + Math.sin(a) * 2.55;
    const seat = box(root, rt, 1.15, 0.52, 0.95, sofaMat, sx, 0.5, sz, castShadow);
    seat.rotation.y = a;
  }
  cyl(root, rt, 1.15, 0.95, 0.48, 16, glassDomeMat, -16.2, 0.5, -2.5, false);
  // 2 studio LED ring lights on slender stands
  for (const rz of [-5.2, 0.4]) {
    cyl(root, rt, 0.04, 0.06, 2.4, 8, chromeMat, -13.6, 1.2, rz, false);
    const rl = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(0.45, 0.045, 8, 24)), amberGlowMat);
    rl.position.set(-13.6, 2.5, rz);
    rl.rotation.y = Math.PI / 2;
    root.add(rl);
  }

  // East Island (+16.8, -2.5): Orbital Satellite Uplink Crystal Core & 3 Ranking Totems
  cyl(root, rt, 4.8, 5.1, 0.24, 24, titaniumMat, 16.8, 0.12, -2.5, false);
  cyl(root, rt, 1.1, 1.45, 6.2, 12, glassDomeMat, 16.8, 3.35, -2.5, false);
  cyl(root, rt, 0.45, 0.45, 6.8, 10, cyanGlowMat, 16.8, 3.65, -2.5, false);
  const uplinkRings = new THREE.Group();
  uplinkRings.position.set(16.8, 3.8, -2.5);
  for (let k = 0; k < 3; k++) {
    const tr = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(1.7 + k * 0.3, 0.06, 8, 28)), violetGlowMat);
    tr.rotation.set(Math.PI / 2 + (k - 1) * 0.22, 0, k * 0.4);
    tr.position.y = (k - 1) * 1.2;
    uplinkRings.add(tr);
  }
  root.add(uplinkRings);
  animatedProps.push({ kind: 'spin', mesh: uplinkRings, speed: -0.42, angle: 0 });
  // 3 Donate/Viewership Hologram Totems
  for (const [tx, tz] of [
    [13.4, -6.2],
    [13.4, -2.5],
    [13.4, 1.2],
  ]) {
    box(root, rt, 0.9, 0.7, 0.9, titaniumMat, tx, 0.6, tz, castShadow);
    box(root, rt, 0.72, 2.4, 0.12, glassDomeMat, tx, 2.2, tz, false);
    box(root, rt, 0.64, 0.14, 0.16, amberGlowMat, tx, 3.35, tz, false);
  }

  // South-West Open Press Conference Podium (-13.5, 12.8)
  box(root, rt, 6.8, 0.28, 4.2, titaniumMat, -13.5, 0.14, 12.8, false);
  box(root, rt, 5.8, 2.8, 0.2, titaniumMat, -13.5, 1.68, 14.6, castShadow);
  box(root, rt, 5.4, 0.12, 0.24, cyanGlowMat, -13.5, 3.08, 14.6, false);
  box(root, rt, 1.35, 1.15, 0.75, titaniumMat, -13.5, 0.85, 12.4, castShadow);
  box(root, rt, 1.4, 0.08, 0.78, cyanGlowMat, -13.5, 1.45, 12.4, false);

  // =========================================================================
  // 6) WALKABLE DIRECTOR'S CONTROL MEZZANINE (LEVEL 2 AT Y = 5.8m)
  // =========================================================================
  const mezzShape = new THREE.Shape();
  mezzShape.absarc(0, 0, 22.8, -Math.PI * 0.06, Math.PI * 1.06, false);
  mezzShape.absarc(0, 0, 16.6, Math.PI * 1.06, -Math.PI * 0.06, true);
  mezzShape.closePath();

  const mezzGeo = rt.trackGeo(
    new THREE.ExtrudeGeometry(mezzShape, {
      depth: 0.5,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 2,
    })
  );
  mezzGeo.rotateX(Math.PI / 2);
  const mezzDeckMesh = new THREE.Mesh(mezzGeo, floorMat);
  mezzDeckMesh.position.set(0, mezzY, -1.2);
  mezzDeckMesh.receiveShadow = true;
  mezzDeckMesh.castShadow = castShadow;
  root.add(mezzDeckMesh);

  // Curved glass balustrade + cyan neon handrail + perimeter support columns
  const railPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 36; i++) {
    const a = -Math.PI * 0.06 + (i / 36) * (Math.PI * 1.12);
    const rx = Math.cos(a) * 16.75;
    const rz = -1.2 + Math.sin(a) * 16.75;
    railPts.push(new THREE.Vector3(rx, mezzY + 1.05, rz));
    if (i % 6 === 0) {
      cyl(root, rt, 0.22, 0.26, mezzY - 0.5, 10, titaniumMat, Math.cos(a) * 18.4, (mezzY - 0.5) / 2, -1.2 + Math.sin(a) * 18.4, castShadow);
    }
  }
  root.add(
    new THREE.Mesh(
      rt.trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 44, 0.08, 8, false)),
      cyanGlowMat
    )
  );

  // Director's Multi-Monitor Switching Consoles along South Mezzanine (y = 5.8m)
  for (let cIdx = -2; cIdx <= 2; cIdx++) {
    const ang = Math.PI * 0.5 + cIdx * 0.2;
    const cx = Math.cos(ang) * 18.2;
    const cz = -1.2 + Math.sin(ang) * 18.2;
    const cg = new THREE.Group();
    cg.position.set(cx, mezzY, cz);
    cg.rotation.y = Math.atan2(-cx, -1.2 - cz);
    box(cg, rt, 2.5, 0.92, 0.95, titaniumMat, 0, 0.46, 0, castShadow);
    box(cg, rt, 2.2, 0.65, 0.08, cyanGlowMat, 0, 1.32, 0.36, false);
    box(cg, rt, 1.8, 0.06, 0.42, amberGlowMat, 0, 0.96, -0.08, false);
    root.add(cg);
  }

  // Twin illuminated access stairs ascending to the Director Mezzanine
  for (const side of [-1, 1]) {
    for (let s = 0; s < 15; s++) {
      const frac = s / 14;
      const ang = (side === -1 ? Math.PI * 0.86 : Math.PI * 0.14) + side * frac * 0.28;
      const stX = Math.cos(ang) * 20.4;
      const stZ = -1.2 + Math.sin(ang) * 20.4;
      const stY = 0.25 + frac * (mezzY - 0.35);
      const step = box(root, rt, 2.4, 0.16, 0.78, s % 2 === 0 ? titaniumMat : cyanGlowMat, stX, stY, stZ, false);
      step.rotation.y = -ang;
    }
  }

  // Local Broadcast Studio Lighting
  const centerKey = new THREE.PointLight('#38bdf8', 1.65, 34, 1.65);
  centerKey.position.set(0, 10.5, -1.2);
  const wallLight = new THREE.PointLight('#60a5fa', 1.35, 30, 1.7);
  wallLight.position.set(0, 8.2, -13.5);
  const talkLight = new THREE.PointLight('#f472b6', 1.1, 24, 1.8);
  talkLight.position.set(-16.8, 6.2, -2.5);
  const uplinkLight = new THREE.PointLight('#a855f7', 1.15, 24, 1.8);
  uplinkLight.position.set(16.8, 6.8, -2.5);
  root.add(centerKey, wallLight, talkLight, uplinkLight);

  // =========================================================================
  // 7) 6 INTERACTIVE HOTSPOTS + WALKABLE CHARACTERS (LEVEL 1 & MEZZANINE L2!)
  // =========================================================================
  for (const hs of BROADCAST_TOWER_HOTSPOTS) {
    buildHotspotOrb(root, rt, hs, clickableMeshes, projectedAnchors);
  }
  for (const tok of charTokens) {
    characterRigs.push(
      buildVenueCharacterRig(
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
    rt.trackMat(new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.9, side: THREE.DoubleSide }))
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

  return {
    root,
    floorMesh,
    walkableFloors: [floorMesh, mezzDeckMesh],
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
    defaultCamPos: [0, 20.5, 35.5],
    defaultCamTarget: [0, 3.8, -3.5],
    topDownCamPos: [0, 52, 0.5],
    streetCamPos: [0, mezzY + 2.2, 15.6],
    streetCamTarget: [0, 3.2, -10.5],
    minDistance: 5,
    maxDistance: 74,
    dispose: () => rt.disposeAll(),
  };
}

// =============================================================================
// MAP 2: GRAND 360° IDOL CONCERT ARENA (60m × 52m · ZERO BUILDINGS INSIDE)
// =============================================================================

export function buildGrandIdolStage3D(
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

  const W = IDOL_STAGE_CONFIG.width; // 60m
  const D = IDOL_STAGE_CONFIG.depth; // 52m
  const domeH = IDOL_STAGE_CONFIG.domeHeight; // 24m
  const stageY = IDOL_STAGE_CONFIG.stageY; // 1.2m
  const vipY = IDOL_STAGE_CONFIG.vipBalconyY; // 6.4m

  const contactShadowTex = rt.trackTex(createSoftContactShadowTexture());
  const { map: floorMap, bumpMap: floorBump } = createNocturnalTechFloorTextures(
    rt,
    'idol',
    maxAnisotropy
  );
  const stageLedTex = createIdolStageLedTexture(rt, maxAnisotropy);
  const donateBannerTex = createIdolDonateBannerTexture(rt, maxAnisotropy);

  // Core Concert PBR Materials (anti-glare dark floor + cyber-glam pink/cyan/gold accents)
  const floorMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: floorMap,
      bumpMap: floorBump,
      bumpScale: 0.02,
      roughness: 0.88,
      metalness: 0.05,
      envMapIntensity: 0.24,
    })
  );
  const trussMat = rt.trackMat(
    new THREE.MeshStandardMaterial({ color: '#1b162e', roughness: 0.44, metalness: 0.74 })
  );
  const stageMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: stageLedTex,
      emissiveMap: stageLedTex,
      emissive: '#ffffff',
      emissiveIntensity: 0.46,
      roughness: 0.38,
      metalness: 0.2,
    })
  );
  const pinkNeonMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fbcfe8',
      emissive: '#ec4899',
      emissiveIntensity: 0.88,
      roughness: 0.2,
      metalness: 0.15,
    })
  );
  const cyanNeonMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#cffafe',
      emissive: '#22d3ee',
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.15,
    })
  );
  const goldNeonMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: '#f59e0b',
      emissiveIntensity: 0.84,
      roughness: 0.22,
      metalness: 0.25,
    })
  );
  const domeGlassMat = rt.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#e9d5ff',
      roughness: 0.14,
      metalness: 0.08,
      transmission: 0.62,
      transparent: true,
      opacity: 0.25,
      ior: 1.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  // =========================================================================
  // 1) EXPANSIVE DARK CONCERT ARENA FLOOR (ZERO BUILDINGS INSIDE)
  // =========================================================================
  const floorMesh = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  box(root, rt, W + 1.2, 0.45, 0.7, trussMat, 0, 0.22, -D / 2 - 0.35, false);
  box(root, rt, W + 1.2, 0.45, 0.7, trussMat, 0, 0.22, D / 2 + 0.35, false);
  box(root, rt, 0.7, 0.45, D, trussMat, -W / 2 - 0.35, 0.22, 0, false);
  box(root, rt, 0.7, 0.45, D, trussMat, W / 2 + 0.35, 0.22, 0, false);

  // =========================================================================
  // 2) SOARING CONCERT SKY-TRUSS DOME + SWEEPING VOLUMETRIC SPOTLIGHT BEAMS
  // =========================================================================
  const domeMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.48)),
    domeGlassMat
  );
  domeMesh.scale.set(W * 0.51, domeH, D * 0.51);
  domeMesh.position.set(0, 0.8, 0);
  root.add(domeMesh);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 14; s++) {
      const phi = (s / 14) * (Math.PI * 0.46);
      pts.push(
        new THREE.Vector3(
          Math.cos(a) * W * 0.51 * Math.cos(phi),
          0.8 + Math.sin(phi) * domeH,
          Math.sin(a) * D * 0.51 * Math.cos(phi)
        )
      );
    }
    root.add(
      new THREE.Mesh(
        rt.trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.22, 8, false)),
        trussMat
      )
    );
  }

  // Overhead circular concert truss & sweeping soft laser spotlight cones
  const beamRig = new THREE.Group();
  beamRig.position.set(0, 16.5, 0);
  const trussRing = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(13.5, 0.24, 8, 48)), trussMat);
  trussRing.rotation.x = Math.PI / 2;
  beamRig.add(trussRing);
  const beamMatPink = rt.trackMat(
    new THREE.MeshBasicMaterial({
      color: '#f472b6',
      transparent: true,
      opacity: 0.09,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const beamMatCyan = rt.trackMat(
    new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.09,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  for (let b = 0; b < 8; b++) {
    const a = (b / 8) * Math.PI * 2;
    const cone = new THREE.Mesh(
      rt.trackGeo(new THREE.ConeGeometry(2.6, 17.5, 14, 1, true)),
      b % 2 === 0 ? beamMatPink : beamMatCyan
    );
    cone.position.set(Math.cos(a) * 8.2, -7.8, Math.sin(a) * 8.2);
    cone.rotation.z = Math.cos(a) * 0.45;
    cone.rotation.x = -Math.sin(a) * 0.45;
    beamRig.add(cone);
  }
  root.add(beamRig);
  animatedProps.push({ kind: 'spin', mesh: beamRig, speed: 0.14, angle: 0 });

  // =========================================================================
  // 3) SUSPENDED 360° LIVE DONATE LEADERBOARD & IDOL BILLBOARD RING (ANIMATED)
  // =========================================================================
  const donateRingGroup = new THREE.Group();
  donateRingGroup.position.set(0, 11.4, 0);
  const bannerCyl = new THREE.Mesh(
    rt.trackGeo(new THREE.CylinderGeometry(8.2, 8.2, 2.4, 48, 1, true)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        map: donateBannerTex,
        emissiveMap: donateBannerTex,
        emissive: '#ffffff',
        emissiveIntensity: 0.62,
        roughness: 0.3,
        side: THREE.DoubleSide,
      })
    )
  );
  const topRim = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(8.25, 0.11, 8, 48)), pinkNeonMat);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = 1.24;
  const botRim = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(8.25, 0.11, 8, 48)), cyanNeonMat);
  botRim.rotation.x = Math.PI / 2;
  botRim.position.y = -1.24;
  donateRingGroup.add(bannerCyl, topRim, botRim);
  root.add(donateRingGroup);
  animatedProps.push({ kind: 'spin', mesh: donateRingGroup, speed: -0.2, angle: 0 });

  // =========================================================================
  // 4) CENTERPIECE: 360° HYDRAULIC MAIN STAGE + 4 CROSS CATWALK RUNWAYS (+)
  // =========================================================================
  addContactShadow(root, rt, contactShadowTex, 18, 18, 0, 0.025, 0, 0.5);

  // Walkable circular main LED stage + 4 extending cross catwalk decks (ExtrudeGeometry cross+disc)
  const stageDeckMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.CylinderGeometry(6.8, 7.2, stageY, 40)),
    stageMat
  );
  stageDeckMesh.position.set(0, stageY / 2, 0);
  stageDeckMesh.receiveShadow = true;
  stageDeckMesh.castShadow = castShadow;
  root.add(stageDeckMesh);

  // Stage rim neon rings
  const stageRim1 = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(6.95, 0.09, 8, 48)), pinkNeonMat);
  stageRim1.rotation.x = Math.PI / 2;
  stageRim1.position.y = stageY + 0.04;
  root.add(stageRim1);

  // 4 Glowing Cross Catwalks (+X, -X, +Z, -Z) + outer satellite mini-stages
  const catwalks: THREE.Object3D[] = [stageDeckMesh];
  const armSpecs: [number, number, number, number][] = [
    [0, -10.4, 3.2, 10.6], // North arm
    [0, 10.4, 3.2, 10.6],  // South arm
    [-10.8, 0, 11.4, 3.2], // West arm
    [10.8, 0, 11.4, 3.2],  // East arm
  ];
  for (const [ax, az, aw, ad] of armSpecs) {
    const cw = box(root, rt, aw, stageY - 0.14, ad, trussMat, ax, (stageY - 0.14) / 2, az, castShadow);
    catwalks.push(cw);
    // Glowing neon runway edges
    if (aw < ad) {
      box(root, rt, 0.1, 0.08, ad, cyanNeonMat, ax - aw / 2, stageY - 0.1, az, false);
      box(root, rt, 0.1, 0.08, ad, cyanNeonMat, ax + aw / 2, stageY - 0.1, az, false);
    } else {
      box(root, rt, aw, 0.08, 0.1, cyanNeonMat, ax, stageY - 0.1, az - ad / 2, false);
      box(root, rt, aw, 0.08, 0.1, cyanNeonMat, ax, stageY - 0.1, az + ad / 2, false);
    }
  }
  // 4 Satellite B-Stage circular tips at the ends of the cross catwalks
  for (const [bx, bz] of [
    [0, -16.0],
    [0, 16.0],
    [-16.8, 0],
    [16.8, 0],
  ]) {
    const bStage = cyl(root, rt, 2.55, 2.75, stageY - 0.14, 24, stageMat, bx, (stageY - 0.14) / 2, bz, castShadow);
    catwalks.push(bStage);
    const bRim = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(2.6, 0.07, 8, 28)), goldNeonMat);
    bRim.rotation.x = Math.PI / 2;
    bRim.position.set(bx, stageY - 0.08, bz);
    root.add(bRim);
  }

  // Central Hydraulic Virtual Idol Hologram Prism & Rotating Starlight Halo
  cyl(root, rt, 2.2, 2.5, 0.42, 24, trussMat, 0, stageY + 0.21, 0, castShadow);
  const idolHoloGroup = new THREE.Group();
  idolHoloGroup.position.set(0, stageY + 2.8, 0);
  const starCore = new THREE.Mesh(
    rt.trackGeo(new THREE.OctahedronGeometry(1.15, 0)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fbcfe8',
        emissive: '#f472b6',
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.82,
        roughness: 0.12,
      })
    )
  );
  starCore.scale.set(0.75, 1.85, 0.75);
  const haloRingA = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(2.15, 0.06, 8, 36)), cyanNeonMat);
  haloRingA.rotation.set(0.6, 0.2, 0);
  const haloRingB = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(2.55, 0.05, 8, 36)), goldNeonMat);
  haloRingB.rotation.set(-0.55, 0.4, 0.35);
  idolHoloGroup.add(starCore, haloRingA, haloRingB);
  root.add(idolHoloGroup);
  animatedProps.push({ kind: 'spin', mesh: idolHoloGroup, speed: 0.46, angle: 0 });

  // 4 Concert Mic Stands & Stage Monitor Wedges around the central Idol pedestal
  for (let m = 0; m < 4; m++) {
    const a = (m / 4) * Math.PI * 2 + Math.PI / 4;
    const mx = Math.cos(a) * 4.4;
    const mz = Math.sin(a) * 4.4;
    cyl(root, rt, 0.025, 0.03, 1.48, 8, goldNeonMat, mx, stageY + 0.74, mz, false);
    const mon = box(root, rt, 0.72, 0.34, 0.48, trussMat, Math.cos(a) * 5.6, stageY + 0.17, Math.sin(a) * 5.6, false);
    mon.rotation.y = -a;
  }

  // =========================================================================
  // 5) 360° FAN ARENA & NEON LIGHTSTICK OCEAN (4 QUADRANTS · INSTANCEDMESH)
  // =========================================================================
  const fanSpots: { x: number; y: number; z: number; rotY: number; color: string }[] = [];
  const palette = ['#f472b6', '#38bdf8', '#fbbf24', '#c084fc'];
  const quadStarts = [0.14 * Math.PI, 0.64 * Math.PI, 1.14 * Math.PI, 1.64 * Math.PI];

  for (let q = 0; q < 4; q++) {
    const startA = quadStarts[q];
    for (let row = 0; row < 4; row++) {
      const r = 10.6 + row * 2.15;
      const tierY = row * 0.46;
      const count = 9 + row * 2;
      for (let j = 0; j < count; j++) {
        const a = startA + (j / (count - 1)) * (0.22 * Math.PI);
        const fx = Math.cos(a) * r;
        const fz = Math.sin(a) * r;
        fanSpots.push({
          x: fx,
          y: tierY,
          z: fz,
          rotY: Math.atan2(-fx, -fz),
          color: palette[(q + row + j) % palette.length],
        });
      }
    }
  }

  // Stepped curved arena riser tiers in all 4 quadrants
  for (let q = 0; q < 4; q++) {
    const a0 = quadStarts[q] - 0.03;
    const a1 = quadStarts[q] + 0.25 * Math.PI;
    for (const [rIn, rOut, hTier] of [
      [12.0, 14.2, 0.45],
      [14.2, 16.4, 0.92],
      [16.4, 18.8, 1.38],
    ]) {
      const rs = new THREE.Shape();
      rs.absarc(0, 0, rOut, a0, a1, false);
      rs.absarc(0, 0, rIn, a1, a0, true);
      rs.closePath();
      const rg = rt.trackGeo(new THREE.ExtrudeGeometry(rs, { depth: hTier, bevelEnabled: false }));
      rg.rotateX(Math.PI / 2);
      const rm = new THREE.Mesh(rg, trussMat);
      rm.position.y = hTier;
      rm.receiveShadow = true;
      root.add(rm);
    }
  }

  // InstancedMesh: Concert Seats + Glowing Multi-Color Fan Lightsticks!
  const seatInst = new THREE.InstancedMesh(
    rt.trackGeo(new THREE.BoxGeometry(0.65, 0.52, 0.58)),
    trussMat,
    fanSpots.length
  );
  const stickInst = new THREE.InstancedMesh(
    rt.trackGeo(new THREE.CylinderGeometry(0.055, 0.045, 0.62, 6)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
      })
    ),
    fanSpots.length
  );
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  fanSpots.forEach((f, idx) => {
    dummy.position.set(f.x, f.y + 0.28, f.z);
    dummy.rotation.set(0, f.rotY, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    seatInst.setMatrixAt(idx, dummy.matrix);

    // Lightstick raised enthusiastically above each fan seat
    dummy.position.set(f.x, f.y + 1.15, f.z);
    dummy.rotation.set(0.22, f.rotY, ((idx % 5) - 2) * 0.14);
    dummy.updateMatrix();
    stickInst.setMatrixAt(idx, dummy.matrix);
    cTmp.set(f.color);
    stickInst.setColorAt(idx, cTmp);
  });
  seatInst.instanceMatrix.needsUpdate = true;
  stickInst.instanceMatrix.needsUpdate = true;
  if (stickInst.instanceColor) stickInst.instanceColor.needsUpdate = true;
  seatInst.computeBoundingSphere();
  stickInst.computeBoundingSphere();
  root.add(seatInst, stickInst);

  // =========================================================================
  // 6) WALKABLE VIP SPONSOR & FANCLUB SKY-BALCONY (LEVEL 2 AT Y = 6.4m)
  // =========================================================================
  const vipShape = new THREE.Shape();
  vipShape.absarc(0, 0, 24.4, -Math.PI * 0.18, Math.PI * 1.18, false);
  vipShape.absarc(0, 0, 19.8, Math.PI * 1.18, -Math.PI * 0.18, true);
  vipShape.closePath();
  const vipGeo = rt.trackGeo(
    new THREE.ExtrudeGeometry(vipShape, {
      depth: 0.5,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 2,
    })
  );
  vipGeo.rotateX(Math.PI / 2);
  const vipBalconyMesh = new THREE.Mesh(vipGeo, floorMat);
  vipBalconyMesh.position.set(0, vipY, 0);
  vipBalconyMesh.receiveShadow = true;
  vipBalconyMesh.castShadow = castShadow;
  root.add(vipBalconyMesh);

  // Pink neon VIP sky-balcony rail + slender perimeter support columns
  const vipRailPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const a = -Math.PI * 0.18 + (i / 40) * (Math.PI * 1.36);
    vipRailPts.push(new THREE.Vector3(Math.cos(a) * 19.95, vipY + 1.05, Math.sin(a) * 19.95));
    if (i % 6 === 0) {
      cyl(root, rt, 0.24, 0.28, vipY - 0.5, 10, trussMat, Math.cos(a) * 21.8, (vipY - 0.5) / 2, Math.sin(a) * 21.8, castShadow);
    }
  }
  root.add(
    new THREE.Mesh(
      rt.trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vipRailPts), 48, 0.09, 8, false)),
      pinkNeonMat
    )
  );

  // VIP Champagne Lounge Tables along the Level 2 Sky-Balcony
  for (const ang of [Math.PI * 0.14, Math.PI * 0.32, Math.PI * 0.68, Math.PI * 0.86]) {
    const lx = Math.cos(ang) * 22.0;
    const lz = Math.sin(ang) * 22.0;
    cyl(root, rt, 0.82, 0.82, 0.08, 16, trussMat, lx, vipY + 0.88, lz, false);
    cyl(root, rt, 0.85, 0.85, 0.04, 16, goldNeonMat, lx, vipY + 0.85, lz, false);
    cyl(root, rt, 0.1, 0.35, 0.84, 10, trussMat, lx, vipY + 0.42, lz, false);
    cyl(root, rt, 0.14, 0.14, 0.3, 8, pinkNeonMat, lx, vipY + 1.06, lz, false);
  }

  // Open FOH Concert Sound/Laser Mixing Desk (South-East perimeter) & Fan-Sign Photo Arch
  const fohG = new THREE.Group();
  fohG.position.set(14.5, 0, 16.5);
  fohG.rotation.y = -Math.PI * 0.75;
  box(fohG, rt, 4.6, 1.05, 1.45, trussMat, 0, 0.52, 0, castShadow);
  box(fohG, rt, 4.2, 0.1, 0.9, cyanNeonMat, 0, 1.08, 0, false);
  box(fohG, rt, 3.8, 0.85, 0.08, pinkNeonMat, 0, 1.58, -0.52, false);
  root.add(fohG);

  // Concert Dramatic Local Point Lights
  const stagePink = new THREE.PointLight('#f472b6', 1.8, 34, 1.6);
  stagePink.position.set(0, 9.5, 0);
  const stageCyan = new THREE.PointLight('#38bdf8', 1.35, 30, 1.7);
  stageCyan.position.set(0, 6.2, 12);
  const stageGold = new THREE.PointLight('#fbbf24', 1.25, 28, 1.7);
  stageGold.position.set(0, 6.2, -12);
  root.add(stagePink, stageCyan, stageGold);

  // =========================================================================
  // 7) 6 INTERACTIVE HOTSPOTS + WALKABLE CHARACTERS (FLOOR + STAGE + VIP T2!)
  // =========================================================================
  for (const hs of IDOL_STAGE_HOTSPOTS) {
    buildHotspotOrb(root, rt, hs, clickableMeshes, projectedAnchors);
  }
  for (const tok of charTokens) {
    characterRigs.push(
      buildVenueCharacterRig(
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
    rt.trackMat(new THREE.MeshBasicMaterial({ color: '#f472b6', transparent: true, opacity: 0.9, side: THREE.DoubleSide }))
  );
  moveReticle.rotation.x = -Math.PI / 2;
  moveReticle.position.y = 0.05;
  moveReticle.visible = false;
  root.add(moveReticle);

  const lineGeo = rt.trackGeo(new THREE.BufferGeometry());
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.07, 0, 0, 0.07, 0], 3));
  const moveLine = new THREE.Line(
    lineGeo,
    rt.trackMat(new THREE.LineBasicMaterial({ color: '#f472b6', transparent: true, opacity: 0.72 }))
  );
  moveLine.visible = false;
  root.add(moveLine);

  return {
    root,
    floorMesh,
    walkableFloors: [floorMesh, ...catwalks, vipBalconyMesh],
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
    defaultCamPos: [0, 22.5, 38.5],
    defaultCamTarget: [0, 3.6, 0],
    topDownCamPos: [0, 56, 0.5],
    streetCamPos: [0, vipY + 2.1, 20.5],
    streetCamTarget: [0, 4.2, 0],
    minDistance: 5,
    maxDistance: 78,
    dispose: () => rt.disposeAll(),
  };
}
