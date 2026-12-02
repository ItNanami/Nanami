import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getDefaultWorld } from '../data/defaultWorld';
import {
  buildInteriorSceneSpec,
  isGrandSkybarLocation,
} from './map3dRealScaleLogic';
import {
  buildTechDistrictCharacterTokens,
  buildTechVenueCharacterTokens,
  getTechDistrictSpec,
  getTechVenueById,
  isTechDistrictLocation,
  type TechVenueDef,
} from './techMechaPlazaLogic';

const world = getDefaultWorld();

function assertZeroBuildingOverlap(venues: TechVenueDef[], districtName: string) {
  for (let i = 0; i < venues.length; i++) {
    for (let j = i + 1; j < venues.length; j++) {
      const a = venues[i];
      const b = venues[j];
      const gapX = Math.abs(a.pos.x - b.pos.x) - (a.size.w * 0.5 + b.size.w * 0.5);
      const gapZ = Math.abs(a.pos.z - b.pos.z) - (a.size.d * 0.5 + b.size.d * 0.5);
      assert.ok(
        gapX >= 1.0 || gapZ >= 1.0,
        `Buildings ${a.id} and ${b.id} overlap in ${districtName} (gapX=${gapX.toFixed(2)}, gapZ=${gapZ.toFixed(2)})`
      );
    }
  }
}

describe('Tech / Mecha / Boutique 2-Tier 3D District & Grand Layer 5 Skybar Logic', () => {
  it('detects multi-building Tech, Black Market, and Boutique hubs while keeping Skybar at Layer 5 only', () => {
    const expectedIds = [
      'cho-cong-nghe-quang-nao',
      'cho-den-tang-duoi',
      'cho-du-lieu-ngam',
      'tiem-huong-pheromone',
    ];
    for (const id of expectedIds) {
      const loc = world.locations.find((l) => l.id === id);
      assert.ok(loc, `Expected location ${id} in world.locations`);
      assert.equal(isTechDistrictLocation(loc), true, `${id} should open a 2-tier tech/hub district`);
    }

    const foodLoc = world.locations.find((l) => l.id === 'pho-am-thuc-sinh-hoc');
    assert.equal(isTechDistrictLocation(foodLoc), false, 'Food Street should stay in foodStreetLogic');

    const skybarLoc = world.locations.find((l) => l.id === 'skybar-anh-sao');
    assert.ok(skybarLoc);
    assert.equal(isTechDistrictLocation(skybarLoc), false, 'Skybar must NOT be a multi-building Layer 6 district');
    assert.equal(isGrandSkybarLocation(skybarLoc), true, 'Skybar must resolve as Grand Layer 5 Skybar');
  });

  it('builds Skybar Mái Kính as a single expansive Layer 5 open-plan space with 5 hotspots (no Layer 6)', () => {
    const skybarLoc = world.locations.find((l) => l.id === 'skybar-anh-sao')!;
    const spec = buildInteriorSceneSpec(skybarLoc, world.locations, world.factions);
    assert.equal(spec.width, 28);
    assert.equal(spec.depth, 22);
    assert.equal(spec.hotspots.length, 5);
  });

  it('builds Trung tâm Quang Não & Mô hình Cơ giáp with 8 non-overlapping buildings of 8 distinct archetypes', () => {
    const loc = world.locations.find((l) => l.id === 'cho-cong-nghe-quang-nao')!;
    const spec = getTechDistrictSpec(loc);

    assert.equal(spec.style, 'imperial-tech-plaza');
    assert.equal(spec.venues.length, 8);

    const uniqueArchetypes = new Set(spec.venues.map((v) => v.archetype));
    assert.equal(uniqueArchetypes.size, 8, 'All 8 Tech & Mecha Plaza buildings must have distinct archetypes');

    assertZeroBuildingOverlap(spec.venues, spec.title);

    for (const v of spec.venues) {
      assert.ok(v.hotspots.length >= 3, `${v.id} must have >= 3 Layer 6 hotspots`);
      assert.ok(v.menuHighlights.length >= 4, `${v.id} must have >= 4 featured items`);
      assert.equal(getTechVenueById(spec, v.id)?.id, v.id);
    }
  });

  it('builds Black Market and Boutique hubs with 6 non-overlapping buildings each', () => {
    const hubs: { id: string; expectedStyle: string }[] = [
      { id: 'cho-den-tang-duoi', expectedStyle: 'black-market-tech-alley' },
      { id: 'tiem-huong-pheromone', expectedStyle: 'boutique-gallery-avenue' },
    ];

    for (const hub of hubs) {
      const loc = world.locations.find((l) => l.id === hub.id)!;
      const spec = getTechDistrictSpec(loc);
      assert.equal(spec.style, hub.expectedStyle);
      assert.equal(spec.venues.length, 6);
      assertZeroBuildingOverlap(spec.venues, spec.title);
      for (const v of spec.venues) {
        assert.ok(v.hotspots.length >= 3, `${v.id} should have >= 3 hotspots`);
      }
    }
  });

  it('persists and clamps saved character coordinates for Layer 5 plazas and Layer 6 venues', () => {
    const loc = world.locations.find((l) => l.id === 'cho-cong-nghe-quang-nao')!;
    const spec = getTechDistrictSpec(loc);
    const mechaMuseum = spec.venues.find((v) => v.id === 'mecha-gallery-s')!;
    assert.ok(mechaMuseum);

    const firstChar = world.characters[0];
    const streetKey = `street:${loc.id}`;
    const venueKey = `venue:${loc.id}:${mechaMuseum.id}`;

    const streetTokens = buildTechDistrictCharacterTokens(
      spec,
      world.locations,
      world.characters,
      true,
      { [streetKey]: { [firstChar.id]: [6.5, -2.0] } }
    );
    assert.ok(streetTokens.length > 0);
    const savedStreetChar = streetTokens.find((t) => t.character.id === firstChar.id);
    if (savedStreetChar) {
      assert.deepEqual(savedStreetChar.initialPos, [6.5, -2.0]);
    }

    const venueTokens = buildTechVenueCharacterTokens(
      spec,
      mechaMuseum,
      world.locations,
      world.characters,
      true,
      { [venueKey]: { [firstChar.id]: [99, -99] } }
    );
    assert.ok(venueTokens.length > 0);
    const clampedChar = venueTokens.find((t) => t.character.id === firstChar.id);
    if (clampedChar) {
      assert.ok(Math.abs(clampedChar.initialPos[0]) <= mechaMuseum.interiorSize.w * 0.5);
      assert.ok(Math.abs(clampedChar.initialPos[1]) <= mechaMuseum.interiorSize.d * 0.5);
    }
  });
});
