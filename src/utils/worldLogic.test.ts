import test from 'node:test';
import assert from 'node:assert/strict';
import { getDefaultWorld } from '../data/defaultWorld';
import {
  advanceChronosPhase,
  checkMechaSynergy,
  deleteCharacterCascade,
  deleteLocationCascade,
  findDuplicateScent,
  getCharsInNodeAndSub,
  getLocPathString,
  getSubtreeLocIds,
  getVisibleCaste,
  getVisibleScent,
  pickUniqueRandomScent,
  upsertCharacterWithRelations,
  validateImportWorldData,
} from './worldLogic';

test('GM mode vs Public mode reveals disguised EABO castes and Zerg infiltrators', () => {
  const world = getDefaultWorld();
  const theo = world.characters.find((c) => c.id === 'char-theo')!;
  const freya = world.characters.find((c) => c.id === 'char-freya')!;
  const dimitri = world.characters.find((c) => c.id === 'char-dimitri')!;

  assert.equal(getVisibleCaste(theo, false), 'Beta');
  assert.equal(getVisibleScent(theo, false), 'Không mùi (Xịt ngụy trang)');
  assert.equal(getVisibleCaste(theo, true), 'Omega');
  assert.equal(getVisibleScent(theo, true), 'Sữa Dâu Tây');

  assert.equal(getVisibleCaste(freya, false), 'Omega');
  assert.equal(getVisibleCaste(freya, true), 'Trùng Tộc Cao Cấp');

  assert.equal(getVisibleCaste(dimitri, false), 'Beta');
  assert.equal(getVisibleCaste(dimitri, true), 'Enigma');
});

test('Location subtree aggregation counts characters across all 3 layers', () => {
  const world = getDefaultWorld();
  const deTinhTree = getSubtreeLocIds(world.locations, 'de-tinh');
  assert.ok(deTinhTree.includes('de-tinh'));
  assert.ok(deTinhTree.includes('hoc-vien-prenn'));
  assert.ok(deTinhTree.includes('prenn-chi-huy'));

  const charsInDeTinh = getCharsInNodeAndSub(world.locations, world.characters, 'de-tinh');
  // All seed characters except Xavier (at Tiền tuyến) live inside Đế Tinh
  assert.equal(charsInDeTinh.length, 6);
  assert.equal(
    getLocPathString(world.locations, 'prenn-chi-huy'),
    'Đế Tinh (Imperial Capital) › Học viện Prenn › Khoa Chỉ Huy'
  );
});

test('Mecha-Mental synergy catches overload explosion and fatal hemorrhage', () => {
  const explode = checkMechaSynergy('SSS', 'C');
  assert.equal(explode.status, 'danger');

  const hemorrhage = checkMechaSynergy('C', 'S');
  assert.equal(hemorrhage.status, 'danger');

  const optimal = checkMechaSynergy('SS', 'S');
  assert.equal(optimal.status, 'optimal');

  const none = checkMechaSynergy('B', 'Không có');
  assert.equal(none.status, 'none');
});

test('Scent uniqueness detector and unique random scent roller work properly', () => {
  const world = getDefaultWorld();
  const dup = findDuplicateScent(world.characters, 'Trà Đen Đắng');
  assert.equal(dup?.id, 'char-elodie');
  assert.equal(findDuplicateScent(world.characters, 'Trà Đen Đắng', 'char-elodie'), null);
  assert.equal(findDuplicateScent(world.characters, 'Không mùi'), null);

  const picked = pickUniqueRandomScent(
    world.characters,
    ['Trà Đen Đắng', 'Sữa Dâu Tây', 'Hoa Sen Tuyết'],
    null,
    () => 0
  );
  assert.equal(picked, 'Hoa Sen Tuyết');
});

test('Chronos phase advances through day phases and rolls seasons after 28 days', () => {
  let c = advanceChronosPhase({
    day: 1,
    season: 'Xuân',
    phase: 'Sáng (06:00 - 11:59)',
    fortune: 6,
  });
  assert.equal(c.day, 1);
  assert.equal(c.phase, 'Chiều (12:00 - 17:59)');
  assert.equal(c.fortune, 6);

  c = advanceChronosPhase({
    day: 28,
    season: 'Xuân',
    phase: 'Đêm khuya (00:00 - 05:59)',
    fortune: 8,
  });
  assert.equal(c.day, 1);
  assert.equal(c.season, 'Hè');
  assert.equal(c.phase, 'Sáng (06:00 - 11:59)');
  assert.equal(c.fortune, null);
});

test('Bidirectional relationship sync and cascade deletes maintain referential integrity', () => {
  const world = getDefaultWorld();
  const newChar = {
    ...world.characters[0],
    id: 'char-test-new',
    name: 'Lucien Morel',
    relationships: [
      {
        targetId: 'char-cecile',
        type: 'Đồng đội / Đồng minh',
        stage: 3,
        bioReaction: 'Ổn định',
        note: 'Cùng trực xưởng',
      },
    ],
  };

  const updated = upsertCharacterWithRelations(world.characters, newChar, ['char-cecile']);
  const cecile = updated.find((c) => c.id === 'char-cecile')!;
  assert.ok(cecile.relationships.some((r) => r.targetId === 'char-test-new'));

  const afterDel = deleteCharacterCascade(updated, 'char-test-new');
  assert.equal(afterDel.some((c) => c.id === 'char-test-new'), false);
  const cecileAfter = afterDel.find((c) => c.id === 'char-cecile')!;
  assert.equal(cecileAfter.relationships.some((r) => r.targetId === 'char-test-new'), false);

  const afterLocDel = deleteLocationCascade(world.locations, world.characters, 'hoc-vien-prenn');
  assert.equal(afterLocDel.locations.some((l) => l.id === 'prenn-chi-huy'), false);
  const elodie = afterLocDel.characters.find((c) => c.id === 'char-elodie')!;
  assert.equal(elodie.locationId, '');
});

test('Import validator accepts valid world JSON and rejects malformed payloads', () => {
  const valid = validateImportWorldData(getDefaultWorld());
  assert.ok(valid !== null);
  assert.equal(validateImportWorldData(null), null);
  assert.equal(validateImportWorldData({ foo: 'bar' }), null);
});

test('4-layer dormitory hierarchy aggregates characters up through Prenn and De Tinh', async () => {
  const { migrateWorldDefaults } = await import('./worldLogic');
  const { getFloorplanForLocation } = await import('../data/floorplans');
  const world = getDefaultWorld();

  // Verify 6 Prenn student-type Layer 4 dormitories + Lierre & Bouclier dormitories exist
  const prennDormWings = world.locations.filter((l) => l.parentId === 'prenn-ky-tuc-xa');
  assert.equal(prennDormWings.length, 6);
  assert.ok(prennDormWings.every((l) => l.layer === 4));
  assert.ok(world.locations.some((l) => l.id === 'lierre-ktx-beta' && l.parentId === 'hoc-vien-lierre'));
  assert.ok(world.locations.some((l) => l.id === 'bouclier-ktx-quan-su' && l.parentId === 'hoc-vien-bouclier'));

  // Place a character inside Layer 4 Omega Dorm and verify aggregation all the way to De Tinh
  const updatedChars = world.characters.map((c) =>
    c.id === 'char-theo' ? { ...c, locationId: 'ktx-prenn-omega', roomId: 'o-301' } : c
  );
  const inPrennDorm = getCharsInNodeAndSub(world.locations, updatedChars, 'prenn-ky-tuc-xa');
  assert.ok(inPrennDorm.some((c) => c.id === 'char-theo'));
  const inPrenn = getCharsInNodeAndSub(world.locations, updatedChars, 'hoc-vien-prenn');
  assert.ok(inPrenn.some((c) => c.id === 'char-theo'));
  assert.equal(
    getLocPathString(world.locations, 'ktx-prenn-omega'),
    'Đế Tinh (Imperial Capital) › Học viện Prenn › Quần thể Ký Túc Xá & Căng Tin › KTX Khu O · Học viên Omega'
  );

  // Verify non-destructive migration appends missing dorms to legacy saves without losing user edits
  const legacyWorld = {
    ...world,
    locations: world.locations
      .filter((l) => !l.id.startsWith('ktx-prenn-') && l.id !== 'lierre-ktx-beta' && l.id !== 'bouclier-ktx-quan-su')
      .map((l) => (l.id === 'prenn-ky-tuc-xa' ? { ...l, name: 'Khu Ký Túc Xá & Căng Tin' } : l)),
  };
  const migrated = migrateWorldDefaults(legacyWorld, world.locations);
  assert.equal(migrated.locations.length, world.locations.length);
  assert.equal(
    migrated.locations.find((l) => l.id === 'prenn-ky-tuc-xa')?.name,
    'Quần thể Ký Túc Xá & Căng Tin'
  );

  // Verify handcrafted and deterministic fallback 2D floorplans
  const omegaLoc = world.locations.find((l) => l.id === 'ktx-prenn-omega')!;
  const omegaBp = getFloorplanForLocation(omegaLoc);
  assert.equal(omegaBp.code, 'PRN-DORM-O03');
  assert.ok(omegaBp.rooms.length >= 6);

  const customLoc = {
    ...omegaLoc,
    id: 'custom-loc-999',
    name: 'Phòng Bí Mật Tự Tạo',
  };
  const fallbackBp = getFloorplanForLocation(customLoc);
  assert.equal(fallbackBp.locationId, 'custom-loc-999');
  assert.ok(fallbackBp.rooms.length >= 4);
});

test('Every single location in the Star Empire has a unique, non-overlapping 2D floorplan', async () => {
  const { getFloorplanForLocation } = await import('../data/floorplans');
  const world = getDefaultWorld();

  const geometrySignatures = new Map<string, string>();
  const codeSignatures = new Map<string, string>();

  for (const loc of world.locations) {
    const bp = getFloorplanForLocation(loc);
    assert.ok(bp.rooms.length >= 4, `Location ${loc.id} must have at least 4 rooms`);

    // 1. Validate bounds and non-overlapping rooms for EVERY floorplan
    for (let i = 0; i < bp.rooms.length; i += 1) {
      const a = bp.rooms[i];
      assert.ok(
        a.x >= 0 && a.y >= 0 && a.w > 0 && a.h > 0 && a.x + a.w <= bp.width && a.y + a.h <= bp.height,
        `Room ${a.id} in ${loc.id} is out of bounds (${a.x},${a.y},${a.w}x${a.h} vs ${bp.width}x${bp.height})`
      );
      for (let j = i + 1; j < bp.rooms.length; j += 1) {
        const b = bp.rooms[j];
        const overlaps = !(
          a.x + a.w <= b.x ||
          b.x + b.w <= a.x ||
          a.y + a.h <= b.y ||
          b.y + b.h <= a.y
        );
        assert.equal(
          overlaps,
          false,
          `Rooms ${a.id} and ${b.id} overlap inside floorplan ${loc.id}`
        );
      }
    }

    // 2. Verify zero duplicate blueprints across the entire world
    const geomSig = bp.rooms
      .map((r) => `${r.x}:${r.y}:${r.w}:${r.h}:${r.kind}`)
      .sort()
      .join('|');
    const prevGeom = geometrySignatures.get(geomSig);
    assert.equal(
      prevGeom,
      undefined,
      `Duplicate 2D floorplan geometry detected between "${prevGeom}" and "${loc.id}"`
    );
    geometrySignatures.set(geomSig, loc.id);

    const codeSig = bp.rooms
      .map((r) => `${r.code}:${r.name}`)
      .sort()
      .join('|');
    const prevCode = codeSignatures.get(codeSig);
    assert.equal(
      prevCode,
      undefined,
      `Duplicate 2D floorplan room list detected between "${prevCode}" and "${loc.id}"`
    );
    codeSignatures.set(codeSig, loc.id);
  }

  assert.equal(geometrySignatures.size, world.locations.length);

  // 3. Custom user-created locations also produce distinct layouts
  const sampleBase = world.locations[0];
  const customGeoms = new Set<string>();
  for (let i = 1; i <= 6; i += 1) {
    const bp = getFloorplanForLocation({
      ...sampleBase,
      id: `user-custom-zone-${i}`,
      name: `Khu Tự Tạo ${i}`,
    });
    const sig = bp.rooms
      .map((r) => `${r.x}:${r.y}:${r.w}:${r.h}`)
      .sort()
      .join('|');
    customGeoms.add(sig);
  }
  assert.ok(customGeoms.size >= 4, 'Custom locations should vary across multiple architectural layouts');
});

test('Upper City is expanded to 10 districts + 4 Hologram Blvd sub-venues and migrates legacy worlds', async () => {
  const { migrateWorldDefaults } = await import('./worldLogic');
  const world = getDefaultWorld();

  const upperCityDistricts = world.locations.filter((l) => l.parentId === 'do-thi-tang-tren');
  assert.equal(upperCityDistricts.length, 10);
  assert.ok(upperCityDistricts.every((l) => l.layer === 3));

  const blvdSubVenues = world.locations.filter((l) => l.parentId === 'pho-thuong-mai');
  assert.equal(blvdSubVenues.length, 4);
  assert.ok(blvdSubVenues.every((l) => l.layer === 4));

  // Verify legacy 3-district Upper City world upgrades cleanly without losing custom user data
  const legacyUpperCityIds = new Set([
    'san-van-dong-esports',
    'trung-tam-tai-chinh',
    'vuon-treo-thien-ha',
    'ga-tau-dem-tu-truong',
    'nha-hat-pha-le',
    'khu-dan-cu-cao-cap',
    'benh-vien-de-do',
    'pho-am-thuc-sinh-hoc',
    'tiem-huong-pheromone',
    'cho-cong-nghe-quang-nao',
    'skybar-anh-sao',
  ]);
  const legacyWorld = {
    ...world,
    locations: world.locations
      .filter((l) => !legacyUpperCityIds.has(l.id))
      .map((l) => {
        if (l.id === 'thap-quang-nao') return { ...l, x: 500, y: 360 };
        if (l.id === 'tap-doan-duoc') return { ...l, x: 1100, y: 360 };
        if (l.id === 'pho-thuong-mai') return { ...l, x: 800, y: 690 };
        return l;
      }),
  };

  const migrated = migrateWorldDefaults(legacyWorld, world.locations);
  assert.equal(
    migrated.locations.filter((l) => l.parentId === 'do-thi-tang-tren').length,
    10
  );
  assert.equal(
    migrated.locations.filter((l) => l.parentId === 'pho-thuong-mai').length,
    4
  );
  // Repositioned legacy coordinates cleanly onto the expanded 10-district grid
  const migratedThap = migrated.locations.find((l) => l.id === 'thap-quang-nao')!;
  assert.equal(migratedThap.x, 310);
  assert.equal(migratedThap.y, 185);
});

test('Every single map location renders a real raster concept-art painting with unique framing & caption', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { ALL_RASTER_ART, getLocationArtSpec } = await import('../data/locationIllustrations');
  const world = getDefaultWorld();

  // Verify all 12 generated raster paintings exist on disk
  const assetEntries = Object.entries(ALL_RASTER_ART);
  assert.equal(assetEntries.length, 12);
  for (const [key, relUrl] of assetEntries) {
    const absPath = path.resolve(process.cwd(), relUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(absPath), `Missing raster artwork for ${key}: ${absPath}`);
  }

  // Verify EVERY single location resolves to an existing raster artwork with unique framing + caption
  const seenSignatures = new Map<string, string>();
  const seenCaptions = new Map<string, string>();

  for (const loc of world.locations) {
    const spec = getLocationArtSpec(loc);
    assert.ok(spec.rasterUrl.startsWith('/src/assets/images/'), `Location ${loc.id} must have a rasterUrl`);
    const absPath = path.resolve(process.cwd(), spec.rasterUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(absPath), `Location ${loc.id} references missing file: ${absPath}`);
    assert.ok(spec.caption.length >= 10, `Location ${loc.id} must have a descriptive art caption`);
    assert.ok(spec.styleTag.length >= 3, `Location ${loc.id} must have a styleTag`);
    assert.ok(spec.zoom >= 1 && spec.zoom <= 1.85, `Location ${loc.id} zoom out of bounds: ${spec.zoom}`);

    const visualSig = `${spec.rasterUrl}|${spec.focalX}|${spec.focalY}|${spec.zoom}|${spec.cssFilter}|${spec.tintColor}`;
    const prevSig = seenSignatures.get(visualSig);
    assert.equal(
      prevSig,
      undefined,
      `Duplicate illustration visual framing between "${prevSig}" and "${loc.id}"`
    );
    seenSignatures.set(visualSig, loc.id);

    const prevCap = seenCaptions.get(spec.caption);
    assert.equal(
      prevCap,
      undefined,
      `Duplicate illustration caption between "${prevCap}" and "${loc.id}"`
    );
    seenCaptions.set(spec.caption, loc.id);
  }

  assert.equal(seenSignatures.size, world.locations.length);
});


