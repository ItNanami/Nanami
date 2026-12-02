import * as THREE from 'three';
import {
  MAP3D_TERRAIN_DEPTH,
  MAP3D_TERRAIN_WIDTH,
  sampleTerrainElevation,
  type Map3DAtmosphereConfig,
  type Map3DBiomeId,
  type Map3DNode,
  type Map3DRoute,
} from '../utils/map3dLogic';
import {
  createBiomeTerrainTextures,
  createBuildingFacadeTexture,
  type BiomeTerrainTextureSet,
  type BuildingFacadeTextureSet,
} from './proceduralTextures';
import { buildLandmarkStructure3D, type SharedLandmarkPalette } from './buildLandmark3D';

export interface Map3DLabelAnchor {
  locationId: string;
  worldPosition: THREE.Vector3;
}

export interface Map3DRig {
  root: THREE.Group;
  pickTargets: THREE.Object3D[];
  labelAnchors: Map3DLabelAnchor[];
  highlightLandmark: (locationId: string | null) => void;
  setRoutesVisible: (visible: boolean) => void;
  updateAtmosphere: (atmo: Map3DAtmosphereConfig) => void;
  updateIdle: (elapsed: number) => void;
  dispose: () => void;
}

interface BuildMap3DOptions {
  biome: Map3DBiomeId;
  nodes: Map3DNode[];
  routes: Map3DRoute[];
  atmosphere: Map3DAtmosphereConfig;
  contactShadowTex: THREE.CanvasTexture;
  maxAnisotropy: number;
  isSoftwareGl: boolean;
}

interface LandmarkRef {
  locationId: string;
  selectionRing: THREE.Mesh;
  selectionMat: THREE.MeshBasicMaterial;
  baseColor: THREE.Color;
  hoverRing?: THREE.Object3D;
  charPinsGroup?: THREE.Group;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Builds the expansive wide-scale (38x26 + open horizon shelf) multi-layer 3D architectural
 * and topographical Map with 22 unique composite landmarks and biome-rich environmental details.
 */
export function buildMap3DRig(options: BuildMap3DOptions): Map3DRig {
  const {
    biome,
    nodes,
    routes,
    atmosphere,
    contactShadowTex,
    maxAnisotropy,
    isSoftwareGl,
  } = options;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const pickTargets: THREE.Object3D[] = [];
  const labelAnchors: Map3DLabelAnchor[] = [];
  const landmarkRefs: LandmarkRef[] = [];
  const emissiveWindowMats: THREE.MeshStandardMaterial[] = [];
  const animatedShuttlePulses: {
    mesh: THREE.Mesh;
    curve: THREE.QuadraticBezierCurve3;
    speed: number;
    offset: number;
  }[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const root = new THREE.Group();
  root.name = `Map3D_${biome}`;

  // --- Shared Procedural Textures ---
  const terrainTex: BiomeTerrainTextureSet = createBiomeTerrainTextures(biome, maxAnisotropy);
  const facadeTex: BuildingFacadeTextureSet = createBuildingFacadeTexture('#38bdf8', maxAnisotropy);
  const facadeWarmTex: BuildingFacadeTextureSet = createBuildingFacadeTexture('#f5c542', maxAnisotropy);
  const facadeNeonTex: BuildingFacadeTextureSet = createBuildingFacadeTexture('#fb7185', maxAnisotropy);
  const facadePurpleTex: BuildingFacadeTextureSet = createBuildingFacadeTexture('#a855f7', maxAnisotropy);

  // --- Shared PBR Architectural Materials (roughness variance >= 0.25 between masonry, glass, metal) ---
  const stoneLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d8e1ee',
      roughness: 0.72,
      metalness: 0.12,
    })
  );
  const stoneWarmMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d6c3a5',
      roughness: 0.78,
      metalness: 0.08,
    })
  );
  const stoneSlateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.78,
      metalness: 0.18,
    })
  );
  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.36,
      metalness: 0.82,
    })
  );
  const brassGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d4af37',
      roughness: 0.24,
      metalness: 0.9,
    })
  );
  const copperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#b87333',
      roughness: 0.34,
      metalness: 0.82,
    })
  );
  const glassDomeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#7dd3fc',
      roughness: 0.1,
      metalness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.82,
      thickness: isSoftwareGl ? 0 : 0.35,
      ior: 1.48,
      transparent: true,
      opacity: isSoftwareGl ? 0.54 : 0.9,
    })
  );
  const foliageMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: biome === 'jungle-m09' ? '#16a34a' : '#10b981',
      roughness: 0.84,
      metalness: 0.04,
    })
  );
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#5c4033',
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const zergShellMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3b0764',
      roughness: 0.32,
      metalness: 0.45,
      emissive: '#7e22ce',
      emissiveIntensity: 0.38,
    })
  );

  const makeWindowMat = (texSet: BuildingFacadeTextureSet, baseTint: string) => {
    const m = trackMat(
      new THREE.MeshStandardMaterial({
        color: baseTint,
        map: texSet.map,
        emissive: '#ffffff',
        emissiveMap: texSet.emissiveMap,
        emissiveIntensity: atmosphere.windowEmissiveScale,
        roughness: 0.32,
        metalness: 0.62,
      })
    );
    emissiveWindowMats.push(m);
    return m;
  };

  const cyanTowerMat = makeWindowMat(facadeTex, '#94a3b8');
  const goldTowerMat = makeWindowMat(facadeWarmTex, '#cbd5e1');
  const neonTowerMat = makeWindowMat(facadeNeonTex, '#64748b');
  const purpleTowerMat = makeWindowMat(facadePurpleTex, '#94a3b8');

  const makeBoxMats = (wallMat: THREE.Material, roofMat: THREE.Material): THREE.Material[] => [
    wallMat,
    wallMat,
    roofMat,
    darkSteelMat,
    wallMat,
    wallMat,
  ];
  const cyanBoxMats = makeBoxMats(cyanTowerMat, darkSteelMat);
  const goldBoxMats = makeBoxMats(goldTowerMat, stoneLightMat);
  const neonBoxMats = makeBoxMats(neonTowerMat, stoneSlateMat);
  const purpleBoxMats = makeBoxMats(purpleTowerMat, darkSteelMat);

  // =========================================================================
  // 1. EXPANSIVE 38x26 SCULPTED TERRAIN + CONTINUOUS HORIZON SHELF
  // =========================================================================
  const segX = isSoftwareGl ? 60 : 96;
  const segZ = isSoftwareGl ? 42 : 66;
  const terrainGeo = trackGeo(
    new THREE.PlaneGeometry(MAP3D_TERRAIN_WIDTH, MAP3D_TERRAIN_DEPTH, segX, segZ)
  );
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    posAttr.setY(i, sampleTerrainElevation(vx, vz, biome));
  }
  terrainGeo.computeVertexNormals();

  const terrainMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: terrainTex.map,
      bumpMap: terrainTex.bumpMap,
      bumpScale: 0.1,
      roughnessMap: terrainTex.roughnessMap,
      roughness: 0.82,
      metalness: biome === 'galactic-sector' ? 0.42 : 0.16,
    })
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);

  // Seamless outer horizon ground plane blending smoothly into night/sunset/day horizon fog
  const outerHorizonColors: Record<Map3DBiomeId, string> = {
    'galactic-sector': '#040812',
    'imperial-city': '#060c18',
    'academy-campus': '#07111a',
    'noble-estate': '#080e1a',
    undercity: '#07060e',
    'jungle-m09': '#06120d',
    'ocean-azurea': '#052038',
    'asteroid-k47': '#0a0912',
    'outer-rim': '#120c09',
    'red-zone': '#12060b',
  };
  const outerPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(150, 150)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: outerHorizonColors[biome],
        roughness: 1.0,
        metalness: 0.0,
      })
    )
  );
  outerPlane.rotation.x = -Math.PI / 2;
  outerPlane.position.y = -0.78;
  root.add(outerPlane);

  // Solid architectural skirt perimeter + glowing tactical boundary frame flush around 38x26 zone
  const slabMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#0b1220',
      roughness: 0.55,
      metalness: 0.62,
    })
  );
  const skirtH = 0.84;
  const skirtThick = 0.34;
  const skirtY = -0.44;
  const skirtN = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(MAP3D_TERRAIN_WIDTH + 0.68, skirtH, skirtThick)),
    slabMat
  );
  skirtN.position.set(0, skirtY, -(MAP3D_TERRAIN_DEPTH * 0.5 + skirtThick * 0.5));
  const skirtS = skirtN.clone();
  skirtS.position.z = MAP3D_TERRAIN_DEPTH * 0.5 + skirtThick * 0.5;
  const skirtW = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(skirtThick, skirtH, MAP3D_TERRAIN_DEPTH + 0.68)),
    slabMat
  );
  skirtW.position.set(-(MAP3D_TERRAIN_WIDTH * 0.5 + skirtThick * 0.5), skirtY, 0);
  const skirtE = skirtW.clone();
  skirtE.position.x = MAP3D_TERRAIN_WIDTH * 0.5 + skirtThick * 0.5;
  root.add(skirtN, skirtS, skirtW, skirtE);

  const trimColor =
    biome === 'red-zone'
      ? '#be123c'
      : biome === 'noble-estate' || biome === 'imperial-city'
      ? '#b8943e'
      : biome === 'jungle-m09'
      ? '#15803d'
      : '#2e6f95';
  const rimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: trimColor,
      roughness: 0.28,
      metalness: 0.88,
    })
  );
  const rimH = 0.14;
  const rimThickness = 0.28;
  const rimN = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(MAP3D_TERRAIN_WIDTH + 0.84, rimH, rimThickness)),
    rimMat
  );
  rimN.position.set(0, -0.02, -(MAP3D_TERRAIN_DEPTH * 0.5 + 0.28));
  const rimS = rimN.clone();
  rimS.position.z = MAP3D_TERRAIN_DEPTH * 0.5 + 0.28;
  const rimW = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(rimThickness, rimH, MAP3D_TERRAIN_DEPTH + 0.84)),
    rimMat
  );
  rimW.position.set(-(MAP3D_TERRAIN_WIDTH * 0.5 + 0.28), -0.02, 0);
  const rimE = rimW.clone();
  rimE.position.x = MAP3D_TERRAIN_WIDTH * 0.5 + 0.28;
  root.add(rimN, rimS, rimW, rimE);

  // Special Biome Fluid / Atmospheric Planes
  if (biome === 'ocean-azurea') {
    const waterMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#0369a1',
        emissive: '#075985',
        emissiveIntensity: 0.18,
        roughness: 0.16,
        metalness: 0.18,
        transparent: true,
        opacity: 0.88,
      })
    );
    const waterPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(MAP3D_TERRAIN_WIDTH - 0.1, MAP3D_TERRAIN_DEPTH - 0.1)),
      waterMat
    );
    waterPlane.rotation.x = -Math.PI / 2;
    waterPlane.position.y = 0.04;
    root.add(waterPlane);
  } else if (biome === 'red-zone') {
    const lavaMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#be123c',
        emissive: '#f43f5e',
        emissiveIntensity: 1.3,
        roughness: 0.32,
      })
    );
    const lavaPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(MAP3D_TERRAIN_WIDTH - 0.2, MAP3D_TERRAIN_DEPTH - 0.2)),
      lavaMat
    );
    lavaPlane.rotation.x = -Math.PI / 2;
    lavaPlane.position.y = -0.34;
    root.add(lavaPlane);
  }

  // =========================================================================
  // 2. RICH BIOME-SPECIFIC INSTANCED ENVIRONMENT ACROSS WIDE 38x26 MAP
  // =========================================================================
  const envRand = seededRandom(biome.length * 913 + nodes.length * 41);
  const isClearOfLandmarks = (px: number, pz: number, minGap = 2.0) =>
    nodes.every((n) => Math.hypot(px - n.x, pz - n.z) > n.footprintRadius + minGap);
  const tempColor = new THREE.Color();

  // Urban architectural city fabric (clean matte slate with subtle per-block color variation)
  if (
    biome === 'imperial-city' ||
    biome === 'undercity' ||
    biome === 'noble-estate' ||
    biome === 'academy-campus'
  ) {
    const count = biome === 'imperial-city' ? 185 : biome === 'undercity' ? 145 : 92;
    const microGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
    const microMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.72,
        metalness: 0.26,
      })
    );
    const filler = new THREE.InstancedMesh(microGeo, microMat, count);
    const dummy = new THREE.Object3D();
    const baseHex =
      biome === 'undercity' ? '#1c182e' : biome === 'noble-estate' ? '#243248' : '#1b2940';
    let placed = 0;

    for (let attempt = 0; attempt < 640 && placed < count; attempt++) {
      const px = (envRand() - 0.5) * (MAP3D_TERRAIN_WIDTH - 2.6);
      const pz = (envRand() - 0.5) * (MAP3D_TERRAIN_DEPTH - 2.4);
      if (!isClearOfLandmarks(px, pz, 1.35)) continue;
      const py = sampleTerrainElevation(px, pz, biome);
      const w = 0.34 + envRand() * 0.58;
      const d = 0.34 + envRand() * 0.58;
      const h =
        biome === 'imperial-city'
          ? 0.26 + envRand() * 0.92
          : biome === 'undercity'
          ? 0.24 + envRand() * 0.76
          : 0.2 + envRand() * 0.44;
      dummy.position.set(px, py + h * 0.5 - 0.06, pz);
      dummy.scale.set(w, h, d);
      dummy.rotation.y = Math.floor(envRand() * 4) * (Math.PI / 2);
      dummy.updateMatrix();
      filler.setMatrixAt(placed, dummy.matrix);

      tempColor.set(baseHex).offsetHSL(0, 0, (envRand() - 0.5) * 0.08);
      filler.setColorAt(placed, tempColor);
      placed++;
    }
    filler.count = placed;
    filler.instanceMatrix.needsUpdate = true;
    if (filler.instanceColor) filler.instanceColor.needsUpdate = true;
    filler.computeBoundingSphere();
    root.add(filler);
  }

  // Stylized groves & rainforest canopies with subtle tint variation across green biomes
  if (
    biome === 'jungle-m09' ||
    biome === 'academy-campus' ||
    biome === 'noble-estate' ||
    biome === 'ocean-azurea' ||
    biome === 'imperial-city'
  ) {
    const treeCount =
      biome === 'jungle-m09'
        ? 220
        : biome === 'academy-campus'
        ? 110
        : biome === 'noble-estate'
        ? 95
        : biome === 'ocean-azurea'
        ? 64
        : 46;
    const canopyGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.7, 7));
    const canopyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.88,
        metalness: 0.02,
      })
    );
    const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.065, 0.26, 6));
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const dummy = new THREE.Object3D();
    let placed = 0;

    for (let attempt = 0; attempt < 720 && placed < treeCount; attempt++) {
      const px = (envRand() - 0.5) * (MAP3D_TERRAIN_WIDTH - 2.6);
      const pz = (envRand() - 0.5) * (MAP3D_TERRAIN_DEPTH - 2.4);
      if (!isClearOfLandmarks(px, pz, 1.3)) continue;
      const py = sampleTerrainElevation(px, pz, biome);
      if (biome === 'ocean-azurea' && py < 0.14) continue;
      const sc = 0.65 + envRand() * 0.62;
      dummy.position.set(px, py + 0.12 * sc, pz);
      dummy.scale.setScalar(sc);
      dummy.rotation.y = envRand() * Math.PI * 2;
      dummy.updateMatrix();
      trunkInst.setMatrixAt(placed, dummy.matrix);

      dummy.position.set(px, py + 0.46 * sc, pz);
      dummy.updateMatrix();
      canopyInst.setMatrixAt(placed, dummy.matrix);

      const leafBase =
        biome === 'jungle-m09' ? '#166534' : biome === 'ocean-azurea' ? '#15803d' : '#115e4b';
      tempColor.set(leafBase).offsetHSL((envRand() - 0.5) * 0.035, 0, (envRand() - 0.5) * 0.06);
      canopyInst.setColorAt(placed, tempColor);
      placed++;
    }
    trunkInst.count = placed;
    canopyInst.count = placed;
    trunkInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    canopyInst.computeBoundingSphere();
    root.add(trunkInst, canopyInst);
  }

  // Craggy basalt rocks, volcanic formations, and outer-rim mesas with color variation
  if (biome === 'red-zone' || biome === 'outer-rim' || biome === 'asteroid-k47') {
    const rockCount = 135;
    const rockGeo = trackGeo(new THREE.DodecahedronGeometry(0.38, 0));
    const rockMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.88,
        metalness: 0.14,
      })
    );
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    const dummy = new THREE.Object3D();
    const rockHex =
      biome === 'red-zone' ? '#4a192c' : biome === 'outer-rim' ? '#704a30' : '#3a344e';
    let placed = 0;

    for (let attempt = 0; attempt < 520 && placed < rockCount; attempt++) {
      const px = (envRand() - 0.5) * (MAP3D_TERRAIN_WIDTH - 2.4);
      const pz = (envRand() - 0.5) * (MAP3D_TERRAIN_DEPTH - 2.2);
      if (!isClearOfLandmarks(px, pz, 1.35)) continue;
      const py = sampleTerrainElevation(px, pz, biome);
      dummy.position.set(px, py + 0.12, pz);
      dummy.scale.set(0.65 + envRand() * 1.25, 0.55 + envRand() * 1.5, 0.65 + envRand() * 1.25);
      dummy.rotation.set(envRand() * 1.2, envRand() * 3.1, envRand() * 1.2);
      dummy.updateMatrix();
      rocks.setMatrixAt(placed, dummy.matrix);

      tempColor.set(rockHex).offsetHSL(0, 0, (envRand() - 0.5) * 0.08);
      rocks.setColorAt(placed, tempColor);
      placed++;
    }
    rocks.count = placed;
    rocks.instanceMatrix.needsUpdate = true;
    if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
    rocks.computeBoundingSphere();
    root.add(rocks);
  }

  // Galactic tactical orbital starfield & Red Zone / Asteroid atmospheric embers
  if (biome === 'red-zone' || biome === 'galactic-sector' || biome === 'asteroid-k47') {
    const dustCount = biome === 'galactic-sector' ? 96 : 64;
    const dustGeo = trackGeo(new THREE.OctahedronGeometry(0.065, 0));
    const dustMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: biome === 'red-zone' ? '#fb7185' : biome === 'asteroid-k47' ? '#c084fc' : '#7dd3fc',
        transparent: true,
        opacity: 0.68,
      })
    );
    const dustInst = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dustCount; i++) {
      const px = (envRand() - 0.5) * (MAP3D_TERRAIN_WIDTH + 6);
      const pz = (envRand() - 0.5) * (MAP3D_TERRAIN_DEPTH + 6);
      const py = 0.8 + envRand() * 4.2;
      dummy.position.set(px, py, pz);
      dummy.scale.setScalar(0.55 + envRand() * 1.0);
      dummy.updateMatrix();
      dustInst.setMatrixAt(i, dummy.matrix);
    }
    dustInst.instanceMatrix.needsUpdate = true;
    dustInst.computeBoundingSphere();
    root.add(dustInst);
  }

  // =========================================================================
  // 3. 22 UNIQUE COMPOSITE 5–12 PART ARCHITECTURAL LANDMARKS
  // =========================================================================
  const domePoints = [
    new THREE.Vector2(0.01, 0.65),
    new THREE.Vector2(0.26, 0.58),
    new THREE.Vector2(0.46, 0.36),
    new THREE.Vector2(0.54, 0.08),
    new THREE.Vector2(0.56, 0),
  ];
  const domeGeo = trackGeo(new THREE.LatheGeometry(domePoints, 20));

  const arenaPoints = [
    new THREE.Vector2(0.62, 0),
    new THREE.Vector2(0.95, 0.05),
    new THREE.Vector2(1.04, 0.44),
    new THREE.Vector2(0.92, 0.58),
    new THREE.Vector2(0.76, 0.54),
    new THREE.Vector2(0.62, 0.14),
  ];
  const arenaBowlGeo = trackGeo(new THREE.LatheGeometry(arenaPoints, 24));

  const sharedPalette: SharedLandmarkPalette = {
    stoneLightMat,
    stoneWarmMat,
    stoneSlateMat,
    darkSteelMat,
    brassGoldMat,
    copperMat,
    glassDomeMat,
    foliageMat,
    trunkMat,
    zergShellMat,
    cyanBoxMats,
    goldBoxMats,
    neonBoxMats,
    purpleBoxMats,
    cyanTowerMat,
    goldTowerMat,
    domeGeo,
    arenaBowlGeo,
    trackGeo,
    trackMat,
  };

  for (const node of nodes) {
    const group = new THREE.Group();
    group.position.set(node.x, node.y, node.z);
    root.add(group);

    const accentColor = new THREE.Color(node.factionColor || '#38bdf8');
    const accentGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: accentColor,
        emissive: accentColor,
        emissiveIntensity: 1.55,
        roughness: 0.2,
        metalness: 0.25,
      })
    );

    // Soft radial contact shadow flush on terrain
    const shadow = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(node.footprintRadius * 2.8, node.footprintRadius * 2.8)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: contactShadowTex,
          transparent: true,
          opacity: 0.62,
          depthWrite: false,
        })
      )
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    group.add(shadow);

    // Grounded Architectural Foundation Podium (sunk cleanly into sloped hills)
    const podium = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(node.footprintRadius * 1.04, node.footprintRadius * 1.18, 0.44, 8)
      ),
      darkSteelMat
    );
    podium.position.y = -0.09;
    podium.receiveShadow = true;
    group.add(podium);

    // Interactive Selection Ring
    const selMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: accentColor,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    selMat.polygonOffset = true;
    selMat.polygonOffsetFactor = -2;
    const selRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(node.footprintRadius * 1.16, node.footprintRadius * 1.32, 36)),
      selMat
    );
    selRing.rotation.x = -Math.PI / 2;
    selRing.position.y = 0.14;
    group.add(selRing);

    const hoverRing = buildLandmarkStructure3D(node, group, accentGlowMat, sharedPalette);

    // 3D Character Presence Beacons orbiting landmark when characters are stationed here
    let charPinsGroup: THREE.Group | undefined;
    if (node.characterCount > 0) {
      charPinsGroup = new THREE.Group();
      charPinsGroup.position.y = 0.42;
      group.add(charPinsGroup);

      const pinCount = Math.min(4, node.characterCount);
      const pinGeo = trackGeo(new THREE.OctahedronGeometry(0.14, 0));
      const pinMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#fde047',
          emissive: '#f59e0b',
          emissiveIntensity: 1.45,
          roughness: 0.2,
        })
      );
      for (let c = 0; c < pinCount; c++) {
        const ang = (c / pinCount) * Math.PI * 2 + 0.35;
        const pin = new THREE.Mesh(pinGeo, pinMat);
        pin.position.set(
          Math.cos(ang) * (node.footprintRadius + 0.34),
          0.26 + (c % 2) * 0.16,
          Math.sin(ang) * (node.footprintRadius + 0.34)
        );
        charPinsGroup.add(pin);
      }
    }

    // Invisible Raycast Hit Proxy for effortless clicking
    const h = node.buildingHeight;
    const proxy = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(node.footprintRadius * 1.22, node.footprintRadius * 1.22, h + 0.9, 12)
      ),
      trackMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
    );
    proxy.position.y = (h + 0.6) * 0.5;
    proxy.userData.locationId = node.location.id;
    group.add(proxy);
    pickTargets.push(proxy);

    labelAnchors.push({
      locationId: node.location.id,
      worldPosition: new THREE.Vector3(node.x, node.y + h + 0.72, node.z),
    });

    landmarkRefs.push({
      locationId: node.location.id,
      selectionRing: selRing,
      selectionMat: selMat,
      baseColor: accentColor,
      hoverRing,
      charPinsGroup,
    });
  }

  // =========================================================================
  // 4. WIDE SWEEPING ELEVATED TRANSIT SKYWAYS & TRAFFIC PULSES
  // =========================================================================
  const routesGroup = new THREE.Group();
  routesGroup.name = 'TransitRoutes';
  root.add(routesGroup);

  const pulseGeo = trackGeo(new THREE.SphereGeometry(0.085, 8, 6));

  for (let i = 0; i < routes.length; i++) {
    const r = routes[i];
    const start = new THREE.Vector3(r.from.x, r.from.y + 0.32, r.from.z);
    const end = new THREE.Vector3(r.to.x, r.to.y + 0.32, r.to.z);
    const mid = start.clone().add(end).multiplyScalar(0.5);
    const midGround = sampleTerrainElevation(mid.x, mid.z, biome);
    mid.y = Math.max(mid.y, midGround) + 0.65 + Math.min(1.25, start.distanceTo(end) * 0.085);

    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const routeHex =
      r.danger === 'red'
        ? '#fb7185'
        : r.danger === 'lawless'
        ? '#f97316'
        : r.danger === 'semi'
        ? '#fbbf24'
        : '#38bdf8';

    const tubeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: routeHex,
        emissive: routeHex,
        emissiveIntensity: 1.05,
        roughness: 0.25,
        metalness: 0.3,
        transparent: true,
        opacity: 0.72,
      })
    );
    const tube = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 28, 0.044, 6, false)),
      tubeMat
    );
    routesGroup.add(tube);

    if (!isSoftwareGl) {
      const pulseMat = trackMat(new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      const pulse = new THREE.Mesh(pulseGeo, pulseMat);
      routesGroup.add(pulse);
      animatedShuttlePulses.push({
        mesh: pulse,
        curve,
        speed: 0.16 + (i % 4) * 0.035,
        offset: (i * 0.23) % 1,
      });
    }
  }

  // =========================================================================
  // 5. RUNTIME METHODS
  // =========================================================================
  const highlightLandmark = (selectedId: string | null) => {
    for (const ref of landmarkRefs) {
      const isSelected = ref.locationId === selectedId;
      ref.selectionMat.opacity = isSelected ? 0.98 : 0.44;
      ref.selectionMat.color.set(isSelected ? '#fde047' : ref.baseColor);
      ref.selectionRing.scale.setScalar(isSelected ? 1.24 : 1.0);
    }
  };

  const setRoutesVisible = (visible: boolean) => {
    routesGroup.visible = visible;
  };

  const updateAtmosphere = (atmo: Map3DAtmosphereConfig) => {
    for (const mat of emissiveWindowMats) {
      mat.emissiveIntensity = atmo.windowEmissiveScale;
    }
  };

  const updateIdle = (elapsed: number) => {
    for (let i = 0; i < landmarkRefs.length; i++) {
      const ref = landmarkRefs[i];
      if (ref.hoverRing) {
        ref.hoverRing.rotation.z = elapsed * (0.42 + (i % 3) * 0.12);
      }
      if (ref.charPinsGroup) {
        ref.charPinsGroup.rotation.y = elapsed * 0.62;
      }
    }
    for (const p of animatedShuttlePulses) {
      const t = (elapsed * p.speed + p.offset) % 1;
      p.curve.getPoint(t, p.mesh.position);
    }
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    terrainTex.dispose();
    facadeTex.dispose();
    facadeWarmTex.dispose();
    facadeNeonTex.dispose();
    facadePurpleTex.dispose();
  };

  return {
    root,
    pickTargets,
    labelAnchors,
    highlightLandmark,
    setRoutesVisible,
    updateAtmosphere,
    updateIdle,
    dispose,
  };
}
