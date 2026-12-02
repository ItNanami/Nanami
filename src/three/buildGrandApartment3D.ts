import * as THREE from 'three';
import type {
  InteriorSceneSpec,
  RealScaleCharacterToken,
  RoomHotspotDef,
} from '../utils/map3dRealScaleLogic';
import {
  APARTMENT_ATRIUM_CONFIG,
  APARTMENT_ATRIUM_HOTSPOTS,
  PENTHOUSE_LOFT_CONFIG,
  PENTHOUSE_LOFT_HOTSPOTS,
  type ApartmentVenueKind,
} from '../utils/apartmentComplexLogic';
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

// ============================================================================
// PROCEDURAL LUXURY NIGHT TEXTURES (ZERO EXTERNAL 404s, ANTI-GLARE DARK TONES)
// ============================================================================

function createDarkTravertineFloorTex(
  rt: ResourceTracker,
  maxAnisotropy: number
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#151923';
  ctx.fillRect(0, 0, size, size);

  const tiles = 4;
  const step = size / tiles;
  for (let gx = 0; gx < tiles; gx++) {
    for (let gy = 0; gy < tiles; gy++) {
      const shade = 20 + ((gx * 5 + gy * 7) % 9);
      ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 12})`;
      ctx.fillRect(gx * step + 3, gy * step + 3, step - 6, step - 6);

      // Subtle mineral stone veins
      ctx.strokeStyle = 'rgba(210, 175, 115, 0.06)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(gx * step + 12, gy * step + 22 + ((gx * 19) % 40));
      ctx.bezierCurveTo(
        gx * step + step * 0.4,
        gy * step + step * 0.3,
        gx * step + step * 0.65,
        gy * step + step * 0.72,
        gx * step + step - 10,
        gy * step + step - 18
      );
      ctx.stroke();

      // Grout & hairline brass corner inlay
      ctx.strokeStyle = 'rgba(6, 9, 15, 0.85)';
      ctx.lineWidth = 3;
      ctx.strokeRect(gx * step + 1.5, gy * step + 1.5, step - 3, step - 3);
    }
  }

  // Subtle warm brass hairline accent at grid intersection
  ctx.fillStyle = 'rgba(218, 172, 92, 0.28)';
  for (let gx = 0; gx <= tiles; gx++) {
    for (let gy = 0; gy <= tiles; gy++) {
      ctx.fillRect(gx * step - 3, gy * step - 3, 6, 6);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 7.5);
  map.anisotropy = maxAnisotropy;
  rt.trackTex(map);

  // Linear micro-relief bump map
  const bc = document.createElement('canvas');
  bc.width = 256;
  bc.height = 256;
  const bctx = bc.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);
  bctx.strokeStyle = '#383838';
  bctx.lineWidth = 4;
  for (let i = 0; i < 4; i++) {
    bctx.beginPath();
    bctx.moveTo(i * 64, 0);
    bctx.lineTo(i * 64, 256);
    bctx.moveTo(0, i * 64);
    bctx.lineTo(256, i * 64);
    bctx.stroke();
  }
  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(9, 7.5);
  bumpMap.anisotropy = maxAnisotropy;
  rt.trackTex(bumpMap);

  return { map, bumpMap };
}

function createSmokedOakFloorTex(
  rt: ResourceTracker,
  maxAnisotropy: number
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#17141a';
  ctx.fillRect(0, 0, size, size);

  const plankH = 32;
  const plankW = 128;
  for (let row = 0; row < size / plankH; row++) {
    const offset = (row % 2) * (plankW / 2);
    for (let col = -1; col <= size / plankW; col++) {
      const px = col * plankW + offset;
      const py = row * plankH;
      const tone = 24 + ((row * 7 + col * 11 + 20) % 10);
      ctx.fillStyle = `rgb(${tone + 7}, ${tone + 1}, ${tone - 2})`;
      ctx.fillRect(px + 1, py + 1, plankW - 2, plankH - 2);

      // Fine wood grain lines
      ctx.strokeStyle = 'rgba(180, 138, 92, 0.08)';
      ctx.lineWidth = 1;
      for (let g = 5; g < plankH - 4; g += 7) {
        ctx.beginPath();
        ctx.moveTo(px + 4, py + g);
        ctx.lineTo(px + plankW - 4, py + g + ((col + row) % 3) - 1);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(8, 7, 10, 0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 1, py + 1, plankW - 2, plankH - 2);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 7);
  map.anisotropy = maxAnisotropy;
  rt.trackTex(map);

  const bc = document.createElement('canvas');
  bc.width = 256;
  bc.height = 256;
  const bctx = bc.getContext('2d')!;
  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, 256, 256);
  bctx.strokeStyle = '#303030';
  bctx.lineWidth = 2;
  for (let r = 0; r < 16; r++) {
    bctx.beginPath();
    bctx.moveTo(0, r * 16);
    bctx.lineTo(256, r * 16);
    bctx.stroke();
  }
  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(8, 7);
  bumpMap.anisotropy = maxAnisotropy;
  rt.trackTex(bumpMap);

  return { map, bumpMap };
}

function createSignboardTex(
  rt: ResourceTracker,
  maxAnisotropy: number,
  bgHex: string,
  borderHex: string,
  title: string,
  subtitle: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 172);

  ctx.fillStyle = borderHex;
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 76);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 22px monospace';
  ctx.fillText(subtitle, 256, 134);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  rt.trackTex(tex);
  return tex;
}

function createBeverageShelfTex(rt: ResourceTracker, maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0c1524';
  ctx.fillRect(0, 0, 512, 256);

  const palette = ['#38bdf8', '#fbbf24', '#f472b6', '#34d399', '#fb923c', '#a78bfa'];
  for (let row = 0; row < 4; row++) {
    const sy = 16 + row * 58;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(10, sy + 44, 492, 8);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.fillRect(10, sy + 42, 492, 2);

    for (let col = 0; col < 18; col++) {
      const bx = 18 + col * 26;
      const bh = 28 + ((col * 3 + row * 5) % 10);
      ctx.fillStyle = palette[(col + row * 2) % palette.length];
      ctx.fillRect(bx, sy + 42 - bh, 16, bh);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(bx + 2, sy + 44 - bh, 4, bh - 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  rt.trackTex(tex);
  return tex;
}

function createDroneLockerTex(rt: ResourceTracker, maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#101827';
  ctx.fillRect(0, 0, 512, 256);

  const cols = 8;
  const rows = 4;
  const cw = 480 / cols;
  const ch = 224 / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const lx = 16 + col * cw + 3;
      const ly = 16 + r * ch + 3;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(lx, ly, cw - 6, ch - 6);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(lx, ly, cw - 6, ch - 6);
      // Status LED dot (cyan = ready, amber = parcel waiting)
      ctx.fillStyle = (col + r * 3) % 4 === 0 ? '#fbbf24' : '#22d3ee';
      ctx.fillRect(lx + cw - 18, ly + 8, 8, 5);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  rt.trackTex(tex);
  return tex;
}

function createHoloScreenTex(
  rt: ResourceTracker,
  maxAnisotropy: number,
  accent: string,
  heading: string,
  lines: string[]
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#07111e';
  ctx.fillRect(0, 0, 512, 320);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 300);

  // Subtle scanlines
  ctx.fillStyle = 'rgba(56, 189, 248, 0.05)';
  for (let y = 18; y < 306; y += 8) {
    ctx.fillRect(14, y, 484, 2);
  }

  ctx.fillStyle = accent;
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(heading, 28, 56);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '20px monospace';
  lines.forEach((line, idx) => {
    ctx.fillText(line, 28, 108 + idx * 42);
  });

  // Mini telemetry bars at bottom
  for (let i = 0; i < 14; i++) {
    const h = 14 + ((i * 17) % 34);
    ctx.fillStyle = i % 3 === 0 ? '#fbbf24' : accent;
    ctx.fillRect(28 + i * 32, 290 - h, 18, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  rt.trackTex(tex);
  return tex;
}

// ============================================================================
// SHARED HOTSPOT & CHARACTER BUILDERS (100% RealScaleSceneRig COMPLIANT)
// ============================================================================

function buildHotspotOrb(
  root: THREE.Group,
  rt: ResourceTracker,
  hs: RoomHotspotDef,
  clickableMeshes: THREE.Object3D[],
  projectedAnchors: ProjectedAnchor[]
): void {
  const orb = new THREE.Mesh(
    rt.trackGeo(new THREE.OctahedronGeometry(0.36, 1)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: hs.color,
        emissive: hs.color,
        emissiveIntensity: 1.15,
        roughness: 0.25,
        metalness: 0.3,
      })
    )
  );
  orb.position.set(hs.pos[0], hs.pos[1], hs.pos[2]);
  orb.userData = { kind: 'hotspot', hotspot: hs };
  root.add(orb);

  const halo = new THREE.Mesh(
    rt.trackGeo(new THREE.RingGeometry(0.48, 0.62, 24)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        color: hs.color,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.set(hs.pos[0], hs.pos[1] - 0.55, hs.pos[2]);
  root.add(halo);

  // Invisible generous raycast hit sphere
  const hit = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(1.15, 10, 10)),
    rt.trackMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
  );
  hit.position.copy(orb.position);
  hit.userData = { kind: 'hotspot', hotspot: hs };
  root.add(hit);
  clickableMeshes.push(hit);

  projectedAnchors.push({
    id: hs.id,
    kind: 'hotspot',
    hotspot: hs,
    orb,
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
  const h = Math.max(1.45, Math.min(2.15, tok.heightM));
  const group = new THREE.Group();
  group.position.set(tok.initialPos[0], 0, tok.initialPos[1]);

  addContactShadow(group, rt, contactShadowTex, 1.15, 1.15, 0, 0.02, 0, 0.48);

  const baseRing = new THREE.Mesh(
    rt.trackGeo(new THREE.RingGeometry(0.36, 0.52, 28)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        color: tok.color,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.03;
  group.add(baseRing);

  const coatMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.62,
      metalness: 0.18,
    })
  );
  const accentMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: tok.color,
      emissive: tok.color,
      emissiveIntensity: 0.35,
      roughness: 0.38,
      metalness: 0.35,
    })
  );
  const headMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e2d4c8',
      roughness: 0.55,
      metalness: 0.05,
    })
  );

  const legH = h * 0.42;
  const torsoH = h * 0.34;
  const headR = h * 0.095;

  cyl(group, rt, 0.075, 0.085, legH, 10, coatMat, -0.1, legH / 2, 0, castShadow);
  cyl(group, rt, 0.075, 0.085, legH, 10, coatMat, 0.1, legH / 2, 0, castShadow);
  cyl(group, rt, 0.19, 0.16, torsoH, 12, coatMat, 0, legH + torsoH / 2, 0, castShadow);
  cyl(group, rt, 0.21, 0.2, 0.1, 12, accentMat, 0, legH + torsoH - 0.05, 0, false);

  const head = new THREE.Mesh(rt.trackGeo(new THREE.SphereGeometry(headR, 14, 14)), headMat);
  head.position.set(0, legH + torsoH + headR + 0.04, 0);
  head.castShadow = castShadow;
  group.add(head);

  const hit = new THREE.Mesh(
    rt.trackGeo(new THREE.CylinderGeometry(0.45, 0.45, h + 0.2, 10)),
    rt.trackMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
  );
  hit.position.y = h / 2;
  hit.userData = { kind: 'character', characterId: tok.character.id };
  group.add(hit);
  clickableMeshes.push(hit);

  root.add(group);

  const worldPos = new THREE.Vector3(tok.initialPos[0], h + 0.35, tok.initialPos[1]);
  projectedAnchors.push({
    id: `char-${tok.character.id}`,
    kind: 'character',
    characterId: tok.character.id,
    worldPos,
  });

  return {
    characterId: tok.character.id,
    group,
    baseRing,
    height3D: h,
    targetPos: new THREE.Vector3(tok.initialPos[0], 0, tok.initialPos[1]),
    color: tok.color,
    token: tok,
  };
}

/**
 * Composite multi-part atrium ornamental tree (curving trunk + roots + instanced foliage).
 */
function buildAtriumWillowTree(
  parent: THREE.Object3D,
  rt: ResourceTracker,
  x: number,
  y: number,
  z: number,
  castShadow: boolean,
  leafPalette: string[]
): void {
  const treeG = new THREE.Group();
  treeG.position.set(x, y, z);

  const barkMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3b2c26',
      roughness: 0.88,
      metalness: 0.05,
    })
  );

  // Planter stone basin
  cyl(
    treeG,
    rt,
    1.55,
    1.32,
    0.65,
    20,
    rt.trackMat(new THREE.MeshStandardMaterial({ color: '#1b2230', roughness: 0.72, metalness: 0.18 })),
    0,
    0.32,
    0,
    castShadow
  );
  cyl(
    treeG,
    rt,
    1.42,
    1.42,
    0.1,
    20,
    rt.trackMat(new THREE.MeshStandardMaterial({ color: '#1c261f', roughness: 0.95, metalness: 0.0 })),
    0,
    0.62,
    0,
    false
  );

  // Curving sculptural trunk via TubeGeometry
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.55, 0),
    new THREE.Vector3(0.25, 2.0, -0.15),
    new THREE.Vector3(-0.12, 3.6, 0.18),
    new THREE.Vector3(0.08, 4.9, 0.0),
  ]);
  const trunkMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.TubeGeometry(trunkCurve, 18, 0.24, 10, false)),
    barkMat
  );
  trunkMesh.castShadow = castShadow;
  trunkMesh.receiveShadow = true;
  treeG.add(trunkMesh);

  // 4 primary boughs
  const boughDirs: [number, number][] = [
    [1.6, 0.9],
    [-1.5, 1.1],
    [1.1, -1.4],
    [-1.3, -1.2],
  ];
  for (const [bx, bz] of boughDirs) {
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 3.6, 0.0),
      new THREE.Vector3(bx * 0.65, 4.7, bz * 0.65),
      new THREE.Vector3(bx * 1.15, 5.1, bz * 1.15),
    ]);
    const bMesh = new THREE.Mesh(
      rt.trackGeo(new THREE.TubeGeometry(bCurve, 10, 0.11, 7, false)),
      barkMat
    );
    bMesh.castShadow = castShadow;
    treeG.add(bMesh);
  }

  // Instanced foliage clusters (36 clusters with subtle scale & color variation)
  const leafCount = 36;
  const leafGeo = rt.trackGeo(new THREE.IcosahedronGeometry(0.62, 1));
  const leafMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.72,
      metalness: 0.04,
      emissive: leafPalette[0],
      emissiveIntensity: 0.18,
    })
  );
  const inst = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < leafCount; i++) {
    const angle = (i / leafCount) * Math.PI * 2 * 3.1;
    const rad = 0.45 + ((i * 7) % 10) * 0.22;
    const ly = 4.6 + Math.sin(i * 1.3) * 0.85 + (rad < 1.2 ? 0.55 : -0.2);
    dummy.position.set(Math.cos(angle) * rad, ly, Math.sin(angle) * rad);
    const sc = 0.8 + ((i * 13) % 7) * 0.07;
    dummy.scale.set(sc * 1.15, sc * 0.78, sc * 1.15);
    dummy.rotation.set(i * 0.4, i * 0.8, 0);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    color.set(leafPalette[i % leafPalette.length]);
    inst.setColorAt(i, color);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  treeG.add(inst);

  parent.add(treeG);
}

// ============================================================================
// LIGHTING CONFIGURATION (WARM NIGHT-SKY LUXURY, ANTI-GLARE, RESTRAINED BLOOM)
// ============================================================================

export function getGrandApartmentLightingConfig(kind: ApartmentVenueKind): ThemeLightingConfig {
  if (kind === 'penthouse') {
    return {
      bgHex: '#060a14',
      fogHex: '#070c18',
      fogDensity: 0.0055,
      hemiSky: '#7c9bc4',
      hemiGround: '#1b1614',
      hemiIntensity: 0.82,
      sunColor: '#ffdcb0',
      sunIntensity: 1.55,
      sunPos: [20, 26, 18],
      bloomStrength: 0.14,
      bloomThreshold: 0.92,
      envIntensity: 0.62,
    };
  }
  return {
    bgHex: '#070b15',
    fogHex: '#080e1b',
    fogDensity: 0.0052,
    hemiSky: '#86a6d4',
    hemiGround: '#1c1816',
    hemiIntensity: 0.88,
    sunColor: '#ffe0b5',
    sunIntensity: 1.65,
    sunPos: [22, 30, 20],
    bloomStrength: 0.14,
    bloomThreshold: 0.92,
    envIntensity: 0.66,
  };
}

// ============================================================================
// 1. GRAND APARTMENT ATRIUM & 24/7 CONVENIENCE PROMENADE (58×48m, ZERO BUILDINGS)
// ============================================================================

export function buildGrandApartmentAtrium3D(
  _spec: InteriorSceneSpec,
  charTokens: RealScaleCharacterToken[],
  maxAnisotropy: number,
  isSoftwareGl: boolean
): RealScaleSceneRig {
  const rt = createTracker();
  const root = new THREE.Group();
  const castShadow = !isSoftwareGl;

  const clickableMeshes: THREE.Object3D[] = [];
  const buildingHighlightBoxes = new Map<string, THREE.LineSegments>();
  const projectedAnchors: ProjectedAnchor[] = [];
  const characterRigs: CharacterRig[] = [];
  const animatedProps: AnimatedProp[] = [];
  const contactShadowTex = rt.trackTex(createSoftContactShadowTexture());

  const W = APARTMENT_ATRIUM_CONFIG.width; // 58m
  const D = APARTMENT_ATRIUM_CONFIG.depth; // 48m
  const domeH = APARTMENT_ATRIUM_CONFIG.domeHeight; // 21m
  const mezzY = APARTMENT_ATRIUM_CONFIG.mezzanineY; // 5.6m

  // Core PBR Materials (deliberate roughness contrast >= 0.25)
  const { map: floorTex, bumpMap: floorBump } = createDarkTravertineFloorTex(rt, maxAnisotropy);
  const floorMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: floorTex,
      bumpMap: floorBump,
      bumpScale: 0.03,
      roughness: 0.72,
      metalness: 0.12,
    })
  );
  const darkTitaniumMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1b2333',
      roughness: 0.36,
      metalness: 0.78,
    })
  );
  const walnutMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#463022',
      roughness: 0.64,
      metalness: 0.08,
    })
  );
  const brassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d4a359',
      roughness: 0.24,
      metalness: 0.88,
    })
  );
  const stoneTrimMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#222a38',
      roughness: 0.78,
      metalness: 0.14,
    })
  );
  const warmGlowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fde68a',
      emissive: '#f59e0b',
      emissiveIntensity: 1.05,
      roughness: 0.25,
    })
  );
  const cyanGlowMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#a5f3fc',
      emissive: '#22d3ee',
      emissiveIntensity: 0.95,
      roughness: 0.22,
    })
  );
  const velvetBoothMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#312e4a',
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const glassMat = rt.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#93c5fd',
      transparent: true,
      opacity: isSoftwareGl ? 0.24 : 0.28,
      roughness: 0.12,
      metalness: 0.05,
      depthWrite: false,
    })
  );

  // =========================================================================
  // 1) EXPANSIVE DARK TRAVERTINE FLOOR & PERIMETER ARCHITECTURAL SHELL
  // =========================================================================
  const floorMesh = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Subtle recessed warm walkway strips guiding eye around the courtyard
  for (const sx of [-11.5, 11.5]) {
    box(root, rt, 0.14, 0.03, D - 10, warmGlowMat, sx, 0.015, 0, false);
  }
  for (const sz of [-11.2, 11.2]) {
    box(root, rt, W - 12, 0.03, 0.14, warmGlowMat, 0, 0.015, sz, false);
  }

  // Perimeter structural walls (open upper panoramic glass bands — zero boxed interior buildings!)
  box(root, rt, W + 0.8, 12.2, 0.65, stoneTrimMat, 0, 6.1, -D / 2 - 0.3, false);
  box(root, rt, 0.65, 12.2, D + 0.8, stoneTrimMat, -W / 2 - 0.3, 6.1, 0, false);
  box(root, rt, 0.65, 12.2, D + 0.8, stoneTrimMat, W / 2 + 0.3, 6.1, 0, false);
  // Low south glass entry balustrade so initial camera sees straight into the atrium unobstructed
  box(root, rt, W, 1.15, 0.25, glassMat, 0, 0.58, D / 2, false);
  box(root, rt, W, 0.14, 0.32, brassMat, 0, 1.18, D / 2, false);

  // Sweeping Arched Atrium Skylight Ribs overhead (y up to 21m)
  for (let i = -3; i <= 3; i++) {
    const rz = i * 6.8;
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-W / 2, 11.8, rz),
      new THREE.Vector3(-W * 0.26, domeH - 1.2, rz),
      new THREE.Vector3(0, domeH, rz),
      new THREE.Vector3(W * 0.26, domeH - 1.2, rz),
      new THREE.Vector3(W / 2, 11.8, rz),
    ]);
    const ribMesh = new THREE.Mesh(
      rt.trackGeo(new THREE.TubeGeometry(ribCurve, 32, 0.32, 8, false)),
      darkTitaniumMat
    );
    root.add(ribMesh);

    if (i % 2 === 0) {
      const stripCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-W * 0.36, 15.8, rz),
        new THREE.Vector3(0, domeH - 0.38, rz),
        new THREE.Vector3(W * 0.36, 15.8, rz),
      ]);
      root.add(
        new THREE.Mesh(
          rt.trackGeo(new THREE.TubeGeometry(stripCurve, 24, 0.08, 6, false)),
          warmGlowMat
        )
      );
    }
  }

  // Night Starfield Canopy above the open atrium skylight
  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.sin(i * 12.9898) * 43758.5453 % 1) * 90 - 45;
    starPos[i * 3 + 1] = domeH + 4 + Math.abs(Math.sin(i * 78.233)) * 18;
    starPos[i * 3 + 2] = (Math.cos(i * 45.164) * 19384.23 % 1) * 76 - 38;
  }
  const starGeo = rt.trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  root.add(
    new THREE.Points(
      starGeo,
      rt.trackMat(
        new THREE.PointsMaterial({
          color: '#e0f2fe',
          size: 0.24,
          transparent: true,
          opacity: 0.72,
        })
      )
    )
  );

  // =========================================================================
  // 2) CENTRAL ZEN REFLECTION POOL, ARCHED TIMBER BRIDGE & STAR-WILLOW TREES
  // =========================================================================
  const poolW = 17.5;
  const poolD = 12.5;
  // Obsidian stepped coping border + 4 slim perimeter brass rim strips (never covering the water!)
  box(root, rt, poolW + 1.0, 0.36, poolD + 1.0, stoneTrimMat, 0, 0.18, -0.5, castShadow);
  box(root, rt, poolW + 0.35, 0.07, 0.16, brassMat, 0, 0.38, -0.5 - poolD / 2 - 0.08, false);
  box(root, rt, poolW + 0.35, 0.07, 0.16, brassMat, 0, 0.38, -0.5 + poolD / 2 + 0.08, false);
  box(root, rt, 0.16, 0.07, poolD + 0.35, brassMat, -poolW / 2 - 0.08, 0.38, -0.5, false);
  box(root, rt, 0.16, 0.07, poolD + 0.35, brassMat, poolW / 2 + 0.08, 0.38, -0.5, false);

  // Deep reflective midnight-sapphire night water surface (anti-glare, rich aquatic tone)
  const waterCanvas = document.createElement('canvas');
  waterCanvas.width = 512;
  waterCanvas.height = 512;
  const wctx = waterCanvas.getContext('2d')!;
  const wGrad = wctx.createRadialGradient(256, 256, 30, 256, 256, 320);
  wGrad.addColorStop(0, '#0c354c');
  wGrad.addColorStop(0.6, '#082336');
  wGrad.addColorStop(1, '#051524');
  wctx.fillStyle = wGrad;
  wctx.fillRect(0, 0, 512, 512);
  wctx.strokeStyle = 'rgba(125, 211, 252, 0.18)';
  wctx.lineWidth = 2.5;
  for (let r = 36; r < 240; r += 34) {
    wctx.beginPath();
    wctx.ellipse(150, 256, r * 0.7, r * 0.55, 0, 0, Math.PI * 2);
    wctx.stroke();
    wctx.beginPath();
    wctx.ellipse(362, 256, r * 0.7, r * 0.55, 0, 0, Math.PI * 2);
    wctx.stroke();
  }
  const waterTex = new THREE.CanvasTexture(waterCanvas);
  waterTex.colorSpace = THREE.SRGBColorSpace;
  waterTex.anisotropy = maxAnisotropy;
  rt.trackTex(waterTex);

  const waterMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: waterTex,
      emissive: '#06283d',
      emissiveIntensity: 0.45,
      roughness: 0.32,
      metalness: 0.22,
    })
  );
  const waterPlane = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(poolW - 0.1, poolD - 0.1)), waterMat);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.set(0, 0.39, -0.5);
  root.add(waterPlane);

  // Subtle floating lotus lantern ripples on the reflection pool
  const rippleGroup = new THREE.Group();
  rippleGroup.position.set(0, 0.42, -0.5);
  for (const [lx, lz] of [
    [-4.8, -2.6],
    [5.2, -2.4],
    [-4.2, 2.8],
    [4.6, 2.9],
  ]) {
    const lantern = new THREE.Mesh(rt.trackGeo(new THREE.OctahedronGeometry(0.24, 0)), warmGlowMat);
    lantern.position.set(lx, 0.14, lz);
    rippleGroup.add(lantern);
    const ring = new THREE.Mesh(
      rt.trackGeo(new THREE.RingGeometry(0.45, 0.55, 20)),
      rt.trackMat(new THREE.MeshBasicMaterial({ color: '#fde68a', transparent: true, opacity: 0.32, side: THREE.DoubleSide }))
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(lx, 0.02, lz);
    rippleGroup.add(ring);
  }
  root.add(rippleGroup);
  animatedProps.push({
    kind: 'bob',
    mesh: rippleGroup,
    speed: 1.4,
    angle: 0,
    baseY: 0.42,
  });

  // Walkable Low Timber & Brass Courtyard Bridge spanning North–South across the pool
  const bridgeDeck = box(root, rt, 3.6, 0.22, poolD + 2.0, walnutMat, 0, 0.52, -0.5, castShadow);
  box(root, rt, 0.12, 0.06, poolD + 2.0, warmGlowMat, -1.78, 0.65, -0.5, false);
  box(root, rt, 0.12, 0.06, poolD + 2.0, warmGlowMat, 1.78, 0.65, -0.5, false);
  box(root, rt, 0.1, 0.92, poolD + 1.6, glassMat, -1.75, 1.08, -0.5, false);
  box(root, rt, 0.1, 0.92, poolD + 1.6, glassMat, 1.75, 1.08, -0.5, false);

  // Twin Sculptural Atrium Willow Trees flanking the reflection pool
  buildAtriumWillowTree(root, rt, -6.2, 0.3, -0.5, castShadow, ['#fde68a', '#fbbf24', '#f59e0b', '#fef3c7']);
  buildAtriumWillowTree(root, rt, 6.2, 0.3, -0.5, castShadow, ['#6ee7b7', '#34d399', '#10b981', '#a7f3d0']);

  // =========================================================================
  // 3) OPEN-PLAN 24/7 CONVENIENCE BAR & DRONE PARCEL LOCKER WALL (NORTHWEST)
  // =========================================================================
  const martG = new THREE.Group();
  martG.position.set(-18.5, 0, -10.5);

  // Sleek L-shaped dark stone convenience counter (no enclosed box building!)
  box(martG, rt, 8.6, 1.08, 1.15, stoneTrimMat, 0.5, 0.54, 2.8, castShadow);
  box(martG, rt, 8.75, 0.09, 1.28, walnutMat, 0.5, 1.12, 2.8, castShadow);
  box(martG, rt, 8.6, 0.06, 0.08, cyanGlowMat, 0.5, 1.04, 3.38, false);

  // Steaming midnight ramen bowls & self-checkout kiosks on the counter
  for (let i = -2; i <= 2; i++) {
    cyl(martG, rt, 0.22, 0.15, 0.18, 12, brassMat, i * 1.45 + 0.5, 1.26, 2.8, false);
    // Barstool in front of counter
    cyl(martG, rt, 0.26, 0.26, 0.12, 12, velvetBoothMat, i * 1.45 + 0.5, 0.72, 4.15, castShadow);
    cyl(martG, rt, 0.05, 0.18, 0.68, 8, darkTitaniumMat, i * 1.45 + 0.5, 0.34, 4.15, false);
  }

  // Refrigerated Beverage & Snack Display Wall behind the counter
  const bevTex = createBeverageShelfTex(rt, maxAnisotropy);
  box(martG, rt, 9.2, 3.2, 0.9, darkTitaniumMat, 0.5, 1.6, -1.8, castShadow);
  const bevDisplay = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(8.6, 2.65)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: bevTex,
        emissiveMap: bevTex,
        emissive: '#ffffff',
        emissiveIntensity: 0.42,
        roughness: 0.25,
      })
    )
  );
  bevDisplay.position.set(0.5, 1.68, -1.32);
  martG.add(bevDisplay);

  // Floating glowing "24/7 MART · MÌ NÓNG" Header Canopy
  const martSignTex = createSignboardTex(rt, maxAnisotropy, '#091526', '#38bdf8', '24/7 MART · TIỆN LỢI', 'MÌ NÓNG · SỮA TƯƠI · DRONE');
  const martSign = new THREE.Mesh(
    rt.trackGeo(new THREE.BoxGeometry(5.6, 1.35, 0.18)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: martSignTex,
        emissiveMap: martSignTex,
        emissive: '#ffffff',
        emissiveIntensity: 0.55,
        roughness: 0.3,
      })
    )
  );
  martSign.position.set(0.5, 4.05, -1.2);
  martG.add(martSign);

  // Automated Drone Parcel Smart-Locker Wall along West perimeter
  const lockerTex = createDroneLockerTex(rt, maxAnisotropy);
  box(martG, rt, 0.85, 2.85, 7.2, darkTitaniumMat, -5.8, 1.42, 3.8, castShadow);
  const lockerFace = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(6.8, 2.55)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: lockerTex,
        emissiveMap: lockerTex,
        emissive: '#ffffff',
        emissiveIntensity: 0.38,
        roughness: 0.35,
      })
    )
  );
  lockerFace.rotation.y = Math.PI / 2;
  lockerFace.position.set(-5.34, 1.44, 3.8);
  martG.add(lockerFace);

  root.add(martG);

  // =========================================================================
  // 4) COZY RESIDENT CAFÉ & LATE-NIGHT LOUNGE ISLAND (NORTHEAST)
  // =========================================================================
  const cafeG = new THREE.Group();
  cafeG.position.set(17.5, 0, -9.8);

  // Curved dark walnut café bar + brass trim
  box(cafeG, rt, 8.2, 1.06, 1.35, walnutMat, 0, 0.53, -1.2, castShadow);
  box(cafeG, rt, 8.35, 0.08, 1.45, stoneTrimMat, 0, 1.1, -1.2, castShadow);
  box(cafeG, rt, 8.2, 0.06, 0.08, warmGlowMat, 0, 1.0, -0.5, false);

  // Brass espresso tower & pastry display dome
  box(cafeG, rt, 1.3, 0.72, 0.65, brassMat, -2.0, 1.48, -1.2, castShadow);
  const pastryDome = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(0.42, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
    glassMat
  );
  pastryDome.position.set(1.6, 1.14, -1.2);
  cafeG.add(pastryDome);

  // Warm Café Neon Signboard
  const cafeSignTex = createSignboardTex(rt, maxAnisotropy, '#1d120a', '#fbbf24', 'CAFÉ CƯ DÂN · ĐÊM', 'CACAO ẤM · TRÀ LÁ · BÁNH NƯỚNG');
  const cafeSign = new THREE.Mesh(
    rt.trackGeo(new THREE.BoxGeometry(5.2, 1.25, 0.16)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: cafeSignTex,
        emissiveMap: cafeSignTex,
        emissive: '#ffffff',
        emissiveIntensity: 0.52,
        roughness: 0.3,
      })
    )
  );
  cafeSign.position.set(0, 3.85, -3.2);
  cafeG.add(cafeSign);

  // 3 Cozy Resident Café Tables + Plush Armchairs + Pendant Rings
  for (const [tx, tz] of [
    [-2.8, 3.2],
    [1.8, 3.4],
    [3.8, 7.2],
  ]) {
    cyl(cafeG, rt, 0.85, 0.85, 0.08, 18, walnutMat, tx, 0.76, tz, castShadow);
    cyl(cafeG, rt, 0.08, 0.36, 0.74, 10, brassMat, tx, 0.37, tz, false);
    // Warm tiny table lamp
    cyl(cafeG, rt, 0.12, 0.14, 0.28, 10, warmGlowMat, tx, 0.94, tz, false);
    // Flanking plush chairs
    for (const dx of [-1.2, 1.2]) {
      box(cafeG, rt, 0.75, 0.45, 0.72, velvetBoothMat, tx + dx, 0.24, tz, castShadow);
      box(cafeG, rt, 0.18, 0.85, 0.72, velvetBoothMat, tx + dx * 1.25, 0.46, tz, castShadow);
    }
    // Suspended brass ring pendant overhead
    const ring = new THREE.Mesh(rt.trackGeo(new THREE.TorusGeometry(0.68, 0.045, 8, 24)), warmGlowMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(tx, 3.75, tz);
    cafeG.add(ring);
  }
  root.add(cafeG);

  // =========================================================================
  // 5) CONCIERGE RECEPTION & BIOMETRIC ENTRY ATRIUM (SOUTH) + GLASS PENTHOUSE LIFT (SE)
  // =========================================================================
  const concG = new THREE.Group();
  concG.position.set(0, 0, 12.6);
  // Sweeping marble reception desk
  const deskGeo = rt.trackGeo(new THREE.CylinderGeometry(4.2, 4.4, 1.08, 28, 1, false, Math.PI * 0.15, Math.PI * 0.7));
  const deskMesh = new THREE.Mesh(deskGeo, stoneTrimMat);
  deskMesh.position.set(0, 0.54, 1.8);
  deskMesh.castShadow = castShadow;
  deskMesh.receiveShadow = true;
  concG.add(deskMesh);

  // Glowing Holographic Building Directory Pedestal
  const dirTex = createHoloScreenTex(rt, maxAnisotropy, '#22d3ee', 'DANH BẠ CƯ DÂN TẦNG 12', [
    'CH-1201 · STUDIO CÔNG SỞ',
    'CH-1202 · CĂN HỘ ĐÔI',
    'CH-1205 · TẦNG LỬNG ĐÔNG',
    'TẦNG ÁP MÁI · PENTHOUSE VIP',
  ]);
  const dirScreen = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(3.2, 2.0)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        map: dirTex,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
      })
    )
  );
  dirScreen.position.set(0, 2.55, -0.4);
  concG.add(dirScreen);

  // Biometric Glass Security Gates flanking the South Entrance
  for (const gx of [-6.8, 6.8]) {
    box(concG, rt, 0.35, 1.25, 1.45, darkTitaniumMat, gx, 0.62, 3.4, castShadow);
    box(concG, rt, 0.14, 0.08, 1.2, cyanGlowMat, gx, 1.28, 3.4, false);
    box(concG, rt, 1.5, 1.0, 0.08, glassMat, gx + (gx < 0 ? 0.95 : -0.95), 0.62, 3.4, false);
  }
  root.add(concG);

  // Panoramic Glass Penthouse Lift Shaft (Southeast) with Animated Cabin
  const liftG = new THREE.Group();
  liftG.position.set(19.5, 0, 13.0);
  for (const [cx, cz] of [
    [-1.7, -1.7],
    [1.7, -1.7],
    [-1.7, 1.7],
    [1.7, 1.7],
  ]) {
    cyl(liftG, rt, 0.14, 0.14, 14.5, 10, brassMat, cx, 7.25, cz, castShadow);
  }
  const shaftGlass = new THREE.Mesh(rt.trackGeo(new THREE.BoxGeometry(3.3, 14.2, 3.3)), glassMat);
  shaftGlass.position.y = 7.1;
  liftG.add(shaftGlass);

  const liftCabin = new THREE.Group();
  box(liftCabin, rt, 2.8, 0.2, 2.8, darkTitaniumMat, 0, 0.1, 0, false);
  box(liftCabin, rt, 2.8, 0.2, 2.8, darkTitaniumMat, 0, 2.9, 0, false);
  box(liftCabin, rt, 2.6, 0.1, 2.6, warmGlowMat, 0, 2.75, 0, false);
  liftCabin.position.y = 3.8;
  liftG.add(liftCabin);
  animatedProps.push({
    kind: 'bob',
    mesh: liftCabin,
    speed: 0.65,
    angle: 0.5,
    baseY: 3.8,
  });
  root.add(liftG);

  // =========================================================================
  // 6) WALKABLE LEVEL 2 HOLLOW SKY-GALLERY MEZZANINE (y = 5.6m) & APARTMENT DOORS
  // =========================================================================
  const mezzFloors: THREE.Object3D[] = [];
  // U-shaped hollow sky-corridor wrapping North, West, East (open center looking down at pool!)
  const mezzNorth = box(root, rt, W - 2.0, 0.42, 6.2, stoneTrimMat, 0, mezzY - 0.21, -D / 2 + 3.2, castShadow);
  const mezzWest = box(root, rt, 6.2, 0.42, D - 14.0, stoneTrimMat, -W / 2 + 3.2, mezzY - 0.21, 1.5, castShadow);
  const mezzEast = box(root, rt, 6.2, 0.42, D - 14.0, stoneTrimMat, W / 2 - 3.2, mezzY - 0.21, 1.5, castShadow);
  mezzFloors.push(mezzNorth, mezzWest, mezzEast);

  // Glass balustrades & warm brass handrails overlooking the hollow atrium core
  box(root, rt, W - 14.2, 1.05, 0.1, glassMat, 0, mezzY + 0.52, -D / 2 + 6.25, false);
  box(root, rt, W - 14.2, 0.08, 0.16, brassMat, 0, mezzY + 1.08, -D / 2 + 6.25, false);
  box(root, rt, 0.1, 1.05, D - 20.2, glassMat, -W / 2 + 6.25, mezzY + 0.52, 4.5, false);
  box(root, rt, 0.16, 0.08, D - 20.2, brassMat, -W / 2 + 6.25, mezzY + 1.08, 4.5, false);
  box(root, rt, 0.1, 1.05, D - 20.2, glassMat, W / 2 - 6.25, mezzY + 0.52, 4.5, false);
  box(root, rt, 0.16, 0.08, D - 20.2, brassMat, W / 2 - 6.25, mezzY + 1.08, 4.5, false);

  // Support columns under Level 2 Sky-Corridor
  for (const [px, pz] of [
    [-22.5, -17.5],
    [-8.5, -17.5],
    [8.5, -17.5],
    [22.5, -17.5],
    [-22.5, -4.5],
    [-22.5, 9.5],
    [22.5, -4.5],
    [22.5, 9.5],
  ]) {
    cyl(root, rt, 0.34, 0.4, mezzY - 0.3, 12, darkTitaniumMat, px, (mezzY - 0.3) / 2, pz, castShadow);
    cyl(root, rt, 0.42, 0.42, 0.12, 12, brassMat, px, mezzY - 0.48, pz, false);
  }

  // 8 Warm-Lit Architectural Apartment Entrance Doors along Level 2 Sky-Gallery (framed with jambs + planters)
  const addApartmentDoor = (dx: number, dz: number, rotY: number) => {
    const dg = new THREE.Group();
    dg.position.set(dx, mezzY, dz);
    dg.rotation.y = rotY;
    // Solid side jambs & lintel header
    box(dg, rt, 0.32, 2.85, 0.34, darkTitaniumMat, -1.12, 1.42, 0, castShadow);
    box(dg, rt, 0.32, 2.85, 0.34, darkTitaniumMat, 1.12, 1.42, 0, castShadow);
    box(dg, rt, 2.56, 0.3, 0.38, darkTitaniumMat, 0, 2.95, 0, castShadow);
    // Warm walnut recessed apartment door + glowing amber transom & address sconce
    box(dg, rt, 1.92, 2.68, 0.14, walnutMat, 0, 1.34, -0.05, false);
    box(dg, rt, 1.8, 0.28, 0.08, warmGlowMat, 0, 2.62, 0.08, false);
    box(dg, rt, 0.12, 0.38, 0.12, brassMat, 0.72, 1.25, 0.1, false);
    // Flanking illuminated herb planter
    box(dg, rt, 0.65, 0.55, 0.55, stoneTrimMat, -1.72, 0.28, 0.35, false);
    box(dg, rt, 0.5, 0.35, 0.4, rt.trackMat(new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.85 })), -1.72, 0.68, 0.35, false);
    root.add(dg);
  };
  // North gallery doors
  addApartmentDoor(-14.5, -D / 2 + 0.35, 0);
  addApartmentDoor(-4.5, -D / 2 + 0.35, 0);
  addApartmentDoor(5.5, -D / 2 + 0.35, 0);
  addApartmentDoor(15.5, -D / 2 + 0.35, 0);
  // West gallery doors
  addApartmentDoor(-W / 2 + 0.35, -3.5, Math.PI / 2);
  addApartmentDoor(-W / 2 + 0.35, 7.5, Math.PI / 2);
  // East gallery doors
  addApartmentDoor(W / 2 - 0.35, -3.5, -Math.PI / 2);
  addApartmentDoor(W / 2 - 0.35, 7.5, -Math.PI / 2);

  // Twin Open-Riser Architectural Staircases ascending to Level 2 (West-South & North-Center)
  const buildStaircase = (sx: number, sz: number, rotY: number) => {
    const sg = new THREE.Group();
    sg.position.set(sx, 0, sz);
    sg.rotation.y = rotY;
    const steps = 16;
    for (let s = 0; s < steps; s++) {
      const sy = ((s + 1) / steps) * mezzY;
      const stepZ = s * 0.52;
      box(sg, rt, 2.4, 0.16, 0.52, walnutMat, 0, sy - 0.08, stepZ, castShadow);
      box(sg, rt, 2.2, 0.03, 0.05, warmGlowMat, 0, sy - 0.14, stepZ - 0.24, false);
    }
    root.add(sg);
  };
  buildStaircase(-25.4, 15.8, Math.PI);
  buildStaircase(25.4, 15.8, Math.PI);

  // Warm Local Atmospheric Point Lights (<= 4, gentle anti-glare balance)
  const lCenter = new THREE.PointLight('#fcd34d', 0.85, 32, 1.8);
  lCenter.position.set(0, 11.2, -0.5);
  const lMart = new THREE.PointLight('#38bdf8', 1.1, 24, 1.7);
  lMart.position.set(-18.0, 4.4, -8.5);
  const lCafe = new THREE.PointLight('#fb923c', 1.15, 24, 1.7);
  lCafe.position.set(17.5, 4.4, -7.5);
  const lSouth = new THREE.PointLight('#fcd34d', 0.95, 24, 1.7);
  lSouth.position.set(0, 5.2, 12.6);
  root.add(lCenter, lMart, lCafe, lSouth);

  // =========================================================================
  // 7) 6 INTERACTIVE HOTSPOTS + WALKABLE CHARACTERS (LEVEL 1 + BRIDGE + LEVEL 2)
  // =========================================================================
  for (const hs of APARTMENT_ATRIUM_HOTSPOTS) {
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
    rt.trackMat(new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.9, side: THREE.DoubleSide }))
  );
  moveReticle.rotation.x = -Math.PI / 2;
  moveReticle.position.y = 0.05;
  moveReticle.visible = false;
  root.add(moveReticle);

  const lineGeo = rt.trackGeo(new THREE.BufferGeometry());
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.07, 0, 0, 0.07, 0], 3));
  const moveLine = new THREE.Line(
    lineGeo,
    rt.trackMat(new THREE.LineBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.72 }))
  );
  moveLine.visible = false;
  root.add(moveLine);

  return {
    root,
    floorMesh,
    walkableFloors: [floorMesh, bridgeDeck, ...mezzFloors],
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
    defaultCamPos: [0, 21.5, 36.5],
    defaultCamTarget: [0, 3.2, -1.0],
    topDownCamPos: [0, 54, 0.5],
    streetCamPos: [-16.5, mezzY + 1.9, 10.5],
    streetCamTarget: [0, 2.4, -2.5],
    minDistance: 5,
    maxDistance: 76,
    dispose: () => rt.disposeAll(),
  };
}

// ============================================================================
// 2. GRAND SECRET PENTHOUSE & DUPLEX LOFT (52×44m, ZERO STANDALONE BUILDINGS)
// ============================================================================

export function buildGrandPenthouseLoft3D(
  _spec: InteriorSceneSpec,
  charTokens: RealScaleCharacterToken[],
  maxAnisotropy: number,
  isSoftwareGl: boolean
): RealScaleSceneRig {
  const rt = createTracker();
  const root = new THREE.Group();
  const castShadow = !isSoftwareGl;

  const clickableMeshes: THREE.Object3D[] = [];
  const buildingHighlightBoxes = new Map<string, THREE.LineSegments>();
  const projectedAnchors: ProjectedAnchor[] = [];
  const characterRigs: CharacterRig[] = [];
  const animatedProps: AnimatedProp[] = [];
  const contactShadowTex = rt.trackTex(createSoftContactShadowTexture());

  const W = PENTHOUSE_LOFT_CONFIG.width; // 52m
  const D = PENTHOUSE_LOFT_CONFIG.depth; // 44m
  const domeH = PENTHOUSE_LOFT_CONFIG.domeHeight; // 16.5m
  const loftY = PENTHOUSE_LOFT_CONFIG.loftY; // 5.2m

  // PBR Materials (luxury dark night apartment aesthetic, zero glare)
  const { map: oakTex, bumpMap: oakBump } = createSmokedOakFloorTex(rt, maxAnisotropy);
  const floorMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: oakTex,
      bumpMap: oakBump,
      bumpScale: 0.025,
      roughness: 0.68,
      metalness: 0.08,
    })
  );
  const basaltMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#191f2c',
      roughness: 0.74,
      metalness: 0.16,
    })
  );
  const obsidianMarbleMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#121722',
      roughness: 0.26,
      metalness: 0.22,
    })
  );
  const walnutMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#4a3122',
      roughness: 0.62,
      metalness: 0.08,
    })
  );
  const brassMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d9a45b',
      roughness: 0.22,
      metalness: 0.9,
    })
  );
  const velvetMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2b3246',
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const cushionMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#6b4238',
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const linenMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.92,
      metalness: 0.0,
    })
  );
  const warmEmberMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fde68a',
      emissive: '#f59e0b',
      emissiveIntensity: 1.15,
      roughness: 0.2,
    })
  );
  const cyanHoloMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#a5f3fc',
      emissive: '#22d3ee',
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  const glassMat = rt.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#93c5fd',
      transparent: true,
      opacity: isSoftwareGl ? 0.2 : 0.24,
      roughness: 0.1,
      metalness: 0.06,
      depthWrite: false,
    })
  );

  // =========================================================================
  // 1) SMOKED OAK PENTHOUSE FLOOR, PANORAMIC CURTAIN WALLS & DISTANT NIGHT SKYLINE
  // =========================================================================
  const floorMesh = new THREE.Mesh(rt.trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Subtle brass floor divider between indoor living loft and North horizon terrace
  box(root, rt, W - 2.0, 0.04, 0.18, brassMat, 0, 0.02, -10.8, false);

  // Slim titanium curtain-wall mullions around North, West, East (open glass vistas!)
  for (let x = -W / 2; x <= W / 2; x += 6.5) {
    box(root, rt, 0.24, 11.4, 0.28, basaltMat, x, 5.7, -D / 2, false);
  }
  box(root, rt, W, 0.35, 0.4, basaltMat, 0, 11.4, -D / 2, false);
  box(root, rt, W, 1.1, 0.12, glassMat, 0, 0.55, -D / 2, false);
  box(root, rt, W, 0.1, 0.18, brassMat, 0, 1.12, -D / 2, false);

  // Perimeter high skylight cornice beams framing the panoramic night view (zero beams crossing camera!)
  for (const x of [-W / 2 + 0.5, W / 2 - 0.5]) {
    box(root, rt, 0.36, 0.42, D, basaltMat, x, 11.4, 0, false);
    box(root, rt, 0.14, 0.08, D - 2, warmEmberMat, x + (x < 0 ? 0.2 : -0.2), 11.15, 0, false);
  }
  // Slender North skylight canopy overhang rib high above the terrace
  const northBeam = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-W / 2, 11.4, -D / 2 + 4.5),
    new THREE.Vector3(0, 14.2, -D / 2 + 4.5),
    new THREE.Vector3(W / 2, 11.4, -D / 2 + 4.5),
  ]);
  root.add(
    new THREE.Mesh(
      rt.trackGeo(new THREE.TubeGeometry(northBeam, 28, 0.2, 8, false)),
      basaltMat
    )
  );

  // Distant Star Empire Night Skyline Monoliths beyond the North & West glass (pure vista!)
  const towerCount = 24;
  const towerGeo = rt.trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const towerMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#0c1322',
      roughness: 0.72,
      metalness: 0.35,
    })
  );
  const towers = new THREE.InstancedMesh(towerGeo, towerMat, towerCount);
  const winCount = 120;
  const winGeo = rt.trackGeo(new THREE.BoxGeometry(0.9, 0.28, 0.12));
  const winMat = rt.trackMat(
    new THREE.MeshBasicMaterial({ color: '#ffffff' })
  );
  const windows = new THREE.InstancedMesh(winGeo, winMat, winCount);
  const dummy = new THREE.Object3D();
  const winCol = new THREE.Color();
  let winIdx = 0;

  for (let i = 0; i < towerCount; i++) {
    const ang = -Math.PI * 0.92 + (i / (towerCount - 1)) * (Math.PI * 0.84);
    const rad = 42 + ((i * 11) % 14);
    const tx = Math.cos(ang) * rad;
    const tz = Math.sin(ang) * rad - 8;
    const tw = 3.2 + ((i * 5) % 4);
    const th = 16 + ((i * 9) % 24);
    dummy.position.set(tx, th / 2 - 14, tz);
    dummy.scale.set(tw, th, tw);
    dummy.rotation.set(0, ang * 0.4, 0);
    dummy.updateMatrix();
    towers.setMatrixAt(i, dummy.matrix);

    // 5 tiny warm gold/cyan window strips per skyscraper
    for (let w = 0; w < 5 && winIdx < winCount; w++) {
      dummy.position.set(
        tx * 0.94,
        -4 + w * 3.4 + ((i * 3) % 4),
        tz * 0.94
      );
      dummy.scale.set(1.2, 1, 1);
      dummy.rotation.set(0, -ang + Math.PI / 2, 0);
      dummy.updateMatrix();
      windows.setMatrixAt(winIdx, dummy.matrix);
      winCol.set((i + w) % 4 === 0 ? '#38bdf8' : '#fbbf24');
      windows.setColorAt(winIdx, winCol);
      winIdx++;
    }
  }
  towers.instanceMatrix.needsUpdate = true;
  towers.computeBoundingSphere();
  windows.instanceMatrix.needsUpdate = true;
  if (windows.instanceColor) windows.instanceColor.needsUpdate = true;
  windows.computeBoundingSphere();
  root.add(towers, windows);

  // Night Starfield overhead
  const starCount = 240;
  const starArr = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starArr[i * 3] = ((Math.sin(i * 19.31) * 43758.5) % 1) * 90 - 45;
    starArr[i * 3 + 1] = domeH + 2 + Math.abs(Math.sin(i * 63.17)) * 20;
    starArr[i * 3 + 2] = ((Math.cos(i * 37.91) * 29183.7) % 1) * 80 - 45;
  }
  const starGeo = rt.trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starArr, 3));
  root.add(
    new THREE.Points(
      starGeo,
      rt.trackMat(new THREE.PointsMaterial({ color: '#e0f2fe', size: 0.22, transparent: true, opacity: 0.72 }))
    )
  );

  // =========================================================================
  // 2) SUNKEN LIVING ROOM & HOLOGRAPHIC EMBER FIREPLACE PIT (CENTER-WEST)
  // =========================================================================
  const livingG = new THREE.Group();
  livingG.position.set(-6.5, 0, 1.2);

  // Raised dark basalt perimeter platform framing a plush woven rug
  box(livingG, rt, 13.4, 0.14, 10.6, basaltMat, 0, 0.07, 0, false);
  box(
    livingG,
    rt,
    11.6,
    0.06,
    8.8,
    rt.trackMat(new THREE.MeshStandardMaterial({ color: '#212534', roughness: 0.95, metalness: 0.0 })),
    0,
    0.16,
    0,
    false
  );

  // Composite L-Shaped Velvet Sectional Sofa (seat base, cushions, backrests, armrests, pillows)
  // South wing
  box(livingG, rt, 8.6, 0.44, 1.85, velvetMat, -0.6, 0.4, 3.2, castShadow);
  box(livingG, rt, 8.6, 0.92, 0.36, velvetMat, -0.6, 0.68, 4.02, castShadow);
  // West wing
  box(livingG, rt, 1.85, 0.44, 6.2, velvetMat, -4.0, 0.4, -0.6, castShadow);
  box(livingG, rt, 0.36, 0.92, 6.2, velvetMat, -4.82, 0.68, -0.6, castShadow);
  // Warm accent throw pillows
  for (const [px, pz, rot] of [
    [-3.6, 3.3, 0.25],
    [-0.8, 3.55, -0.15],
    [2.1, 3.5, 0.2],
    [-4.1, -1.2, 0.1],
  ]) {
    const pillow = box(livingG, rt, 0.68, 0.48, 0.22, cushionMat, px, 0.84, pz, false);
    pillow.rotation.y = rot;
  }

  // Obsidian Marble & Brass Coffee Table + Tea Set
  box(livingG, rt, 3.4, 0.14, 2.0, obsidianMarbleMat, -0.2, 0.56, 0.4, castShadow);
  box(livingG, rt, 3.46, 0.04, 2.06, brassMat, -0.2, 0.48, 0.4, false);
  for (const [lx, lz] of [
    [-1.4, -0.7],
    [1.4, -0.7],
    [-1.4, 0.7],
    [1.4, 0.7],
  ]) {
    cyl(livingG, rt, 0.05, 0.05, 0.46, 8, brassMat, -0.2 + lx, 0.25, 0.4 + lz, false);
  }
  cyl(livingG, rt, 0.16, 0.18, 0.24, 12, brassMat, -0.5, 0.75, 0.3, false);

  // Architectural Holographic Ember Fireplace Hearth (North edge of living room)
  box(livingG, rt, 5.4, 0.58, 1.25, obsidianMarbleMat, 0.2, 0.38, -3.5, castShadow);
  box(livingG, rt, 4.6, 0.16, 0.65, basaltMat, 0.2, 0.72, -3.5, false);
  // Animated flickering amber holographic flames
  const flameGroup = new THREE.Group();
  flameGroup.position.set(0.2, 0.85, -3.5);
  for (let i = -3; i <= 3; i++) {
    const flame = new THREE.Mesh(
      rt.trackGeo(new THREE.ConeGeometry(0.18 + (Math.abs(i) % 2) * 0.06, 0.68 + (3 - Math.abs(i)) * 0.12, 7)),
      warmEmberMat
    );
    flame.position.set(i * 0.54, 0.32, 0);
    flameGroup.add(flame);
  }
  livingG.add(flameGroup);
  animatedProps.push({
    kind: 'bob',
    mesh: flameGroup,
    speed: 3.2,
    angle: 0,
    baseY: 0.85,
  });

  // Floating Translucent Holo-Cinema Display above fireplace
  const cinemaTex = createHoloScreenTex(rt, maxAnisotropy, '#fbbf24', 'ĐẾ TINH ĐÊM · RẠP PHIM HOLO', [
    'TIN TỨC QUANG NÃO · KÊNH ĐẾ ĐÔ',
    'NHIỆT ĐỘ TẦNG MÂY: 19°C · TRỜI QUANG',
    'CHẾ ĐỘ BẢO MẬT PENTHOUSE: ĐANG BẬT',
  ]);
  const cinemaScreen = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(4.8, 2.5)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        map: cinemaTex,
        transparent: true,
        opacity: 0.84,
        side: THREE.DoubleSide,
      })
    )
  );
  cinemaScreen.position.set(0.2, 3.05, -3.5);
  livingG.add(cinemaScreen);
  root.add(livingG);

  // =========================================================================
  // 3) OPEN REAL-FOOD CULINARY ISLAND, WINE CELLAR & PANORAMIC DINING (EAST)
  // =========================================================================
  const kitG = new THREE.Group();
  kitG.position.set(13.2, 0, -1.6);

  // Waterfall Obsidian Kitchen Island + Slim Brass Reveal + Glowing Induction Rings
  box(kitG, rt, 6.4, 0.96, 1.85, basaltMat, 0, 0.48, -1.8, castShadow);
  box(kitG, rt, 6.52, 0.05, 1.92, brassMat, 0, 0.98, -1.8, false);
  box(kitG, rt, 6.54, 0.1, 1.96, obsidianMarbleMat, 0, 1.05, -1.8, castShadow);
  for (const ix of [-1.4, -0.45]) {
    const burner = new THREE.Mesh(rt.trackGeo(new THREE.RingGeometry(0.18, 0.26, 20)), warmEmberMat);
    burner.rotation.x = -Math.PI / 2;
    burner.position.set(ix, 1.11, -1.85);
    kitG.add(burner);
  }
  // Linear Brass Pendant Light Bar suspended above island
  box(kitG, rt, 5.2, 0.09, 0.14, brassMat, 0, 3.65, -1.8, false);
  box(kitG, rt, 5.0, 0.05, 0.08, warmEmberMat, 0, 3.58, -1.8, false);
  cyl(kitG, rt, 0.02, 0.02, 2.8, 6, brassMat, -2.0, 5.05, -1.8, false);
  cyl(kitG, rt, 0.02, 0.02, 2.8, 6, brassMat, 2.0, 5.05, -1.8, false);

  // 4 Leather Barstools along the island
  for (let i = 0; i < 4; i++) {
    const bx = -2.1 + i * 1.4;
    cyl(kitG, rt, 0.26, 0.24, 0.12, 12, cushionMat, bx, 0.72, -0.45, castShadow);
    cyl(kitG, rt, 0.05, 0.18, 0.68, 8, brassMat, bx, 0.34, -0.45, false);
  }

  // Backlit Floor-to-Ceiling Wine & Real-Tea Cellar Wall (East wall)
  const wineTex = createBeverageShelfTex(rt, maxAnisotropy);
  box(kitG, rt, 0.8, 4.4, 8.2, walnutMat, 9.6, 2.2, -0.8, castShadow);
  const wineFace = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(7.6, 3.9)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: wineTex,
        emissiveMap: wineTex,
        emissive: '#fbbf24',
        emissiveIntensity: 0.32,
        roughness: 0.28,
      })
    )
  );
  wineFace.rotation.y = -Math.PI / 2;
  wineFace.position.set(9.18, 2.25, -0.8);
  kitG.add(wineFace);

  // 6-Seat Panoramic Walnut Dining Table (South-East)
  box(kitG, rt, 4.8, 0.14, 1.9, walnutMat, 0.4, 0.82, 4.2, castShadow);
  box(kitG, rt, 0.45, 0.76, 1.2, basaltMat, -1.3, 0.38, 4.2, castShadow);
  box(kitG, rt, 0.45, 0.76, 1.2, basaltMat, 2.1, 0.38, 4.2, castShadow);
  cyl(kitG, rt, 0.12, 0.12, 0.32, 10, warmEmberMat, 0.4, 1.05, 4.2, false);
  for (const dx of [-1.2, 0.4, 2.0]) {
    for (const dz of [2.85, 5.55]) {
      box(kitG, rt, 0.66, 0.44, 0.62, velvetMat, dx, 0.24, dz, castShadow);
      box(kitG, rt, 0.66, 0.86, 0.14, velvetMat, dx, 0.48, dz + (dz < 4 ? -0.26 : 0.26), castShadow);
    }
  }
  root.add(kitG);

  // =========================================================================
  // 4) PANORAMIC HORIZON TERRACE, HYDRO-SPA PLUNGE POOL & TELESCOPE (NORTH)
  // =========================================================================
  const terrG = new THREE.Group();
  terrG.position.set(0, 0, -16.0);

  // Dark basalt horizon terrace deck
  const terraceDeck = box(terrG, rt, W - 4.0, 0.24, 9.6, basaltMat, 0, 0.12, 0, castShadow);

  // Recessed Infinity Hydro-Spa Plunge Pool with Turquoise Glow
  box(terrG, rt, 11.4, 0.38, 5.2, obsidianMarbleMat, -3.5, 0.32, -0.6, castShadow);
  const spaWater = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(10.6, 4.4)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#0e7490',
        emissive: '#06b6d4',
        emissiveIntensity: 0.48,
        roughness: 0.12,
        metalness: 0.45,
      })
    )
  );
  spaWater.rotation.x = -Math.PI / 2;
  spaWater.position.set(-3.5, 0.52, -0.6);
  terrG.add(spaWater);

  // Twin Cushioned Lounge Daybeds overlooking the skyline
  for (const dx of [6.5, 10.2]) {
    box(terrG, rt, 1.7, 0.36, 3.2, walnutMat, dx, 0.42, -0.4, castShadow);
    box(terrG, rt, 1.55, 0.2, 3.0, linenMat, dx, 0.68, -0.4, false);
    box(terrG, rt, 1.5, 0.32, 0.65, cushionMat, dx, 0.84, 0.85, false);
  }

  // Composite Brass & Carbon Stargazing Telescope on Tripod (North-West Terrace)
  const scopeG = new THREE.Group();
  scopeG.position.set(-15.5, 0.24, -1.6);
  for (const ang of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]) {
    const leg = cyl(scopeG, rt, 0.04, 0.05, 1.55, 8, basaltMat, Math.cos(ang) * 0.35, 0.72, Math.sin(ang) * 0.35, castShadow);
    leg.rotation.z = Math.cos(ang) * 0.36;
    leg.rotation.x = -Math.sin(ang) * 0.36;
  }
  const barrel = cyl(scopeG, rt, 0.14, 0.11, 1.85, 14, brassMat, 0, 1.65, -0.15, castShadow);
  barrel.rotation.x = Math.PI * 0.34;
  terrG.add(scopeG);

  // Potted Olive/Rosemary Terrace Planters
  for (const px of [-20.5, -11.5, 14.5, 20.5]) {
    box(terrG, rt, 1.4, 0.85, 1.4, obsidianMarbleMat, px, 0.66, -3.2, castShadow);
    const bush = new THREE.Mesh(
      rt.trackGeo(new THREE.DodecahedronGeometry(0.75, 1)),
      rt.trackMat(new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.85 }))
    );
    bush.position.set(px, 1.45, -3.2);
    terrG.add(bush);
  }
  root.add(terrG);

  // =========================================================================
  // 5) PRIVATE BIOMETRIC ELEVATOR ALCOVE (WEST)
  // =========================================================================
  const privG = new THREE.Group();
  privG.position.set(-22.8, 0, -5.2);
  box(privG, rt, 0.65, 3.6, 3.8, obsidianMarbleMat, -1.8, 1.8, 0, castShadow);
  box(privG, rt, 0.14, 3.3, 2.5, brassMat, -1.42, 1.65, 0, false);
  box(privG, rt, 0.1, 3.0, 2.1, darkTitaniumOrBasalt(rt), -1.36, 1.55, 0, false);
  box(privG, rt, 0.12, 0.45, 0.18, cyanHoloMat, -1.32, 1.5, 1.48, false);
  // Leather entryway bench
  box(privG, rt, 0.9, 0.48, 2.4, cushionMat, 0.6, 0.24, 3.2, castShadow);
  root.add(privG);

  // =========================================================================
  // 6) WALKABLE LEVEL 2 FLOATING CANTILEVER LOFT MEZZANINE (y = 5.2m)
  //    Master Bedroom Suite (SW) + Executive Secret Study (SE) + Floating Staircase
  // =========================================================================
  const loftFloor = box(root, rt, W - 4.0, 0.42, 11.2, walnutMat, 0, loftY - 0.21, D / 2 - 5.8, castShadow);
  // Sleek glass railing along the North edge of Level 2 looking down into the living room & skyline!
  box(root, rt, W - 9.0, 1.05, 0.1, glassMat, -2.0, loftY + 0.52, D / 2 - 11.35, false);
  box(root, rt, W - 9.0, 0.08, 0.16, brassMat, -2.0, loftY + 1.08, D / 2 - 11.35, false);

  // Slender titanium support columns under the loft deck
  for (const cx of [-20, -7, 7, 20]) {
    cyl(root, rt, 0.26, 0.28, loftY - 0.3, 12, basaltMat, cx, (loftY - 0.3) / 2, D / 2 - 10.6, castShadow);
  }

  // Sculptural Floating Walnut & LED Cantilever Staircase (East-South connecting L1 -> L2)
  const stairG = new THREE.Group();
  stairG.position.set(20.6, 0, 5.2);
  const steps = 15;
  for (let s = 0; s < steps; s++) {
    const sy = ((s + 1) / steps) * loftY;
    const sz = s * 0.42;
    box(stairG, rt, 2.6, 0.15, 0.44, walnutMat, 0, sy - 0.08, sz, castShadow);
    box(stairG, rt, 2.4, 0.03, 0.05, warmEmberMat, 0, sy - 0.14, sz - 0.2, false);
  }
  root.add(stairG);

  // Master Bedroom Suite on Level 2 (South-West Loft)
  const bedG = new THREE.Group();
  bedG.position.set(-12.5, loftY, 15.6);
  // Wide dark walnut headboard backdrop wall
  box(bedG, rt, 7.6, 3.2, 0.35, walnutMat, 0, 1.6, 3.8, castShadow);
  box(bedG, rt, 7.2, 0.08, 0.1, warmEmberMat, 0, 2.95, 3.6, false);
  // Low King Platform Bed + Crisp Slate-Navy Duvet + Pillows
  box(bedG, rt, 4.4, 0.42, 4.8, basaltMat, 0, 0.21, 1.1, castShadow);
  box(bedG, rt, 3.9, 0.38, 4.3, linenMat, 0, 0.58, 1.05, castShadow);
  box(bedG, rt, 1.65, 0.26, 0.85, cushionMat, -0.95, 0.86, 2.55, false);
  box(bedG, rt, 1.65, 0.26, 0.85, cushionMat, 0.95, 0.86, 2.55, false);
  // Flanking Bedside Nightstands + Warm Globe Pendants
  for (const nx of [-2.9, 2.9]) {
    box(bedG, rt, 0.95, 0.56, 0.85, walnutMat, nx, 0.28, 2.9, castShadow);
    const globe = new THREE.Mesh(rt.trackGeo(new THREE.SphereGeometry(0.22, 14, 14)), warmEmberMat);
    globe.position.set(nx, 1.65, 2.9);
    bedG.add(globe);
  }
  // Backlit Frosted-Glass Walk-in Wardrobe (Far West wall of loft)
  box(bedG, rt, 0.8, 3.4, 6.2, basaltMat, -9.8, 1.7, 0.4, castShadow);
  box(bedG, rt, 0.12, 3.1, 5.8, glassMat, -9.35, 1.7, 0.4, false);
  box(bedG, rt, 0.08, 2.9, 0.1, warmEmberMat, -9.45, 1.7, -2.0, false);
  box(bedG, rt, 0.08, 2.9, 0.1, warmEmberMat, -9.45, 1.7, 2.0, false);
  root.add(bedG);

  // Private Executive Secret Study & Triple Holo-Terminal (South-East Loft)
  const studyG = new THREE.Group();
  studyG.position.set(10.5, loftY, 15.6);
  // Curved Walnut Executive Desk
  box(studyG, rt, 4.6, 0.14, 1.65, walnutMat, 0, 0.82, 0.2, castShadow);
  box(studyG, rt, 0.45, 0.78, 1.45, basaltMat, -1.9, 0.39, 0.2, castShadow);
  box(studyG, rt, 0.45, 0.78, 1.45, basaltMat, 1.9, 0.39, 0.2, castShadow);
  // Executive Lounge Chair
  box(studyG, rt, 0.92, 0.46, 0.85, velvetMat, 0, 0.38, 1.55, castShadow);
  box(studyG, rt, 0.92, 1.1, 0.2, velvetMat, 0, 0.82, 1.92, castShadow);

  // Triple Translucent Holographic Intelligence Displays
  const holoTex = createHoloScreenTex(rt, maxAnisotropy, '#22d3ee', 'HỒ SƠ MẬT · QUANG NÃO', [
    'MÃ HÓA KÊNH CẤP S · AN TOÀN',
    'GIÁM SÁT ĐẾ TINH · 0 CẢNH BÁO',
    'KÉT LƯU TRỮ: KHÓA SINH TRẮC',
  ]);
  for (const [hx, rotY] of [
    [-1.45, 0.32],
    [0, 0],
    [1.45, -0.32],
  ]) {
    const mon = new THREE.Mesh(
      rt.trackGeo(new THREE.PlaneGeometry(1.3, 0.86)),
      rt.trackMat(
        new THREE.MeshBasicMaterial({
          map: holoTex,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
        })
      )
    );
    mon.position.set(hx, 1.48, -0.25);
    mon.rotation.y = rotY;
    studyG.add(mon);
  }
  // Tall Illuminated Bookshelf & Hidden Safe Wall behind Study
  box(studyG, rt, 7.2, 3.6, 0.65, walnutMat, 0, 1.8, 3.85, castShadow);
  for (let shelf = 0; shelf < 4; shelf++) {
    box(studyG, rt, 6.8, 0.05, 0.1, warmEmberMat, 0, 0.7 + shelf * 0.78, 3.55, false);
  }
  root.add(studyG);

  // Warm Penthouse Point Lights (<= 4)
  const pFire = new THREE.PointLight('#fb923c', 1.6, 26, 1.65);
  pFire.position.set(-6.2, 3.6, -1.5);
  const pKitchen = new THREE.PointLight('#fcd34d', 1.3, 24, 1.7);
  pKitchen.position.set(13.0, 4.2, -1.2);
  const pSpa = new THREE.PointLight('#38bdf8', 1.15, 22, 1.7);
  pSpa.position.set(-3.5, 3.2, -16.2);
  const pLoft = new THREE.PointLight('#fde68a', 1.25, 28, 1.7);
  pLoft.position.set(0, loftY + 3.8, 15.2);
  root.add(pFire, pKitchen, pSpa, pLoft);

  // =========================================================================
  // 7) 6 INTERACTIVE HOTSPOTS + WALKABLE CHARACTERS (LEVEL 1 + TERRACE + LOFT T2)
  // =========================================================================
  for (const hs of PENTHOUSE_LOFT_HOTSPOTS) {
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
    rt.trackMat(new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.9, side: THREE.DoubleSide }))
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
    walkableFloors: [floorMesh, terraceDeck, loftFloor],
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
    defaultCamPos: [0, 23.5, 38.5],
    defaultCamTarget: [0, 3.2, 1.0],
    topDownCamPos: [0, 50, 0.5],
    streetCamPos: [-13.5, loftY + 2.2, 10.5],
    streetCamTarget: [2.0, 2.4, -10.5],
    minDistance: 5,
    maxDistance: 74,
    dispose: () => rt.disposeAll(),
  };
}

function darkTitaniumOrBasalt(rt: ResourceTracker): THREE.MeshStandardMaterial {
  return rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#172030',
      roughness: 0.34,
      metalness: 0.76,
    })
  );
}
