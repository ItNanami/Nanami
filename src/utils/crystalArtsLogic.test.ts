import assert from 'node:assert/strict';
import test from 'node:test';
import { getDefaultWorld } from '../data/defaultWorld';
import { migrateWorldDefaults } from './worldLogic';
import {
  buildCrystalArtsCharacterTokens,
  CRYSTAL_OPERA_CONFIG,
  CRYSTAL_OPERA_HOTSPOTS,
  isGrandCrystalArtsLocation,
  isGrandCrystalOperaLocation,
  isGrandRelicMuseumLocation,
  RELIC_MUSEUM_CONFIG,
  RELIC_MUSEUM_HOTSPOTS,
} from './crystalArtsLogic';

test('nha-hat-pha-le splits into 2 Layer 4 grand open-hall maps: Opera House and Relics Museum', () => {
  const world = getDefaultWorld();
  const opera = world.locations.find((l) => l.id === 'thinh-phong-nha-hat-pha-le');
  const museum = world.locations.find((l) => l.id === 'bao-tang-di-vat-co');

  assert.ok(opera, 'thinh-phong-nha-hat-pha-le should exist in defaultWorld');
  assert.ok(museum, 'bao-tang-di-vat-co should exist in defaultWorld');
  assert.equal(opera.parentId, 'nha-hat-pha-le');
  assert.equal(museum.parentId, 'nha-hat-pha-le');
  assert.equal(opera.layer, 4);
  assert.equal(museum.layer, 4);

  assert.equal(isGrandCrystalOperaLocation(opera), true);
  assert.equal(isGrandRelicMuseumLocation(opera), false);
  assert.equal(isGrandRelicMuseumLocation(museum), true);
  assert.equal(isGrandCrystalOperaLocation(museum), false);
  assert.equal(isGrandCrystalArtsLocation(opera), true);
  assert.equal(isGrandCrystalArtsLocation(museum), true);

  const unrelated = world.locations.find((l) => l.id === 'vuon-treo-thien-ha');
  assert.equal(isGrandCrystalArtsLocation(unrelated), false);
});

test('both Crystal Opera House and Relics Museum have expansive wide dimensions and 6 in-bounds hotspots', () => {
  assert.ok(CRYSTAL_OPERA_CONFIG.width >= 54 && CRYSTAL_OPERA_CONFIG.depth >= 40);
  assert.ok(RELIC_MUSEUM_CONFIG.width >= 54 && RELIC_MUSEUM_CONFIG.depth >= 42);
  assert.equal(CRYSTAL_OPERA_HOTSPOTS.length, 6);
  assert.equal(RELIC_MUSEUM_HOTSPOTS.length, 6);

  const opHalfW = CRYSTAL_OPERA_CONFIG.width / 2;
  const opHalfD = CRYSTAL_OPERA_CONFIG.depth / 2;
  for (const hs of CRYSTAL_OPERA_HOTSPOTS) {
    assert.ok(Math.abs(hs.pos[0]) < opHalfW, `Opera hotspot ${hs.id} X inside bounds`);
    assert.ok(Math.abs(hs.pos[2]) < opHalfD, `Opera hotspot ${hs.id} Z inside bounds`);
    assert.ok(hs.pos[1] > 0 && hs.pos[1] < CRYSTAL_OPERA_CONFIG.domeHeight);
  }

  const muHalfW = RELIC_MUSEUM_CONFIG.width / 2;
  const muHalfD = RELIC_MUSEUM_CONFIG.depth / 2;
  for (const hs of RELIC_MUSEUM_HOTSPOTS) {
    assert.ok(Math.abs(hs.pos[0]) < muHalfW, `Museum hotspot ${hs.id} X inside bounds`);
    assert.ok(Math.abs(hs.pos[2]) < muHalfD, `Museum hotspot ${hs.id} Z inside bounds`);
    assert.ok(hs.pos[1] > 0 && hs.pos[1] < RELIC_MUSEUM_CONFIG.vaultHeight);
  }
});

test('buildCrystalArtsCharacterTokens clamps saved [x, z] coordinates safely inside wide hall bounds', () => {
  const world = getDefaultWorld();
  const sampleChar = world.characters[0];
  const movedChars = world.characters.map((c, idx) =>
    idx === 0 ? { ...c, locationId: 'bao-tang-di-vat-co' } : c
  );

  const tokens = buildCrystalArtsCharacterTokens(
    'museum',
    'bao-tang-di-vat-co',
    world.locations,
    movedChars,
    false,
    {
      'int:bao-tang-di-vat-co': {
        [sampleChar.id]: [999, -999],
      },
    }
  );

  assert.equal(tokens.length, 1);
  assert.ok(tokens[0].initialPos[0] <= RELIC_MUSEUM_CONFIG.width / 2 - 2.4);
  assert.ok(tokens[0].initialPos[1] >= -(RELIC_MUSEUM_CONFIG.depth / 2 - 2.4));
});

test('migrateWorldDefaults automatically adds Opera House and Relics Museum to legacy saved worlds', () => {
  const fullWorld = getDefaultWorld();
  const legacyWorld = {
    ...fullWorld,
    locations: fullWorld.locations.filter(
      (l) => l.id !== 'thinh-phong-nha-hat-pha-le' && l.id !== 'bao-tang-di-vat-co'
    ),
  };

  const migrated = migrateWorldDefaults(legacyWorld, fullWorld.locations);
  assert.ok(migrated.locations.some((l) => l.id === 'thinh-phong-nha-hat-pha-le'));
  assert.ok(migrated.locations.some((l) => l.id === 'bao-tang-di-vat-co'));
});
