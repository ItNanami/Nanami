import test from 'node:test';
import assert from 'node:assert/strict';
import { getDefaultWorld } from '../data/defaultWorld';
import {
  buildMap3DNodes,
  computeLandmarkFocusCamera,
  getMap3DCameraPreset,
  MAP3D_ATMOSPHERES,
  MAP3D_TERRAIN_DEPTH,
  MAP3D_TERRAIN_WIDTH,
  resolveLandmarkArchetype,
  resolveLayerBiome,
  sampleTerrainElevation,
} from './map3dLogic';

test('resolveLayerBiome classifies every Star Empire layer into its matching 3D terrain biome', () => {
  const world = getDefaultWorld();
  assert.equal(resolveLayerBiome(null, world.locations), 'galactic-sector');
  assert.equal(resolveLayerBiome('de-tinh', world.locations), 'imperial-city');
  assert.equal(resolveLayerBiome('hoc-vien-prenn', world.locations), 'academy-campus');
  assert.equal(resolveLayerBiome('prenn-ky-tuc-xa', world.locations), 'academy-campus');
  assert.equal(resolveLayerBiome('hoang-cung', world.locations), 'noble-estate');
  assert.equal(resolveLayerBiome('khu-tu-dai', world.locations), 'noble-estate');
  assert.equal(resolveLayerBiome('khu-tang-duoi', world.locations), 'undercity');
  assert.equal(resolveLayerBiome('hanh-tinh-thuc-tap', world.locations), 'jungle-m09');
  assert.equal(resolveLayerBiome('hanh-tinh-nghi-duong', world.locations), 'ocean-azurea');
  assert.equal(resolveLayerBiome('ve-tinh-vo-phap', world.locations), 'asteroid-k47');
  assert.equal(resolveLayerBiome('vanh-dai-ngoai', world.locations), 'outer-rim');
  assert.equal(resolveLayerBiome('tien-tuyen', world.locations), 'red-zone');
});

test('ZERO duplicate 3D landmark archetypes among siblings in EVERY single region of all 73 locations', () => {
  const world = getDefaultWorld();
  const parentIds = new Set<string | null>([null]);
  for (const loc of world.locations) {
    if (world.locations.some((c) => c.parentId === loc.id)) {
      parentIds.add(loc.id);
    }
  }

  assert.ok(parentIds.size >= 16, `Expected at least 16 multi-location regions, got ${parentIds.size}`);

  for (const pid of parentIds) {
    const { nodes } = buildMap3DNodes(pid, world.locations, world.characters, world.factions);
    const seen = new Map<string, string>();
    for (const node of nodes) {
      const prev = seen.get(node.archetype);
      assert.equal(
        prev,
        undefined,
        `Duplicate 3D archetype "${node.archetype}" in region "${pid || 'root'}": "${prev}" and "${node.location.id}"`
      );
      seen.set(node.archetype, node.location.id);
    }
  }
});

test('resolveLandmarkArchetype assigns unique distinct models to key districts across Đế Tinh & Đô thị Tầng trên', () => {
  const world = getDefaultWorld();
  const byId = new Map(world.locations.map((l) => [l.id, l]));

  assert.equal(resolveLandmarkArchetype(byId.get('de-tinh')!), 'imperial-capital-world');
  assert.equal(resolveLandmarkArchetype(byId.get('hoang-cung')!), 'imperial-palace');
  assert.equal(resolveLandmarkArchetype(byId.get('khu-tu-dai')!), 'noble-chateau');
  assert.equal(resolveLandmarkArchetype(byId.get('hoc-vien-prenn')!), 'grand-academy');
  assert.equal(resolveLandmarkArchetype(byId.get('hoc-vien-lierre')!), 'tech-institute');
  assert.equal(resolveLandmarkArchetype(byId.get('hoc-vien-bouclier')!), 'military-citadel');
  assert.equal(resolveLandmarkArchetype(byId.get('tap-doan-duoc')!), 'pharma-lab');
  assert.equal(resolveLandmarkArchetype(byId.get('benh-vien-de-do')!), 'medical-complex');
  assert.equal(resolveLandmarkArchetype(byId.get('nha-hat-pha-le')!), 'crystal-opera');
  assert.equal(resolveLandmarkArchetype(byId.get('thap-quang-nao')!), 'broadcast-spire');
  assert.equal(resolveLandmarkArchetype(byId.get('trung-tam-tai-chinh')!), 'finance-citadel');
  assert.equal(resolveLandmarkArchetype(byId.get('vuc-tham-trung-sao')!), 'zerg-hive');
});

test('buildMap3DNodes builds wide bounded grounded landmarks, deduplicated routes, and subtree character counts', () => {
  const world = getDefaultWorld();
  const imperial = buildMap3DNodes('de-tinh', world.locations, world.characters, world.factions);

  assert.equal(imperial.biome, 'imperial-city');
  assert.equal(imperial.nodes.length, 8);
  assert.ok(imperial.routes.length >= 8);
  assert.ok(MAP3D_TERRAIN_WIDTH >= 34 && MAP3D_TERRAIN_DEPTH >= 24);

  const routeIds = new Set(imperial.routes.map((r) => r.id));
  assert.equal(routeIds.size, imperial.routes.length);

  for (const node of imperial.nodes) {
    assert.ok(Math.abs(node.x) <= MAP3D_TERRAIN_WIDTH * 0.45, `${node.location.id} x out of terrain bounds`);
    assert.ok(Math.abs(node.z) <= MAP3D_TERRAIN_DEPTH * 0.45, `${node.location.id} z out of terrain bounds`);
    assert.ok(Number.isFinite(node.y), `${node.location.id} y must be finite`);
    assert.ok(node.buildingHeight >= 1.5);
  }

  const prenhNode = imperial.nodes.find((n) => n.location.id === 'hoc-vien-prenn')!;
  assert.ok(prenhNode.childCount >= 6);
  assert.ok(prenhNode.characterCount >= 4);

  const focus = computeLandmarkFocusCamera(prenhNode);
  assert.equal(focus.target.x, prenhNode.x);
  assert.ok(focus.position.y > focus.target.y);
});

test('sampleTerrainElevation returns bounded finite relief across all biomes and atmospheres are configured', () => {
  for (const biome of [
    'galactic-sector',
    'imperial-city',
    'academy-campus',
    'noble-estate',
    'undercity',
    'jungle-m09',
    'ocean-azurea',
    'asteroid-k47',
    'outer-rim',
    'red-zone',
  ] as const) {
    const hCenter = sampleTerrainElevation(0, 0, biome);
    const hNorth = sampleTerrainElevation(0, -7.5, biome);
    assert.ok(Number.isFinite(hCenter) && Math.abs(hCenter) < 3.0);
    assert.ok(Number.isFinite(hNorth) && Math.abs(hNorth) < 3.0);
  }

  assert.equal(Object.keys(MAP3D_ATMOSPHERES).length, 3);
  assert.equal(getMap3DCameraPreset('overview').id, 'overview');
  assert.equal(getMap3DCameraPreset('topdown').position.y > 25, true);
});
