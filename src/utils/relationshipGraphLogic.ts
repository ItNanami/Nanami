export interface Point2D {
  x: number;
  y: number;
}

export interface CameraTransform {
  x: number;
  y: number;
  zoom: number;
}

export const GRAPH_WORLD_WIDTH = 1040;
export const GRAPH_WORLD_HEIGHT = 760;
export const MIN_GRAPH_ZOOM = 0.35;
export const MAX_GRAPH_ZOOM = 2.4;

export function clampGraphZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1;
  return Math.max(MIN_GRAPH_ZOOM, Math.min(MAX_GRAPH_ZOOM, Number(zoom.toFixed(3))));
}

/**
 * Generates a spacious circular layout in virtual world coordinates so nodes,
 * nameplates, and curved relationship labels never collide even on small screens.
 */
export function computeCircularGraphLayout(
  ids: string[],
  worldWidth = GRAPH_WORLD_WIDTH,
  worldHeight = GRAPH_WORLD_HEIGHT
): Record<string, Point2D> {
  const cx = worldWidth / 2;
  const cy = worldHeight / 2;
  const count = Math.max(1, ids.length);
  const baseRadius = count <= 4 ? 190 : count <= 8 ? 255 : Math.min(340, 220 + count * 12);
  const rx = Math.min(worldWidth / 2 - 130, baseRadius * 1.12);
  const ry = Math.min(worldHeight / 2 - 110, baseRadius);

  const next: Record<string, Point2D> = {};
  ids.forEach((id, i) => {
    const angle = (2 * Math.PI * i) / count - Math.PI / 2;
    next[id] = {
      x: Math.round(cx + rx * Math.cos(angle)),
      y: Math.round(cy + ry * Math.sin(angle)),
    };
  });
  return next;
}

/**
 * Computes a camera transform (pan x/y + zoom) that cleanly fits all node
 * bounding boxes inside the given viewport dimensions with comfortable margins.
 */
export function computeFitCamera(
  positions: Record<string, Point2D>,
  viewportWidth: number,
  viewportHeight: number,
  padding = 96
): CameraTransform {
  const vw = Math.max(240, viewportWidth);
  const vh = Math.max(220, viewportHeight);
  const pts = Object.values(positions);

  if (pts.length === 0) {
    return {
      x: Math.round(vw / 2 - GRAPH_WORLD_WIDTH / 2),
      y: Math.round(vh / 2 - GRAPH_WORLD_HEIGHT / 2),
      zoom: 1,
    };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  // Account for node circle radius + outward nameplate width/height
  const contentW = Math.max(240, maxX - minX + padding * 2);
  const contentH = Math.max(220, maxY - minY + padding * 2);
  const fitZoom = clampGraphZoom(Math.min(1.05, vw / contentW, vh / contentH));
  const contentCenterX = (minX + maxX) / 2;
  const contentCenterY = (minY + maxY) / 2;

  return {
    x: Math.round(vw / 2 - contentCenterX * fitZoom),
    y: Math.round(vh / 2 - contentCenterY * fitZoom),
    zoom: fitZoom,
  };
}

/**
 * Converts viewport-local screen coordinates into graph world coordinates.
 */
export function screenToWorld(
  screenX: number,
  screenY: number,
  camera: CameraTransform
): Point2D {
  const safeZoom = camera.zoom > 0 ? camera.zoom : 1;
  return {
    x: (screenX - camera.x) / safeZoom,
    y: (screenY - camera.y) / safeZoom,
  };
}

/**
 * Zooms the camera while keeping the anchor screen point pinned to the same world spot.
 */
export function zoomAroundPoint(
  camera: CameraTransform,
  nextZoomRaw: number,
  anchorScreenX: number,
  anchorScreenY: number
): CameraTransform {
  const nextZoom = clampGraphZoom(nextZoomRaw);
  const worldPt = screenToWorld(anchorScreenX, anchorScreenY, camera);
  return {
    x: Math.round(anchorScreenX - worldPt.x * nextZoom),
    y: Math.round(anchorScreenY - worldPt.y * nextZoom),
    zoom: nextZoom,
  };
}
