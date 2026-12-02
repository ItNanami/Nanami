import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampGraphZoom,
  computeCircularGraphLayout,
  computeFitCamera,
  screenToWorld,
  zoomAroundPoint,
} from './relationshipGraphLogic';

test('computeCircularGraphLayout spaces nodes cleanly in virtual world coordinates', () => {
  const ids = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'];
  const layout = computeCircularGraphLayout(ids);
  assert.equal(Object.keys(layout).length, 7);

  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = layout[ids[i]];
      const b = layout[ids[j]];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      assert.ok(dist >= 160, `Nodes ${ids[i]} and ${ids[j]} should have generous spacing, got ${dist}`);
    }
  }
});

test('computeFitCamera fits all nodes inside both narrow mobile and desktop viewports', () => {
  const ids = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'];
  const layout = computeCircularGraphLayout(ids);

  const mobileCam = computeFitCamera(layout, 390, 560);
  assert.ok(mobileCam.zoom >= 0.35 && mobileCam.zoom <= 0.75);
  for (const p of Object.values(layout)) {
    const sx = p.x * mobileCam.zoom + mobileCam.x;
    const sy = p.y * mobileCam.zoom + mobileCam.y;
    assert.ok(sx >= 12 && sx <= 378, `Mobile x=${sx} must stay inside 390px viewport`);
    assert.ok(sy >= 12 && sy <= 548, `Mobile y=${sy} must stay inside 560px viewport`);
  }

  const desktopCam = computeFitCamera(layout, 1080, 720);
  assert.ok(desktopCam.zoom >= 0.8 && desktopCam.zoom <= 1.05);
});

test('screenToWorld and zoomAroundPoint preserve anchor coordinates and clamp zoom', () => {
  assert.equal(clampGraphZoom(0.05), 0.35);
  assert.equal(clampGraphZoom(9.5), 2.4);

  const start = { x: 40, y: -25, zoom: 0.6 };
  const anchorX = 195;
  const anchorY = 280;
  const beforeWorld = screenToWorld(anchorX, anchorY, start);
  const zoomed = zoomAroundPoint(start, 1.2, anchorX, anchorY);
  const afterWorld = screenToWorld(anchorX, anchorY, zoomed);

  assert.ok(Math.abs(beforeWorld.x - afterWorld.x) < 1.5);
  assert.ok(Math.abs(beforeWorld.y - afterWorld.y) < 1.5);
});
