import type { MapLocation } from '../types/world';
import { getLocById, getLocChain } from './worldLogic';

export type LayerTransitionDirection = 'dive' | 'ascend' | 'lateral' | 'none';

export interface LayerTransitionMeta {
  direction: LayerTransitionDirection;
  fromDepth: number;
  toDepth: number;
  /** Percentage X (0..100) for transform-origin on the outer layer */
  focalOriginX: number;
  /** Percentage Y (0..100) for transform-origin on the outer layer */
  focalOriginY: number;
  /** ID of the anchor node on the shallower layer, if resolvable */
  focalLocId: string | null;
}

export interface CameraTransform {
  x: number;
  y: number;
  scale: number;
}

/**
 * Returns the 1-based depth of the map layer whose children have parentId.
 * - null -> Layer 1 (Galaxy / Tinh Đồ)
 * - Layer 1 location id -> Layer 2 (Planetary / Sector)
 * - Layer 2 location id -> Layer 3 (District / Academy)
 * - Layer 3 location id -> Layer 4 (Sub-venue / Dormitory wing)
 */
export function getLayerDepth(locations: MapLocation[], parentId: string | null): number {
  if (!parentId) return 1;
  const parent = getLocById(locations, parentId);
  if (parent) {
    return Math.min(5, parent.layer + 1);
  }
  return getLocChain(locations, parentId).length + 1;
}

function clampOriginPercent(value: number): number {
  if (!Number.isFinite(value)) return 50;
  return Math.max(12, Math.min(88, Math.round(value * 100) / 100));
}

/**
 * Finds the node on `shallowParentId`'s layer that is either `deepParentId` itself
 * or an ancestor of `deepParentId`, so zoom transitions anchor directly on that landmark.
 */
function findAnchorNodeInLayer(
  locations: MapLocation[],
  shallowParentId: string | null,
  deepParentId: string | null
): MapLocation | null {
  if (!deepParentId) return null;
  const chain = getLocChain(locations, deepParentId);
  for (const loc of chain) {
    if ((loc.parentId || null) === (shallowParentId || null)) {
      return loc;
    }
  }
  return getLocById(locations, deepParentId);
}

/**
 * Determines spatial transition direction and focal transform-origin when moving
 * from `fromParentId` to `toParentId` in MapView.
 */
export function resolveLayerTransition(
  locations: MapLocation[],
  fromParentId: string | null,
  toParentId: string | null,
  stageW = 1600,
  stageH = 1000
): LayerTransitionMeta {
  const fromDepth = getLayerDepth(locations, fromParentId);
  const toDepth = getLayerDepth(locations, toParentId);

  if (fromParentId === toParentId) {
    return {
      direction: 'none',
      fromDepth,
      toDepth,
      focalOriginX: 50,
      focalOriginY: 50,
      focalLocId: null,
    };
  }

  let direction: LayerTransitionDirection = 'lateral';
  let anchor: MapLocation | null = null;

  if (toDepth > fromDepth) {
    direction = 'dive';
    anchor = findAnchorNodeInLayer(locations, fromParentId, toParentId);
  } else if (toDepth < fromDepth) {
    direction = 'ascend';
    anchor = findAnchorNodeInLayer(locations, toParentId, fromParentId);
  } else {
    direction = 'lateral';
    anchor = getLocById(locations, toParentId);
  }

  const focalOriginX = anchor ? clampOriginPercent((anchor.x / stageW) * 100) : 50;
  const focalOriginY = anchor ? clampOriginPercent((anchor.y / stageH) * 100) : 50;

  return {
    direction,
    fromDepth,
    toDepth,
    focalOriginX,
    focalOriginY,
    focalLocId: anchor?.id ?? null,
  };
}

/**
 * Computes the centered, fitted camera transform for a given viewport and stage size.
 */
export function computeFittedCamera(
  viewportW: number,
  viewportH: number,
  stageW = 1600,
  stageH = 1000
): CameraTransform {
  const isNarrow = viewportW < 640;
  const padX = isNarrow ? 24 : 64;
  const padY = isNarrow ? 120 : 104;
  const scaleX = (viewportW - padX) / stageW;
  const scaleY = (viewportH - padY) / stageH;
  const minScale = isNarrow ? 0.24 : 0.45;
  const scale = Math.max(minScale, Math.min(1.08, Math.min(scaleX, scaleY)));
  return {
    scale,
    x: Math.round((viewportW - stageW * scale) / 2),
    y: Math.round((viewportH - stageH * scale) / 2),
  };
}

export interface TouchPoint {
  x: number;
  y: number;
}

export interface PinchSnapshot {
  dist: number;
  midX: number;
  midY: number;
}

/**
 * Extracts Euclidean finger distance and midpoint from two viewport-relative touch points.
 */
export function getPinchSnapshot(p1: TouchPoint, p2: TouchPoint): PinchSnapshot {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return {
    dist: Math.hypot(dx, dy),
    midX: (p1.x + p2.x) / 2,
    midY: (p1.y + p2.y) / 2,
  };
}

/**
 * Computes the next 2D camera transform for a two-finger pinch gesture.
 * Keeps the world point beneath `prev.mid` pinned directly beneath `curr.mid`
 * while scaling by `curr.dist / prev.dist`, clamped to `[minScale, maxScale]`.
 * Supports simultaneous pinch-zoom and two-finger pan without NaN or jumps.
 */
export function computePinchCamera(
  cam: CameraTransform,
  prev: PinchSnapshot,
  curr: PinchSnapshot,
  minScale: number,
  maxScale: number
): CameraTransform {
  if (
    !Number.isFinite(cam.scale) ||
    cam.scale <= 0 ||
    !Number.isFinite(cam.x) ||
    !Number.isFinite(cam.y) ||
    !Number.isFinite(prev.midX) ||
    !Number.isFinite(prev.midY) ||
    !Number.isFinite(curr.midX) ||
    !Number.isFinite(curr.midY)
  ) {
    return cam;
  }

  // Degenerate or nearly overlapping touches: avoid divide-by-zero and pan gently
  if (
    !Number.isFinite(prev.dist) ||
    !Number.isFinite(curr.dist) ||
    prev.dist < 8 ||
    curr.dist < 8
  ) {
    return {
      scale: cam.scale,
      x: cam.x + (curr.midX - prev.midX),
      y: cam.y + (curr.midY - prev.midY),
    };
  }

  const ratio = curr.dist / prev.dist;
  const nextScale = Math.max(minScale, Math.min(maxScale, cam.scale * ratio));
  const worldX = (prev.midX - cam.x) / cam.scale;
  const worldY = (prev.midY - cam.y) / cam.scale;

  return {
    scale: nextScale,
    x: curr.midX - worldX * nextScale,
    y: curr.midY - worldY * nextScale,
  };
}

