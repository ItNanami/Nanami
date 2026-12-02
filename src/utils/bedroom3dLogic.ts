import type {
  BedroomLightingMood,
  CharacterAvatarPose,
  CharacterBedroom,
  PlacedFurnitureItem,
} from '../types/world';
import { FURNITURE_BY_ID, type FurnitureCatalogItem } from '../data/bedroomCatalog';
import { getRotatedDimensions } from './bedroomLogic';

export const BEDROOM_TILE_SIZE = 1.0;
export const BEDROOM_WALL_HEIGHT = 2.9;
export const BEDROOM_WALL_THICKNESS = 0.24;

export type BedroomCameraPresetId = 'iso' | 'wide' | 'corner' | 'topdown';

export interface BedroomCameraPreset {
  id: BedroomCameraPresetId | 'focus';
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export interface BedroomWorldTransform {
  x: number;
  z: number;
  rotY: number;
  footprintW: number;
  footprintH: number;
}

export interface AnchoredAvatarWorldPose {
  x: number;
  y: number;
  z: number;
  rotY: number;
  pose: CharacterAvatarPose;
}

export interface Bedroom3DLightingSpec {
  mood: BedroomLightingMood;
  bgColor: string;
  fogColor: string;
  keyColor: string;
  keyIntensity: number;
  keyPosition: [number, number, number];
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  windowGlowColor: string;
  windowGlowIntensity: number;
  lampColor: string;
  lampIntensity: number;
  exposure: number;
}

/**
 * Maps a 2D bedroom tile origin (x, y) and rotated footprint to centered 3D world coordinates.
 * Room spans X in [-cols/2, +cols/2] and Z in [-rows/2, +rows/2].
 * Back wall (window) sits at Z = -rows/2; Front wall (door) sits at Z = +rows/2.
 */
export function tileToWorldCenter(
  tileX: number,
  tileY: number,
  baseW: number,
  baseH: number,
  rotation: 0 | 90 | 180 | 270,
  cols: number,
  rows: number
): BedroomWorldTransform {
  const dims = getRotatedDimensions(baseW, baseH, rotation);
  return {
    x: (tileX + dims.w / 2 - cols / 2) * BEDROOM_TILE_SIZE,
    z: (tileY + dims.h / 2 - rows / 2) * BEDROOM_TILE_SIZE,
    rotY: -(rotation * Math.PI) / 180,
    footprintW: dims.w * BEDROOM_TILE_SIZE,
    footprintH: dims.h * BEDROOM_TILE_SIZE,
  };
}

/**
 * Computes exact 3D world position, elevation, and heading when a character is anchored
 * onto a mountable furniture item (bed, chair, sofa, kotatsu, piano, spa tub, plush nest).
 */
export function computeAnchoredAvatarWorldPose(
  item: PlacedFurnitureItem,
  catalogItem: FurnitureCatalogItem,
  cols: number,
  rows: number
): AnchoredAvatarWorldPose {
  const center = tileToWorldCenter(
    item.x,
    item.y,
    catalogItem.w,
    catalogItem.h,
    item.rotation,
    cols,
    rows
  );
  const mount = catalogItem.mount;
  if (!mount) {
    return {
      x: center.x,
      y: 0,
      z: center.z,
      rotY: 0,
      pose: 'stand',
    };
  }

  const [lx, ly, lz] = mount.localOffset;
  const cos = Math.cos(center.rotY);
  const sin = Math.sin(center.rotY);

  return {
    x: center.x + lx * cos + lz * sin,
    y: ly,
    z: center.z - lx * sin + lz * cos,
    rotY: center.rotY + mount.localRotY,
    pose: mount.pose,
  };
}

/**
 * Computes a close-up camera framing from the open cutaway side (+X, +Z) focused on a specific 3D point.
 */
export function computeFocusCameraPreset(
  focusX: number,
  focusY: number,
  focusZ: number
): BedroomCameraPreset {
  return {
    id: 'focus',
    label: 'Cận cảnh',
    position: [focusX + 2.45, focusY + 1.85, focusZ + 2.65],
    target: [focusX, focusY + 0.32, focusZ],
    fov: 34,
  };
}

/**
 * Inverse mapping: converts a 3D world point (wx, wz) on the floor plane into
 * continuous top-left tile coordinates for a furniture footprint.
 */
export function worldToTileOrigin(
  worldX: number,
  worldZ: number,
  baseW: number,
  baseH: number,
  rotation: 0 | 90 | 180 | 270,
  cols: number,
  rows: number
): { tx: number; ty: number } {
  const dims = getRotatedDimensions(baseW, baseH, rotation);
  const tileCenterX = worldX / BEDROOM_TILE_SIZE + cols / 2;
  const tileCenterY = worldZ / BEDROOM_TILE_SIZE + rows / 2;
  return {
    tx: tileCenterX - dims.w / 2,
    ty: tileCenterY - dims.h / 2,
  };
}

/**
 * Converts a single 3D floor-plane point (wx, wz) into continuous tile coordinates (tx, ty).
 */
export function worldPointToTile(
  worldX: number,
  worldZ: number,
  cols: number,
  rows: number
): { tx: number; ty: number } {
  return {
    tx: worldX / BEDROOM_TILE_SIZE + cols / 2,
    ty: worldZ / BEDROOM_TILE_SIZE + rows / 2,
  };
}

/**
 * Computes well-framed 3D camera presets scaled automatically to room dimensions (10x8 up to 14x10).
 * Camera stays strictly on the cutaway open side (+X, +Z) for hero views so full-height back (-Z)
 * and left (-X) walls frame the interior like an architectural dollhouse diorama.
 */
export function getBedroomCameraPreset(
  presetId: BedroomCameraPresetId,
  cols: number,
  rows: number
): BedroomCameraPreset {
  const span = Math.max(cols, rows);
  const scale = span / 11;

  switch (presetId) {
    case 'iso':
      return {
        id: 'iso',
        label: 'Góc 3/4',
        position: [10.4 * scale, 9.2 * scale, 11.2 * scale],
        target: [-0.25, 0.55, -0.2],
        fov: 38,
      };
    case 'wide':
      return {
        id: 'wide',
        label: 'Toàn cảnh',
        position: [13.2 * scale, 11.4 * scale, 13.6 * scale],
        target: [0, 0.45, 0],
        fov: 40,
      };
    case 'corner':
      return {
        id: 'corner',
        label: 'Cận cửa sổ',
        position: [6.8 * scale, 4.6 * scale, 9.6 * scale],
        target: [-0.9, 0.95, -rows * 0.2],
        fov: 42,
      };
    case 'topdown':
      return {
        id: 'topdown',
        label: 'Chiếu bằng',
        position: [0.2, 16.5 * scale, 2.2 * scale],
        target: [0, 0, 0],
        fov: 36,
      };
  }
}

export const BEDROOM_CAMERA_PRESETS: { id: BedroomCameraPresetId; label: string }[] = [
  { id: 'iso', label: 'Góc 3/4' },
  { id: 'wide', label: 'Toàn cảnh' },
  { id: 'corner', label: 'Cận cửa sổ' },
  { id: 'topdown', label: 'Chiếu bằng' },
];

export function getBedroom3DLightingSpec(mood: BedroomLightingMood): Bedroom3DLightingSpec {
  switch (mood) {
    case 'cozy':
      return {
        mood,
        bgColor: '#0c0a15',
        fogColor: '#0c0a15',
        keyColor: '#ffcb85',
        keyIntensity: 1.75,
        keyPosition: [7, 13, 8],
        hemiSkyColor: '#7a5e9e',
        hemiGroundColor: '#261812',
        hemiIntensity: 0.78,
        rimColor: '#fbbf24',
        rimIntensity: 0.8,
        windowGlowColor: '#fde68a',
        windowGlowIntensity: 0.82,
        lampColor: '#ffc470',
        lampIntensity: 2.8,
        exposure: 1.04,
      };
    case 'sunset':
      return {
        mood,
        bgColor: '#130a18',
        fogColor: '#130a18',
        keyColor: '#ff8e72',
        keyIntensity: 1.85,
        keyPosition: [6, 11, -7],
        hemiSkyColor: '#c06c84',
        hemiGroundColor: '#1e1224',
        hemiIntensity: 0.78,
        rimColor: '#fda4af',
        rimIntensity: 0.95,
        windowGlowColor: '#fb7185',
        windowGlowIntensity: 1.0,
        lampColor: '#ffad99',
        lampIntensity: 2.6,
        exposure: 1.04,
      };
    case 'daylight':
      return {
        mood,
        bgColor: '#0c1829',
        fogColor: '#0c1829',
        keyColor: '#fff5e0',
        keyIntensity: 2.25,
        keyPosition: [8, 15, 6],
        hemiSkyColor: '#bae6fd',
        hemiGroundColor: '#362d26',
        hemiIntensity: 1.05,
        rimColor: '#7dd3fc',
        rimIntensity: 0.75,
        windowGlowColor: '#e0f2fe',
        windowGlowIntensity: 1.08,
        lampColor: '#fef3c7',
        lampIntensity: 1.4,
        exposure: 1.08,
      };
    case 'neon':
      return {
        mood,
        bgColor: '#0d0716',
        fogColor: '#0d0716',
        keyColor: '#c084fc',
        keyIntensity: 1.45,
        keyPosition: [8, 12, 8],
        hemiSkyColor: '#9333ea',
        hemiGroundColor: '#190d22',
        hemiIntensity: 0.8,
        rimColor: '#22d3ee',
        rimIntensity: 1.15,
        windowGlowColor: '#e879f9',
        windowGlowIntensity: 0.98,
        lampColor: '#f0abfc',
        lampIntensity: 2.8,
        exposure: 1.02,
      };
    case 'starlight':
    default:
      return {
        mood: 'starlight',
        bgColor: '#070d1b',
        fogColor: '#070d1b',
        keyColor: '#c7e0ff',
        keyIntensity: 1.65,
        keyPosition: [8, 14, 9],
        hemiSkyColor: '#60a5fa',
        hemiGroundColor: '#161b2a',
        hemiIntensity: 0.82,
        rimColor: '#38bdf8',
        rimIntensity: 0.88,
        windowGlowColor: '#7dd3fc',
        windowGlowIntensity: 0.92,
        lampColor: '#93c5fd',
        lampIntensity: 2.5,
        exposure: 1.04,
      };
  }
}

export interface EffectiveRoomLighting {
  bgColor: string;
  fogColor: string;
  keyColor: string;
  keyIntensity: number;
  keyPosition: [number, number, number];
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  environmentIntensity: number;
  trimEmissiveIntensity: number;
  windowGlowColor: string;
  windowGlowIntensity: number;
  lampColor: string;
  lampPointIntensity: number;
  exposure: number;
  poweredLightCount: number;
  totalLightCount: number;
}

/**
 * Computes effective 3D scene lighting factoring in both the master room lights switch
 * (`roomLightsOn`) and individual powered lamps/screens/bedside lights in the bedroom.
 * When `roomLightsOn === false`, ceiling fill and IBL dim sharply so the room turns dark,
 * while individual switched-on lamps cast rich warm/cyan local pools across the floor.
 */
export function computeEffectiveRoomLighting(
  mood: BedroomLightingMood,
  roomLightsOn: boolean,
  items: PlacedFurnitureItem[]
): EffectiveRoomLighting {
  const base = getBedroom3DLightingSpec(mood);
  let totalLightCount = 0;
  let poweredLightCount = 0;

  for (const it of items) {
    const cat = FURNITURE_BY_ID[it.catalogId];
    const isLightSource = Boolean(cat?.emitsLight || it.catalogId === 'nightstand');
    if (isLightSource) {
      totalLightCount += 1;
      if (it.isPoweredOn !== false) {
        poweredLightCount += 1;
      }
    }
  }

  const lampFraction = totalLightCount > 0 ? poweredLightCount / totalLightCount : 1;

  if (roomLightsOn) {
    const keyScale = 0.72 + 0.28 * lampFraction;
    const hemiScale = 0.76 + 0.24 * lampFraction;
    const envScale = 0.72 + 0.28 * lampFraction;
    return {
      bgColor: base.bgColor,
      fogColor: base.fogColor,
      keyColor: base.keyColor,
      keyIntensity: Number((base.keyIntensity * keyScale).toFixed(3)),
      keyPosition: base.keyPosition,
      hemiSkyColor: base.hemiSkyColor,
      hemiGroundColor: base.hemiGroundColor,
      hemiIntensity: Number((base.hemiIntensity * hemiScale).toFixed(3)),
      rimColor: base.rimColor,
      rimIntensity: Number((base.rimIntensity * (0.78 + 0.22 * lampFraction)).toFixed(3)),
      environmentIntensity: Number((0.52 * envScale).toFixed(3)),
      trimEmissiveIntensity: 1.05,
      windowGlowColor: base.windowGlowColor,
      windowGlowIntensity: base.windowGlowIntensity,
      lampColor: base.lampColor,
      lampPointIntensity: base.lampIntensity,
      exposure: base.exposure,
      poweredLightCount,
      totalLightCount,
    };
  }

  // Master room lights OFF -> dramatic dark-room ambiance with optional local lamp pools
  const hasAnyLampOn = poweredLightCount > 0;
  return {
    bgColor: '#02050c',
    fogColor: '#02050c',
    keyColor: '#3b5280',
    keyIntensity: hasAnyLampOn ? 0.22 : 0.12,
    keyPosition: base.keyPosition,
    hemiSkyColor: '#1c2b4a',
    hemiGroundColor: '#04060c',
    hemiIntensity: hasAnyLampOn ? 0.18 : 0.1,
    rimColor: '#1e3a5f',
    rimIntensity: hasAnyLampOn ? 0.24 : 0.14,
    environmentIntensity: hasAnyLampOn ? 0.13 : 0.07,
    trimEmissiveIntensity: hasAnyLampOn ? 0.2 : 0.12,
    windowGlowColor: base.windowGlowColor,
    windowGlowIntensity: hasAnyLampOn ? 0.44 : 0.32,
    lampColor: base.lampColor,
    lampPointIntensity: Number((base.lampIntensity * 1.65).toFixed(3)),
    exposure: hasAnyLampOn ? 0.88 : 0.78,
    poweredLightCount,
    totalLightCount,
  };
}

/**
 * Frame-rate-independent exponential scalar damping (equivalent to THREE.MathUtils.damp).
 * Guarantees identical animation speed on 60Hz, 120Hz, and variable frame rates.
 */
export function dampScalar(
  current: number,
  target: number,
  lambda: number,
  dt: number
): number {
  if (dt <= 0 || lambda <= 0) return current;
  const diff = target - current;
  if (Math.abs(diff) < 1e-4) return target;
  const factor = 1 - Math.exp(-lambda * dt);
  const next = current + diff * factor;
  return Math.abs(target - next) < 1e-4 ? target : next;
}

/**
 * Shortest-path angular exponential damping in radians (wraps cleanly across -PI / +PI).
 */
export function dampAngle(
  current: number,
  target: number,
  lambda: number,
  dt: number
): number {
  if (dt <= 0 || lambda <= 0) return current;
  let delta = (target - current) % (Math.PI * 2);
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  if (Math.abs(delta) < 1e-4) return target;
  const factor = 1 - Math.exp(-lambda * dt);
  const next = current + delta * factor;
  return Math.abs(delta * (1 - factor)) < 1e-4 ? target : next;
}

export interface BedroomStructuralKeyInput {
  bedroom: CharacterBedroom;
  templateId: string;
  floorThemeId: string;
  wallThemeId: string;
}

/**
 * Produces a deterministic signature of ONLY the 3D bedroom properties that require rebuilding
 * room architecture or base furniture geometry. Deliberately EXCLUDES all interactive state
 * updated in-place at 60fps with zero scene rebuilds:
 * - selectedItemId, hover state, editMode, showGrid
 * - item.isOpen, item.isPoweredOn, item.x, item.y, item.rotation
 * - small prop interactions (sp.isActive) and prop additions/removals once custom props exist
 * - character avatar visibility, position, furniture mounting (avatarAnchorItemId), and pose
 * - roomLightsOn, lightingMood, roomName, scentDiffuser, privacyNote, updatedAt
 */
export function computeBedroomStructuralKey(input: BedroomStructuralKeyInput): string {
  const { bedroom, templateId, floorThemeId, wallThemeId } = input;

  const itemsPart = bedroom.items
    .map((it) => {
      const hasCustomProps = (it.storedProps?.length || 0) > 0 ? 1 : 0;
      return `${it.id}|${it.catalogId}|${it.colorVariant || ''}|${it.customLabel || ''}|${hasCustomProps}`;
    })
    .join(';');

  return `${bedroom.id}#${templateId}#${floorThemeId}#${wallThemeId}#${itemsPart}`;
}


