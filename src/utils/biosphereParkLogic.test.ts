import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getDefaultWorld } from '../data/defaultWorld';
import {
  BIOSPHERE_PARK_CONFIG,
  BIOSPHERE_PARK_HOTSPOTS,
  buildBiosphereParkCharacterTokens,
  isGrandBiosphereParkLocation,
} from './biosphereParkLogic';

describe('biosphereParkLogic — Grand 2-Tier Curved Biosphere Dome & Hollow-Center Hanging Gardens', () => {
  const world = getDefaultWorld();
  const findLoc = (id: string) => {
    const loc = world.locations.find((l) => l.id === id);
    assert.ok(loc, `Expected location "${id}" in defaultWorld`);
    return loc;
  };

  it('detects vuon-treo-thien-ha and excludes unrelated districts', () => {
    assert.equal(isGrandBiosphereParkLocation(findLoc('vuon-treo-thien-ha')), true);
    assert.equal(isGrandBiosphereParkLocation(findLoc('skybar-anh-sao')), false);
    assert.equal(isGrandBiosphereParkLocation(findLoc('ga-tau-dien-tu-truong')), false);
    assert.equal(isGrandBiosphereParkLocation(findLoc('bai-dap-phi-hanh-khi')), false);
    assert.equal(isGrandBiosphereParkLocation(null), false);
  });

  it('defines mathematically sound 2-tier arched hollow-ring geometry where Level 2 opens cleanly over the Level 1 lake', () => {
    const cfg = BIOSPHERE_PARK_CONFIG;
    assert.ok(cfg.tier2Y >= 6.0, 'Level 2 should have generous headroom above Level 1');
    assert.ok(
      cfg.tier2InnerRadius > cfg.lakeRadius,
      'Hollow Level 2 central opening must frame the entire Level 1 Starlight Lake below'
    );
    assert.ok(
      cfg.tier2OuterRadius - cfg.tier2InnerRadius >= 10.0,
      'Level 2 annular hanging garden ring must have wide curved promenade space'
    );
    assert.ok(cfg.domeRadius > cfg.outerRadius, 'Geodesic Biosphere Dome must enclose the entire park');
    assert.ok(cfg.domeHeight > cfg.tier2Y + 12, 'Biosphere Dome must soar gracefully over Level 2 trees');
  });

  it('places 7 interactive hotspots across BOTH Level 1 and Level 2 hollow ring within dome bounds', () => {
    assert.equal(BIOSPHERE_PARK_HOTSPOTS.length, 7);
    const tier1 = BIOSPHERE_PARK_HOTSPOTS.filter((h) => h.pos[1] < BIOSPHERE_PARK_CONFIG.tier2Y);
    const tier2 = BIOSPHERE_PARK_HOTSPOTS.filter((h) => h.pos[1] >= BIOSPHERE_PARK_CONFIG.tier2Y);

    assert.equal(tier1.length, 4, 'Expected 4 Level 1 hotspots');
    assert.equal(tier2.length, 3, 'Expected 3 Level 2 Hanging Garden hotspots');

    for (const hs of BIOSPHERE_PARK_HOTSPOTS) {
      const r = Math.hypot(hs.pos[0], hs.pos[2]);
      assert.ok(r < BIOSPHERE_PARK_CONFIG.outerRadius, `Hotspot ${hs.id} must stay inside park perimeter`);
    }
  });

  it('places characters on open lakeside promenade and radially clamps saved coordinates inside the circular park', () => {
    const sampleChar = { ...world.characters[0], locationId: 'vuon-treo-thien-ha' };
    const tokens = buildBiosphereParkCharacterTokens(
      'vuon-treo-thien-ha',
      world.locations,
      [sampleChar],
      true,
      {
        'int:vuon-treo-thien-ha': {
          [sampleChar.id]: [200, 200],
        },
      }
    );
    assert.equal(tokens.length, 1);
    const r = Math.hypot(tokens[0].initialPos[0], tokens[0].initialPos[1]);
    assert.ok(
      Math.abs(r - (BIOSPHERE_PARK_CONFIG.outerRadius - 2.2)) < 0.01,
      `Expected saved coordinate clamped to circular radius, got r=${r.toFixed(2)}`
    );
  });
});
