import * as THREE from 'three';
import {
  getShortLocationName,
  type ExteriorBuildingLayout,
  type ExteriorDistrictLayout,
  type ExteriorThemeId,
  type InteriorSceneSpec,
  type RealScaleCharacterToken,
  type RoomHotspotDef,
} from '../utils/map3dRealScaleLogic';
import {
  createBayDecalTexture,
  createSoftContactShadowTexture,
  createThemedFacadeTexture,
  createThemedSignTexture,
  createThemeFloorTexture,
} from './realScaleTextures';

export interface ProjectedAnchor {
  id: string;
  kind: 'building' | 'hotspot' | 'character';
  worldPos: THREE.Vector3;
  buildingId?: string;
  hotspot?: RoomHotspotDef;
  characterId?: string;
  orb?: THREE.Object3D;
  baseY?: number;
}

export interface CharacterRig {
  characterId: string;
  group: THREE.Group;
  baseRing: THREE.Mesh;
  height3D: number;
  targetPos: THREE.Vector3;
  color: string;
  token: RealScaleCharacterToken;
}

export interface AnimatedProp {
  kind: 'orbitCar' | 'spin' | 'orbitPlanetRing' | 'bob' | 'maglevTrain';
  mesh: THREE.Object3D;
  radius?: number;
  height?: number;
  speed: number;
  angle: number;
  baseY?: number;
  rangeX?: number;
}

export interface RealScaleSceneRig {
  root: THREE.Group;
  floorMesh: THREE.Mesh | null;
  /** Optional multi-tier walkable floor meshes (e.g. Level 1 ground + Level 2 hanging garden ring) */
  walkableFloors?: THREE.Object3D[];
  clickableMeshes: THREE.Object3D[];
  buildingHighlightBoxes: Map<string, THREE.LineSegments>;
  projectedAnchors: ProjectedAnchor[];
  characterRigs: CharacterRig[];
  animatedProps: AnimatedProp[];
  moveReticle: THREE.Mesh;
  moveLine: THREE.Line;
  sceneTheme: ExteriorThemeId;
  boundsHalfW: number;
  boundsHalfD: number;
  defaultCamPos: [number, number, number];
  defaultCamTarget: [number, number, number];
  topDownCamPos: [number, number, number];
  streetCamPos: [number, number, number];
  streetCamTarget: [number, number, number];
  minDistance: number;
  maxDistance: number;
  dispose: () => void;
}

export interface ThemeLightingConfig {
  bgHex: string;
  fogHex: string;
  fogDensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  bloomStrength: number;
  bloomThreshold: number;
  envIntensity: number;
}

export function getThemeLightingConfig(
  theme: ExteriorThemeId,
  isInterior: boolean
): ThemeLightingConfig {
  if (isInterior) {
    if (theme === 'imperial-noble') {
      return {
        bgHex: '#12100d',
        fogHex: '#12100d',
        fogDensity: 0.007,
        hemiSky: '#fef3c7',
        hemiGround: '#1e1915',
        hemiIntensity: 0.88,
        sunColor: '#fffbeb',
        sunIntensity: 1.15,
        sunPos: [14, 24, 14],
        bloomStrength: 0.16,
        bloomThreshold: 0.94,
        envIntensity: 0.68,
      };
    }
    if (theme === 'academy') {
      return {
        bgHex: '#0b1526',
        fogHex: '#0b1526',
        fogDensity: 0.007,
        hemiSky: '#bae6fd',
        hemiGround: '#0f1c30',
        hemiIntensity: 0.86,
        sunColor: '#f0f9ff',
        sunIntensity: 1.15,
        sunPos: [14, 26, 14],
        bloomStrength: 0.18,
        bloomThreshold: 0.92,
        envIntensity: 0.65,
      };
    }
    if (theme === 'frontline-war') {
      return {
        bgHex: '#0d070b',
        fogHex: '#0d070b',
        fogDensity: 0.01,
        hemiSky: '#fca5a5',
        hemiGround: '#140c10',
        hemiIntensity: 0.64,
        sunColor: '#fed7aa',
        sunIntensity: 0.96,
        sunPos: [16, 24, 14],
        bloomStrength: 0.24,
        bloomThreshold: 0.88,
        envIntensity: 0.6,
      };
    }
    return {
      bgHex: '#050a14',
      fogHex: '#050a14',
      fogDensity: 0.009,
      hemiSky: '#60a5fa',
      hemiGround: '#08101f',
      hemiIntensity: 0.68,
      sunColor: '#e0f2fe',
      sunIntensity: 0.98,
      sunPos: [16, 28, 16],
      bloomStrength: 0.22,
      bloomThreshold: 0.9,
      envIntensity: 0.62,
    };
  }

  switch (theme) {
    case 'imperial-noble':
      return {
        bgHex: '#151b2b',
        fogHex: '#151b2b',
        fogDensity: 0.007,
        hemiSky: '#fef3c7',
        hemiGround: '#24201b',
        hemiIntensity: 0.95,
        sunColor: '#fff3d6',
        sunIntensity: 1.5,
        sunPos: [20, 34, 18],
        bloomStrength: 0.15,
        bloomThreshold: 0.95,
        envIntensity: 0.72,
      };
    case 'academy':
      return {
        bgHex: '#11223b',
        fogHex: '#11223b',
        fogDensity: 0.0065,
        hemiSky: '#e0f2fe',
        hemiGround: '#1e293b',
        hemiIntensity: 0.96,
        sunColor: '#fffbeb',
        sunIntensity: 1.48,
        sunPos: [18, 36, 18],
        bloomStrength: 0.16,
        bloomThreshold: 0.94,
        envIntensity: 0.7,
      };
    case 'frontier-ocean':
      return {
        bgHex: '#0d2942',
        fogHex: '#0d2942',
        fogDensity: 0.0065,
        hemiSky: '#bae6fd',
        hemiGround: '#0c4a6e',
        hemiIntensity: 1.02,
        sunColor: '#fff7e6',
        sunIntensity: 1.55,
        sunPos: [22, 34, 16],
        bloomStrength: 0.14,
        bloomThreshold: 0.95,
        envIntensity: 0.74,
      };
    case 'frontier-jungle':
      return {
        bgHex: '#0b1d17',
        fogHex: '#0b1d17',
        fogDensity: 0.0085,
        hemiSky: '#a7f3d0',
        hemiGround: '#0d2219',
        hemiIntensity: 0.9,
        sunColor: '#ecfdf5',
        sunIntensity: 1.3,
        sunPos: [18, 32, 16],
        bloomStrength: 0.18,
        bloomThreshold: 0.92,
        envIntensity: 0.64,
      };
    case 'frontline-war':
      return {
        bgHex: '#14080d',
        fogHex: '#14080d',
        fogDensity: 0.0105,
        hemiSky: '#fda4af',
        hemiGround: '#1c0f14',
        hemiIntensity: 0.66,
        sunColor: '#fed7aa',
        sunIntensity: 1.12,
        sunPos: [20, 28, 16],
        bloomStrength: 0.24,
        bloomThreshold: 0.88,
        envIntensity: 0.6,
      };
    case 'imperial-metro':
      return {
        bgHex: '#060d1c',
        fogHex: '#060d1c',
        fogDensity: 0.0085,
        hemiSky: '#7dd3fc',
        hemiGround: '#0b1325',
        hemiIntensity: 0.76,
        sunColor: '#e0f2fe',
        sunIntensity: 1.1,
        sunPos: [18, 34, 18],
        bloomStrength: 0.2,
        bloomThreshold: 0.9,
        envIntensity: 0.66,
      };
    case 'galactic-sector':
      return {
        bgHex: '#03060f',
        fogHex: '#03060f',
        fogDensity: 0.007,
        hemiSky: '#93c5fd',
        hemiGround: '#060b18',
        hemiIntensity: 0.82,
        sunColor: '#e0f2fe',
        sunIntensity: 1.2,
        sunPos: [20, 32, 18],
        bloomStrength: 0.22,
        bloomThreshold: 0.9,
        envIntensity: 0.66,
      };
    case 'cyber-undercity':
    default:
      return {
        bgHex: '#050914',
        fogHex: '#050914',
        fogDensity: 0.01,
        hemiSky: '#60a5fa',
        hemiGround: '#080e1c',
        hemiIntensity: 0.66,
        sunColor: '#dbeafe',
        sunIntensity: 0.96,
        sunPos: [18, 32, 16],
        bloomStrength: 0.24,
        bloomThreshold: 0.88,
        envIntensity: 0.62,
      };
  }
}

interface ResourceTracker {
  geos: THREE.BufferGeometry[];
  mats: THREE.Material[];
  texs: THREE.Texture[];
  disposers: (() => void)[];
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  cloneRepeat: (base: THREE.CanvasTexture, rx: number, ry: number) => THREE.CanvasTexture;
  disposeAll: () => void;
}

function createResourceTracker(): ResourceTracker {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const disposers: (() => void)[] = [];

  return {
    geos,
    mats,
    texs,
    disposers,
    trackGeo: (g) => {
      geos.push(g);
      return g;
    },
    trackMat: (m) => {
      mats.push(m);
      return m;
    },
    trackTex: (t) => {
      texs.push(t);
      return t;
    },
    cloneRepeat: (base, rx, ry) => {
      const cloned = base.clone();
      cloned.needsUpdate = true;
      cloned.repeat.set(Math.max(0.5, rx), Math.max(0.5, ry));
      texs.push(cloned);
      return cloned;
    },
    disposeAll: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
      disposers.forEach((fn) => fn());
    },
  };
}

function addBoxMesh(
  parent: THREE.Object3D,
  rt: ResourceTracker,
  clickableMeshes: THREE.Object3D[],
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  castShadow = true,
  userData?: Record<string, unknown>
): THREE.Mesh {
  const m = new THREE.Mesh(rt.trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  if (userData) {
    m.userData = userData;
    clickableMeshes.push(m);
  }
  parent.add(m);
  return m;
}

function addEmissiveBar(
  parent: THREE.Object3D,
  rt: ResourceTracker,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  hex: string | number,
  intensity = 2.2
): THREE.Mesh {
  const mat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: intensity,
      roughness: 0.22,
    })
  );
  const m = new THREE.Mesh(rt.trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

/**
 * Spawns a scale-accurate articulated 3D human figure:
 * - Outdoor district (1 unit = 2m): scaleUnitPerMeter = 0.5 -> 1.84m human is 0.92u tall
 * - Indoor room (1 unit = 1m): scaleUnitPerMeter = 1.0 -> 1.84m human is 1.84u tall
 */
function spawnRealisticHumanoid(
  parent: THREE.Object3D,
  rt: ResourceTracker,
  clickableMeshes: THREE.Object3D[],
  characterRigs: CharacterRig[],
  projectedAnchors: ProjectedAnchor[],
  contactShadowTex: THREE.CanvasTexture,
  token: RealScaleCharacterToken,
  scaleUnitPerMeter: number,
  isSoftwareGl: boolean
): void {
  const [x, z] = token.initialPos;
  const H = token.heightM * scaleUnitPerMeter;
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const suitMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x162235,
      metalness: 0.35,
      roughness: 0.55,
    })
  );
  const accentMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: token.color,
      emissive: token.color,
      emissiveIntensity: 1.25,
      roughness: 0.28,
    })
  );
  const skinMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: token.color,
      emissiveIntensity: 0.2,
      roughness: 0.42,
    })
  );
  const hairMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.72,
      metalness: 0.15,
    })
  );

  // Soft grounded radial contact shadow
  const shadowPlane = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(H * 0.56, H * 0.56)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    )
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.015;
  group.add(shadowPlane);

  // 2 tapered legs (47% height)
  const legH = H * 0.47;
  const legR = H * 0.048;
  const legGeo = rt.trackGeo(new THREE.CylinderGeometry(legR * 1.15, legR * 0.85, legH, 10));
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, suitMat);
    leg.position.set(side * H * 0.068, legH / 2, 0);
    leg.castShadow = !isSoftwareGl;
    group.add(leg);
  }

  // Torso (34% height) + EABO luminous shoulder/collar trim
  const torsoH = H * 0.34;
  const torsoW = H * 0.22;
  const torsoD = H * 0.12;
  const torso = new THREE.Mesh(rt.trackGeo(new THREE.BoxGeometry(torsoW, torsoH, torsoD)), suitMat);
  torso.position.y = legH + torsoH / 2;
  torso.castShadow = !isSoftwareGl;
  group.add(torso);

  const collar = new THREE.Mesh(
    rt.trackGeo(new THREE.BoxGeometry(torsoW * 1.08, H * 0.042, torsoD * 1.08)),
    accentMat
  );
  collar.position.y = legH + torsoH - H * 0.03;
  group.add(collar);

  // 2 arms (34% height)
  const armH = H * 0.34;
  const armR = H * 0.036;
  const armGeo = rt.trackGeo(new THREE.CylinderGeometry(armR, armR * 0.82, armH, 8));
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(armGeo, suitMat);
    arm.position.set(
      side * (torsoW / 2 + armR * 1.12),
      legH + torsoH - armH / 2 - H * 0.02,
      0
    );
    arm.castShadow = !isSoftwareGl;
    group.add(arm);
  }

  // Proportional head (1/7.5 height) + subtle top hair cap
  const headR = H * 0.068;
  const head = new THREE.Mesh(rt.trackGeo(new THREE.SphereGeometry(headR, 14, 12)), skinMat);
  head.position.y = legH + torsoH + headR * 1.25;
  head.castShadow = !isSoftwareGl;
  group.add(head);

  const hairCap = new THREE.Mesh(
    rt.trackGeo(new THREE.SphereGeometry(headR * 1.04, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    hairMat
  );
  hairCap.position.y = legH + torsoH + headR * 1.28;
  group.add(hairCap);

  // Grounded slender positioning ring
  const ringR = H * 0.24;
  const ringMat = rt.trackMat(
    new THREE.MeshBasicMaterial({
      color: token.color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
  );
  ringMat.polygonOffset = true;
  ringMat.polygonOffsetFactor = -2;
  const baseRing = new THREE.Mesh(rt.trackGeo(new THREE.RingGeometry(ringR * 0.8, ringR, 28)), ringMat);
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.025;
  group.add(baseRing);

  // Generous invisible touch hitbox for smooth mobile tapping
  const hitR = Math.max(0.48, H * 0.36);
  const hitH = Math.max(1.25, H * 1.18);
  const hitMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.CylinderGeometry(hitR, hitR, hitH, 10)),
    rt.trackMat(new THREE.MeshBasicMaterial({ visible: false }))
  );
  hitMesh.position.y = hitH * 0.5;
  hitMesh.userData = { kind: 'character', characterId: token.character.id };
  group.add(hitMesh);
  clickableMeshes.push(hitMesh);

  parent.add(group);
  const rig: CharacterRig = {
    characterId: token.character.id,
    group,
    baseRing,
    height3D: H,
    targetPos: new THREE.Vector3(x, 0, z),
    color: token.color,
    token,
  };
  characterRigs.push(rig);

  projectedAnchors.push({
    id: `char-${token.character.id}`,
    kind: 'character',
    worldPos: new THREE.Vector3(x, H + 0.25, z),
    characterId: token.character.id,
  });
}

function createMoveGuides(
  parent: THREE.Object3D,
  rt: ResourceTracker,
  scaleUnitPerMeter: number
): { moveReticle: THREE.Mesh; moveLine: THREE.Line } {
  const r = 0.44 * scaleUnitPerMeter;
  const reticleMat = rt.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })
  );
  const moveReticle = new THREE.Mesh(rt.trackGeo(new THREE.RingGeometry(r * 0.7, r, 28)), reticleMat);
  moveReticle.rotation.x = -Math.PI / 2;
  moveReticle.position.y = 0.04;
  moveReticle.visible = false;
  parent.add(moveReticle);

  const lGeo = rt.trackGeo(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()])
  );
  const moveLine = new THREE.Line(
    lGeo,
    rt.trackMat(new THREE.LineBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.8 }))
  );
  moveLine.visible = false;
  parent.add(moveLine);

  return { moveReticle, moveLine };
}

/* ============================================================================
   A. EXTERIOR DISTRICT BUILDER (1 UNIT = 2 METERS — DYNAMIC FOR ALL REGIONS)
============================================================================ */
function buildCompositeClickableBuilding(
  parent: THREE.Object3D,
  rt: ResourceTracker,
  clickableMeshes: THREE.Object3D[],
  buildingHighlightBoxes: Map<string, THREE.LineSegments>,
  projectedAnchors: ProjectedAnchor[],
  animatedProps: AnimatedProp[],
  b: ExteriorBuildingLayout,
  facadeSet: { map: THREE.CanvasTexture; em: THREE.CanvasTexture },
  domeGeo: THREE.LatheGeometry,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): void {
  const { x, z } = b.pos;
  const { w, d, h } = b.size;
  const clickData = { kind: 'building', buildingId: b.location.id };
  const isNoble = b.theme === 'imperial-noble';
  const isAcademy = b.theme === 'academy';
  const isWar = b.theme === 'frontline-war';
  const isResort = b.theme === 'frontier-ocean' || b.theme === 'frontier-jungle';

  // Special Layer 1 Galactic Sector Celestial Dioramas
  if (b.location.layer === 1) {
    const baseY = 1.6;
    const radius = Math.min(w, d) * 0.34;
    const pedMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x101c30, metalness: 0.78, roughness: 0.34 })
    );
    const ped = new THREE.Mesh(
      rt.trackGeo(new THREE.CylinderGeometry(radius * 0.95, radius * 1.18, 0.5, 16)),
      pedMat
    );
    ped.position.set(x, 0.25, z);
    ped.userData = clickData;
    parent.add(ped);
    clickableMeshes.push(ped);

    const planetColor =
      b.location.id === 'de-tinh'
        ? '#38bdf8'
        : b.location.id === 'hanh-tinh-thuc-tap'
        ? '#10b981'
        : b.location.id === 'hanh-tinh-nghi-duong'
        ? '#0ea5e9'
        : b.location.id === 've-tinh-vo-phap'
        ? '#a855f7'
        : b.location.id === 'vanh-dai-ngoai'
        ? '#f59e0b'
        : '#f43f5e';

    const planetMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: planetColor,
        emissive: planetColor,
        emissiveIntensity: 0.45,
        metalness: 0.32,
        roughness: 0.38,
      })
    );
    const sphere = new THREE.Mesh(rt.trackGeo(new THREE.SphereGeometry(radius, 24, 18)), planetMat);
    sphere.position.set(x, baseY + radius, z);
    sphere.userData = clickData;
    parent.add(sphere);
    clickableMeshes.push(sphere);

    // Orbital ring around planet
    const orbitRing = new THREE.Mesh(
      rt.trackGeo(new THREE.TorusGeometry(radius * 1.48, 0.08, 8, 36)),
      rt.trackMat(
        new THREE.MeshStandardMaterial({
          color: b.accent,
          emissive: b.accent,
          emissiveIntensity: 1.5,
          roughness: 0.25,
        })
      )
    );
    orbitRing.position.set(x, baseY + radius, z);
    orbitRing.rotation.x = Math.PI * 0.42;
    orbitRing.rotation.y = (b.seed % 6) * 0.3;
    parent.add(orbitRing);
    animatedProps.push({ kind: 'orbitPlanetRing', mesh: orbitRing, speed: 0.35, angle: b.seed % 6 });

    // Selection wireframe cube
    const edges = rt.trackGeo(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(radius * 3.1, radius * 2.8 + 1.4, radius * 3.1))
    );
    const hl = new THREE.LineSegments(
      edges,
      rt.trackMat(new THREE.LineBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.95 }))
    );
    hl.position.set(x, baseY + radius * 0.85, z);
    hl.visible = false;
    parent.add(hl);
    buildingHighlightBoxes.set(b.location.id, hl);

    projectedAnchors.push({
      id: `bld-${b.location.id}`,
      kind: 'building',
      worldPos: new THREE.Vector3(x, baseY + radius * 2 + 1.2, z),
      buildingId: b.location.id,
    });
    return;
  }

  // Scale-accurate UV repeats: 1 tile = 4.0u wide × 3.6u tall (2 floors)
  const fMapFront = rt.cloneRepeat(facadeSet.map, w / 4.0, h / 3.6);
  const fEmFront = rt.cloneRepeat(facadeSet.em, w / 4.0, h / 3.6);
  const fMapSide = rt.cloneRepeat(facadeSet.map, d / 4.0, h / 3.6);
  const fEmSide = rt.cloneRepeat(facadeSet.em, d / 4.0, h / 3.6);

  const roofColor = isNoble
    ? 0xd8cfc0
    : isAcademy
    ? 0xcbd5e1
    : isWar
    ? 0x262d38
    : isResort
    ? 0xe7dfd1
    : 0x131d2d;
  const trimColor = isNoble
    ? 0xd4af37
    : isAcademy
    ? 0x64748b
    : isWar
    ? 0x3b4454
    : isResort
    ? 0x9c8262
    : 0x1a263a;

  const matTop = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: roofColor,
      metalness: isNoble || isResort ? 0.18 : 0.68,
      roughness: isNoble || isResort ? 0.65 : 0.44,
    })
  );
  const emIntensity = isNoble ? 0.85 : isAcademy ? 0.9 : isResort ? 0.7 : 1.35;
  const matFront = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: fMapFront,
      emissiveMap: fEmFront,
      emissive: 0xffffff,
      emissiveIntensity: emIntensity,
      metalness: isNoble ? 0.12 : isAcademy ? 0.38 : 0.52,
      roughness: isNoble ? 0.64 : isAcademy ? 0.28 : 0.42,
    })
  );
  const matSide = rt.trackMat(
    new THREE.MeshStandardMaterial({
      map: fMapSide,
      emissiveMap: fEmSide,
      emissive: 0xffffff,
      emissiveIntensity: emIntensity,
      metalness: isNoble ? 0.12 : isAcademy ? 0.38 : 0.52,
      roughness: isNoble ? 0.64 : isAcademy ? 0.28 : 0.42,
    })
  );
  const trimMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: trimColor,
      metalness: isNoble ? 0.88 : 0.78,
      roughness: isNoble ? 0.24 : 0.36,
    })
  );

  // 1. Primary Building Volume (6-face non-stretched UVs)
  const body = new THREE.Mesh(rt.trackGeo(new THREE.BoxGeometry(w, h, d)), [
    matSide,
    matSide,
    matTop,
    matTop,
    matFront,
    matFront,
  ]);
  body.position.set(x, h / 2, z);
  body.castShadow = !isSoftwareGl;
  body.receiveShadow = true;
  body.userData = clickData;
  parent.add(body);
  clickableMeshes.push(body);

  // 2. Architectural Base Plinth & 4 Corner Columns
  addBoxMesh(parent, rt, clickableMeshes, w + 0.36, 0.34, d + 0.36, trimMat, x, 0.17, z, false, clickData);
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    addBoxMesh(
      parent,
      rt,
      clickableMeshes,
      0.26,
      h + 0.14,
      0.26,
      trimMat,
      x + sx * (w / 2 - 0.03),
      h / 2,
      z + sz * (d / 2 - 0.03),
      !isSoftwareGl,
      clickData
    );
  }

  // 3. Roof Cornice & Theme-Distinct Rooftop Crown (3–6 sub-parts!)
  addBoxMesh(parent, rt, clickableMeshes, w + 0.3, 0.26, d + 0.3, trimMat, x, h + 0.13, z, !isSoftwareGl, clickData);

  let crownExtraH = 1.3;
  if (isNoble) {
    // Imperial Noble Marble + Gold Trim + Crystal Lathe Dome (ZERO black-market neon!)
    const glassDomeMat = rt.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xfef3c7,
        emissive: 0xd4af37,
        emissiveIntensity: 0.25,
        roughness: 0.12,
        metalness: 0.15,
        transparent: true,
        opacity: 0.82,
      })
    );
    const domeR = Math.min(w, d) * 0.42;
    const dome = new THREE.Mesh(domeGeo, glassDomeMat);
    dome.scale.set(domeR, domeR * 1.15, domeR);
    dome.position.set(x, h + 0.26, z);
    dome.userData = clickData;
    parent.add(dome);
    clickableMeshes.push(dome);

    // Finial golden spire on dome peak
    const finial = new THREE.Mesh(rt.trackGeo(new THREE.CylinderGeometry(0.04, 0.12, 0.9, 8)), trimMat);
    finial.position.set(x, h + 0.26 + domeR * 0.72 + 0.45, z);
    parent.add(finial);
    crownExtraH = domeR * 1.1 + 1.4;
  } else if (isAcademy) {
    // Modern Bright Academy Glass Atrium + Sky-Blue Beacon Crown
    const atriumMat = rt.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x7dd3fc,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.32,
        roughness: 0.12,
        metalness: 0.2,
        transparent: true,
        opacity: 0.78,
      })
    );
    addBoxMesh(parent, rt, clickableMeshes, w * 0.64, 1.05, d * 0.64, atriumMat, x, h + 0.78, z, false, clickData);
    addEmissiveBar(parent, rt, w * 0.68, 0.08, 0.08, x, h + 1.32, z + d * 0.32, b.accent, 1.8);
    addEmissiveBar(parent, rt, w * 0.68, 0.08, 0.08, x, h + 1.32, z - d * 0.32, b.accent, 1.8);
    crownExtraH = 1.9;
  } else if (isWar) {
    // Frontline Armored Radar Bunker + Crimson Warning Strobe
    addBoxMesh(parent, rt, clickableMeshes, w * 0.58, 0.95, d * 0.58, trimMat, x, h + 0.72, z, !isSoftwareGl, clickData);
    const dish = new THREE.Mesh(
      rt.trackGeo(new THREE.CylinderGeometry(0.7, 0.16, 0.35, 12)),
      trimMat
    );
    dish.position.set(x + w * 0.14, h + 1.48, z);
    dish.rotation.z = 0.42;
    parent.add(dish);
    addEmissiveBar(parent, rt, 0.28, 0.28, 0.28, x - w * 0.2, h + 1.38, z, 0xf43f5e, 3.0);
    addEmissiveBar(parent, rt, w + 0.32, 0.09, 0.09, x, h + 0.28, z + d / 2 + 0.1, b.accent, 2.2);
    crownExtraH = 2.0;
  } else if (isResort) {
    // Resort / Expedition Sunlit Canopy Pavilion
    addBoxMesh(parent, rt, clickableMeshes, w * 0.76, 0.65, d * 0.76, matTop, x, h + 0.58, z, !isSoftwareGl, clickData);
    const terraceRoof = new THREE.Mesh(
      rt.trackGeo(new THREE.ConeGeometry(Math.min(w, d) * 0.54, 1.15, 4)),
      trimMat
    );
    terraceRoof.rotation.y = Math.PI / 4;
    terraceRoof.position.set(x, h + 1.48, z);
    parent.add(terraceRoof);
    crownExtraH = 2.3;
  } else {
    // Cyberpunk / Metro Penthouse + Luminous Roof Neon Strip
    addBoxMesh(
      parent,
      rt,
      clickableMeshes,
      w * 0.55,
      0.88,
      d * 0.55,
      trimMat,
      x - w * 0.1,
      h + 0.68,
      z - d * 0.08,
      !isSoftwareGl,
      clickData
    );
    addEmissiveBar(parent, rt, w + 0.32, 0.09, 0.09, x, h + 0.28, z + d / 2 + 0.1, b.accent, 2.3);
    addEmissiveBar(parent, rt, 0.09, 0.09, d + 0.32, x + w / 2 + 0.1, h + 0.28, z, b.accent, 2.3);
    crownExtraH = 1.65;
  }

  // 4. Scale-Accurate Ground-Floor Entrance Doorway: 2.3m tall (1.15u) × 1.8m wide (0.9u–1.15u)
  // Plus Entrance Canopy at 2.9m (1.45u) — directly establishes true human scale!
  const doorDir = b.doorSide === 'front' ? 1 : -1;
  const dz = z + doorDir * (d / 2 + 0.06);
  const doorMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: isNoble ? 0xfef3c7 : b.accent,
      emissive: isNoble ? 0xf5c542 : b.accent,
      emissiveIntensity: isNoble ? 1.1 : 1.9,
      transparent: true,
      opacity: 0.88,
    })
  );
  addBoxMesh(parent, rt, clickableMeshes, 1.15, 1.2, 0.1, doorMat, x, 0.6, dz, false, clickData);
  addBoxMesh(
    parent,
    rt,
    clickableMeshes,
    2.25,
    0.13,
    0.85,
    trimMat,
    x,
    1.44,
    dz + doorDir * 0.36,
    !isSoftwareGl,
    clickData
  );
  addEmissiveBar(
    parent,
    rt,
    2.26,
    0.06,
    0.06,
    x,
    1.44,
    dz + doorDir * 0.78,
    isNoble ? 0xf5c542 : b.accent,
    isNoble ? 1.2 : 2.3
  );

  // 5. Theme-Appropriate Building Sign / Heraldic Crest Plaque
  const signTex = rt.trackTex(
    createThemedSignTexture(
      getShortLocationName(b.location.name).toUpperCase(),
      b.location.zoneLabel || b.factionName,
      b.accent,
      b.theme,
      maxAnisotropy
    )
  );
  const sw = Math.min(w * 0.82, 4.3);
  const sh = sw * 0.39;
  const sy = Math.min(h - 1.0, Math.max(2.65, h * 0.68));
  const sz = z + doorDir * (d / 2 + 0.22);
  const signMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(sw, sh)),
    rt.trackMat(
      new THREE.MeshBasicMaterial({
        map: signTex,
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
      })
    )
  );
  signMesh.position.set(x, sy, sz);
  if (b.doorSide === 'back') signMesh.rotation.y = Math.PI;
  signMesh.userData = clickData;
  parent.add(signMesh);
  clickableMeshes.push(signMesh);

  // 6. Glowing Hover / Selection Wireframe Box
  const hlH = h + crownExtraH * 0.45;
  const edges = rt.trackGeo(new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.5, hlH + 0.4, d + 0.5)));
  const hl = new THREE.LineSegments(
    edges,
    rt.trackMat(
      new THREE.LineBasicMaterial({
        color: isNoble ? 0xf5c542 : 0x00f0ff,
        transparent: true,
        opacity: 0.96,
      })
    )
  );
  hl.position.set(x, hlH / 2, z);
  hl.visible = false;
  parent.add(hl);
  buildingHighlightBoxes.set(b.location.id, hl);

  // 7. Projected 2D Pin Anchor above Roof
  projectedAnchors.push({
    id: `bld-${b.location.id}`,
    kind: 'building',
    worldPos: new THREE.Vector3(x, h + crownExtraH + 0.35, z),
    buildingId: b.location.id,
  });
}

export function buildExteriorDistrict3D(
  district: ExteriorDistrictLayout,
  charTokens: RealScaleCharacterToken[],
  maxAnisotropy: number,
  isSoftwareGl: boolean
): RealScaleSceneRig {
  const rt = createResourceTracker();
  const root = new THREE.Group();
  const clickableMeshes: THREE.Object3D[] = [];
  const buildingHighlightBoxes = new Map<string, THREE.LineSegments>();
  const projectedAnchors: ProjectedAnchor[] = [];
  const characterRigs: CharacterRig[] = [];
  const animatedProps: AnimatedProp[] = [];

  const W = district.deckWidth;
  const D = district.deckDepth;
  const theme = district.theme;

  // Floor PBR texture & contact shadow
  const floorTex = createThemeFloorTexture(theme, maxAnisotropy);
  rt.disposers.push(() => floorTex.dispose());
  const contactShadowTex = rt.trackTex(createSoftContactShadowTexture());

  // 1. Floating District Slab / Island Deck
  const slabColor =
    theme === 'imperial-noble'
      ? 0x3b352c
      : theme === 'academy'
      ? 0x1e293b
      : theme === 'frontier-ocean'
      ? 0x8b7355
      : theme === 'frontier-jungle'
      ? 0x13261b
      : 0x070d18;
  const slabMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: slabColor,
      metalness: theme === 'imperial-noble' || theme === 'frontier-jungle' ? 0.25 : 0.72,
      roughness: 0.5,
    })
  );
  addBoxMesh(root, rt, clickableMeshes, W + 0.5, 1.4, D + 0.5, slabMat, 0, -0.72, 0, false);
  addBoxMesh(root, rt, clickableMeshes, W - 3.6, 1.0, D - 3.6, slabMat, 0, -1.9, 0, false);

  const edgeColorA =
    theme === 'imperial-noble'
      ? 0xd4af37
      : theme === 'academy'
      ? 0x38bdf8
      : theme === 'frontline-war'
      ? 0xf43f5e
      : theme === 'frontier-jungle'
      ? 0x10b981
      : 0x00f0ff;
  const edgeColorB =
    theme === 'imperial-noble'
      ? 0xfef3c7
      : theme === 'academy'
      ? 0x60a5fa
      : theme === 'frontline-war'
      ? 0xf59e0b
      : 0xb84dff;
  const edgeIntensity = theme === 'imperial-noble' ? 1.1 : 2.0;

  addEmissiveBar(root, rt, W + 0.6, 0.08, 0.08, 0, -0.02, D / 2 + 0.28, edgeColorA, edgeIntensity);
  addEmissiveBar(root, rt, 0.08, 0.08, D + 0.6, W / 2 + 0.28, -0.02, 0, edgeColorA, edgeIntensity);
  addEmissiveBar(root, rt, W + 0.6, 0.08, 0.08, 0, -0.02, -(D / 2 + 0.28), edgeColorB, edgeIntensity);
  addEmissiveBar(root, rt, 0.08, 0.08, D + 0.6, -(W / 2 + 0.28), -0.02, 0, edgeColorB, edgeIntensity);

  // Main Walkable Floor Plane
  const repX = Math.max(4, Math.round(W / 4));
  const repZ = Math.max(4, Math.round(D / 4));
  const fMap = rt.cloneRepeat(floorTex.map, repX, repZ);
  const fRough = rt.cloneRepeat(floorTex.rough, repX, repZ);
  const floorMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(W, D)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        map: fMap,
        roughnessMap: fRough,
        bumpMap: fRough,
        bumpScale: 0.04,
        metalness: theme === 'imperial-noble' || theme === 'frontier-jungle' ? 0.16 : 0.62,
        roughness: theme === 'imperial-noble' ? 0.34 : theme === 'frontier-jungle' ? 0.85 : 0.45,
      })
    )
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Ocean Surrounding Water Plane for Azurea
  if (theme === 'frontier-ocean') {
    const sea = new THREE.Mesh(
      rt.trackGeo(new THREE.PlaneGeometry(160, 160)),
      rt.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x0284c7,
          emissive: 0x0369a1,
          emissiveIntensity: 0.22,
          roughness: 0.16,
          metalness: 0.22,
          transparent: true,
          opacity: 0.9,
        })
      )
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.35;
    root.add(sea);
  }

  // Central Avenue Markings (except Galactic Sector)
  if (theme !== 'galactic-sector') {
    const lineColor =
      theme === 'imperial-noble'
        ? 0xd4af37
        : theme === 'frontline-war'
        ? 0xf59e0b
        : theme === 'frontier-jungle'
        ? 0x34d399
        : 0x0ea5e9;
    const roadLineMat = rt.trackMat(
      new THREE.MeshBasicMaterial({ color: lineColor, transparent: true, opacity: 0.38 })
    );
    for (let i = -W / 2 + 2.5; i <= W / 2 - 2.5; i += 2.2) {
      addBoxMesh(root, rt, clickableMeshes, 1.1, 0.02, 0.14, roadLineMat, i, 0.015, 0, false);
    }
    for (let j = -D / 2 + 2.5; j <= D / 2 - 2.5; j += 2.2) {
      addBoxMesh(root, rt, clickableMeshes, 0.14, 0.02, 1.1, roadLineMat, 0, 0.015, j, false);
    }
  }

  // Shared LatheGeometry for Imperial Noble Crystal Domes
  const domeGeo = rt.trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0.72),
        new THREE.Vector2(0.42, 0.65),
        new THREE.Vector2(0.76, 0.42),
        new THREE.Vector2(0.95, 0.14),
        new THREE.Vector2(1.0, 0),
      ],
      20
    )
  );

  // Cache facade textures per (theme, accent) so we don't allocate redundant canvases
  const facadeCache = new Map<string, { map: THREE.CanvasTexture; em: THREE.CanvasTexture }>();
  const getFacadeFor = (b: ExteriorBuildingLayout) => {
    const key = `${b.theme}::${b.accent}`;
    const existing = facadeCache.get(key);
    if (existing) return existing;
    const created = createThemedFacadeTexture(b.theme, b.accent, b.seed, maxAnisotropy);
    rt.disposers.push(() => created.dispose());
    facadeCache.set(key, created);
    return created;
  };

  // 2. Build ALL Dynamic Clickable Child Buildings!
  for (const b of district.buildings) {
    buildCompositeClickableBuilding(
      root,
      rt,
      clickableMeshes,
      buildingHighlightBoxes,
      projectedAnchors,
      animatedProps,
      b,
      getFacadeFor(b),
      domeGeo,
      maxAnisotropy,
      isSoftwareGl
    );
  }

  // 3. Elevated Connection Routes / Skybridges between nearby buildings
  const steelMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: theme === 'imperial-noble' ? 0xd4af37 : theme === 'academy' ? 0xcbd5e1 : 0x1d2b40,
      metalness: 0.82,
      roughness: 0.3,
    })
  );

  if (theme === 'galactic-sector') {
    // Glowing hyperlane arcs between planets
    for (const r of district.routes) {
      const p0 = new THREE.Vector3(r.from[0], 2.2, r.from[1]);
      const p2 = new THREE.Vector3(r.to[0], 2.2, r.to[1]);
      const mid = p0.clone().add(p2).multiplyScalar(0.5);
      mid.y += 1.6;
      const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
      const col = r.danger === 'red' ? 0xf43f5e : r.danger === 'lawless' ? 0xf97316 : 0x38bdf8;
      const tube = new THREE.Mesh(
        rt.trackGeo(new THREE.TubeGeometry(curve, 22, 0.06, 6, false)),
        rt.trackMat(
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.65 })
        )
      );
      root.add(tube);
    }
  } else {
    // Scale-accurate Street Lamps (4.8m = 2.4 units tall -> stands crisply next to 0.9u humans!)
    const lampGlowColor =
      theme === 'imperial-noble'
        ? 0xfef08a
        : theme === 'frontline-war'
        ? 0xfb7185
        : theme === 'frontier-ocean'
        ? 0xfde68a
        : 0x7dd3fc;

    const lampPositions: [number, number][] = [
      [-W * 0.22, -1.65],
      [W * 0.22, -1.65],
      [-W * 0.22, 1.65],
      [W * 0.22, 1.65],
      [0, -D * 0.36],
      [0, D * 0.36],
    ];
    for (const [lx, lz] of lampPositions) {
      // Skip if lamp would collide with any building
      const blocked = district.buildings.some(
        (b) => Math.abs(lx - b.pos.x) < b.size.w * 0.56 && Math.abs(lz - b.pos.z) < b.size.d * 0.56
      );
      if (blocked) continue;
      addBoxMesh(root, rt, clickableMeshes, 0.09, 2.4, 0.09, steelMat, lx, 1.2, lz, !isSoftwareGl);
      addEmissiveBar(root, rt, 0.45, 0.08, 0.14, lx, 2.42, lz, lampGlowColor, 2.2);
    }

    // Theme-Specific Courtyard Centerpiece & Props
    if (theme === 'imperial-noble') {
      // Marble & Gold Aristocratic Fountain at Plaza Center
      const marbleMat = rt.trackMat(
        new THREE.MeshStandardMaterial({ color: 0xebe5da, roughness: 0.45, metalness: 0.12 })
      );
      const waterMat = rt.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.6,
          roughness: 0.15,
        })
      );
      const basin = new THREE.Mesh(rt.trackGeo(new THREE.CylinderGeometry(1.65, 1.85, 0.45, 16)), marbleMat);
      basin.position.set(0, 0.22, 0);
      const water = new THREE.Mesh(rt.trackGeo(new THREE.CylinderGeometry(1.42, 1.42, 0.48, 16)), waterMat);
      water.position.set(0, 0.24, 0);
      const spire = new THREE.Mesh(rt.trackGeo(new THREE.CylinderGeometry(0.18, 0.32, 1.45, 12)), steelMat);
      spire.position.set(0, 0.9, 0);
      root.add(basin, water, spire);
    } else if (theme === 'academy') {
      // Bright Hologram Academy Training Emblem at Central Courtyard
      const pad = new THREE.Mesh(
        rt.trackGeo(new THREE.CylinderGeometry(1.8, 1.95, 0.16, 6)),
        rt.trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4, roughness: 0.35 }))
      );
      pad.position.set(0, 0.08, 0);
      const holo = new THREE.Mesh(
        rt.trackGeo(new THREE.OctahedronGeometry(0.65, 0)),
        rt.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x38bdf8,
            emissiveIntensity: 1.8,
            wireframe: true,
          })
        )
      );
      holo.position.set(0, 1.45, 0);
      root.add(pad, holo);
      animatedProps.push({ kind: 'spin', mesh: holo, speed: 0.9, angle: 0 });
    } else if (theme === 'frontier-jungle' || theme === 'frontier-ocean') {
      // Composite Procedural Trees / Palms around Perimeter
      const trunkMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 }));
      const leafMat = rt.trackMat(
        new THREE.MeshStandardMaterial({
          color: theme === 'frontier-jungle' ? 0x15803d : 0x10b981,
          roughness: 0.8,
        })
      );
      const treeGeo = rt.trackGeo(new THREE.ConeGeometry(0.85, 2.2, 7));
      const trunkGeo = rt.trackGeo(new THREE.CylinderGeometry(0.14, 0.2, 1.2, 6));
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2;
        const tx = Math.cos(ang) * (W * 0.44);
        const tz = Math.sin(ang) * (D * 0.44);
        const blocked = district.buildings.some(
          (b) => Math.abs(tx - b.pos.x) < b.size.w * 0.62 && Math.abs(tz - b.pos.z) < b.size.d * 0.62
        );
        if (blocked) continue;
        const tGroup = new THREE.Group();
        tGroup.position.set(tx, 0, tz);
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 0.6;
        const crown1 = new THREE.Mesh(treeGeo, leafMat);
        crown1.position.y = 1.9;
        const crown2 = new THREE.Mesh(treeGeo, leafMat);
        crown2.position.y = 2.65;
        crown2.scale.setScalar(0.72);
        tGroup.add(trunk, crown1, crown2);
        root.add(tGroup);
      }
    }

    // Orbiting Real-Scale Hover-Cars / Shuttles (4.2m long = 2.1u × 0.9u)
    const carCount = theme === 'cyber-undercity' || theme === 'imperial-metro' ? 4 : 2;
    const orbitR = Math.max(W, D) * 0.53;
    for (let i = 0; i < carCount; i++) {
      const car = new THREE.Group();
      const hull = new THREE.Mesh(rt.trackGeo(new THREE.BoxGeometry(2.1, 0.52, 0.9)), steelMat);
      const canopy = new THREE.Mesh(
        rt.trackGeo(new THREE.BoxGeometry(1.0, 0.26, 0.78)),
        rt.trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.7 }))
      );
      canopy.position.set(0.1, 0.34, 0);
      const tail = new THREE.Mesh(
        rt.trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.72)),
        rt.trackMat(
          new THREE.MeshBasicMaterial({
            color: theme === 'imperial-noble' ? 0xf5c542 : i % 2 ? 0x00f0ff : 0xff2a55,
          })
        )
      );
      tail.position.x = -1.08;
      const head = new THREE.Mesh(
        rt.trackGeo(new THREE.BoxGeometry(0.1, 0.14, 0.72)),
        rt.trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }))
      );
      head.position.x = 1.06;
      car.add(hull, canopy, tail, head);
      root.add(car);
      animatedProps.push({
        kind: 'orbitCar',
        mesh: car,
        radius: orbitR + i * 1.15,
        height: 4.0 + i * 2.1,
        speed: i % 2 ? 0.26 : -0.22,
        angle: i * 1.65,
      });
    }
  }

  // Local Atmospheric Accent Lights (capped at <= 4 lights for fast mobile GPU shaders)
  const lightSamples = district.buildings.slice(0, 4);
  for (const b of lightSamples) {
    const pt = new THREE.PointLight(b.accent, theme === 'imperial-noble' ? 28 : 42, 22, 1.5);
    pt.position.set(b.pos.x, Math.min(8, b.size.h * 0.65 + 1.5), b.pos.z + (b.doorSide === 'front' ? 2.5 : -2.5));
    root.add(pt);
  }

  // 4. Spawn Real Characters on the District Streets (1 unit = 2m -> scale = 0.5)
  if (theme !== 'galactic-sector') {
    for (const token of charTokens) {
      spawnRealisticHumanoid(
        root,
        rt,
        clickableMeshes,
        characterRigs,
        projectedAnchors,
        contactShadowTex,
        token,
        0.5,
        isSoftwareGl
      );
    }
  }

  const { moveReticle, moveLine } = createMoveGuides(root, rt, 0.5);
  const camSpan = Math.max(W, D) * 0.84;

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
    sceneTheme: theme,
    boundsHalfW: W * 0.46,
    boundsHalfD: D * 0.46,
    defaultCamPos: [camSpan * 0.92, camSpan * 0.72, camSpan * 0.96],
    defaultCamTarget: [0, 2.2, 0],
    topDownCamPos: [0.01, Math.max(36, camSpan * 1.48), 0.01],
    streetCamPos: [7.5, 4.5, 11.5],
    streetCamTarget: [0, 1.8, 0],
    minDistance: 6.5,
    maxDistance: Math.max(54, camSpan * 2.2),
    dispose: () => rt.disposeAll(),
  };
}

/* ============================================================================
   B. INTERIOR 1:1M ROOM BUILDER (6 UNIQUE ARCHETYPES + SEED VARIATIONS)
============================================================================ */
function addHotspotOrb(
  parent: THREE.Object3D,
  rt: ResourceTracker,
  clickableMeshes: THREE.Object3D[],
  projectedAnchors: ProjectedAnchor[],
  hs: RoomHotspotDef
): void {
  const [x, y, z] = hs.pos;
  const orb = new THREE.Mesh(
    rt.trackGeo(new THREE.OctahedronGeometry(0.19, 0)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: hs.color,
        emissive: hs.color,
        emissiveIntensity: 1.8,
        roughness: 0.2,
      })
    )
  );
  orb.position.set(x, y, z);
  orb.userData = { kind: 'hotspot', hotspot: hs };
  parent.add(orb);
  clickableMeshes.push(orb);

  projectedAnchors.push({
    id: `hs-${hs.id}`,
    kind: 'hotspot',
    worldPos: new THREE.Vector3(x, y + 0.42, z),
    hotspot: hs,
    orb,
    baseY: y,
  });
}

export function buildInteriorRoom3D(
  spec: InteriorSceneSpec,
  charTokens: RealScaleCharacterToken[],
  maxAnisotropy: number,
  isSoftwareGl: boolean
): RealScaleSceneRig {
  const rt = createResourceTracker();
  const root = new THREE.Group();
  const clickableMeshes: THREE.Object3D[] = [];
  const buildingHighlightBoxes = new Map<string, THREE.LineSegments>();
  const projectedAnchors: ProjectedAnchor[] = [];
  const characterRigs: CharacterRig[] = [];
  const animatedProps: AnimatedProp[] = [];

  const W = spec.width;
  const D = spec.depth;
  const mx = (v: number) => (spec.mirrored ? -v : v);
  const isNoble = spec.theme === 'imperial-noble';
  const isAcademy = spec.theme === 'academy';

  // Floor PBR & contact shadow
  const floorTex = createThemeFloorTexture(spec.theme, maxAnisotropy);
  rt.disposers.push(() => floorTex.dispose());
  const contactShadowTex = rt.trackTex(createSoftContactShadowTexture());

  const floorRepeat = Math.max(3, Math.round(W / 4.2));
  const fMap = rt.cloneRepeat(floorTex.map, floorRepeat, Math.max(2, Math.round((floorRepeat * D) / W)));
  const fRough = rt.cloneRepeat(floorTex.rough, floorRepeat, Math.max(2, Math.round((floorRepeat * D) / W)));
  const floorMesh = new THREE.Mesh(
    rt.trackGeo(new THREE.PlaneGeometry(W, D)),
    rt.trackMat(
      new THREE.MeshStandardMaterial({
        map: fMap,
        roughnessMap: fRough,
        bumpMap: fRough,
        bumpScale: 0.045,
        metalness: isNoble ? 0.18 : 0.65,
        roughness: isNoble ? 0.34 : 0.38,
      })
    )
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // 1m x 1m Tactical Reference Grid
  const maxDim = Math.max(W, D);
  const grid = new THREE.GridHelper(
    maxDim,
    maxDim,
    isNoble ? 0xd4af37 : 0x2dd4bf,
    isNoble ? 0x6b5830 : 0x164e63
  );
  grid.position.y = 0.015;
  grid.scale.set(W / maxDim, 1, D / maxDim);
  const gMat = grid.material as THREE.Material;
  gMat.transparent = true;
  gMat.opacity = isNoble ? 0.2 : 0.28;
  rt.trackGeo(grid.geometry);
  if (Array.isArray(grid.material)) grid.material.forEach((m) => rt.trackMat(m));
  else rt.trackMat(grid.material);
  root.add(grid);

  // Architectural Cutaway Shell Walls (3.2m height -> true 1:1m human proportion!)
  const wallColor = isNoble ? 0xdfd6c7 : isAcademy ? 0xdbe5f0 : 0x131e2b;
  const capColor = isNoble ? 0xc9a342 : isAcademy ? 0x334155 : 0x091018;
  const wMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: wallColor,
      metalness: isNoble ? 0.14 : 0.72,
      roughness: isNoble ? 0.56 : 0.42,
    })
  );
  const capMat = rt.trackMat(
    new THREE.MeshStandardMaterial({
      color: capColor,
      metalness: 0.85,
      roughness: 0.3,
    })
  );
  const glassMat = rt.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: spec.accent,
      transmission: isSoftwareGl ? 0 : 0.65,
      transparent: true,
      opacity: isSoftwareGl ? 0.36 : 0.44,
      roughness: 0.1,
    })
  );

  const wallH = 3.2;
  const addWall = (w: number, d: number, x: number, z: number, ledHex: string | number = spec.accent) => {
    addBoxMesh(root, rt, clickableMeshes, w, wallH, d, wMat, x, wallH / 2, z, !isSoftwareGl);
    addBoxMesh(root, rt, clickableMeshes, w + 0.06, 0.12, d + 0.06, capMat, x, wallH + 0.06, z, false);
    addEmissiveBar(
      root,
      rt,
      w > d ? w * 0.65 : 0.06,
      0.07,
      d > w ? d * 0.65 : 0.06,
      x,
      wallH - 0.14,
      z,
      ledHex,
      isNoble ? 1.15 : 2.1
    );
  };
  addWall(W + 0.4, 0.36, 0, -D / 2);
  addWall(W + 0.4, 0.36, 0, D / 2);
  addWall(0.36, D, -W / 2, 0);
  addWall(0.36, D, W / 2, 0);

  // Room Banner Texture
  const signTex = rt.trackTex(
    createThemedSignTexture(spec.signTitle, spec.signSub, spec.accent, spec.theme, maxAnisotropy)
  );

  const addPtLight = (col: string | number, intensity: number, dist: number, x: number, y: number, z: number) => {
    const p = new THREE.PointLight(col, intensity, dist, 1.45);
    p.position.set(x, y, z);
    root.add(p);
  };

  // =========================================================================
  // ARCHETYPE 1: LAB & QUANG NÃO COMMAND CENTER (22m × 14m)
  // =========================================================================
  if (spec.archetype === 'lab-command') {
    // Central 4-desk Quang Não workstation cluster (0.78m desks, 0.46m chairs)
    addBoxMesh(root, rt, clickableMeshes, 0.3, 2.1, 6.2, capMat, mx(-0.8), 1.05, 0.2, !isSoftwareGl);
    addEmissiveBar(root, rt, 0.34, 0.08, 5.8, mx(-0.8), 2.12, 0.2, spec.accent, 2.4);
    for (const zOff of [-1.6, 1.6]) {
      for (const side of [-1, 1]) {
        const s = spec.mirrored ? -side : side;
        addBoxMesh(root, rt, clickableMeshes, 1.0, 0.78, 2.2, wMat, mx(-0.8) + s * 0.68, 0.39, zOff, !isSoftwareGl);
        addEmissiveBar(root, rt, 0.06, 0.5, 1.4, mx(-0.8) + s * 0.32, 1.08, zOff, spec.accent, 2.2);
        const cx = mx(-0.8) + s * 1.55;
        addBoxMesh(root, rt, clickableMeshes, 0.5, 0.08, 0.5, capMat, cx, 0.46, zOff, false);
        addBoxMesh(root, rt, clickableMeshes, 0.08, 0.46, 0.08, capMat, cx, 0.23, zOff, false);
        addBoxMesh(root, rt, clickableMeshes, 0.08, 0.52, 0.48, capMat, cx + s * 0.23, 0.74, zOff, false);
      }
    }

    // Glowing Bio-Stasis Pod (2.6m tall) + floor power cables
    const vat = new THREE.Mesh(
      rt.trackGeo(new THREE.CylinderGeometry(0.7, 0.7, 2.3, 24)),
      rt.trackMat(
        new THREE.MeshStandardMaterial({
          color: spec.secondaryAccent,
          emissive: spec.secondaryAccent,
          emissiveIntensity: 1.75,
          transparent: true,
          opacity: 0.78,
        })
      )
    );
    vat.position.set(mx(-1.8), 1.35, -5.6);
    root.add(vat);
    addBoxMesh(root, rt, clickableMeshes, 1.8, 0.22, 1.8, capMat, mx(-1.8), 0.11, -5.6, false);
    addBoxMesh(root, rt, clickableMeshes, 1.8, 0.22, 1.8, capMat, mx(-1.8), 2.6, -5.6, false);
    addEmissiveBar(root, rt, 3.0, 0.05, 0.07, mx(-0.1), 0.04, -5.4, 0xf43f5e, 2.4);

    // Glass Server / DNA Vault Room
    addWall(6.0, 0.3, mx(7.8), -2.6, '#22c55e');
    addWall(6.0, 0.3, mx(7.8), 3.2, '#22c55e');
    addBoxMesh(root, rt, clickableMeshes, 0.14, 2.8, 5.5, glassMat, mx(4.85), 1.4, 0.3, false);
    for (let i = 0; i < 4; i++) {
      addBoxMesh(root, rt, clickableMeshes, 0.95, 2.3, 0.95, capMat, mx(9.6), 1.15, -1.6 + i * 1.25, !isSoftwareGl);
      addEmissiveBar(
        root,
        rt,
        0.05,
        1.7,
        0.08,
        mx(9.1),
        1.2,
        -1.6 + i * 1.25,
        i % 2 ? '#22c55e' : spec.accent,
        2.3
      );
    }

    // Bay Decal & Twin Energy Conduits
    const bayTex = rt.trackTex(createBayDecalTexture(spec.bayCode, '#2dd4bf', maxAnisotropy));
    const decal = new THREE.Mesh(
      rt.trackGeo(new THREE.PlaneGeometry(3.2, 3.2)),
      rt.trackMat(new THREE.MeshBasicMaterial({ map: bayTex, transparent: true }))
    );
    decal.rotation.x = -Math.PI / 2;
    decal.position.set(mx(-6.5), 0.03, 5.1);
    root.add(decal);

    for (const zp of [5.2, 6.0]) {
      const pipe = new THREE.Mesh(
        rt.trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 4.6, 16)),
        rt.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x2dd4bf,
            emissive: 0x14b8a6,
            emissiveIntensity: 1.6,
            transparent: true,
            opacity: 0.85,
          })
        )
      );
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(mx(6.8), 0.55, zp);
      root.add(pipe);
    }

    // Glass Briefing Room on opposite flank
    addBoxMesh(root, rt, clickableMeshes, 0.14, 2.8, 4.5, glassMat, mx(-7.2), 1.4, 0.2, false);
    addBoxMesh(root, rt, clickableMeshes, 1.5, 0.78, 2.6, wMat, mx(-9.1), 0.39, 0.2, !isSoftwareGl);
    addEmissiveBar(root, rt, 1.1, 0.04, 2.1, mx(-9.1), 0.8, 0.2, spec.accent, 1.8);

    addPtLight(spec.accent, 34, 14, mx(-0.8), 2.9, 0.2);
    addPtLight(0x22c55e, 32, 13, mx(6.8), 3.0, 0.3);
    addPtLight(spec.secondaryAccent, 26, 11, mx(-1.8), 2.8, -5.0);
  }

  // =========================================================================
  // ARCHETYPE 2: COMBAT ARENA & VIP / OBSERVER DECK (22m × 18m)
  // =========================================================================
  else if (spec.archetype === 'arena-combat') {
    const pit = new THREE.Mesh(
      rt.trackGeo(new THREE.CylinderGeometry(5.6, 5.8, 0.25, 6)),
      rt.trackMat(new THREE.MeshStandardMaterial({ color: 0x0f1624, metalness: 0.8, roughness: 0.35 }))
    );
    pit.position.set(mx(-1.5), 0.12, 0.5);
    root.add(pit);

    const ring = new THREE.Mesh(
      rt.trackGeo(new THREE.RingGeometry(5.28, 5.65, 6)),
      rt.trackMat(new THREE.MeshBasicMaterial({ color: spec.accent, side: THREE.DoubleSide }))
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(mx(-1.5), 0.27, 0.5);
    root.add(ring);

    // Spinning Wireframe Dual-Mecha Hologram in Pit Center
    const mechHolo = new THREE.Mesh(
      rt.trackGeo(new THREE.OctahedronGeometry(1.45, 1)),
      rt.trackMat(
        new THREE.MeshStandardMaterial({
          color: spec.secondaryAccent,
          emissive: spec.secondaryAccent,
          emissiveIntensity: 1.6,
          wireframe: true,
        })
      )
    );
    mechHolo.position.set(mx(-1.5), 2.3, 0.5);
    root.add(mechHolo);
    animatedProps.push({ kind: 'spin', mesh: mechHolo, speed: 0.85, angle: 0 });

    // Elevated +1.6m VIP / Observation Gallery behind Blast Glass
    addBoxMesh(root, rt, clickableMeshes, 5.2, 1.6, 12.0, wMat, mx(8.0), 0.8, 0, !isSoftwareGl);
    addBoxMesh(root, rt, clickableMeshes, 0.14, 1.8, 11.6, glassMat, mx(5.42), 2.5, 0, false);
    addEmissiveBar(root, rt, 0.1, 0.08, 11.8, mx(5.4), 1.62, 0, '#f5c542', 2.4);

    const sofaMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: isAcademy ? 0x1e3a5f : 0x4c1d3d,
        roughness: 0.72,
      })
    );
    for (const zp of [-3.2, 0, 3.2]) {
      addBoxMesh(root, rt, clickableMeshes, 1.1, 0.55, 2.2, sofaMat, mx(8.8), 1.88, zp, false);
      addBoxMesh(root, rt, clickableMeshes, 0.8, 0.5, 1.2, capMat, mx(7.1), 1.85, zp, false);
      addEmissiveBar(root, rt, 0.6, 0.04, 1.0, mx(7.1), 2.12, zp, '#f5c542', 1.6);
    }

    // Wall Telemetry / Score Display
    const banner = new THREE.Mesh(
      rt.trackGeo(new THREE.PlaneGeometry(7.2, 2.4)),
      rt.trackMat(new THREE.MeshBasicMaterial({ map: signTex, transparent: true }))
    );
    banner.position.set(mx(-1.5), 2.0, -8.7);
    root.add(banner);

    addPtLight(spec.accent, 52, 18, mx(-1.5), 4.6, 0.5);
    addPtLight('#f5c542', 32, 13, mx(8.0), 3.4, 0.0);
    addPtLight(spec.secondaryAccent, 32, 14, mx(-1.5), 2.6, -6.4);
  }

  // =========================================================================
  // ARCHETYPE 3: MECHA HANGAR & WORKSHOP (18m × 14m)
  // =========================================================================
  else if (spec.archetype === 'mecha-hangar') {
    const yellowMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.58, roughness: 0.38 })
    );
    const armorMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: isNoble ? 0xf8f3e6 : 0xe2e8f0,
        metalness: 0.38,
        roughness: 0.32,
      })
    );

    // Hydraulic Lift Platform (5.2m × 4.4m)
    addBoxMesh(root, rt, clickableMeshes, 5.2, 0.4, 4.4, capMat, mx(1.5), 0.2, -1.2, !isSoftwareGl);
    addEmissiveBar(root, rt, 5.3, 0.06, 0.08, mx(1.5), 0.42, 1.02, '#f59e0b', 2.4);
    addEmissiveBar(root, rt, 5.3, 0.06, 0.08, mx(1.5), 0.42, -3.42, '#f59e0b', 2.4);

    // Towering 4.2m Composite Mecha Upper Torso under Maintenance!
    addBoxMesh(root, rt, clickableMeshes, 2.6, 2.2, 1.8, armorMat, mx(1.5), 2.3, -1.2, !isSoftwareGl);
    addBoxMesh(root, rt, clickableMeshes, 1.2, 1.1, 1.2, capMat, mx(1.5), 0.95, -1.2, !isSoftwareGl);
    addEmissiveBar(root, rt, 0.78, 0.78, 0.16, mx(1.5), 2.4, -0.24, spec.accent, 2.8);
    addBoxMesh(root, rt, clickableMeshes, 1.15, 1.35, 1.45, armorMat, mx(-0.5), 2.8, -1.2, !isSoftwareGl);
    addBoxMesh(root, rt, clickableMeshes, 1.15, 1.35, 1.45, armorMat, mx(3.5), 2.8, -1.2, !isSoftwareGl);
    addBoxMesh(root, rt, clickableMeshes, 0.78, 0.68, 0.85, armorMat, mx(1.5), 3.72, -1.2, !isSoftwareGl);
    addEmissiveBar(root, rt, 0.56, 0.18, 0.14, mx(1.5), 3.74, -0.74, spec.secondaryAccent, 2.6);

    // Industrial Overhead Yellow Gantry Crane Beam
    addBoxMesh(root, rt, clickableMeshes, 16.0, 0.36, 0.42, yellowMat, 0, 3.1, -1.2, false);

    // Engineering Workbenches & Diagnostic Screens (0.85m high)
    addBoxMesh(root, rt, clickableMeshes, 1.2, 0.85, 5.2, wMat, mx(-7.2), 0.42, 0, !isSoftwareGl);
    addEmissiveBar(root, rt, 0.08, 0.65, 2.4, mx(-7.7), 1.25, -0.8, spec.accent, 2.2);
    addEmissiveBar(root, rt, 0.08, 0.65, 1.6, mx(-7.7), 1.25, 1.6, '#f59e0b', 2.0);
    addBoxMesh(root, rt, clickableMeshes, 1.2, 0.9, 1.2, yellowMat, mx(6.8), 0.45, 4.5, !isSoftwareGl);
    addBoxMesh(root, rt, clickableMeshes, 1.0, 0.7, 1.0, capMat, mx(5.4), 0.35, 4.8, !isSoftwareGl);

    addPtLight(spec.accent, 44, 15, mx(1.5), 3.4, 0.8);
    addPtLight('#f59e0b', 34, 13, mx(-5.5), 2.6, 0.0);
    addPtLight('#38bdf8', 28, 12, mx(6.0), 2.8, -3.5);
  }

  // =========================================================================
  // ARCHETYPE 4: DINING, CAFETERIA & COMMERCIAL AVENUE (13m × 10m)
  // =========================================================================
  else if (spec.archetype === 'dining-commercial') {
    const woodMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: isAcademy ? 0x5c4738 : 0x3b2316, roughness: 0.74 })
    );
    const boothMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: isAcademy ? 0x1e3a5f : 0x6b1d28, roughness: 0.8 })
    );

    // Open Kitchen / Bar Service Counter (1.05m high) + Overhead Banner
    addBoxMesh(root, rt, clickableMeshes, 8.5, 1.05, 1.1, woodMat, 0, 0.52, -3.2, !isSoftwareGl);
    addEmissiveBar(root, rt, 8.5, 0.06, 0.06, 0, 1.06, -2.62, spec.accent, 2.2);
    const banner = new THREE.Mesh(
      rt.trackGeo(new THREE.PlaneGeometry(4.4, 1.55)),
      rt.trackMat(new THREE.MeshBasicMaterial({ map: signTex, transparent: true }))
    );
    banner.position.set(0, 2.15, -4.75);
    root.add(banner);

    // 4 Cozy Booths (0.76m tables + glowing hotpot / centerpiece + 0.46m benches)
    const potMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: spec.accent,
        emissive: spec.accent,
        emissiveIntensity: 2.0,
      })
    );
    const potGeo = rt.trackGeo(new THREE.CylinderGeometry(0.28, 0.24, 0.14, 16));
    for (const [bx, bz] of [
      [-3.2, 1.2],
      [2.4, 1.2],
      [-3.2, 3.6],
      [2.4, 3.6],
    ]) {
      addBoxMesh(root, rt, clickableMeshes, 1.8, 0.76, 1.1, woodMat, mx(bx), 0.38, bz, !isSoftwareGl);
      const pot = new THREE.Mesh(potGeo, potMat);
      pot.position.set(mx(bx), 0.82, bz);
      root.add(pot);
      addBoxMesh(root, rt, clickableMeshes, 1.6, 0.46, 0.45, boothMat, mx(bx), 0.23, bz - 0.85, false);
      addBoxMesh(root, rt, clickableMeshes, 1.6, 0.46, 0.45, boothMat, mx(bx), 0.23, bz + 0.85, false);
    }

    // Nutrient-Tube & Beverage Vending Machine
    addBoxMesh(root, rt, clickableMeshes, 1.1, 2.2, 0.9, capMat, mx(5.6), 1.1, -2.5, !isSoftwareGl);
    addEmissiveBar(root, rt, 0.08, 1.4, 0.72, mx(5.02), 1.2, -2.5, '#00f0ff', 2.3);

    addPtLight(spec.accent, 40, 13, 0, 2.8, -2.0);
    addPtLight('#f97316', 28, 10, mx(-3.0), 2.3, 2.2);
    addPtLight('#00f0ff', 22, 9, mx(4.8), 2.1, -2.2);
  }

  // =========================================================================
  // ARCHETYPE 5: PRIVATE QUARTERS, DORM & NOBLE SUITE (12m × 10m)
  // =========================================================================
  else if (spec.archetype === 'private-quarters') {
    const bedMat = rt.trackMat(
      new THREE.MeshStandardMaterial({ color: isNoble ? 0xe7dfd1 : 0x1e293b, roughness: 0.85 })
    );
    const sheetMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: isNoble ? 0x7c2d12 : isAcademy ? 0x1d4ed8 : 0x312e81,
        roughness: 0.8,
      })
    );
    const pilMat = rt.trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.9 }));

    // Scale-Accurate 2.2m × 2.0m Platform Bed with Under-Bed Ambient LED
    addBoxMesh(root, rt, clickableMeshes, 2.4, 0.35, 2.2, capMat, mx(-3.2), 0.18, -2.5, !isSoftwareGl);
    addEmissiveBar(root, rt, 2.46, 0.05, 2.26, mx(-3.2), 0.06, -2.5, spec.accent, 1.9);
    addBoxMesh(root, rt, clickableMeshes, 2.2, 0.25, 2.0, bedMat, mx(-3.2), 0.45, -2.5, !isSoftwareGl);
    addBoxMesh(root, rt, clickableMeshes, 2.22, 0.18, 1.35, sheetMat, mx(-3.2), 0.52, -2.18, false);
    addBoxMesh(root, rt, clickableMeshes, 0.75, 0.14, 0.42, pilMat, mx(-3.7), 0.62, -3.2, false);
    addBoxMesh(root, rt, clickableMeshes, 0.75, 0.14, 0.42, pilMat, mx(-2.7), 0.62, -3.2, false);

    // Personal Quang Não Desk (0.78m) + Swivel Chair
    addBoxMesh(root, rt, clickableMeshes, 2.4, 0.78, 0.9, wMat, mx(3.2), 0.39, -3.8, !isSoftwareGl);
    addEmissiveBar(root, rt, 1.5, 0.68, 0.05, mx(3.2), 1.25, -4.1, spec.secondaryAccent, 2.1);
    addBoxMesh(root, rt, clickableMeshes, 0.55, 0.46, 0.55, capMat, mx(3.2), 0.23, -2.9, false);

    // 4°C Medical Suppressant Mini-Fridge + Lounge Sofa + Panoramic Glass Balcony
    addBoxMesh(root, rt, clickableMeshes, 0.8, 1.2, 0.8, capMat, mx(-5.2), 0.6, 2.2, !isSoftwareGl);
    addEmissiveBar(root, rt, 0.06, 0.85, 0.6, mx(-4.78), 0.65, 2.2, '#00f0ff', 2.2);
    addBoxMesh(root, rt, clickableMeshes, 2.6, 0.6, 1.0, sheetMat, mx(2.6), 0.3, 2.6, !isSoftwareGl);
    addBoxMesh(root, rt, clickableMeshes, 8.0, 1.1, 0.12, glassMat, 0, 0.55, 4.75, false);

    addPtLight(spec.accent, 32, 12, mx(-3.2), 2.6, -2.2);
    addPtLight(spec.secondaryAccent, 26, 10, mx(3.2), 2.4, -3.2);
    addPtLight('#f59e0b', 20, 9, mx(2.6), 2.2, 2.6);
  }

  // =========================================================================
  // ARCHETYPE 6: GRAND HALL, IMPERIAL PALACE & AUDITORIUM (20m × 15m)
  // =========================================================================
  else {
    const pillarMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: isNoble ? 0xf3ece0 : isAcademy ? 0xe2e8f0 : 0x1e293b,
        roughness: 0.42,
        metalness: isNoble ? 0.14 : 0.65,
      })
    );
    const carpetMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: isNoble ? 0x7f1d1d : isAcademy ? 0x1e3a8a : 0x1e293b,
        roughness: 0.86,
      })
    );

    // Central Ceremonial / Lecture Aisle Runner
    addBoxMesh(root, rt, clickableMeshes, 3.6, 0.04, 11.4, carpetMat, 0, 0.02, 0.6, false);

    // Flanking Colonnade Pillars (8 tall columns)
    const colGeo = rt.trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 3.1, 14));
    for (const px of [-6.8, 6.8]) {
      for (const pz of [-4.2, -1.4, 1.4, 4.2]) {
        const col = new THREE.Mesh(colGeo, pillarMat);
        col.position.set(px, 1.55, pz);
        col.castShadow = !isSoftwareGl;
        root.add(col);
        addEmissiveBar(root, rt, 0.82, 0.07, 0.82, px, 3.08, pz, spec.accent, isNoble ? 1.1 : 1.9);
      }
    }

    // Raised Ceremonial / Lecture Stage + Giant Holographic Projection Screen
    addBoxMesh(root, rt, clickableMeshes, 9.6, 0.46, 3.2, capMat, 0, 0.23, -5.2, !isSoftwareGl);
    addEmissiveBar(root, rt, 9.6, 0.06, 0.08, 0, 0.48, -3.58, spec.accent, 2.0);
    addBoxMesh(root, rt, clickableMeshes, 1.1, 1.12, 0.65, wMat, 0, 1.02, -4.4, false);

    const screenMesh = new THREE.Mesh(
      rt.trackGeo(new THREE.PlaneGeometry(7.8, 2.55)),
      rt.trackMat(new THREE.MeshBasicMaterial({ map: signTex, transparent: true }))
    );
    screenMesh.position.set(0, 2.0, -7.1);
    root.add(screenMesh);

    // Tiered Seating Benches on Left & Right Wings (0.46m seat height)
    const seatMat = rt.trackMat(
      new THREE.MeshStandardMaterial({
        color: isNoble ? 0x5c1a24 : 0x1e293b,
        roughness: 0.72,
      })
    );
    for (const side of [-1, 1]) {
      for (const rz of [-1.2, 1.0, 3.2]) {
        addBoxMesh(root, rt, clickableMeshes, 3.6, 0.46, 0.62, seatMat, side * 4.2, 0.23, rz, false);
        addBoxMesh(root, rt, clickableMeshes, 3.6, 0.72, 0.45, wMat, side * 4.2, 0.36, rz - 0.62, false);
      }
    }

    addPtLight(spec.accent, 42, 16, 0, 3.2, -4.6);
    addPtLight(isNoble ? '#fef08a' : spec.secondaryAccent, 34, 15, 0, 3.4, 2.2);
  }

  // Spawn Room Hotspots
  for (const hs of spec.hotspots) {
    addHotspotOrb(root, rt, clickableMeshes, projectedAnchors, hs);
  }

  // Spawn Real Characters at 1:1m scale (1.84m human = 1.84 units tall!)
  for (const token of charTokens) {
    spawnRealisticHumanoid(
      root,
      rt,
      clickableMeshes,
      characterRigs,
      projectedAnchors,
      contactShadowTex,
      token,
      1.0,
      isSoftwareGl
    );
  }

  const { moveReticle, moveLine } = createMoveGuides(root, rt, 1.0);
  const isWide = spec.archetype === 'lab-command' || spec.archetype === 'arena-combat' || spec.archetype === 'grand-hall';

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
    sceneTheme: spec.theme,
    boundsHalfW: W * 0.5 - 0.75,
    boundsHalfD: D * 0.5 - 0.75,
    defaultCamPos: isWide ? [13.5, 13.8, 14.5] : [11.5, 10.8, 12.2],
    defaultCamTarget: [0, 0.8, 0],
    topDownCamPos: [0.01, isWide ? 24.5 : 19.5, 0.01],
    streetCamPos: [4.8, 3.0, 5.8],
    streetCamTarget: [0, 1.25, 0],
    minDistance: 3.6,
    maxDistance: 38,
    dispose: () => rt.disposeAll(),
  };
}
