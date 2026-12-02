import assert from 'node:assert/strict';
import test from 'node:test';
import { getDefaultWorld } from '../data/defaultWorld';
import {
  buildExteriorCharacterTokens,
  buildInteriorCharacterTokens,
  buildInteriorSceneSpec,
  computeExteriorDistrictLayout,
  EXTERIOR_THEME_LABELS,
  INTERIOR_ARCHETYPE_LABELS,
  parseCharacterHeightMeters,
  resolveExteriorTheme,
  resolveInteriorArchetype,
} from './map3dRealScaleLogic';

const world = getDefaultWorld();

test('all 73 locations resolve valid exterior themes and interior archetypes', () => {
  assert.ok(world.locations.length >= 70, `Expected >=70 locations, got ${world.locations.length}`);

  for (const loc of world.locations) {
    const extTheme = resolveExteriorTheme(loc.id, world.locations);
    assert.ok(
      extTheme in EXTERIOR_THEME_LABELS,
      `Invalid exterior theme "${extTheme}" for ${loc.id}`
    );

    const archetype = resolveInteriorArchetype(loc);
    assert.ok(
      archetype in INTERIOR_ARCHETYPE_LABELS,
      `Invalid interior archetype "${archetype}" for ${loc.id}`
    );

    const spec = buildInteriorSceneSpec(loc, world.locations, world.factions);
    assert.ok(spec.width >= 10 && spec.depth >= 9, `Invalid room dims for ${loc.id}`);
    assert.ok(spec.hotspots.length >= 2, `Expected >=2 hotspots for ${loc.id}`);
  }
});

test('regional architectural theme mapper assigns noble, academy, cyber, frontline, and frontier themes accurately', () => {
  assert.equal(resolveExteriorTheme(null, world.locations), 'galactic-sector');
  assert.equal(resolveExteriorTheme('hoang-cung', world.locations), 'imperial-noble');
  assert.equal(resolveExteriorTheme('khu-tu-dai', world.locations), 'imperial-noble');
  assert.equal(resolveExteriorTheme('hoc-vien-prenn', world.locations), 'academy');
  assert.equal(resolveExteriorTheme('hoc-vien-lierre', world.locations), 'academy');
  assert.equal(resolveExteriorTheme('hoc-vien-bouclier', world.locations), 'academy');
  assert.equal(resolveExteriorTheme('khu-tang-duoi', world.locations), 'cyber-undercity');
  assert.equal(resolveExteriorTheme('ve-tinh-vo-phap', world.locations), 'cyber-undercity');
  assert.equal(resolveExteriorTheme('tien-tuyen', world.locations), 'frontline-war');
  assert.equal(resolveExteriorTheme('ky-ham-de-quoc', world.locations), 'frontline-war');
  assert.equal(resolveExteriorTheme('vanh-dai-ngoai', world.locations), 'frontline-war');
  assert.equal(resolveExteriorTheme('hanh-tinh-thuc-tap', world.locations), 'frontier-jungle');
  assert.equal(resolveExteriorTheme('hanh-tinh-nghi-duong', world.locations), 'frontier-ocean');
});

test('interior archetype mapper assigns all 6 archetypes across key locations', () => {
  const byId = (id: string) => {
    const loc = world.locations.find((l) => l.id === id);
    assert.ok(loc, `Missing location ${id}`);
    return resolveInteriorArchetype(loc);
  };

  // Lab & Quang Não Command
  assert.equal(byId('prenn-chi-huy'), 'lab-command');
  assert.equal(byId('cuc-tham-dinh-gen'), 'lab-command');

  // Combat Arena
  assert.equal(byId('prenn-co-giap'), 'arena-combat');
  assert.equal(byId('san-dau-sinh-tu'), 'arena-combat');

  // Mecha Hangar / Fabrication
  assert.equal(byId('prenn-che-tao'), 'mecha-hangar');
  assert.equal(byId('ky-ham-khoang-giap'), 'mecha-hangar');

  // Dining / Commercial
  assert.equal(byId('ktx-prenn-cang-tin'), 'dining-commercial');
  assert.equal(byId('pho-am-thuc-sinh-hoc'), 'dining-commercial');
  assert.equal(byId('pho-neon-lau'), 'dining-commercial');

  // Private Quarters / Dorms / Noble Estate
  assert.equal(byId('ktx-prenn-alpha'), 'private-quarters');
  assert.equal(byId('phu-lavigne'), 'private-quarters');

  // Grand Hall / Lecture / Cultural
  assert.equal(byId('dai-sanh-hoang-gia'), 'grand-hall');
  assert.equal(byId('prenn-van-hoa'), 'grand-hall');
});

test('computeExteriorDistrictLayout produces zero AABB building overlaps for every parent region', () => {
  const parentIds: (string | null)[] = [null];
  for (const loc of world.locations) {
    if (world.locations.some((child) => child.parentId === loc.id)) {
      parentIds.push(loc.id);
    }
  }

  assert.ok(parentIds.length >= 15, `Expected >=15 parent regions, got ${parentIds.length}`);

  for (const pid of parentIds) {
    const layout = computeExteriorDistrictLayout(
      pid,
      world.locations,
      world.characters,
      world.factions
    );
    assert.ok(layout.buildings.length > 0, `Expected buildings for parent ${String(pid)}`);

    // Check pairwise non-overlap with safety margin
    for (let i = 0; i < layout.buildings.length; i++) {
      const a = layout.buildings[i];
      for (let j = i + 1; j < layout.buildings.length; j++) {
        const b = layout.buildings[j];
        const overlapX = Math.abs(a.pos.x - b.pos.x) < (a.size.w + b.size.w) * 0.5 + 0.25;
        const overlapZ = Math.abs(a.pos.z - b.pos.z) < (a.size.d + b.size.d) * 0.5 + 0.25;
        assert.ok(
          !(overlapX && overlapZ),
          `Overlap detected in region "${String(pid)}" between ${a.location.id} and ${b.location.id}`
        );
      }
    }
  }
});

test('parseCharacterHeightMeters parses real heights and keeps all characters in human range', () => {
  const theo = world.characters.find((c) => c.id === 'char-theo');
  assert.ok(theo, 'Expected char-theo');
  assert.equal(parseCharacterHeightMeters(theo), 2.02);

  for (const ch of world.characters) {
    const h = parseCharacterHeightMeters(ch);
    assert.ok(h >= 1.55 && h <= 2.15, `Unrealistic height ${h}m for ${ch.name}`);
  }
});

test('saved coordinates override spawn positions in exterior and interior token builders', () => {
  const deTinh = computeExteriorDistrictLayout(
    'de-tinh',
    world.locations,
    world.characters,
    world.factions
  );
  const firstChar = world.characters[0]; // char-henri @ dai-sanh-hoang-gia (inside de-tinh)
  const savedExt = { 'ext:de-tinh': { [firstChar.id]: [4.25, -2.5] as [number, number] } };
  const extTokens = buildExteriorCharacterTokens(
    deTinh,
    world.locations,
    world.characters,
    false,
    savedExt
  );
  const matchedExt = extTokens.find((t) => t.character.id === firstChar.id);
  assert.ok(matchedExt, 'Expected character token in Đế Tinh');
  assert.deepEqual(matchedExt.initialPos, [4.25, -2.5]);

  const charLoc = world.locations.find((l) => l.id === firstChar.locationId);
  assert.ok(charLoc, 'Expected character location');
  const spec = buildInteriorSceneSpec(charLoc, world.locations, world.factions);
  const savedInt = {
    [`int:${charLoc.id}`]: { [firstChar.id]: [1.75, 2.25] as [number, number] },
  };
  const intTokens = buildInteriorCharacterTokens(
    spec,
    world.locations,
    world.characters,
    false,
    savedInt
  );
  const matchedInt = intTokens.find((t) => t.character.id === firstChar.id);
  assert.ok(matchedInt, 'Expected character token in interior room');
  assert.deepEqual(matchedInt.initialPos, [1.75, 2.25]);
});
