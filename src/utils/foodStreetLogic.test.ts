import assert from 'node:assert/strict';
import test from 'node:test';
import { getDefaultWorld } from '../data/defaultWorld';
import {
  buildFoodStreetCharacterTokens,
  buildFoodVenueCharacterTokens,
  FOOD_VENUE_ARCHETYPE_LABELS,
  getFoodStreetSpec,
  isFoodStreetLocation,
} from './foodStreetLogic';

const world = getDefaultWorld();

test('isFoodStreetLocation detects Food Street hubs and excludes regular indoor rooms', () => {
  const phoAmThuc = world.locations.find((l) => l.id === 'pho-am-thuc-sinh-hoc');
  const phoNeon = world.locations.find((l) => l.id === 'pho-neon-lau');
  const khoaChiHuy = world.locations.find((l) => l.id === 'prenn-chi-huy');

  assert.ok(phoAmThuc && phoNeon && khoaChiHuy);
  assert.equal(isFoodStreetLocation(phoAmThuc), true);
  assert.equal(isFoodStreetLocation(phoNeon), true);
  assert.equal(isFoodStreetLocation(khoaChiHuy), false);
});

test('Phố Ẩm thực Sinh học Layer 5 has 8 distinct non-overlapping buildings with rich Layer 6 specs', () => {
  const loc = world.locations.find((l) => l.id === 'pho-am-thuc-sinh-hoc')!;
  const spec = getFoodStreetSpec(loc);

  assert.equal(spec.style, 'upper-organic-boulevard');
  assert.equal(spec.venues.length, 8);

  // All 8 buildings must use distinct architectural archetypes for maximum diversity
  const archetypes = new Set(spec.venues.map((v) => v.archetype));
  assert.equal(archetypes.size, 8, 'Expected all 8 food street buildings to have distinct archetypes');

  for (const v of spec.venues) {
    assert.ok(v.archetype in FOOD_VENUE_ARCHETYPE_LABELS);
    assert.ok(v.menuHighlights.length >= 4, `Expected >=4 menu dishes for ${v.id}`);
    assert.ok(v.hotspots.length >= 3, `Expected >=3 Layer 6 hotspots for ${v.id}`);
    assert.ok(v.interiorSize.w >= 12 && v.interiorSize.d >= 10);
  }

  // Zero AABB overlap check across all 8 buildings
  for (let i = 0; i < spec.venues.length; i++) {
    const a = spec.venues[i];
    for (let j = i + 1; j < spec.venues.length; j++) {
      const b = spec.venues[j];
      const overlapX = Math.abs(a.pos.x - b.pos.x) < (a.size.w + b.size.w) * 0.5 + 0.5;
      const overlapZ = Math.abs(a.pos.z - b.pos.z) < (a.size.d + b.size.d) * 0.5 + 0.5;
      assert.ok(!(overlapX && overlapZ), `Overlap between ${a.id} and ${b.id}`);
    }
  }
});

test('Phố Đèn Neon & Quán Lẩu Layer 5 has 6 non-overlapping undercity venues with Layer 6 specs', () => {
  const loc = world.locations.find((l) => l.id === 'pho-neon-lau')!;
  const spec = getFoodStreetSpec(loc);

  assert.equal(spec.style, 'undercity-neon-alley');
  assert.equal(spec.venues.length, 6);

  for (let i = 0; i < spec.venues.length; i++) {
    const a = spec.venues[i];
    assert.ok(a.hotspots.length >= 3);
    for (let j = i + 1; j < spec.venues.length; j++) {
      const b = spec.venues[j];
      const overlapX = Math.abs(a.pos.x - b.pos.x) < (a.size.w + b.size.w) * 0.5 + 0.5;
      const overlapZ = Math.abs(a.pos.z - b.pos.z) < (a.size.d + b.size.d) * 0.5 + 0.5;
      assert.ok(!(overlapX && overlapZ), `Overlap between ${a.id} and ${b.id}`);
    }
  }
});

test('Layer 5 street and Layer 6 venue character builders honor saved coordinates', () => {
  const loc = world.locations.find((l) => l.id === 'pho-am-thuc-sinh-hoc')!;
  const spec = getFoodStreetSpec(loc);
  const firstVenue = spec.venues[0];

  const charAtStreet = { ...world.characters[0], locationId: loc.id };
  const chars = [charAtStreet];

  const streetTokens = buildFoodStreetCharacterTokens(spec, world.locations, chars, false, {
    [`street:${loc.id}`]: { [charAtStreet.id]: [6.5, -1.25] },
  });
  assert.equal(streetTokens.length, 1);
  assert.deepEqual(streetTokens[0].initialPos, [6.5, -1.25]);

  const venueTokens = buildFoodVenueCharacterTokens(spec, firstVenue, world.locations, chars, false, {
    [`venue:${loc.id}:${firstVenue.id}`]: { [charAtStreet.id]: [-2.25, 1.5] },
  });
  assert.equal(venueTokens.length, 1);
  assert.deepEqual(venueTokens[0].initialPos, [-2.25, 1.5]);
});
