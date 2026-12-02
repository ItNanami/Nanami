import test from 'node:test';
import assert from 'node:assert/strict';
import { getDefaultWorld } from '../data/defaultWorld';
import { migrateWorldDefaults } from './worldLogic';
import {
  APARTMENT_ATRIUM_CONFIG,
  APARTMENT_ATRIUM_HOTSPOTS,
  PENTHOUSE_LOFT_CONFIG,
  PENTHOUSE_LOFT_HOTSPOTS,
  buildApartmentCharacterTokens,
  isGrandApartmentAtriumLocation,
  isGrandApartmentLocation,
  isGrandPenthouseLoftLocation,
} from './apartmentComplexLogic';

test('Apartment Complex splits into 2 Layer 4 wide-open maps under khu-dan-cu-cao-cap', () => {
  const world = getDefaultWorld();
  const hub = world.locations.find((l) => l.id === 'khu-dan-cu-cao-cap');
  const atrium = world.locations.find((l) => l.id === 'sanh-chung-cu-tien-loi');
  const penthouse = world.locations.find((l) => l.id === 'can-ho-ap-mai-penthouse');

  assert.ok(hub, 'khu-dan-cu-cao-cap hub should exist');
  assert.ok(atrium, 'sanh-chung-cu-tien-loi Layer 4 child should exist');
  assert.ok(penthouse, 'can-ho-ap-mai-penthouse Layer 4 child should exist');
  assert.equal(atrium.parentId, 'khu-dan-cu-cao-cap');
  assert.equal(penthouse.parentId, 'khu-dan-cu-cao-cap');
  assert.equal(atrium.layer, 4);
  assert.equal(penthouse.layer, 4);

  assert.equal(isGrandApartmentAtriumLocation(atrium), true);
  assert.equal(isGrandPenthouseLoftLocation(atrium), false);
  assert.equal(isGrandPenthouseLoftLocation(penthouse), true);
  assert.equal(isGrandApartmentAtriumLocation(penthouse), false);
  assert.equal(isGrandApartmentLocation(atrium), true);
  assert.equal(isGrandApartmentLocation(penthouse), true);
  assert.equal(isGrandApartmentLocation(world.locations.find((l) => l.id === 'hoang-cung')), false);
});

test('Both Apartment Atrium and Penthouse Loft define 6 in-bounds hotspots across expansive wide halls', () => {
  assert.ok(APARTMENT_ATRIUM_CONFIG.width >= 50 && APARTMENT_ATRIUM_CONFIG.depth >= 40);
  assert.ok(PENTHOUSE_LOFT_CONFIG.width >= 48 && PENTHOUSE_LOFT_CONFIG.depth >= 40);
  assert.equal(APARTMENT_ATRIUM_HOTSPOTS.length, 6);
  assert.equal(PENTHOUSE_LOFT_HOTSPOTS.length, 6);

  for (const hs of APARTMENT_ATRIUM_HOTSPOTS) {
    assert.ok(Math.abs(hs.pos[0]) < APARTMENT_ATRIUM_CONFIG.width / 2, `${hs.id} X in bounds`);
    assert.ok(Math.abs(hs.pos[2]) < APARTMENT_ATRIUM_CONFIG.depth / 2, `${hs.id} Z in bounds`);
  }
  for (const hs of PENTHOUSE_LOFT_HOTSPOTS) {
    assert.ok(Math.abs(hs.pos[0]) < PENTHOUSE_LOFT_CONFIG.width / 2, `${hs.id} X in bounds`);
    assert.ok(Math.abs(hs.pos[2]) < PENTHOUSE_LOFT_CONFIG.depth / 2, `${hs.id} Z in bounds`);
  }
});

test('buildApartmentCharacterTokens clamps saved [x, z] coordinates safely inside wide hall bounds', () => {
  const world = getDefaultWorld();
  const sampleChars = world.characters.slice(0, 2).map((c, idx) =>
    idx === 0 ? { ...c, locationId: 'can-ho-ap-mai-penthouse' } : c
  );

  const tokens = buildApartmentCharacterTokens(
    'penthouse',
    'can-ho-ap-mai-penthouse',
    world.locations,
    sampleChars,
    false,
    {
      'int:can-ho-ap-mai-penthouse': {
        [sampleChars[0].id]: [999, -999],
      },
    }
  );

  assert.equal(tokens.length, 1);
  const maxW = PENTHOUSE_LOFT_CONFIG.width / 2 - 2.4;
  const maxD = PENTHOUSE_LOFT_CONFIG.depth / 2 - 2.4;
  assert.equal(tokens[0].initialPos[0], maxW);
  assert.equal(tokens[0].initialPos[1], -maxD);
});

test('migrateWorldDefaults automatically adds Apartment Atrium and Penthouse Loft to legacy saved worlds', () => {
  const fresh = getDefaultWorld();
  const legacyWorld = {
    ...fresh,
    locations: fresh.locations.filter(
      (l) => l.id !== 'sanh-chung-cu-tien-loi' && l.id !== 'can-ho-ap-mai-penthouse'
    ),
  };

  const migrated = migrateWorldDefaults(legacyWorld, fresh.locations);
  assert.ok(migrated.locations.some((l) => l.id === 'sanh-chung-cu-tien-loi'));
  assert.ok(migrated.locations.some((l) => l.id === 'can-ho-ap-mai-penthouse'));
});
