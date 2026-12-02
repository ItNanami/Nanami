import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getDefaultWorld } from '../data/defaultWorld';
import { migrateWorldDefaults } from './worldLogic';
import {
  isGrandMaglevStationLocation,
  isTransitDistrictLocation,
  getTransitDistrictSpec,
  getTransitVenueById,
  buildGrandMaglevCharacterTokens,
  buildTransitDistrictCharacterTokens,
  buildTransitVenueCharacterTokens,
  MAGLEV_STATION_HOTSPOTS,
  TRANSIT_VENUE_ARCHETYPE_LABELS,
} from './transitSkyportLogic';

describe('transitSkyportLogic — Open-Plan Maglev Station (L5) & 2-Tier Aircraft Skyport (L5 -> L6)', () => {
  const world = getDefaultWorld();
  const findLoc = (id: string) => {
    const loc = world.locations.find((l) => l.id === id);
    assert.ok(loc, `Expected location "${id}" in defaultWorld`);
    return loc;
  };

  it('routes Ga Tàu Điện Đệm Từ Trường as a Grand Layer 5 open station (no buildings inside) and Bãi Đáp Phi Hành Khí as a 2-tier Skyport', () => {
    const maglev = findLoc('ga-tau-dien-tu-truong');
    const skyport = findLoc('bai-dap-phi-hanh-khi');
    const spaceport = findLoc('cang-vu-tru-trung-tam');

    assert.equal(isGrandMaglevStationLocation(maglev), true);
    assert.equal(isTransitDistrictLocation(maglev), false, 'Maglev station must NOT open multi-building district mode');

    assert.equal(isGrandMaglevStationLocation(skyport), false);
    assert.equal(isTransitDistrictLocation(skyport), true);
    assert.equal(isTransitDistrictLocation(spaceport), true);

    assert.equal(isGrandMaglevStationLocation(findLoc('skybar-anh-sao')), false);
    assert.equal(isTransitDistrictLocation(findLoc('pho-am-thuc-sinh-hoc')), false);
    assert.equal(isTransitDistrictLocation(findLoc('cho-cong-nghe-quang-nao')), false);
    assert.equal(isGrandMaglevStationLocation(null), false);
    assert.equal(isTransitDistrictLocation(undefined), false);
  });

  it('builds Futuristic Maglev Station with ZERO standalone buildings inside and 6 open-plan station hotspots', () => {
    const loc = findLoc('ga-tau-dien-tu-truong');
    const spec = getTransitDistrictSpec(loc);

    assert.equal(spec.style, 'maglev-station');
    assert.equal(spec.streetLength, 64);
    assert.equal(spec.streetWidth, 34);
    assert.equal(spec.siblingLocationId, 'bai-dap-phi-hanh-khi');
    assert.equal(spec.venues.length, 0, 'Maglev Station must have ZERO standalone buildings inside');

    assert.equal(MAGLEV_STATION_HOTSPOTS.length, 6);
    for (const hs of MAGLEV_STATION_HOTSPOTS) {
      assert.ok(Math.abs(hs.pos[0]) < spec.streetLength * 0.5);
      assert.ok(Math.abs(hs.pos[2]) < spec.streetWidth * 0.5);
      // Every hotspot must either sit on the open platforms (|z| >= 9) or elevated on the skybridge (y > 5)
      assert.ok(
        Math.abs(hs.pos[2]) >= 9.0 || hs.pos[1] > 5.0,
        `Maglev hotspot ${hs.id} should sit cleanly on open platforms or elevated skybridge`
      );
    }
  });

  it('builds Expansive Aircraft Skyport spec (76m x 56m) with 6 perimeter facilities clear of all 4 central landing pads', () => {
    const loc = findLoc('bai-dap-phi-hanh-khi');
    const spec = getTransitDistrictSpec(loc);

    assert.equal(spec.style, 'aircraft-skyport');
    assert.equal(spec.streetLength, 76);
    assert.equal(spec.streetWidth, 56);
    assert.equal(spec.siblingLocationId, 'ga-tau-dien-tu-truong');
    assert.equal(spec.venues.length, 6);

    const archetypes = new Set(spec.venues.map((v) => v.archetype));
    assert.equal(archetypes.size, 6, 'All 6 skyport facilities should have distinct archetypes');

    const landingPads: [number, number][] = [
      [-14.5, -3.5],
      [14.5, -3.5],
      [-14.5, 12.5],
      [14.5, 12.5],
    ];
    const padRadius = 7.4;

    for (const v of spec.venues) {
      assert.ok(TRANSIT_VENUE_ARCHETYPE_LABELS[v.archetype]);
      assert.equal(getTransitVenueById(spec, v.id)?.id, v.id);
      assert.equal(v.hotspots.length, 3);
      assert.ok(Math.abs(v.pos.x) + v.size.w * 0.5 <= spec.streetLength * 0.5 + 0.5);
      assert.ok(Math.abs(v.pos.z) + v.size.d * 0.5 <= spec.streetWidth * 0.5 + 0.5);

      for (const [px, pz] of landingPads) {
        const nearestX = Math.max(v.pos.x - v.size.w * 0.5, Math.min(px, v.pos.x + v.size.w * 0.5));
        const nearestZ = Math.max(v.pos.z - v.size.d * 0.5, Math.min(pz, v.pos.z + v.size.d * 0.5));
        const dist = Math.hypot(px - nearestX, pz - nearestZ);
        assert.ok(
          dist >= padRadius,
          `Skyport facility ${v.id} encroaches on landing pad (${px}, ${pz}): dist=${dist.toFixed(2)}m`
        );
      }

      for (const hs of v.hotspots) {
        assert.ok(Math.abs(hs.pos[0]) < v.interiorSize.w * 0.5);
        assert.ok(Math.abs(hs.pos[2]) < v.interiorSize.d * 0.5);
      }
    }

    // Check pairwise AABB non-overlap
    for (let i = 0; i < spec.venues.length; i++) {
      for (let j = i + 1; j < spec.venues.length; j++) {
        const a = spec.venues[i];
        const b = spec.venues[j];
        const overlapX = Math.abs(a.pos.x - b.pos.x) < (a.size.w + b.size.w) * 0.5;
        const overlapZ = Math.abs(a.pos.z - b.pos.z) < (a.size.d + b.size.d) * 0.5;
        assert.equal(overlapX && overlapZ, false, `Skyport facilities ${a.id} and ${b.id} must not overlap`);
      }
    }
  });

  it('clamps saved character coordinates safely inside open Maglev platforms and Skyport Layer 5/6 bounds', () => {
    const sampleMaglevChar = { ...world.characters[0], locationId: 'ga-tau-dien-tu-truong' };
    const maglevTokens = buildGrandMaglevCharacterTokens(
      'ga-tau-dien-tu-truong',
      world.locations,
      [sampleMaglevChar],
      true,
      {
        'int:ga-tau-dien-tu-truong': {
          [sampleMaglevChar.id]: [500, -500],
        },
      }
    );
    assert.equal(maglevTokens.length, 1);
    assert.equal(maglevTokens[0].initialPos[0], 29.0);
    assert.equal(maglevTokens[0].initialPos[1], -14.8);

    const skyportLoc = findLoc('bai-dap-phi-hanh-khi');
    const spec = getTransitDistrictSpec(skyportLoc);
    const sampleChar = { ...world.characters[0], locationId: 'bai-dap-phi-hanh-khi' };
    const chars = [sampleChar];

    const l5Tokens = buildTransitDistrictCharacterTokens(spec, world.locations, chars, true, {
      'street:bai-dap-phi-hanh-khi': {
        [sampleChar.id]: [999, -999],
      },
    });
    assert.equal(l5Tokens.length, 1);
    assert.equal(l5Tokens[0].initialPos[0], spec.streetLength * 0.5 - 3.0);
    assert.equal(l5Tokens[0].initialPos[1], -(spec.streetWidth * 0.5 - 3.0));

    const venue = spec.venues[0];
    const l6Tokens = buildTransitVenueCharacterTokens(spec, venue, world.locations, chars, true, {
      [`venue:bai-dap-phi-hanh-khi:${venue.id}`]: {
        [sampleChar.id]: [-500, 500],
      },
    });
    assert.equal(l6Tokens.length, 1);
    assert.equal(l6Tokens[0].initialPos[0], -(venue.interiorSize.w * 0.5 - 1.4));
    assert.equal(l6Tokens[0].initialPos[1], venue.interiorSize.d * 0.5 - 1.4);
  });

  it('migrates legacy saved worlds to include both ga-tau-dien-tu-truong and bai-dap-phi-hanh-khi under ga-tau-dem-tu-truong', () => {
    const legacy = {
      ...world,
      locations: world.locations.filter(
        (l) => l.id !== 'ga-tau-dien-tu-truong' && l.id !== 'bai-dap-phi-hanh-khi'
      ),
    };
    const migrated = migrateWorldDefaults(legacy, world.locations);

    const train = migrated.locations.find((l) => l.id === 'ga-tau-dien-tu-truong');
    const skyport = migrated.locations.find((l) => l.id === 'bai-dap-phi-hanh-khi');
    assert.ok(train, 'Expected ga-tau-dien-tu-truong after migration');
    assert.ok(skyport, 'Expected bai-dap-phi-hanh-khi after migration');
    assert.equal(train.parentId, 'ga-tau-dem-tu-truong');
    assert.equal(skyport.parentId, 'ga-tau-dem-tu-truong');
  });
});
