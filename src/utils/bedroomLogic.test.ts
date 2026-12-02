import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BEDROOM_TEMPLATES,
  FLOOR_THEMES,
  FURNITURE_BY_ID,
  FURNITURE_CATALOG,
  WALL_THEMES,
} from '../data/bedroomCatalog';
import {
  addSmallPropToFurniture,
  findMountableItemAtTile,
  hasFurnitureCollision,
  interactWithSmallProp,
  mountAvatarOnItem,
  removeSmallPropFromFurniture,
  sanitizeBedrooms,
  standUpAvatar,
  toggleFurnitureOpen,
  toggleFurniturePower,
  toggleRoomLights,
} from './bedroomLogic';
import {
  computeAnchoredAvatarWorldPose,
  computeBedroomStructuralKey,
  computeEffectiveRoomLighting,
  computeFocusCameraPreset,
  dampAngle,
  dampScalar,
  tileToWorldCenter,
} from './bedroom3dLogic';
import { SMALL_PROP_CATALOG } from '../data/smallPropsCatalog';
import type { CharacterBedroom, PlacedFurnitureItem } from '../types/world';

test('FURNITURE_CATALOG has 56 unique items and 8 floor/wall themes with valid dimensions', () => {
  assert.equal(FURNITURE_CATALOG.length, 56);
  assert.equal(FLOOR_THEMES.length, 8);
  assert.equal(WALL_THEMES.length, 8);
  const seen = new Set<string>();
  for (const item of FURNITURE_CATALOG) {
    assert.equal(seen.has(item.id), false, `Duplicate catalog ID: ${item.id}`);
    seen.add(item.id);
    assert.ok(item.w >= 1 && item.h >= 1, `Invalid dimensions for ${item.id}`);
    assert.ok(item.swatches.length >= 2, `Missing color swatches for ${item.id}`);
  }
});

test('SMALL_PROP_CATALOG has 16 unique props with complete interaction labels', () => {
  assert.equal(SMALL_PROP_CATALOG.length, 16);
  const seen = new Set<string>();
  for (const prop of SMALL_PROP_CATALOG) {
    assert.equal(seen.has(prop.id), false, `Duplicate prop ID: ${prop.id}`);
    seen.add(prop.id);
    assert.ok(prop.actionLabel.length > 0 && prop.resetLabel.length > 0);
  }
});

test('all BEDROOM_TEMPLATES have collision-free starter items within bounds', () => {
  for (const tpl of BEDROOM_TEMPLATES) {
    const placed: PlacedFurnitureItem[] = [];
    tpl.starterItems.forEach((starter, idx) => {
      assert.ok(
        FURNITURE_BY_ID[starter.catalogId],
        `Unknown starter catalogId ${starter.catalogId} in ${tpl.id}`
      );
      const collides = hasFurnitureCollision(
        placed,
        {
          catalogId: starter.catalogId,
          x: starter.x,
          y: starter.y,
          rotation: starter.rotation,
        },
        tpl.cols,
        tpl.rows
      );
      assert.equal(
        collides,
        false,
        `Starter item ${starter.catalogId} (#${idx}) collides in template ${tpl.id}`
      );
      placed.push({
        id: `it-${idx}`,
        catalogId: starter.catalogId,
        x: starter.x,
        y: starter.y,
        rotation: starter.rotation,
      });
    });
  }
});

test('toggleFurnitureOpen, toggleFurniturePower, and toggleRoomLights toggle states cleanly', () => {
  const baseRoom: CharacterBedroom = {
    id: 'room-1',
    characterId: 'char-1',
    roomName: 'Phòng thử nghiệm',
    templateId: 'dorm-standard',
    linkedLocationId: 'ktx-prenn-beta',
    floorThemeId: 'warm-oak',
    wallThemeId: 'starlight-navy',
    lightingMood: 'starlight',
    roomLightsOn: true,
    scentDiffuser: '',
    privacyNote: '',
    items: [
      { id: 'f-nightstand', catalogId: 'nightstand', x: 3, y: 0, rotation: 0 },
    ],
    avatarPos: { x: 4, y: 5 },
    avatarPose: 'stand',
    avatarAnchorItemId: null,
    updatedAt: 1,
  };

  const opened = toggleFurnitureOpen(baseRoom, 'f-nightstand');
  assert.equal(opened.items[0].isOpen, true);
  const closed = toggleFurnitureOpen(opened, 'f-nightstand');
  assert.equal(closed.items[0].isOpen, false);

  const poweredOff = toggleFurniturePower(baseRoom, 'f-nightstand');
  assert.equal(poweredOff.items[0].isPoweredOn, false);
  const poweredOn = toggleFurniturePower(poweredOff, 'f-nightstand');
  assert.equal(poweredOn.items[0].isPoweredOn, true);

  const lightsOff = toggleRoomLights(baseRoom);
  assert.equal(lightsOff.roomLightsOn, false);
  const lightsBackOn = toggleRoomLights(lightsOff);
  assert.equal(lightsBackOn.roomLightsOn, true);
});

test('computeEffectiveRoomLighting darkens room when roomLightsOn is false and responds to individual lamps', () => {
  const itemsAllOn: PlacedFurnitureItem[] = [
    { id: 'n1', catalogId: 'nightstand', x: 1, y: 0, rotation: 0, isPoweredOn: true },
    { id: 'l1', catalogId: 'lamp-floor', x: 4, y: 0, rotation: 0, isPoweredOn: true },
  ];
  const itemsAllOff: PlacedFurnitureItem[] = itemsAllOn.map((it) => ({
    ...it,
    isPoweredOn: false,
  }));

  const litAllOn = computeEffectiveRoomLighting('starlight', true, itemsAllOn);
  const litAllOff = computeEffectiveRoomLighting('starlight', true, itemsAllOff);
  const darkWithLamp = computeEffectiveRoomLighting('starlight', false, itemsAllOn);
  const darkPitch = computeEffectiveRoomLighting('starlight', false, itemsAllOff);

  assert.equal(litAllOn.poweredLightCount, 2);
  assert.equal(litAllOff.poweredLightCount, 0);
  // Turning off individual lamps dims room fill noticeably even with ceiling lights on
  assert.ok(litAllOff.keyIntensity < litAllOn.keyIntensity);
  assert.ok(litAllOff.environmentIntensity < litAllOn.environmentIntensity);

  // Turning off master room lights sharply darkens ceiling fill, IBL, trim, and exposure while boosting local lamp pools
  assert.ok(darkWithLamp.keyIntensity < litAllOn.keyIntensity * 0.25);
  assert.ok(darkWithLamp.hemiIntensity < litAllOn.hemiIntensity * 0.35);
  assert.ok(darkWithLamp.environmentIntensity < litAllOn.environmentIntensity * 0.35);
  assert.ok(darkWithLamp.trimEmissiveIntensity < litAllOn.trimEmissiveIntensity * 0.3);
  assert.ok(darkWithLamp.exposure < litAllOn.exposure);
  assert.ok(darkWithLamp.lampPointIntensity > litAllOn.lampPointIntensity);

  // Turning off both room lights AND individual lamps makes the room darker still
  assert.ok(darkPitch.keyIntensity < darkWithLamp.keyIntensity);
  assert.ok(darkPitch.environmentIntensity < darkWithLamp.environmentIntensity);
  assert.ok(darkPitch.exposure < darkWithLamp.exposure);
});

test('addSmallPropToFurniture auto-opens drawer, enforces capacity, interacts, and removes cleanly', () => {
  const room: CharacterBedroom = {
    id: 'room-props',
    characterId: 'char-theo',
    roomName: 'Phòng ngăn kéo',
    templateId: 'dorm-standard',
    linkedLocationId: 'ktx-prenn-beta',
    floorThemeId: 'warm-oak',
    wallThemeId: 'omega-blossom',
    lightingMood: 'cozy',
    roomLightsOn: true,
    scentDiffuser: '',
    privacyNote: '',
    items: [
      { id: 'ns-1', catalogId: 'nightstand', x: 2, y: 0, rotation: 0, isOpen: false, storedProps: [] },
    ],
    avatarPos: { x: 4, y: 4 },
    avatarPose: 'stand',
    avatarAnchorItemId: null,
    updatedAt: 1,
  };

  // Nightstand capacity is 3
  const r1 = addSmallPropToFurniture(room, 'ns-1', 'prop-suppressant-syringe');
  assert.equal(r1.added, true);
  assert.equal(r1.bedroom.items[0].isOpen, true, 'Drawer should auto-open when packing a prop');
  assert.equal(r1.bedroom.items[0].storedProps?.length, 1);

  const r2 = addSmallPropToFurniture(r1.bedroom, 'ns-1', 'prop-strawberry-cake');
  const r3 = addSmallPropToFurniture(r2.bedroom, 'ns-1', 'prop-quantum-pad');
  assert.equal(r3.added, true);
  assert.equal(r3.bedroom.items[0].storedProps?.length, 3);

  const r4 = addSmallPropToFurniture(r3.bedroom, 'ns-1', 'prop-hot-tea');
  assert.equal(r4.added, false);
  assert.equal(r4.reason, 'full');

  const firstPropId = r3.bedroom.items[0].storedProps![0].id;
  const interacted = interactWithSmallProp(r3.bedroom, 'ns-1', firstPropId);
  assert.equal(interacted.propId, 'prop-suppressant-syringe');
  assert.equal(interacted.nextActive, true);
  assert.equal(interacted.bedroom.items[0].storedProps![0].isActive, true);

  const toggledBack = interactWithSmallProp(interacted.bedroom, 'ns-1', firstPropId);
  assert.equal(toggledBack.nextActive, false);

  const removed = removeSmallPropFromFurniture(toggledBack.bedroom, 'ns-1', firstPropId);
  assert.equal(removed.items[0].storedProps?.length, 2);
});

test('mountAvatarOnItem, findMountableItemAtTile, and standUpAvatar transition character poses cleanly', () => {
  const room: CharacterBedroom = {
    id: 'room-2',
    characterId: 'char-1',
    roomName: 'Phòng thử nghiệm 2',
    templateId: 'dorm-standard',
    linkedLocationId: 'ktx-prenn-beta',
    floorThemeId: 'warm-oak',
    wallThemeId: 'starlight-navy',
    lightingMood: 'starlight',
    scentDiffuser: '',
    privacyNote: '',
    items: [
      { id: 'f-bed', catalogId: 'bed-king', x: 0, y: 0, rotation: 0 },
      { id: 'f-night', catalogId: 'nightstand', x: 3, y: 0, rotation: 0 },
    ],
    avatarPos: { x: 4, y: 5 },
    avatarPose: 'stand',
    avatarAnchorItemId: null,
    updatedAt: 1,
  };

  assert.equal(findMountableItemAtTile(room.items, 1, 1)?.id, 'f-bed');
  assert.equal(findMountableItemAtTile(room.items, 3, 0), null);

  const mounted = mountAvatarOnItem(room, 'f-bed');
  assert.equal(mounted.avatarAnchorItemId, 'f-bed');
  assert.equal(mounted.avatarPose, 'sleep');

  const stood = standUpAvatar(mounted, 9, 7);
  assert.equal(stood.avatarAnchorItemId, null);
  assert.equal(stood.avatarPose, 'stand');
  assert.ok(stood.avatarPos);
  // Standing tile should be outside the 3x3 bed footprint (0..2, 0..2)
  const insideBed = stood.avatarPos.x < 3 && stood.avatarPos.y < 3;
  assert.equal(insideBed, false);
});

test('computeAnchoredAvatarWorldPose rotates local offsets and headings across 0/90/180/270 deg', () => {
  const sofaCat = FURNITURE_BY_ID['sofa-lounge'];
  assert.ok(sofaCat?.mount);

  const item0: PlacedFurnitureItem = {
    id: 's0',
    catalogId: 'sofa-lounge',
    x: 2,
    y: 2,
    rotation: 0,
  };
  const center0 = tileToWorldCenter(2, 2, sofaCat.w, sofaCat.h, 0, 10, 8);
  const pose0 = computeAnchoredAvatarWorldPose(item0, sofaCat, 10, 8);
  assert.equal(pose0.pose, 'sit');
  assert.ok(Math.abs(pose0.x - (center0.x + sofaCat.mount.localOffset[0])) < 1e-6);
  assert.ok(Math.abs(pose0.z - (center0.z + sofaCat.mount.localOffset[2])) < 1e-6);

  const item90: PlacedFurnitureItem = { ...item0, rotation: 90 };
  const pose90 = computeAnchoredAvatarWorldPose(item90, sofaCat, 10, 8);
  assert.notEqual(pose90.rotY, pose0.rotY);

  const focus = computeFocusCameraPreset(pose0.x, pose0.y, pose0.z);
  assert.equal(focus.fov, 34);
  assert.ok(focus.position[1] > pose0.y + 1.5);
});

test('sanitizeBedrooms resets orphaned avatarAnchorItemId and preserves valid roomLightsOn and storedProps', () => {
  const sanitized = sanitizeBedrooms([
    {
      id: 'room-orphan',
      characterId: 'char-elodie',
      roomName: 'Phòng kiểm tra',
      templateId: 'dorm-vip',
      roomLightsOn: false,
      items: [
        {
          id: 'f-1',
          catalogId: 'nightstand',
          x: 1,
          y: 1,
          rotation: 0,
          isOpen: true,
          storedProps: [
            { id: 'sp-1', propId: 'prop-suppressant-syringe', isActive: true },
            { id: 'sp-bad', propId: 'non-existent-prop', isActive: false },
            { id: 'sp-2', propId: 'prop-strawberry-cake', isActive: false },
          ],
        },
      ],
      avatarPose: 'sleep',
      avatarAnchorItemId: 'missing-bed-id',
    },
  ]);

  assert.equal(sanitized.length, 1);
  assert.equal(sanitized[0].roomLightsOn, false);
  assert.equal(sanitized[0].items[0].isOpen, true);
  assert.equal(sanitized[0].items[0].storedProps?.length, 2);
  assert.equal(sanitized[0].items[0].storedProps?.[0].propId, 'prop-suppressant-syringe');
  assert.equal(sanitized[0].items[0].storedProps?.[0].isActive, true);
  assert.equal(sanitized[0].items[0].storedProps?.[1].propId, 'prop-strawberry-cake');
  assert.equal(sanitized[0].avatarAnchorItemId, null);
  assert.equal(sanitized[0].avatarPose, 'stand');
});

test('computeBedroomStructuralKey is invariant across object-to-object interactions, avatar mounting, small-prop toggles, and transforms', () => {
  const baseRoom: CharacterBedroom = {
    id: 'room-perf',
    characterId: 'char-1',
    roomName: 'Phòng tối ưu',
    templateId: 'dorm-standard',
    linkedLocationId: 'ktx-prenn-beta',
    floorThemeId: 'warm-oak',
    wallThemeId: 'starlight-navy',
    lightingMood: 'starlight',
    roomLightsOn: true,
    scentDiffuser: 'Gỗ tuyết tùng',
    privacyNote: 'Khóa riêng tư',
    items: [
      { id: 'bed-1', catalogId: 'bed-king', x: 0, y: 0, rotation: 0 },
      { id: 'sofa-1', catalogId: 'sofa-lounge', x: 5, y: 2, rotation: 0 },
      {
        id: 'ns-1',
        catalogId: 'nightstand',
        x: 3,
        y: 0,
        rotation: 0,
        isOpen: true,
        isPoweredOn: true,
        storedProps: [{ id: 'sp-1', propId: 'prop-suppressant-syringe', isActive: false }],
      },
      { id: 'lamp-1', catalogId: 'lamp-floor', x: 6, y: 0, rotation: 0, isPoweredOn: true },
    ],
    avatarPos: { x: 4, y: 4 },
    avatarPose: 'stand',
    avatarAnchorItemId: null,
    updatedAt: 100,
  };

  const makeKey = (
    room: CharacterBedroom,
    overrides?: Partial<Parameters<typeof computeBedroomStructuralKey>[0]>
  ) =>
    computeBedroomStructuralKey({
      bedroom: room,
      templateId: room.templateId,
      floorThemeId: room.floorThemeId,
      wallThemeId: room.wallThemeId,
      ...overrides,
    });

  const kBase = makeKey(baseRoom);

  // All interactive transitions between objects MUST keep the exact same structural key (0 scene rebuilds!)
  assert.equal(makeKey(toggleRoomLights(baseRoom)), kBase);
  assert.equal(makeKey(toggleFurnitureOpen(baseRoom, 'ns-1')), kBase);
  assert.equal(makeKey(toggleFurniturePower(baseRoom, 'lamp-1')), kBase);
  assert.equal(makeKey(mountAvatarOnItem(baseRoom, 'bed-1')), kBase);
  assert.equal(makeKey(mountAvatarOnItem(mountAvatarOnItem(baseRoom, 'bed-1'), 'sofa-1')), kBase);
  assert.equal(makeKey(standUpAvatar(mountAvatarOnItem(baseRoom, 'bed-1'), 10, 8)), kBase);
  assert.equal(makeKey(interactWithSmallProp(baseRoom, 'ns-1', 'sp-1').bedroom), kBase);
  assert.equal(makeKey(addSmallPropToFurniture(baseRoom, 'ns-1', 'prop-hot-tea').bedroom), kBase);
  assert.equal(
    makeKey({
      ...baseRoom,
      items: baseRoom.items.map((it) =>
        it.id === 'ns-1' ? { ...it, x: 4, y: 1, rotation: 90 } : it
      ),
    }),
    kBase
  );
  assert.equal(
    makeKey({
      ...baseRoom,
      lightingMood: 'sunset',
      roomName: 'Đổi tên phòng',
      scentDiffuser: 'Hương hoa oải hương',
      privacyNote: 'Ghi chú mới',
      updatedAt: 9999,
    }),
    kBase
  );

  // True structural changes (material swatch, floor/wall theme, or 0<->1 custom props) invalidate key
  assert.notEqual(
    makeKey({
      ...baseRoom,
      items: baseRoom.items.map((it) =>
        it.id === 'ns-1' ? { ...it, colorVariant: '#f43f5e' } : it
      ),
    }),
    kBase
  );
  assert.notEqual(
    makeKey(removeSmallPropFromFurniture(baseRoom, 'ns-1', 'sp-1')),
    kBase
  );
  assert.notEqual(makeKey(baseRoom, { floorThemeId: 'imperial-marble' }), kBase);
  assert.notEqual(makeKey(baseRoom, { wallThemeId: 'royal-gold' }), kBase);
});

test('dampScalar and dampAngle are frame-rate independent and handle wraparound cleanly', () => {
  assert.equal(dampScalar(0.2, 1.0, 10, 0), 0.2);

  // One 32ms step must match two consecutive 16ms steps (exponential damping property!)
  const oneStep = dampScalar(0, 1, 8.5, 0.032);
  const halfStep = dampScalar(0, 1, 8.5, 0.016);
  const twoSteps = dampScalar(halfStep, 1, 8.5, 0.016);
  assert.ok(Math.abs(oneStep - twoSteps) < 1e-6);

  // Monotonic convergence & epsilon snap
  assert.ok(halfStep > 0 && halfStep < oneStep && oneStep < 1);
  assert.equal(dampScalar(0.99996, 1.0, 10, 0.016), 1.0);

  // Shortest-path angular wraparound across +PI / -PI
  const nearPosPi = Math.PI - 0.1;
  const nearNegPi = -Math.PI + 0.1;
  const stepped = dampAngle(nearPosPi, nearNegPi, 10, 0.016);
  // Shortest path from (PI - 0.1) to (-PI + 0.1) is +0.2 rad, so stepped > nearPosPi
  assert.ok(stepped > nearPosPi);
});

