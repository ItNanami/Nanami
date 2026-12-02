import * as THREE from 'three';
import type {
  CharacterBedroom,
  PlacedFurnitureItem,
  StoredSmallProp,
} from '../types/world';
import {
  FURNITURE_BY_ID,
  type BedroomTemplateSpec,
  type FloorThemeSpec,
  type LightingMoodSpec,
  type WallThemeSpec,
} from '../data/bedroomCatalog';
import {
  BEDROOM_TILE_SIZE,
  BEDROOM_WALL_HEIGHT,
  BEDROOM_WALL_THICKNESS,
  computeAnchoredAvatarWorldPose,
  computeEffectiveRoomLighting,
  tileToWorldCenter,
} from '../utils/bedroom3dLogic';
import {
  createBedroomFloorTextures,
  createContactShadowTexture,
  createCustomLabelTexture,
  createFabricBumpTexture,
  createFramedWallArtTexture,
  createPanoramicWindowTexture,
  createWallPanelTexture,
  createWindowLightPoolTexture,
} from './bedroomTextures';
import { buildCharacter3D, buildFurniture3D } from './buildFurniture3D';
import {
  populateFurnitureProps3D,
  syncFurnitureProps3D,
  type FurniturePropAnchor,
} from './buildSmallProps3D';

export interface DynamicHighlightFrame {
  group: THREE.Group;
  setBounds: (x: number, z: number, w: number, d: number, visible: boolean) => void;
  setOpacity: (padAlpha: number, edgeAlpha: number) => void;
}

export interface Bedroom3DLightingRefs {
  trimGlowMat: THREE.MeshStandardMaterial;
  vistaMat: THREE.MeshStandardMaterial;
  windowGlassMat: THREE.MeshPhysicalMaterial;
  lightPoolMat: THREE.MeshBasicMaterial;
  moteMat: THREE.PointsMaterial;
  applyMoodTextures: (mood: LightingMoodSpec, wallTrimColor: string) => void;
}

export interface AvatarSyncResult {
  visible: boolean;
  x: number;
  y: number;
  z: number;
  rotY: number;
  poseChanged: boolean;
}

export interface Bedroom3DSceneHandle {
  root: THREE.Group;
  interactables: THREE.Object3D[];
  itemGroups: Map<string, THREE.Group>;
  avatarGroup: THREE.Group | null;
  dragPad: THREE.Mesh;
  selectionFrame: DynamicHighlightFrame;
  hoverFrame: DynamicHighlightFrame;
  lightingRefs: Bedroom3DLightingRefs;
  setGridVisible: (visible: boolean) => void;
  syncItemProps: (itemId: string, storedProps: StoredSmallProp[]) => void;
  syncAvatar: (params: {
    bedroom: CharacterBedroom;
    showAvatar: boolean;
    avatarInitials: string;
    avatarRingColor: string;
    avatarHairColor?: string;
  }) => AvatarSyncResult;
  dispose: () => void;
}

export interface BuildBedroom3DOptions {
  bedroom: CharacterBedroom;
  template: BedroomTemplateSpec;
  floorTheme: FloorThemeSpec;
  wallTheme: WallThemeSpec;
  lightingMood: LightingMoodSpec;
  selectedItemId: string | null;
  showGrid: boolean;
  showAvatar: boolean;
  avatarInitials: string;
  avatarRingColor: string;
  avatarHairColor?: string;
  openProgressMap?: Map<string, number>;
  maxAnisotropy: number;
  isSoftwareGl: boolean;
}

function liftWallColor(hex: string): THREE.Color {
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color('#475569'), 0.24);
  return c;
}

/**
 * Builds the complete interactive 3D Cutaway Isometric Bedroom scene:
 * - Procedural textured floor slab & subtle placement tile grid
 * - Full-height Back (-Z) and Left (-X) architectural walls with wainscoting, LED trim,
 *   panoramic window + gathered sheer drapes, and framed celestial wall painting
 * - Cutaway Front (+Z) and Right (+X) wall curbs + framed doorway jambs & biometric keypad
 * - All 42 composite 3D furniture models with mechanical articulation & power state
 * - Articulated 3D Character Figurine (standing on floor OR sleeping/sitting/relaxing on furniture!)
 */
export function buildBedroom3D(options: BuildBedroom3DOptions): Bedroom3DSceneHandle {
  const {
    bedroom,
    template,
    floorTheme,
    wallTheme,
    lightingMood,
    selectedItemId,
    showGrid,
    showAvatar,
    avatarInitials,
    avatarRingColor,
    avatarHairColor,
    openProgressMap,
    maxAnisotropy,
    isSoftwareGl,
  } = options;

  const root = new THREE.Group();
  const interactables: THREE.Object3D[] = [];
  const itemGroups = new Map<string, THREE.Group>();
  const disposableTextures: THREE.Texture[] = [];

  const cols = template.cols;
  const rows = template.rows;
  const roomW = cols * BEDROOM_TILE_SIZE;
  const roomD = rows * BEDROOM_TILE_SIZE;
  const wallH = BEDROOM_WALL_HEIGHT;
  const wallT = BEDROOM_WALL_THICKNESS;
  const roomLightsOn = bedroom.roomLightsOn !== false;
  const effectiveLighting = computeEffectiveRoomLighting(
    lightingMood.id,
    roomLightsOn,
    bedroom.items
  );

  // Shared architectural materials with fluted wall texture
  const wallTex = createWallPanelTexture(wallTheme.wallColor, wallTheme.trimColor, maxAnisotropy);
  disposableTextures.push(wallTex.map, wallTex.bumpMap);

  const wallBaseMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: wallTex.map,
    bumpMap: wallTex.bumpMap,
    bumpScale: 0.018,
    roughness: 0.72,
    metalness: 0.08,
  });
  const wallOuterMat = new THREE.MeshStandardMaterial({
    color: '#0b1222',
    roughness: 0.8,
    metalness: 0.15,
  });
  const rawWallCol = new THREE.Color(wallTheme.wallColor);
  const wallLum = 0.299 * rawWallCol.r + 0.587 * rawWallCol.g + 0.114 * rawWallCol.b;
  const wallPanelColor =
    wallLum > 0.1
      ? rawWallCol.clone().multiplyScalar(0.85)
      : liftWallColor(wallTheme.wallColor).clone().lerp(new THREE.Color('#0f172a'), 0.18);

  const wallPanelMat = new THREE.MeshStandardMaterial({
    color: wallPanelColor,
    roughness: 0.62,
    metalness: 0.14,
  });
  const trimGlowMat = new THREE.MeshStandardMaterial({
    color: wallTheme.trimColor,
    emissive: wallTheme.trimColor,
    emissiveIntensity: effectiveLighting.trimEmissiveIntensity,
    roughness: 0.3,
    metalness: 0.25,
  });
  const frameMetalMat = new THREE.MeshStandardMaterial({
    color: '#25324a',
    roughness: 0.3,
    metalness: 0.72,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#eab308',
    roughness: 0.22,
    metalness: 0.86,
  });

  // ==================== 1. FLOOR SLAB & PLINTH ====================
  const floorTex = createBedroomFloorTextures(floorTheme, cols, rows, maxAnisotropy);
  const fabricBumpTex = createFabricBumpTexture();
  disposableTextures.push(floorTex.map, floorTex.bumpMap, floorTex.roughnessMap, fabricBumpTex);

  const isGlossyFloor =
    floorTheme.pattern === 'marble' ||
    floorTheme.pattern === 'glass' ||
    floorTheme.pattern === 'terrazzo';
  const floorTopMat = isSoftwareGl
    ? new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: floorTex.map,
        bumpMap: floorTex.bumpMap,
        bumpScale: 0.016,
        roughnessMap: floorTex.roughnessMap,
        roughness: 1.0,
        metalness: floorTex.metalness,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: floorTex.map,
        bumpMap: floorTex.bumpMap,
        bumpScale: 0.016,
        roughnessMap: floorTex.roughnessMap,
        roughness: 1.0,
        metalness: floorTex.metalness,
        clearcoat: isGlossyFloor ? 0.56 : 0.14,
        clearcoatRoughness: isGlossyFloor ? 0.15 : 0.38,
      });

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(roomW + wallT * 2, 0.32, roomD + wallT * 2),
    wallOuterMat
  );
  plinth.position.set(0, -0.17, 0);
  plinth.receiveShadow = true;
  root.add(plinth);

  const plinthTrim = new THREE.Mesh(
    new THREE.BoxGeometry(roomW + wallT * 2 + 0.04, 0.03, roomD + wallT + 0.04),
    trimGlowMat
  );
  plinthTrim.scale.z = (roomD + wallT * 2 + 0.04) / (roomD + wallT + 0.04);
  plinthTrim.position.set(0, -0.31, 0);
  root.add(plinthTrim);

  const floorSurface = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), floorTopMat);
  floorSurface.rotation.x = -Math.PI / 2;
  floorSurface.position.set(0, 0, 0);
  floorSurface.receiveShadow = true;
  root.add(floorSurface);

  const gridPositions: number[] = [];
  const gy = 0.008;
  for (let c = 0; c <= cols; c += 1) {
    const x = c * BEDROOM_TILE_SIZE - roomW / 2;
    gridPositions.push(x, gy, -roomD / 2, x, gy, roomD / 2);
  }
  for (let r = 0; r <= rows; r += 1) {
    const z = r * BEDROOM_TILE_SIZE - roomD / 2;
    gridPositions.push(-roomW / 2, gy, z, roomW / 2, gy, z);
  }
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPositions, 3));
  const gridMat = new THREE.LineBasicMaterial({
    color: wallTheme.trimColor,
    transparent: true,
    opacity: 0.18,
  });
  const gridLines = new THREE.LineSegments(gridGeo, gridMat);
  gridLines.visible = showGrid;
  root.add(gridLines);

  const setGridVisible = (visible: boolean) => {
    gridLines.visible = visible;
  };

  // ==================== 2. BACK WALL (-Z) WITH PANORAMIC WINDOW & DRAPES ====================
  const winStartX = template.windowSpan.startCol * BEDROOM_TILE_SIZE - roomW / 2;
  const winEndX = template.windowSpan.endCol * BEDROOM_TILE_SIZE - roomW / 2;
  const winW = Math.max(1, winEndX - winStartX);
  const winSillY = 0.72;
  const winTopY = 2.48;
  const winH = winTopY - winSillY;
  const backWallZ = -roomD / 2 - wallT / 2;

  const leftPierW = winStartX - (-roomW / 2 - wallT);
  if (leftPierW > 0.05) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(leftPierW, wallH, wallT), wallBaseMat);
    mesh.position.set(-roomW / 2 - wallT + leftPierW / 2, wallH / 2, backWallZ);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    root.add(mesh);
  }

  const rightPierW = roomW / 2 + wallT - winEndX;
  if (rightPierW > 0.05) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(rightPierW, wallH, wallT), wallBaseMat);
    mesh.position.set(winEndX + rightPierW / 2, wallH / 2, backWallZ);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    root.add(mesh);
  }

  const underWin = new THREE.Mesh(new THREE.BoxGeometry(winW, winSillY, wallT), wallBaseMat);
  underWin.position.set((winStartX + winEndX) / 2, winSillY / 2, backWallZ);
  underWin.receiveShadow = true;
  root.add(underWin);

  const headerH = wallH - winTopY;
  const overWin = new THREE.Mesh(new THREE.BoxGeometry(winW, headerH, wallT), wallBaseMat);
  overWin.position.set((winStartX + winEndX) / 2, winTopY + headerH / 2, backWallZ);
  overWin.receiveShadow = true;
  root.add(overWin);

  let vistaTex = createPanoramicWindowTexture(lightingMood, maxAnisotropy);
  const vistaMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: vistaTex,
    emissive: new THREE.Color(effectiveLighting.windowGlowColor),
    emissiveMap: vistaTex,
    emissiveIntensity: effectiveLighting.windowGlowIntensity,
    roughness: 0.4,
    metalness: 0.0,
  });
  const vistaPlane = new THREE.Mesh(new THREE.PlaneGeometry(winW - 0.04, winH - 0.04), vistaMat);
  vistaPlane.position.set((winStartX + winEndX) / 2, winSillY + winH / 2, -roomD / 2 - wallT * 0.82);
  root.add(vistaPlane);

  const windowGlassMat = new THREE.MeshPhysicalMaterial({
    color: effectiveLighting.windowGlowColor,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: isSoftwareGl ? 0.14 : 0.2,
    depthWrite: false,
  });
  const windowGlass = new THREE.Mesh(new THREE.PlaneGeometry(winW - 0.02, winH - 0.02), windowGlassMat);
  windowGlass.position.set((winStartX + winEndX) / 2, winSillY + winH / 2, -roomD / 2 - 0.05);
  root.add(windowGlass);

  const winSill = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.18, 0.08, wallT + 0.16), frameMetalMat);
  winSill.position.set((winStartX + winEndX) / 2, winSillY, backWallZ + 0.05);
  root.add(winSill);

  const winHeaderFrame = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.12, 0.07, wallT + 0.06), frameMetalMat);
  winHeaderFrame.position.set((winStartX + winEndX) / 2, winTopY, backWallZ + 0.02);
  root.add(winHeaderFrame);

  const spanCols = template.windowSpan.endCol - template.windowSpan.startCol;
  for (let m = 1; m < spanCols; m += 2) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, winH, 0.09), frameMetalMat);
    mullion.position.set(winStartX + m * BEDROOM_TILE_SIZE, winSillY + winH / 2, -roomD / 2 - 0.08);
    root.add(mullion);
  }

  // Brass curtain rod + pleated architectural side drapes framing the panoramic window
  const curtainRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, winW + 0.56, 10),
    brassMat
  );
  curtainRod.rotation.z = Math.PI / 2;
  curtainRod.position.set((winStartX + winEndX) / 2, winTopY + 0.12, -roomD / 2 + 0.09);
  root.add(curtainRod);

  const drapeColor = new THREE.Color(wallTheme.trimColor).lerp(new THREE.Color('#1e293b'), 0.52);
  const drapeMat = isSoftwareGl
    ? new THREE.MeshStandardMaterial({
        color: drapeColor,
        bumpMap: fabricBumpTex,
        bumpScale: 0.014,
        roughness: 0.86,
        metalness: 0.03,
      })
    : new THREE.MeshPhysicalMaterial({
        color: drapeColor,
        bumpMap: fabricBumpTex,
        bumpScale: 0.014,
        roughness: 0.86,
        metalness: 0.03,
        sheen: 0.45,
        sheenRoughness: 0.7,
        sheenColor: new THREE.Color('#ffffff'),
      });
  const sheerMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.9,
    metalness: 0.0,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  for (const dx of [winStartX + 0.12, winEndX - 0.12]) {
    for (let fold = -1; fold <= 1; fold += 1) {
      const pleat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.105, winTopY - 0.14, 10),
        drapeMat
      );
      pleat.position.set(dx + fold * 0.11, (winTopY + 0.18) / 2, -roomD / 2 + 0.09);
      pleat.castShadow = true;
      root.add(pleat);
    }
    const tieback = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.045, 0.16), brassMat);
    tieback.position.set(dx, 1.05, -roomD / 2 + 0.1);
    root.add(tieback);
  }
  // Translucent sheer inner voile panels softening window edges
  const sheerLeft = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(0.68, winW * 0.22), winH - 0.06), sheerMat);
  sheerLeft.position.set(winStartX + Math.min(0.68, winW * 0.22) * 0.5 + 0.22, winSillY + winH / 2, -roomD / 2 + 0.04);
  root.add(sheerLeft);
  const sheerRight = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(0.68, winW * 0.22), winH - 0.06), sheerMat);
  sheerRight.position.set(winEndX - Math.min(0.68, winW * 0.22) * 0.5 - 0.22, winSillY + winH / 2, -roomD / 2 + 0.04);
  root.add(sheerRight);

  // Miniature potted succulents perched on recessed window sill
  const sillPotMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.32, metalness: 0.12 });
  const succulentMat = new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.72, metalness: 0.02 });
  const succulentAccentMat = new THREE.MeshStandardMaterial({ color: '#34d399', roughness: 0.68, metalness: 0.02 });
  if (winW >= 2.0) {
    for (const px of [winStartX + 0.64, winEndX - 0.64]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.1, 10), sillPotMat);
      pot.position.set(px, winSillY + 0.09, -roomD / 2 + 0.03);
      root.add(pot);
      const plant = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 0), px < 0 ? succulentMat : succulentAccentMat);
      plant.position.set(px, winSillY + 0.17, -roomD / 2 + 0.03);
      plant.scale.set(1.05, 0.85, 1.05);
      root.add(plant);
    }
  }

  // Soft diagonal window light-spill pool across floor
  let lightPoolTex = createWindowLightPoolTexture(effectiveLighting.windowGlowColor);
  const lightPoolMat = new THREE.MeshBasicMaterial({
    map: lightPoolTex,
    transparent: true,
    opacity: roomLightsOn ? 0.44 : 0.2,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const lightPool = new THREE.Mesh(
    new THREE.PlaneGeometry(winW * 1.08, Math.min(roomD * 0.56, 4.4)),
    lightPoolMat
  );
  lightPool.rotation.x = -Math.PI / 2;
  lightPool.position.set(
    (winStartX + winEndX) / 2,
    0.006,
    -roomD / 2 + Math.min(roomD * 0.56, 4.4) * 0.5
  );
  root.add(lightPool);

  // Carved crown molding + chair-rail + baseboard + floor-seam AO trim along Back Wall
  const backCrownMolding = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.09, 0.08), wallPanelMat);
  backCrownMolding.position.set(0, wallH - 0.045, -roomD / 2 + 0.03);
  root.add(backCrownMolding);

  const backCrown = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.045, 0.04), trimGlowMat);
  backCrown.position.set(0, wallH - 0.12, -roomD / 2 + 0.02);
  root.add(backCrown);

  const backBaseboard = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.13, 0.055), wallPanelMat);
  backBaseboard.position.set(0, 0.065, -roomD / 2 + 0.028);
  root.add(backBaseboard);

  const seamAoMat = new THREE.MeshBasicMaterial({
    color: '#020617',
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  const backSeamAo = new THREE.Mesh(new THREE.PlaneGeometry(roomW, 0.24), seamAoMat);
  backSeamAo.rotation.x = -Math.PI / 2;
  backSeamAo.position.set(0, 0.005, -roomD / 2 + 0.14);
  root.add(backSeamAo);

  // ==================== 3. LEFT WALL (-X) WITH PANELING & FRAMED CELESTIAL ART ====================
  const leftWallX = -roomW / 2 - wallT / 2;
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, roomD + wallT), wallBaseMat);
  leftWall.position.set(leftWallX, wallH / 2, -wallT / 2);
  leftWall.receiveShadow = true;
  leftWall.castShadow = true;
  root.add(leftWall);

  const leftCrownMolding = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, roomD), wallPanelMat);
  leftCrownMolding.position.set(-roomW / 2 + 0.03, wallH - 0.045, 0);
  root.add(leftCrownMolding);

  const leftCrown = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, roomD), trimGlowMat);
  leftCrown.position.set(-roomW / 2 + 0.02, wallH - 0.12, 0);
  root.add(leftCrown);

  const leftBaseboard = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.13, roomD), wallPanelMat);
  leftBaseboard.position.set(-roomW / 2 + 0.028, 0.065, 0);
  root.add(leftBaseboard);

  const leftSeamAo = new THREE.Mesh(new THREE.PlaneGeometry(0.24, roomD), seamAoMat);
  leftSeamAo.rotation.x = -Math.PI / 2;
  leftSeamAo.position.set(-roomW / 2 + 0.14, 0.005, 0);
  root.add(leftSeamAo);

  // Corner architectural pilaster joining Back (-Z) and Left (-X) walls cleanly
  const cornerPilaster = new THREE.Mesh(new THREE.BoxGeometry(0.18, wallH, 0.18), wallPanelMat);
  cornerPilaster.position.set(-roomW / 2 + 0.08, wallH / 2, -roomD / 2 + 0.08);
  cornerPilaster.castShadow = true;
  cornerPilaster.receiveShadow = true;
  root.add(cornerPilaster);
  const cornerFillet = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.2), brassMat);
  cornerFillet.position.set(-roomW / 2 + 0.08, wallH - 0.14, -roomD / 2 + 0.08);
  root.add(cornerFillet);

  const panelCount = Math.max(2, Math.floor(rows / 3));
  for (let p = 0; p < panelCount; p += 1) {
    const pz = -roomD / 2 + ((p + 0.5) / panelCount) * roomD;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.45, roomD / panelCount - 0.55), wallPanelMat);
    panel.position.set(-roomW / 2 + 0.02, 1.42, pz);
    root.add(panel);

    const sconceBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.06), trimGlowMat);
    sconceBar.position.set(-roomW / 2 + 0.05, 1.88, pz);
    root.add(sconceBar);
  }

  // Framed Celestial / Constellation Painting on Left Wall (-X)
  let artTex = createFramedWallArtTexture(wallTheme.trimColor, lightingMood, maxAnisotropy);
  const artFrame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.04, 1.64), brassMat);
  artFrame.position.set(-roomW / 2 + 0.045, 1.72, -0.45);
  root.add(artFrame);
  const artCanvasMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: artTex,
    roughness: 0.42,
    metalness: 0.05,
  });
  const artCanvas = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 0.92), artCanvasMat);
  artCanvas.rotation.y = Math.PI / 2;
  artCanvas.position.set(-roomW / 2 + 0.075, 1.72, -0.45);
  root.add(artCanvas);
  const artLamp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.78), brassMat);
  artLamp.position.set(-roomW / 2 + 0.1, 2.32, -0.45);
  root.add(artLamp);

  // Floating illuminated architectural display shelf on Left Wall (+Z half) with mini books & diffuser crystal
  const shelfZ = Math.min(roomD * 0.27, roomD / 2 - 1.15);
  const wallShelf = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 1.12), wallPanelMat);
  wallShelf.position.set(-roomW / 2 + 0.12, 1.78, shelfZ);
  wallShelf.castShadow = true;
  root.add(wallShelf);
  const shelfLed = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 1.04), trimGlowMat);
  shelfLed.position.set(-roomW / 2 + 0.04, 1.745, shelfZ);
  root.add(shelfLed);
  const miniBookColors = ['#e11d48', '#38bdf8', '#f59e0b', '#8b5cf6'];
  miniBookColors.forEach((bCol, idx) => {
    const bk = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.19 + (idx % 2) * 0.04, 0.052),
      new THREE.MeshStandardMaterial({ color: bCol, roughness: 0.65, metalness: 0.08 })
    );
    bk.position.set(-roomW / 2 + 0.12, 1.9 + (idx % 2) * 0.02, shelfZ - 0.36 + idx * 0.068);
    root.add(bk);
  });
  const crystalDiffuser = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.075, 0),
    trimGlowMat
  );
  crystalDiffuser.position.set(-roomW / 2 + 0.12, 1.9, shelfZ + 0.32);
  root.add(crystalDiffuser);

  // Subtle floating ambient starlight / sunlit dust motes suspended in upper room volume
  const moteCount = 36;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i += 1) {
    const t1 = ((i * 73 + 19) % 100) / 100;
    const t2 = ((i * 41 + 7) % 100) / 100;
    const t3 = ((i * 89 + 31) % 100) / 100;
    motePositions[i * 3] = (t1 - 0.5) * (roomW - 1.2);
    motePositions[i * 3 + 1] = 0.85 + t2 * (wallH - 1.05);
    motePositions[i * 3 + 2] = (t3 - 0.5) * (roomD - 1.2);
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({
    color: effectiveLighting.windowGlowColor,
    size: 0.042,
    transparent: true,
    opacity: roomLightsOn ? 0.38 : 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  root.add(motes);

  const backCap = new THREE.Mesh(new THREE.BoxGeometry(roomW + wallT * 2, 0.05, wallT + 0.02), wallOuterMat);
  backCap.position.set(0, wallH + 0.025, backWallZ);
  root.add(backCap);

  const leftCap = new THREE.Mesh(new THREE.BoxGeometry(wallT + 0.02, 0.05, roomD + wallT), wallOuterMat);
  leftCap.position.set(leftWallX, wallH + 0.025, -wallT / 2);
  root.add(leftCap);

  // ==================== 4. CUTAWAY FRONT (+Z) & RIGHT (+X) CURBS + BIOMETRIC DOOR JAMBS ====================
  const curbH = 0.18;
  const rightCurb = new THREE.Mesh(new THREE.BoxGeometry(wallT, curbH, roomD + wallT * 2), wallOuterMat);
  rightCurb.position.set(roomW / 2 + wallT / 2, curbH / 2, 0);
  root.add(rightCurb);

  const doorW = 1.85;
  const doorCenterX = Math.max(
    -roomW / 2 + doorW / 2 + 0.25,
    Math.min(roomW / 2 - doorW / 2 - 0.25, (template.doorTileX + 0.7) * BEDROOM_TILE_SIZE - roomW / 2)
  );
  const frontCurbZ = roomD / 2 + wallT / 2;

  const frontLeftW = (doorCenterX - doorW / 2) - (-roomW / 2 - wallT);
  if (frontLeftW > 0.05) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(frontLeftW, curbH, wallT), wallOuterMat);
    mesh.position.set(-roomW / 2 - wallT + frontLeftW / 2, curbH / 2, frontCurbZ);
    root.add(mesh);
  }
  const frontRightW = (roomW / 2 + wallT) - (doorCenterX + doorW / 2);
  if (frontRightW > 0.05) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(frontRightW, curbH, wallT), wallOuterMat);
    mesh.position.set(doorCenterX + doorW / 2 + frontRightW / 2, curbH / 2, frontCurbZ);
    root.add(mesh);
  }

  // Solid low cutaway doorway jambs + biometric access keypad post
  for (const sx of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, wallT + 0.06), frameMetalMat);
    jamb.position.set(doorCenterX + sx * (doorW / 2 + 0.05), 0.28, frontCurbZ);
    root.add(jamb);
  }
  const keypadBox = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 0.04), wallOuterMat);
  keypadBox.position.set(doorCenterX + doorW / 2 + 0.22, 0.36, frontCurbZ - wallT / 2 - 0.01);
  root.add(keypadBox);
  const keypadScreen = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.02), trimGlowMat);
  keypadScreen.position.set(doorCenterX + doorW / 2 + 0.22, 0.38, frontCurbZ - wallT / 2 - 0.025);
  root.add(keypadScreen);

  const doorSill = new THREE.Mesh(new THREE.BoxGeometry(doorW, 0.06, wallT + 0.08), frameMetalMat);
  doorSill.position.set(doorCenterX, 0.03, frontCurbZ);
  root.add(doorSill);
  const doorStrip = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.16, 0.025, 0.05), trimGlowMat);
  doorStrip.position.set(doorCenterX, 0.068, frontCurbZ);
  root.add(doorStrip);

  // Welcome doormat inside door threshold
  const doormat = new THREE.Mesh(
    new THREE.BoxGeometry(doorW * 0.72, 0.018, 0.58),
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      bumpMap: fabricBumpTex,
      bumpScale: 0.012,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  doormat.position.set(doorCenterX, 0.012, roomD / 2 - 0.42);
  root.add(doormat);

  // ==================== 5. PLACED FURNITURE ITEMS ====================
  const contactShadowTex = createContactShadowTexture();
  disposableTextures.push(contactShadowTex);
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.48,
  });

  let activePointLights = 0;

  const sortedItems: PlacedFurnitureItem[] = [...bedroom.items].sort((a, b) => {
    const la = FURNITURE_BY_ID[a.catalogId]?.layer === 'floor' ? 0 : 1;
    const lb = FURNITURE_BY_ID[b.catalogId]?.layer === 'floor' ? 0 : 1;
    return la - lb;
  });

  for (const item of sortedItems) {
    const cat = FURNITURE_BY_ID[item.catalogId];
    if (!cat) continue;

    const transform = tileToWorldCenter(
      item.x,
      item.y,
      cat.w,
      cat.h,
      item.rotation,
      cols,
      rows
    );

    const targetOpen = item.isOpen ? 1 : 0;
    const initialOpen = openProgressMap?.get(item.id) ?? targetOpen;
    const poweredOn = item.isPoweredOn !== false;

    const wrapper = new THREE.Group();
    wrapper.position.set(transform.x, 0, transform.z);

    const storedProps = item.storedProps || [];
    const model = buildFurniture3D(
      item.catalogId,
      item.colorVariant || cat.defaultColor,
      cat.w,
      cat.h,
      isSoftwareGl,
      initialOpen,
      poweredOn,
      fabricBumpTex,
      storedProps.length > 0
    );
    model.rotation.y = transform.rotY;
    wrapper.add(model);

    // Populate user-arranged 3D small props inside drawers / cabinets / tabletops
    const propAnchor = model.userData.propAnchor as FurniturePropAnchor | undefined;
    const propsSig = storedProps
      .map((p) => `${p.id}:${p.propId}:${p.isActive ? 1 : 0}`)
      .join(',');
    if (propAnchor && storedProps.length > 0) {
      const propsClickable = propAnchor.mode === 'surface' || Boolean(item.isOpen);
      populateFurnitureProps3D(propAnchor, storedProps, item.id, propsClickable, interactables);
    }

    const baseW = cat.w * BEDROOM_TILE_SIZE;
    const baseD = cat.h * BEDROOM_TILE_SIZE;

    if (cat.layer === 'object') {
      const shadowPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(baseW * 1.06, baseD * 1.06),
        contactShadowMat
      );
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = 0.012;
      model.add(shadowPlane);
    }

    let pt: THREE.PointLight | null = null;
    const isBedsideLight = cat.id === 'nightstand';
    const ptScale = isBedsideLight ? 0.85 : cat.id === 'chandelier-arch' ? 1.15 : 1.0;
    const maxRoomPointLights = isSoftwareGl ? 4 : 8;
    if ((cat.emitsLight || isBedsideLight) && activePointLights < maxRoomPointLights) {
      const ptColor = isBedsideLight
        ? '#ffd384'
        : item.colorVariant || effectiveLighting.lampColor;
      pt = new THREE.PointLight(
        ptColor,
        poweredOn ? effectiveLighting.lampPointIntensity * ptScale : 0,
        roomLightsOn ? 5.6 : 6.8,
        1.65
      );
      const ptY =
        cat.id === 'chandelier-arch'
          ? 2.02
          : cat.id === 'lamp-floor'
            ? 1.8
            : cat.id === 'mirror-standing'
              ? 1.25
              : isBedsideLight
                ? 0.96
                : 1.15;
      pt.position.set(0, ptY, 0);
      wrapper.add(pt);
      activePointLights += 1;
    }

    wrapper.userData = {
      kind: 'furniture',
      itemId: item.id,
      catalogId: item.catalogId,
      layer: cat.layer,
      model,
      propAnchor,
      propsSig,
      worldX: transform.x,
      worldZ: transform.z,
      footprintW: transform.footprintW,
      footprintH: transform.footprintH,
      goalRotY: transform.rotY,
      targetOpen,
      poweredOn,
      pointLightScale: ptScale,
      isBedsideLight,
      customLampColor: item.colorVariant || null,
      targetLightIntensity: poweredOn ? effectiveLighting.lampPointIntensity * ptScale : 0,
      targetLightDistance: roomLightsOn ? 5.6 : 6.8,
      pointLight: pt,
      applyInteraction: model.userData.applyInteraction as
        | ((openAmount: number, isPoweredOn: boolean) => void)
        | undefined,
    };

    const proxyH = cat.layer === 'floor' ? 0.14 : 1.38;
    const proxy = new THREE.Mesh(
      new THREE.BoxGeometry(baseW, proxyH, baseD),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    proxy.position.set(0, proxyH / 2, 0);
    proxy.userData = {
      kind: 'furniture',
      itemId: item.id,
      layer: cat.layer,
    };
    model.add(proxy);
    interactables.push(proxy);

    if (item.customLabel && item.customLabel.trim()) {
      const labelTex = createCustomLabelTexture(item.customLabel.trim());
      disposableTextures.push(labelTex);
      const labelSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: labelTex, transparent: true, depthTest: false })
      );
      labelSprite.position.set(0, cat.layer === 'floor' ? 0.45 : 1.92, 0);
      labelSprite.scale.set(1.45, 0.36, 1);
      labelSprite.renderOrder = 20;
      wrapper.add(labelSprite);
    }

    root.add(wrapper);
    itemGroups.set(item.id, wrapper);
  }

  const syncItemProps = (itemId: string, storedProps: StoredSmallProp[]) => {
    const wrapper = itemGroups.get(itemId);
    if (!wrapper) return;
    const anchor = wrapper.userData.propAnchor as FurniturePropAnchor | undefined;
    if (!anchor) return;
    const nextSig = storedProps
      .map((p) => `${p.id}:${p.propId}:${p.isActive ? 1 : 0}`)
      .join(',');
    if (wrapper.userData.propsSig === nextSig) return;
    syncFurnitureProps3D(anchor, storedProps, itemId, interactables);
    wrapper.userData.propsSig = nextSig;
  };

  // ==================== 6. ARTICULATED 3D CHARACTER AVATAR (IN-PLACE SYNCABLE) ====================
  const avatarSlot = new THREE.Group();
  root.add(avatarSlot);

  let currentAvatarGroup: THREE.Group | null = null;
  let currentAvatarProxy: THREE.Object3D | null = null;
  let lastAvatarBuildKey = '';
  let lastAvatarAnchorId: string | null = null;
  let handleRef: Bedroom3DSceneHandle | null = null;

  const disposeAvatarSubtree = (grp: THREE.Group) => {
    grp.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m || m === contactShadowMat) continue;
          const std = m as THREE.MeshStandardMaterial;
          if (std.map && std.map !== contactShadowTex) {
            std.map.dispose();
          }
          m.dispose();
        }
      }
    });
  };

  const syncAvatar = (params: {
    bedroom: CharacterBedroom;
    showAvatar: boolean;
    avatarInitials: string;
    avatarRingColor: string;
    avatarHairColor?: string;
  }): AvatarSyncResult => {
    if (!params.showAvatar) {
      avatarSlot.visible = false;
      if (currentAvatarProxy) {
        const idx = interactables.indexOf(currentAvatarProxy);
        if (idx !== -1) interactables.splice(idx, 1);
      }
      return { visible: false, x: 0, y: 0, z: 0, rotY: 0, poseChanged: false };
    }

    avatarSlot.visible = true;

    const anchoredItem = params.bedroom.avatarAnchorItemId
      ? params.bedroom.items.find((it) => it.id === params.bedroom.avatarAnchorItemId) || null
      : null;
    const anchoredCat = anchoredItem ? FURNITURE_BY_ID[anchoredItem.catalogId] : null;
    const nextAnchorId = anchoredItem && anchoredCat?.mount ? anchoredItem.id : null;
    const anchorChanged = lastAvatarAnchorId !== nextAnchorId;

    let targetX = 0;
    let targetY = 0;
    let targetZ = 0;
    let targetRotY = 0;
    let targetPose: 'stand' | 'sleep' | 'sit' | 'relax' = 'stand';

    if (anchoredItem && anchoredCat?.mount) {
      const worldPose = computeAnchoredAvatarWorldPose(anchoredItem, anchoredCat, cols, rows);
      targetX = worldPose.x;
      targetY = worldPose.y;
      targetZ = worldPose.z;
      targetRotY = worldPose.rotY;
      targetPose = worldPose.pose;
    } else {
      const pos = params.bedroom.avatarPos || {
        x: Math.floor(cols / 2),
        y: Math.max(1, rows - 2),
      };
      const avatarWorld = tileToWorldCenter(pos.x, pos.y, 1, 1, 0, cols, rows);
      targetX = avatarWorld.x;
      targetY = 0;
      targetZ = avatarWorld.z;
      targetRotY = 0;
      targetPose = 'stand';
    }

    const nextBuildKey = `${targetPose}|${params.avatarInitials}|${params.avatarRingColor}|${params.avatarHairColor || ''}`;
    let poseChanged = false;
    const hadPreviousAvatar = Boolean(currentAvatarGroup);

    if (!currentAvatarGroup || nextBuildKey !== lastAvatarBuildKey) {
      const prevPos = currentAvatarGroup ? currentAvatarGroup.position.clone() : null;
      const prevRotY = currentAvatarGroup ? currentAvatarGroup.rotation.y : targetRotY;

      if (currentAvatarProxy) {
        const idx = interactables.indexOf(currentAvatarProxy);
        if (idx !== -1) interactables.splice(idx, 1);
        currentAvatarProxy = null;
      }
      if (currentAvatarGroup) {
        avatarSlot.remove(currentAvatarGroup);
        disposeAvatarSubtree(currentAvatarGroup);
      }

      const nextGroup = new THREE.Group();
      if (prevPos && !anchorChanged) {
        nextGroup.position.copy(prevPos);
        nextGroup.rotation.y = prevRotY;
      } else {
        const settleOffset = hadPreviousAvatar && !isSoftwareGl && nextAnchorId ? 0.12 : 0;
        nextGroup.position.set(targetX, targetY + settleOffset, targetZ);
        nextGroup.rotation.y = targetRotY;
      }

      const charModel = buildCharacter3D({
        initials: params.avatarInitials,
        ringColor: params.avatarRingColor,
        hairColor: params.avatarHairColor,
        pose: targetPose,
      });
      nextGroup.add(charModel);

      if (targetPose === 'stand') {
        const avShadow = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), contactShadowMat);
        avShadow.rotation.x = -Math.PI / 2;
        avShadow.position.y = 0.015;
        nextGroup.add(avShadow);

        const avProxy = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.45, 1.65, 12),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        avProxy.position.y = 0.825;
        avProxy.userData = { kind: 'avatar', layer: 'object' };
        nextGroup.add(avProxy);
        currentAvatarProxy = avProxy;
      } else {
        const avProxy = new THREE.Mesh(
          targetPose === 'sleep'
            ? new THREE.BoxGeometry(0.68, 0.55, 1.35)
            : new THREE.CylinderGeometry(0.42, 0.42, 1.15, 12),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        avProxy.position.y = targetPose === 'sleep' ? 0.28 : 0.45;
        avProxy.userData = { kind: 'avatar', layer: 'object' };
        nextGroup.add(avProxy);
        currentAvatarProxy = avProxy;
      }

      avatarSlot.add(nextGroup);
      currentAvatarGroup = nextGroup;
      lastAvatarBuildKey = nextBuildKey;
      poseChanged = true;
      if (handleRef) {
        handleRef.avatarGroup = currentAvatarGroup;
      }
    } else if (anchorChanged && currentAvatarGroup) {
      const settleOffset = !isSoftwareGl && nextAnchorId ? 0.12 : 0;
      currentAvatarGroup.position.set(targetX, targetY + settleOffset, targetZ);
      currentAvatarGroup.rotation.y = targetRotY;
      poseChanged = true;
    }

    lastAvatarAnchorId = nextAnchorId;

    if (currentAvatarProxy && !interactables.includes(currentAvatarProxy)) {
      interactables.push(currentAvatarProxy);
    }

    return {
      visible: true,
      x: targetX,
      y: targetY,
      z: targetZ,
      rotY: targetRotY,
      poseChanged,
    };
  };

  syncAvatar({
    bedroom,
    showAvatar,
    avatarInitials,
    avatarRingColor,
    avatarHairColor,
  });

  // ==================== 7. REUSABLE SELECTION, HOVER & DRAG FRAMES ====================
  const selectionFrame = createDynamicHighlightFrame('#22d3ee', 0.16, 0.92, 0.036, 10);
  root.add(selectionFrame.group);
  if (selectedItemId) {
    const selGrp = itemGroups.get(selectedItemId);
    if (selGrp) {
      selectionFrame.setBounds(
        selGrp.userData.worldX,
        selGrp.userData.worldZ,
        selGrp.userData.footprintW,
        selGrp.userData.footprintH,
        true
      );
    }
  }

  const hoverFrame = createDynamicHighlightFrame('#38bdf8', 0.0, 0.0, 0.032, 9);
  root.add(hoverFrame.group);

  const dragPad = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      color: '#22d3ee',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  dragPad.rotation.x = -Math.PI / 2;
  dragPad.position.set(0, 0.038, 0);
  dragPad.visible = false;
  dragPad.renderOrder = 12;
  root.add(dragPad);

  const applyMoodTextures = (nextMood: LightingMoodSpec, trimColor: string) => {
    const nextVista = createPanoramicWindowTexture(nextMood, maxAnisotropy);
    const oldVista = vistaTex;
    vistaTex = nextVista;
    vistaMat.map = nextVista;
    vistaMat.emissiveMap = nextVista;
    vistaMat.needsUpdate = true;
    oldVista.dispose();

    const nextArt = createFramedWallArtTexture(trimColor, nextMood, maxAnisotropy);
    const oldArt = artTex;
    artTex = nextArt;
    artCanvasMat.map = nextArt;
    artCanvasMat.needsUpdate = true;
    oldArt.dispose();

    const nextLighting = computeEffectiveRoomLighting(nextMood.id, true, []);
    const nextPool = createWindowLightPoolTexture(nextLighting.windowGlowColor);
    const oldPool = lightPoolTex;
    lightPoolTex = nextPool;
    lightPoolMat.map = nextPool;
    lightPoolMat.needsUpdate = true;
    oldPool.dispose();
  };

  const lightingRefs: Bedroom3DLightingRefs = {
    trimGlowMat,
    vistaMat,
    windowGlassMat,
    lightPoolMat,
    moteMat,
    applyMoodTextures,
  };

  const dispose = () => {
    const trackedDynamic = new Set<THREE.Texture>([vistaTex, artTex, lightPoolTex, ...disposableTextures]);
    root.traverse((obj) => {
      if (
        obj instanceof THREE.Mesh ||
        obj instanceof THREE.LineSegments ||
        obj instanceof THREE.Sprite ||
        obj instanceof THREE.Points
      ) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m) continue;
          const std = m as THREE.MeshStandardMaterial;
          if (std.map && !trackedDynamic.has(std.map)) std.map.dispose();
          if (std.emissiveMap && !trackedDynamic.has(std.emissiveMap)) {
            std.emissiveMap.dispose();
          }
          if (std.bumpMap && !trackedDynamic.has(std.bumpMap)) {
            std.bumpMap.dispose();
          }
          if (std.roughnessMap && !trackedDynamic.has(std.roughnessMap)) {
            std.roughnessMap.dispose();
          }
          m.dispose();
        }
      }
    });
    for (const tex of trackedDynamic) {
      tex.dispose();
    }
  };

  const handle: Bedroom3DSceneHandle = {
    root,
    interactables,
    itemGroups,
    avatarGroup: currentAvatarGroup,
    dragPad,
    selectionFrame,
    hoverFrame,
    lightingRefs,
    setGridVisible,
    syncItemProps,
    syncAvatar,
    dispose,
  };
  handleRef = handle;
  return handle;
}

function createDynamicHighlightFrame(
  hexColor: string,
  padOpacity: number,
  edgeOpacity: number,
  yOffset: number,
  renderOrder: number
): DynamicHighlightFrame {
  const g = new THREE.Group();
  g.visible = false;

  const padMat = new THREE.MeshBasicMaterial({
    color: hexColor,
    transparent: true,
    opacity: padOpacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), padMat);
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = yOffset;
  pad.renderOrder = renderOrder;
  g.add(pad);

  const edgeMat = new THREE.MeshBasicMaterial({
    color: hexColor,
    transparent: true,
    opacity: edgeOpacity,
    depthWrite: false,
  });
  const thick = 0.045;
  const ey = yOffset + 0.006;
  const barGeo = new THREE.BoxGeometry(1, 0.02, 1);

  const front = new THREE.Mesh(barGeo, edgeMat);
  const back = new THREE.Mesh(barGeo, edgeMat);
  const left = new THREE.Mesh(barGeo, edgeMat);
  const right = new THREE.Mesh(barGeo, edgeMat);
  front.renderOrder = renderOrder + 1;
  back.renderOrder = renderOrder + 1;
  left.renderOrder = renderOrder + 1;
  right.renderOrder = renderOrder + 1;
  g.add(front, back, left, right);

  const setBounds = (x: number, z: number, w: number, d: number, visible: boolean) => {
    g.visible = visible;
    if (!visible) return;
    g.position.set(x, 0, z);
    pad.scale.set(w, d, 1);
    front.scale.set(w, 1, thick);
    front.position.set(0, ey, d / 2 - thick / 2);
    back.scale.set(w, 1, thick);
    back.position.set(0, ey, -d / 2 + thick / 2);
    left.scale.set(thick, 1, d);
    left.position.set(-w / 2 + thick / 2, ey, 0);
    right.scale.set(thick, 1, d);
    right.position.set(w / 2 - thick / 2, ey, 0);
  };

  const setOpacity = (pAlpha: number, eAlpha: number) => {
    padMat.opacity = pAlpha;
    edgeMat.opacity = eAlpha;
    g.visible = pAlpha > 0.004 || eAlpha > 0.004;
  };

  return { group: g, setBounds, setOpacity };
}
