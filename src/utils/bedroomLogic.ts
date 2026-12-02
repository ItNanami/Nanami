import type {
  BedroomTemplateId,
  Character,
  CharacterAvatarPose,
  CharacterBedroom,
  PlacedFurnitureItem,
  StoredSmallProp,
} from '../types/world';
import {
  BEDROOM_TEMPLATE_BY_ID,
  FLOOR_THEMES,
  FURNITURE_BY_ID,
  LIGHTING_MOODS,
  WALL_THEMES,
  type FurnitureCatalogItem,
} from '../data/bedroomCatalog';
import {
  FURNITURE_PROP_STORAGE,
  SMALL_PROP_BY_ID,
} from '../data/smallPropsCatalog';

export function getRotatedDimensions(
  w: number,
  h: number,
  rotation: 0 | 90 | 180 | 270
): { w: number; h: number } {
  return rotation === 90 || rotation === 270 ? { w: h, h: w } : { w, h };
}

export function clampItemToRoom(
  x: number,
  y: number,
  w: number,
  h: number,
  cols: number,
  rows: number
): { x: number; y: number } {
  const maxX = Math.max(0, cols - w);
  const maxY = Math.max(0, rows - h);
  return {
    x: Math.max(0, Math.min(maxX, Math.round(x))),
    y: Math.max(0, Math.min(maxY, Math.round(y))),
  };
}

export function rectsOverlap(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number }
): boolean {
  return !(
    a.x + a.w <= b.x ||
    b.x + b.w <= a.x ||
    a.y + a.h <= b.y ||
    b.y + b.h <= a.y
  );
}

export function hasFurnitureCollision(
  items: PlacedFurnitureItem[],
  candidate: {
    catalogId: string;
    x: number;
    y: number;
    rotation: 0 | 90 | 180 | 270;
  },
  cols: number,
  rows: number,
  ignoreItemId?: string
): boolean {
  const cat = FURNITURE_BY_ID[candidate.catalogId];
  if (!cat) return true;
  const dims = getRotatedDimensions(cat.w, cat.h, candidate.rotation);

  if (
    candidate.x < 0 ||
    candidate.y < 0 ||
    candidate.x + dims.w > cols ||
    candidate.y + dims.h > rows
  ) {
    return true;
  }

  // Rugs ('floor' layer) only collide with other rugs; standing furniture ('object') only collides with other standing furniture
  for (const other of items) {
    if (ignoreItemId && other.id === ignoreItemId) continue;
    const otherCat = FURNITURE_BY_ID[other.catalogId];
    if (!otherCat) continue;
    if (otherCat.layer !== cat.layer) continue;

    const otherDims = getRotatedDimensions(otherCat.w, otherCat.h, other.rotation);
    if (
      rectsOverlap(
        { x: candidate.x, y: candidate.y, w: dims.w, h: dims.h },
        { x: other.x, y: other.y, w: otherDims.w, h: otherDims.h }
      )
    ) {
      return true;
    }
  }
  return false;
}

export function findFirstFreeSpot(
  items: PlacedFurnitureItem[],
  catalogItem: FurnitureCatalogItem,
  cols: number,
  rows: number,
  rotation: 0 | 90 | 180 | 270 = 0
): { x: number; y: number } | null {
  const dims = getRotatedDimensions(catalogItem.w, catalogItem.h, rotation);
  for (let y = 0; y <= rows - dims.h; y += 1) {
    for (let x = 0; x <= cols - dims.w; x += 1) {
      if (
        !hasFurnitureCollision(
          items,
          { catalogId: catalogItem.id, x, y, rotation },
          cols,
          rows
        )
      ) {
        return { x, y };
      }
    }
  }
  return null;
}

/**
 * Finds a placed furniture item at tile (tx, ty) that supports character mounting (sleep/sit/relax).
 */
export function findMountableItemAtTile(
  items: PlacedFurnitureItem[],
  tx: number,
  ty: number
): PlacedFurnitureItem | null {
  for (const item of items) {
    const cat = FURNITURE_BY_ID[item.catalogId];
    if (!cat || !cat.mount) continue;
    const dims = getRotatedDimensions(cat.w, cat.h, item.rotation);
    if (tx >= item.x && tx < item.x + dims.w && ty >= item.y && ty < item.y + dims.h) {
      return item;
    }
  }
  return null;
}

export function toggleFurnitureOpen(
  bedroom: CharacterBedroom,
  itemId: string
): CharacterBedroom {
  return {
    ...bedroom,
    items: bedroom.items.map((it) =>
      it.id === itemId ? { ...it, isOpen: !it.isOpen } : it
    ),
  };
}

export function toggleFurniturePower(
  bedroom: CharacterBedroom,
  itemId: string
): CharacterBedroom {
  return {
    ...bedroom,
    items: bedroom.items.map((it) =>
      it.id === itemId
        ? { ...it, isPoweredOn: it.isPoweredOn === false ? true : false }
        : it
    ),
  };
}

export function toggleRoomLights(bedroom: CharacterBedroom): CharacterBedroom {
  const nextLightsOn = bedroom.roomLightsOn === false ? true : false;
  return {
    ...bedroom,
    roomLightsOn: nextLightsOn,
  };
}

export function addSmallPropToFurniture(
  bedroom: CharacterBedroom,
  itemId: string,
  propId: string
): { bedroom: CharacterBedroom; added: boolean; reason?: 'full' | 'invalid' } {
  if (!SMALL_PROP_BY_ID[propId]) {
    return { bedroom, added: false, reason: 'invalid' };
  }
  const target = bedroom.items.find((it) => it.id === itemId);
  if (!target) return { bedroom, added: false, reason: 'invalid' };
  const spec = FURNITURE_PROP_STORAGE[target.catalogId];
  if (!spec) return { bedroom, added: false, reason: 'invalid' };

  const current = target.storedProps || [];
  if (current.length >= spec.capacity) {
    return { bedroom, added: false, reason: 'full' };
  }

  const newProp: StoredSmallProp = {
    id: `sp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    propId,
    isActive: false,
  };

  return {
    added: true,
    bedroom: {
      ...bedroom,
      items: bedroom.items.map((it) =>
        it.id === itemId
          ? {
              ...it,
              // Automatically pull drawer/door open when packing an item so user sees it right away
              isOpen: spec.mode === 'surface' ? it.isOpen : true,
              storedProps: [...(it.storedProps || []), newProp],
            }
          : it
      ),
    },
  };
}

export function removeSmallPropFromFurniture(
  bedroom: CharacterBedroom,
  itemId: string,
  storedPropId: string
): CharacterBedroom {
  return {
    ...bedroom,
    items: bedroom.items.map((it) =>
      it.id === itemId
        ? {
            ...it,
            storedProps: (it.storedProps || []).filter((sp) => sp.id !== storedPropId),
          }
        : it
    ),
  };
}

export function interactWithSmallProp(
  bedroom: CharacterBedroom,
  itemId: string,
  storedPropId: string
): { bedroom: CharacterBedroom; propId: string | null; nextActive: boolean } {
  let matchedPropId: string | null = null;
  let nextActive = false;

  const nextItems = bedroom.items.map((it) => {
    if (it.id !== itemId) return it;
    const nextProps = (it.storedProps || []).map((sp) => {
      if (sp.id !== storedPropId) return sp;
      matchedPropId = sp.propId;
      nextActive = !sp.isActive;
      return { ...sp, isActive: nextActive };
    });
    return { ...it, storedProps: nextProps };
  });

  if (!matchedPropId) {
    return { bedroom, propId: null, nextActive: false };
  }
  return {
    bedroom: { ...bedroom, items: nextItems },
    propId: matchedPropId,
    nextActive,
  };
}

function getStarterStoredProps(
  catalogId: string,
  charId: string,
  uidPrefix: string,
  idx: number
): StoredSmallProp[] | undefined {
  let propIds: string[] | null = null;
  switch (catalogId) {
    case 'nightstand':
      propIds =
        charId === 'char-theo'
          ? ['prop-suppressant-syringe', 'prop-blocker-collar', 'prop-diary']
          : ['prop-suppressant-syringe', 'prop-quantum-pad'];
      break;
    case 'coffee-table':
      propIds = ['prop-macaron-box', 'prop-hot-tea'];
      break;
    case 'tea-cart':
      propIds = ['prop-strawberry-cake', 'prop-hot-tea'];
      break;
    case 'desk-holo':
      propIds = ['prop-holo-chip', 'prop-headphones'];
      break;
    case 'desk-study':
      propIds = ['prop-quantum-pad', 'prop-strawberry-cake'];
      break;
    case 'vanity-mirror':
      propIds = ['prop-perfume', 'prop-love-letter'];
      break;
    case 'wardrobe-glass':
      propIds = ['prop-perfume', 'prop-star-medal'];
      break;
    case 'med-suppressor':
      propIds = ['prop-suppressant-syringe', 'prop-pheromone-vial', 'prop-blocker-collar'];
      break;
    case 'display-safe':
      propIds = ['prop-holo-chip', 'prop-star-medal'];
      break;
    case 'dresser-chest':
      propIds = ['prop-diary', 'prop-plush-bunny'];
      break;
    case 'desk-kotatsu':
      propIds = ['prop-hot-tea', 'prop-macaron-box'];
      break;
    default:
      propIds = null;
  }
  if (!propIds) return undefined;
  return propIds.map((pid, pIdx) => ({
    id: `sp-${uidPrefix}-${idx}-${pIdx}`,
    propId: pid,
    isActive: false,
  }));
}

export function mountAvatarOnItem(
  bedroom: CharacterBedroom,
  itemId: string
): CharacterBedroom {
  const item = bedroom.items.find((it) => it.id === itemId);
  const cat = item ? FURNITURE_BY_ID[item.catalogId] : null;
  if (!item || !cat || !cat.mount) return bedroom;

  return {
    ...bedroom,
    avatarAnchorItemId: item.id,
    avatarPose: cat.mount.pose,
    avatarPos: { x: item.x, y: item.y },
  };
}

export function standUpAvatar(
  bedroom: CharacterBedroom,
  cols: number,
  rows: number
): CharacterBedroom {
  const anchored = bedroom.avatarAnchorItemId
    ? bedroom.items.find((it) => it.id === bedroom.avatarAnchorItemId)
    : null;

  if (anchored) {
    const cat = FURNITURE_BY_ID[anchored.catalogId];
    const dims = cat
      ? getRotatedDimensions(cat.w, cat.h, anchored.rotation)
      : { w: 1, h: 1 };

    // Try stepping right beside the furniture on an unoccupied standing tile
    const candidates: { x: number; y: number }[] = [];
    for (let dx = 0; dx < dims.w; dx += 1) {
      candidates.push({ x: anchored.x + dx, y: anchored.y + dims.h });
      candidates.push({ x: anchored.x + dx, y: anchored.y - 1 });
    }
    for (let dy = 0; dy < dims.h; dy += 1) {
      candidates.push({ x: anchored.x + dims.w, y: anchored.y + dy });
      candidates.push({ x: anchored.x - 1, y: anchored.y + dy });
    }

    for (const c of candidates) {
      if (c.x < 0 || c.y < 0 || c.x >= cols || c.y >= rows) continue;
      const blocked = bedroom.items.some((other) => {
        const oCat = FURNITURE_BY_ID[other.catalogId];
        if (!oCat || oCat.layer === 'floor') return false;
        const oDims = getRotatedDimensions(oCat.w, oCat.h, other.rotation);
        return (
          c.x >= other.x &&
          c.x < other.x + oDims.w &&
          c.y >= other.y &&
          c.y < other.y + oDims.h
        );
      });
      if (!blocked) {
        return {
          ...bedroom,
          avatarPose: 'stand',
          avatarAnchorItemId: null,
          avatarPos: c,
        };
      }
    }
  }

  const fallback = bedroom.avatarPos
    ? clampItemToRoom(bedroom.avatarPos.x, bedroom.avatarPos.y, 1, 1, cols, rows)
    : { x: Math.floor(cols / 2), y: Math.max(1, rows - 2) };

  return {
    ...bedroom,
    avatarPose: 'stand',
    avatarAnchorItemId: null,
    avatarPos: fallback,
  };
}

export function suggestTemplateForCharacter(char: Character): BedroomTemplateId {
  if (char.factionId === 'fac-royal' || char.factionId === 'fac-lavigne' || char.factionId === 'fac-bernard' || char.factionId === 'fac-rousseau' || char.factionId === 'fac-auclair') {
    if (char.rank.includes('Học viên')) return 'dorm-vip';
    return 'noble-suite';
  }
  if (char.factionId === 'fac-army' || char.locationId.startsWith('ky-ham') || char.locationId === 'tien-tuyen') {
    return 'flagship-cabin';
  }
  if (char.factionId === 'fac-under' || char.locationId.includes('tang-duoi') || char.locationId.includes('cho-den')) {
    return 'undercity-loft';
  }
  if (char.locationId.startsWith('prenn') || char.locationId.startsWith('ktx-') || char.locationId.startsWith('lierre') || char.locationId.startsWith('bouclier')) {
    return 'dorm-standard';
  }
  return 'upper-apartment';
}

export function createBedroomFromTemplate(
  char: Character,
  templateId: BedroomTemplateId,
  options?: {
    roomName?: string;
    linkedLocationId?: string;
    startEmpty?: boolean;
  }
): CharacterBedroom {
  const tpl = BEDROOM_TEMPLATE_BY_ID[templateId];
  const uidPrefix = `${char.id}-${Date.now().toString(36)}`;

  let wallThemeId = tpl.defaultWallId;
  let floorThemeId = tpl.defaultFloorId;
  if (char.trueCaste === 'Omega' && templateId === 'dorm-standard') {
    wallThemeId = 'omega-blossom';
    floorThemeId = 'sakura-plush';
  } else if (char.trueCaste === 'Alpha' && templateId === 'dorm-standard') {
    wallThemeId = 'crimson-citadel';
  }

  const starterItems: PlacedFurnitureItem[] = options?.startEmpty
    ? []
    : tpl.starterItems.map((it, idx) => ({
        id: `furn-${uidPrefix}-${idx}`,
        catalogId: it.catalogId,
        x: it.x,
        y: it.y,
        rotation: it.rotation,
        colorVariant: it.colorVariant,
        customLabel: it.customLabel,
        isOpen: false,
        isPoweredOn: true,
        storedProps: getStarterStoredProps(it.catalogId, char.id, uidPrefix, idx),
      }));

  // Add a cozy plush nest automatically for Omega starter rooms if space allows
  if (!options?.startEmpty && char.trueCaste === 'Omega' && !starterItems.some((i) => i.catalogId === 'plush-nest')) {
    const nestCat = FURNITURE_BY_ID['plush-nest'];
    const spot = nestCat ? findFirstFreeSpot(starterItems, nestCat, tpl.cols, tpl.rows) : null;
    if (spot) {
      starterItems.push({
        id: `furn-${uidPrefix}-nest`,
        catalogId: 'plush-nest',
        x: spot.x,
        y: spot.y,
        rotation: 0,
        colorVariant: '#f9a8d4',
        customLabel: 'Góc làm tổ riêng',
        isOpen: false,
        isPoweredOn: true,
      });
    }
  }

  return {
    id: `room-${char.id}`,
    characterId: char.id,
    roomName: options?.roomName?.trim() || `${tpl.shortTag} của ${char.name}`,
    templateId,
    linkedLocationId: options?.linkedLocationId || char.locationId || tpl.defaultLocationId,
    floorThemeId,
    wallThemeId,
    lightingMood: tpl.defaultMood,
    roomLightsOn: true,
    scentDiffuser: char.scent && !char.scent.startsWith('Không mùi')
      ? `Hương thoang thoảng: ${char.scent}`
      : 'Khử mùi trung tính · Không khí sạch',
    privacyNote:
      char.trueCaste === 'Omega'
        ? 'Khóa sinh trắc cấp S · Kích hoạt máy lọc Pheromone áp suất âm khi vào phòng.'
        : 'Khóa Quang Não cá nhân · Chỉ khách được cấp quyền tạm thời mới có thể gõ cửa.',
    items: starterItems,
    avatarPos: {
      x: Math.floor(tpl.cols / 2),
      y: Math.max(1, tpl.rows - 2),
    },
    avatarPose: 'stand',
    avatarAnchorItemId: null,
    updatedAt: Date.now(),
  };
}

export function applyTemplateChange(
  bedroom: CharacterBedroom,
  newTemplateId: BedroomTemplateId,
  resetToTemplateLayout = false
): CharacterBedroom {
  const tpl = BEDROOM_TEMPLATE_BY_ID[newTemplateId];
  if (resetToTemplateLayout) {
    const uidPrefix = `${bedroom.characterId}-${Date.now().toString(36)}`;
    return {
      ...bedroom,
      templateId: newTemplateId,
      floorThemeId: tpl.defaultFloorId,
      wallThemeId: tpl.defaultWallId,
      lightingMood: tpl.defaultMood,
      roomLightsOn: bedroom.roomLightsOn === false ? false : true,
      items: tpl.starterItems.map((it, idx) => ({
        id: `furn-${uidPrefix}-${idx}`,
        catalogId: it.catalogId,
        x: it.x,
        y: it.y,
        rotation: it.rotation,
        colorVariant: it.colorVariant,
        customLabel: it.customLabel,
        isOpen: false,
        isPoweredOn: true,
        storedProps: getStarterStoredProps(it.catalogId, bedroom.characterId, uidPrefix, idx),
      })),
      avatarPos: { x: Math.floor(tpl.cols / 2), y: Math.max(1, tpl.rows - 2) },
      avatarPose: 'stand',
      avatarAnchorItemId: null,
      updatedAt: Date.now(),
    };
  }

  // Keep existing decorated furniture and smoothly re-fit any item outside the new room bounds
  const fitted: PlacedFurnitureItem[] = [];
  for (const item of bedroom.items) {
    const cat = FURNITURE_BY_ID[item.catalogId];
    if (!cat) continue;
    const dims = getRotatedDimensions(cat.w, cat.h, item.rotation);
    const clamped = clampItemToRoom(item.x, item.y, dims.w, dims.h, tpl.cols, tpl.rows);
    if (
      !hasFurnitureCollision(
        fitted,
        { catalogId: item.catalogId, x: clamped.x, y: clamped.y, rotation: item.rotation },
        tpl.cols,
        tpl.rows
      )
    ) {
      fitted.push({ ...item, x: clamped.x, y: clamped.y });
    } else {
      const spot = findFirstFreeSpot(fitted, cat, tpl.cols, tpl.rows, item.rotation);
      if (spot) {
        fitted.push({ ...item, x: spot.x, y: spot.y });
      }
    }
  }

  const clampedAvatar = bedroom.avatarPos
    ? clampItemToRoom(bedroom.avatarPos.x, bedroom.avatarPos.y, 1, 1, tpl.cols, tpl.rows)
    : { x: Math.floor(tpl.cols / 2), y: Math.max(1, tpl.rows - 2) };

  const anchorStillExists =
    bedroom.avatarAnchorItemId && fitted.some((it) => it.id === bedroom.avatarAnchorItemId);

  return {
    ...bedroom,
    templateId: newTemplateId,
    items: fitted,
    avatarPos: clampedAvatar,
    avatarPose: anchorStillExists ? bedroom.avatarPose || 'stand' : 'stand',
    avatarAnchorItemId: anchorStillExists ? bedroom.avatarAnchorItemId : null,
    updatedAt: Date.now(),
  };
}

export function getDefaultSeedBedrooms(characters: Character[]): CharacterBedroom[] {
  const bedrooms: CharacterBedroom[] = [];

  const elodie = characters.find((c) => c.id === 'char-elodie');
  if (elodie) {
    bedrooms.push({
      ...createBedroomFromTemplate(elodie, 'dorm-vip', {
        roomName: 'Phòng VIP 501 · KTX Quý tộc Prenn',
        linkedLocationId: 'ktx-prenn-quy-toc',
      }),
      wallThemeId: 'crimson-citadel',
      floorThemeId: 'obsidian-marble',
      lightingMood: 'starlight',
      scentDiffuser: 'Trà Đen Đắng nhẹ kết hợp tinh dầu Tuyết Tùng',
      privacyNote: 'Khóa vân tay + mống mắt cấp độ Gia tộc Lavigne. Cấm người lạ tự ý chạm vào sa bàn.',
    });
  }

  const theo = characters.find((c) => c.id === 'char-theo');
  if (theo) {
    const theoRoom = createBedroomFromTemplate(theo, 'dorm-standard', {
      roomName: 'Phòng 204 · KTX Khu B (Ẩn danh)',
      linkedLocationId: 'ktx-prenn-beta',
    });
    bedrooms.push({
      ...theoRoom,
      wallThemeId: 'omega-blossom',
      floorThemeId: 'warm-oak',
      lightingMood: 'cozy',
      scentDiffuser: 'Máy lọc Pheromone bật 24/7 (Che giấu hương Sữa Dâu Tây)',
      privacyNote: 'Trong tủ đầu giường giấu ống thuốc ức chế nồng độ cao. Luôn khóa trái trước khi tháo vòng cổ.',
    });
  }

  return bedrooms;
}

const VALID_POSES = new Set<CharacterAvatarPose>(['stand', 'sleep', 'sit', 'relax']);

export function sanitizeBedrooms(raw: unknown): CharacterBedroom[] {
  if (!Array.isArray(raw)) return [];
  const validFloorIds = new Set(FLOOR_THEMES.map((f) => f.id));
  const validWallIds = new Set(WALL_THEMES.map((w) => w.id));
  const validMoods = new Set(LIGHTING_MOODS.map((m) => m.id));

  const out: CharacterBedroom[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const b = entry as Partial<CharacterBedroom>;
    if (!b.id || !b.characterId || !b.templateId || !(b.templateId in BEDROOM_TEMPLATE_BY_ID)) {
      continue;
    }
    const tpl = BEDROOM_TEMPLATE_BY_ID[b.templateId];
    const items: PlacedFurnitureItem[] = Array.isArray(b.items)
      ? b.items
          .filter(
            (it): it is PlacedFurnitureItem =>
              Boolean(it && typeof it.id === 'string' && typeof it.catalogId === 'string' && FURNITURE_BY_ID[it.catalogId])
          )
          .map((it) => {
            const rot: 0 | 90 | 180 | 270 =
              it.rotation === 90 || it.rotation === 180 || it.rotation === 270 ? it.rotation : 0;
            const cat = FURNITURE_BY_ID[it.catalogId];
            const dims = getRotatedDimensions(cat.w, cat.h, rot);
            const clamped = clampItemToRoom(
              Number.isFinite(it.x) ? it.x : 0,
              Number.isFinite(it.y) ? it.y : 0,
              dims.w,
              dims.h,
              tpl.cols,
              tpl.rows
            );
            const storageSpec = FURNITURE_PROP_STORAGE[it.catalogId];
            const sanitizedProps: StoredSmallProp[] | undefined =
              storageSpec && Array.isArray(it.storedProps)
                ? it.storedProps
                    .filter(
                      (sp): sp is StoredSmallProp =>
                        Boolean(
                          sp &&
                            typeof sp.id === 'string' &&
                            typeof sp.propId === 'string' &&
                            SMALL_PROP_BY_ID[sp.propId]
                        )
                    )
                    .slice(0, storageSpec.capacity)
                    .map((sp) => ({
                      id: sp.id,
                      propId: sp.propId,
                      isActive: Boolean(sp.isActive),
                    }))
                : undefined;

            return {
              id: it.id,
              catalogId: it.catalogId,
              x: clamped.x,
              y: clamped.y,
              rotation: rot,
              colorVariant: typeof it.colorVariant === 'string' ? it.colorVariant : undefined,
              customLabel: typeof it.customLabel === 'string' ? it.customLabel : undefined,
              isOpen: Boolean(it.isOpen),
              isPoweredOn: it.isPoweredOn === false ? false : true,
              storedProps: sanitizedProps,
            };
          })
      : [];

    const validAnchorId =
      typeof b.avatarAnchorItemId === 'string' && items.some((it) => it.id === b.avatarAnchorItemId)
        ? b.avatarAnchorItemId
        : null;
    const validPose: CharacterAvatarPose =
      validAnchorId && b.avatarPose && VALID_POSES.has(b.avatarPose) ? b.avatarPose : 'stand';

    out.push({
      id: b.id,
      characterId: b.characterId,
      roomName: typeof b.roomName === 'string' && b.roomName.trim() ? b.roomName : tpl.name,
      templateId: b.templateId,
      linkedLocationId: typeof b.linkedLocationId === 'string' ? b.linkedLocationId : tpl.defaultLocationId,
      floorThemeId: b.floorThemeId && validFloorIds.has(b.floorThemeId) ? b.floorThemeId : tpl.defaultFloorId,
      wallThemeId: b.wallThemeId && validWallIds.has(b.wallThemeId) ? b.wallThemeId : tpl.defaultWallId,
      lightingMood: b.lightingMood && validMoods.has(b.lightingMood) ? b.lightingMood : tpl.defaultMood,
      roomLightsOn: b.roomLightsOn === false ? false : true,
      scentDiffuser: typeof b.scentDiffuser === 'string' ? b.scentDiffuser : '',
      privacyNote: typeof b.privacyNote === 'string' ? b.privacyNote : '',
      items,
      avatarPos:
        b.avatarPos && Number.isFinite(b.avatarPos.x) && Number.isFinite(b.avatarPos.y)
          ? clampItemToRoom(b.avatarPos.x, b.avatarPos.y, 1, 1, tpl.cols, tpl.rows)
          : { x: Math.floor(tpl.cols / 2), y: Math.max(1, tpl.rows - 2) },
      avatarPose: validPose,
      avatarAnchorItemId: validAnchorId,
      updatedAt: typeof b.updatedAt === 'number' ? b.updatedAt : Date.now(),
    });
  }
  return out;
}
