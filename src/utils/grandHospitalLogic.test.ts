import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getDefaultWorld } from '../data/defaultWorld';
import {
  GRAND_HOSPITAL_CONFIG,
  GRAND_HOSPITAL_HOTSPOTS,
  GRAND_HOSPITAL_ROOMS,
  buildGrandHospitalCharacterTokens,
  isGrandHospitalLocation,
} from './grandHospitalLogic';
import { APARTMENT_ATRIUM_CONFIG } from './apartmentComplexLogic';
import { IDOL_STAGE_CONFIG } from './mediaIdolLogic';

const DEFAULT_WORLD = getDefaultWorld();

describe('grandHospitalLogic', () => {
  it('detects benh-vien-de-do and rejects unrelated locations', () => {
    const hosp = DEFAULT_WORLD.locations.find((l) => l.id === 'benh-vien-de-do');
    assert.ok(hosp, 'benh-vien-de-do must exist in DEFAULT_WORLD');
    assert.equal(isGrandHospitalLocation(hosp), true);

    const other = DEFAULT_WORLD.locations.find((l) => l.id === 'vuon-treo-thien-ha');
    assert.equal(isGrandHospitalLocation(other), false);
    assert.equal(isGrandHospitalLocation(null), false);
  });

  it('has the largest footprint of any single 3D map in the app', () => {
    const hospArea = GRAND_HOSPITAL_CONFIG.width * GRAND_HOSPITAL_CONFIG.depth;
    const idolArea = IDOL_STAGE_CONFIG.width * IDOL_STAGE_CONFIG.depth;
    const atriumArea = APARTMENT_ATRIUM_CONFIG.width * APARTMENT_ATRIUM_CONFIG.depth;
    const skyportArea = 76 * 56;

    assert.ok(hospArea > idolArea, `Hospital area ${hospArea} must exceed Idol Stage ${idolArea}`);
    assert.ok(hospArea > atriumArea, `Hospital area ${hospArea} must exceed Apartment Atrium ${atriumArea}`);
    assert.ok(hospArea > skyportArea, `Hospital area ${hospArea} must exceed Skyport ${skyportArea}`);
    assert.ok(GRAND_HOSPITAL_CONFIG.width >= 80 && GRAND_HOSPITAL_CONFIG.depth >= 64);
  });

  it('defines clearly separated non-overlapping hospital rooms per floor level', () => {
    assert.ok(GRAND_HOSPITAL_ROOMS.length >= 12, 'Must define at least 12 distinct wards/rooms');
    const halfW = GRAND_HOSPITAL_CONFIG.width / 2;
    const halfD = GRAND_HOSPITAL_CONFIG.depth / 2;

    for (const room of GRAND_HOSPITAL_ROOMS) {
      assert.ok(room.minX < room.maxX, `${room.id} minX < maxX`);
      assert.ok(room.minZ < room.maxZ, `${room.id} minZ < maxZ`);
      assert.ok(room.minX >= -halfW && room.maxX <= halfW, `${room.id} within X bounds`);
      assert.ok(room.minZ >= -halfD && room.maxZ <= halfD, `${room.id} within Z bounds`);
    }

    // Verify no two rooms on the same level overlap
    for (let i = 0; i < GRAND_HOSPITAL_ROOMS.length; i++) {
      for (let j = i + 1; j < GRAND_HOSPITAL_ROOMS.length; j++) {
        const a = GRAND_HOSPITAL_ROOMS[i];
        const b = GRAND_HOSPITAL_ROOMS[j];
        if (a.level !== b.level) continue;
        const overlapX = a.minX < b.maxX && a.maxX > b.minX;
        const overlapZ = a.minZ < b.maxZ && a.maxZ > b.minZ;
        assert.equal(
          overlapX && overlapZ,
          false,
          `Rooms ${a.code} and ${b.code} on level ${a.level} must not overlap`
        );
      }
    }

    // Must include dedicated Level 1 patient wards (P.101-P.106) and Level 2 VIP suites
    const codes = new Set(GRAND_HOSPITAL_ROOMS.map((r) => r.code));
    for (const reqCode of ['P.101', 'P.102', 'P.103', 'P.104', 'P.105', 'P.106', 'TRỊ LIỆU-S', 'OR-01', 'DIFF-18', 'LAB-RX', 'VIP-01', 'VIP-02']) {
      assert.ok(codes.has(reqCode), `Missing required hospital room ${reqCode}`);
    }
  });

  it('places all hotspots strictly within hospital floor bounds with unique IDs', () => {
    assert.ok(GRAND_HOSPITAL_HOTSPOTS.length >= 10);
    const ids = new Set<string>();
    const halfW = GRAND_HOSPITAL_CONFIG.width / 2;
    const halfD = GRAND_HOSPITAL_CONFIG.depth / 2;

    for (const hs of GRAND_HOSPITAL_HOTSPOTS) {
      assert.ok(!ids.has(hs.id), `Duplicate hotspot id ${hs.id}`);
      ids.add(hs.id);
      assert.ok(Math.abs(hs.pos[0]) < halfW, `Hotspot ${hs.id} X out of bounds`);
      assert.ok(Math.abs(hs.pos[2]) < halfD, `Hotspot ${hs.id} Z out of bounds`);
    }
  });

  it('clamps saved character coordinates cleanly within walkable hospital bounds', () => {
    const sampleChar = DEFAULT_WORLD.characters[0];
    assert.ok(sampleChar);
    const modifiedChars = [
      { ...sampleChar, locationId: 'benh-vien-de-do' },
    ];
    const tokens = buildGrandHospitalCharacterTokens(
      'benh-vien-de-do',
      DEFAULT_WORLD.locations,
      modifiedChars,
      true,
      { 'int:benh-vien-de-do': { [sampleChar.id]: [999, -999] } }
    );
    assert.equal(tokens.length, 1);
    assert.ok(tokens[0].initialPos[0] <= GRAND_HOSPITAL_CONFIG.width / 2 - 2.5);
    assert.ok(tokens[0].initialPos[1] >= -(GRAND_HOSPITAL_CONFIG.depth / 2 - 2.5));
  });
});
