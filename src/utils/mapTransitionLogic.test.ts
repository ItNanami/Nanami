import test from 'node:test';
import assert from 'node:assert/strict';
import { getDefaultWorld } from '../data/defaultWorld';
import {
  computeFittedCamera,
  computePinchCamera,
  getLayerDepth,
  getPinchSnapshot,
  resolveLayerTransition,
} from './mapTransitionLogic';

test('getLayerDepth maps null and hierarchical parents to 1..4 layer depths', () => {
  const { locations } = getDefaultWorld();
  assert.equal(getLayerDepth(locations, null), 1);
  assert.equal(getLayerDepth(locations, 'de-tinh'), 2);
  assert.equal(getLayerDepth(locations, 'do-thi-tang-tren'), 3);
  assert.equal(getLayerDepth(locations, 'pho-thuong-mai'), 4);
});

test('resolveLayerTransition detects dive, ascend, lateral, and none with accurate focal origins', () => {
  const { locations } = getDefaultWorld();
  const deTinh = locations.find((l) => l.id === 'de-tinh')!;

  // 1. Same layer -> none
  const same = resolveLayerTransition(locations, null, null);
  assert.equal(same.direction, 'none');

  // 2. Dive from Layer 1 -> Layer 2 (Đế Tinh) anchors on Đế Tinh's stage position
  const diveL2 = resolveLayerTransition(locations, null, 'de-tinh', 1600, 1000);
  assert.equal(diveL2.direction, 'dive');
  assert.equal(diveL2.fromDepth, 1);
  assert.equal(diveL2.toDepth, 2);
  assert.equal(diveL2.focalLocId, 'de-tinh');
  assert.equal(
    diveL2.focalOriginX,
    Math.max(12, Math.min(88, Math.round((deTinh.x / 1600) * 10000) / 100))
  );
  assert.equal(
    diveL2.focalOriginY,
    Math.max(12, Math.min(88, Math.round((deTinh.y / 1000) * 10000) / 100))
  );

  // 3. Multi-level ascend from Layer 4 (pho-thuong-mai) straight back to Layer 1 (null)
  // should anchor on Đế Tinh (the Layer 1 ancestor)
  const ascendRoot = resolveLayerTransition(locations, 'pho-thuong-mai', null, 1600, 1000);
  assert.equal(ascendRoot.direction, 'ascend');
  assert.equal(ascendRoot.fromDepth, 4);
  assert.equal(ascendRoot.toDepth, 1);
  assert.equal(ascendRoot.focalLocId, 'de-tinh');

  // 4. Lateral jump between sibling Layer 3 hubs (Học viện Prenn -> Đô Thị Tầng Trên)
  const lateral = resolveLayerTransition(
    locations,
    'hoc-vien-prenn',
    'do-thi-tang-tren',
    1600,
    1000
  );
  assert.equal(lateral.direction, 'lateral');
  assert.equal(lateral.fromDepth, 3);
  assert.equal(lateral.toDepth, 3);
});

test('computeFittedCamera centers stage cleanly on desktop and mobile viewports', () => {
  const desktop = computeFittedCamera(1152, 820, 1600, 1000);
  assert.ok(desktop.scale >= 0.45 && desktop.scale <= 1.08);
  assert.equal(desktop.x, Math.round((1152 - 1600 * desktop.scale) / 2));
  assert.equal(desktop.y, Math.round((820 - 1000 * desktop.scale) / 2));

  const mobile = computeFittedCamera(390, 740, 1600, 1000);
  assert.ok(mobile.scale >= 0.24 && mobile.scale <= 1.08);
});

test('computePinchCamera zooms around focal midpoint and supports simultaneous pan', () => {
  const initial = { x: 40, y: 80, scale: 0.5 };
  const prev = getPinchSnapshot({ x: 150, y: 200 }, { x: 250, y: 200 }); // dist=100, mid=(200,200)
  const curr = getPinchSnapshot({ x: 100, y: 200 }, { x: 300, y: 200 }); // dist=200, mid=(200,200)

  const zoomedIn = computePinchCamera(initial, prev, curr, 0.24, 2.4);
  assert.equal(zoomedIn.scale, 1.0);
  // World coordinate under (200, 200) before zoom: ((200-40)/0.5, (200-80)/0.5) = (320, 240)
  // After zoom to scale=1.0, (320, 240) must remain at screen (200, 200) -> x = -120, y = -40
  assert.equal(zoomedIn.x, -120);
  assert.equal(zoomedIn.y, -40);

  // Simultaneous pan + pinch-in
  const panned = getPinchSnapshot({ x: 190, y: 260 }, { x: 290, y: 260 }); // dist=100, mid=(240,260)
  const zoomedOutAndPanned = computePinchCamera(zoomedIn, curr, panned, 0.24, 2.4);
  assert.equal(zoomedOutAndPanned.scale, 0.5);
  // Anchor world point (320, 240) is now pinned at screen (240, 260)
  assert.equal(zoomedOutAndPanned.x, 240 - 320 * 0.5);
  assert.equal(zoomedOutAndPanned.y, 260 - 240 * 0.5);
});

test('computePinchCamera clamps scale bounds and guards degenerate touch distances', () => {
  const initial = { x: 10, y: 20, scale: 0.5 };
  const prev = getPinchSnapshot({ x: 100, y: 100 }, { x: 200, y: 100 });

  // Extreme pinch-out clamps at maxScale
  const huge = getPinchSnapshot({ x: 0, y: 100 }, { x: 2000, y: 100 });
  const clampedMax = computePinchCamera(initial, prev, huge, 0.24, 2.4);
  assert.equal(clampedMax.scale, 2.4);

  // Extreme pinch-in clamps at minScale
  const tiny = getPinchSnapshot({ x: 145, y: 100 }, { x: 155, y: 100 });
  const clampedMin = computePinchCamera(initial, prev, tiny, 0.24, 2.4);
  assert.equal(clampedMin.scale, 0.24);

  // Zero-distance touches never produce NaN/Infinity and still pan cleanly
  const zeroA = getPinchSnapshot({ x: 100, y: 100 }, { x: 100, y: 100 });
  const zeroB = getPinchSnapshot({ x: 130, y: 120 }, { x: 130, y: 120 });
  const guarded = computePinchCamera(initial, zeroA, zeroB, 0.24, 2.4);
  assert.equal(guarded.scale, 0.5);
  assert.equal(guarded.x, 40);
  assert.equal(guarded.y, 40);
  assert.ok(Number.isFinite(guarded.x) && Number.isFinite(guarded.y));
});

