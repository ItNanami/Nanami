import assert from 'node:assert/strict';
import test from 'node:test';
import { getDefaultWorld } from '../data/defaultWorld';
import { migrateWorldDefaults } from './worldLogic';
import {
  BROADCAST_TOWER_CONFIG,
  BROADCAST_TOWER_HOTSPOTS,
  buildMediaIdolCharacterTokens,
  IDOL_STAGE_CONFIG,
  IDOL_STAGE_HOTSPOTS,
  isGrandBroadcastTowerLocation,
  isGrandIdolStageLocation,
  isGrandMediaIdolLocation,
} from './mediaIdolLogic';

test('thap-quang-nao splits into 2 Layer 4 grand open-hall maps: Broadcast Tower and 360° Idol Stage', () => {
  const world = getDefaultWorld();
  const broadcast = world.locations.find((l) => l.id === 'trung-tam-truyen-thong-quang-nao');
  const idol = world.locations.find((l) => l.id === 'san-khau-idol-360');

  assert.ok(broadcast, 'trung-tam-truyen-thong-quang-nao should exist in defaultWorld');
  assert.ok(idol, 'san-khau-idol-360 should exist in defaultWorld');
  assert.equal(broadcast.parentId, 'thap-quang-nao');
  assert.equal(idol.parentId, 'thap-quang-nao');
  assert.equal(broadcast.layer, 4);
  assert.equal(idol.layer, 4);

  assert.equal(isGrandBroadcastTowerLocation(broadcast), true);
  assert.equal(isGrandIdolStageLocation(broadcast), false);
  assert.equal(isGrandIdolStageLocation(idol), true);
  assert.equal(isGrandBroadcastTowerLocation(idol), false);
  assert.equal(isGrandMediaIdolLocation(broadcast), true);
  assert.equal(isGrandMediaIdolLocation(idol), true);

  const unrelated = world.locations.find((l) => l.id === 'bao-tang-di-vat-co');
  assert.equal(isGrandMediaIdolLocation(unrelated), false);
});

test('both Broadcast Tower and 360° Idol Stage have expansive wide dimensions and 6 in-bounds hotspots', () => {
  assert.ok(BROADCAST_TOWER_CONFIG.width >= 54 && BROADCAST_TOWER_CONFIG.depth >= 42);
  assert.ok(IDOL_STAGE_CONFIG.width >= 56 && IDOL_STAGE_CONFIG.depth >= 48);
  assert.equal(BROADCAST_TOWER_HOTSPOTS.length, 6);
  assert.equal(IDOL_STAGE_HOTSPOTS.length, 6);

  const btHalfW = BROADCAST_TOWER_CONFIG.width / 2;
  const btHalfD = BROADCAST_TOWER_CONFIG.depth / 2;
  for (const hs of BROADCAST_TOWER_HOTSPOTS) {
    assert.ok(Math.abs(hs.pos[0]) < btHalfW, `Broadcast hotspot ${hs.id} X inside bounds`);
    assert.ok(Math.abs(hs.pos[2]) < btHalfD, `Broadcast hotspot ${hs.id} Z inside bounds`);
    assert.ok(hs.pos[1] > 0 && hs.pos[1] < BROADCAST_TOWER_CONFIG.domeHeight);
  }

  const idHalfW = IDOL_STAGE_CONFIG.width / 2;
  const idHalfD = IDOL_STAGE_CONFIG.depth / 2;
  for (const hs of IDOL_STAGE_HOTSPOTS) {
    assert.ok(Math.abs(hs.pos[0]) < idHalfW, `Idol hotspot ${hs.id} X inside bounds`);
    assert.ok(Math.abs(hs.pos[2]) < idHalfD, `Idol hotspot ${hs.id} Z inside bounds`);
    assert.ok(hs.pos[1] > 0 && hs.pos[1] < IDOL_STAGE_CONFIG.domeHeight);
  }
});

test('buildMediaIdolCharacterTokens clamps saved [x, z] coordinates safely inside wide hall bounds', () => {
  const world = getDefaultWorld();
  const sampleChar = world.characters[0];
  const movedChars = world.characters.map((c, idx) =>
    idx === 0 ? { ...c, locationId: 'san-khau-idol-360' } : c
  );

  const tokens = buildMediaIdolCharacterTokens(
    'idol',
    'san-khau-idol-360',
    world.locations,
    movedChars,
    false,
    {
      'int:san-khau-idol-360': {
        [sampleChar.id]: [999, -999],
      },
    }
  );

  assert.equal(tokens.length, 1);
  assert.ok(tokens[0].initialPos[0] <= IDOL_STAGE_CONFIG.width / 2 - 2.4);
  assert.ok(tokens[0].initialPos[1] >= -(IDOL_STAGE_CONFIG.depth / 2 - 2.4));
});

test('migrateWorldDefaults automatically adds Broadcast Tower and 360° Idol Stage to legacy saved worlds', () => {
  const fullWorld = getDefaultWorld();
  const legacyWorld = {
    ...fullWorld,
    locations: fullWorld.locations.filter(
      (l) => l.id !== 'trung-tam-truyen-thong-quang-nao' && l.id !== 'san-khau-idol-360'
    ),
  };

  const migrated = migrateWorldDefaults(legacyWorld, fullWorld.locations);
  assert.ok(migrated.locations.some((l) => l.id === 'trung-tam-truyen-thong-quang-nao'));
  assert.ok(migrated.locations.some((l) => l.id === 'san-khau-idol-360'));
});
