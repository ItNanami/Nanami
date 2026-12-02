import type {
  Character,
  ChronosState,
  DangerLevel,
  Faction,
  MapLocation,
  Relationship,
  SynergyEvaluation,
  WorldData,
} from '../types/world';
import { SCENT_POOL, SEASONS_ORDER, TIME_PHASES } from '../data/defaultWorld';
import { sanitizeBedrooms } from './bedroomLogic';
import { sanitizeMechas } from './mechaLogic';

const MENTAL_RANK_INDEX: Record<string, number> = {
  F: 0,
  E: 1,
  D: 2,
  C: 3,
  B: 4,
  A: 5,
  S: 6,
  SS: 7,
  SSS: 8,
};

const MECHA_TIER_INDEX: Record<string, number> = {
  C: 3,
  B: 4,
  A: 5,
  S: 6,
  'SS/SSS (Thần Cấp)': 8,
};

export function getVisibleCaste(char: Character, gmMode: boolean): string {
  if (gmMode) return char.trueCaste;
  if (char.isDisguised && char.publicCaste) return char.publicCaste;
  if (char.trueCaste === 'Trùng Tộc Cao Cấp' || char.trueCaste === 'Trùng Vương') {
    return char.publicCaste || 'Beta';
  }
  return char.trueCaste;
}

export function getVisibleScent(char: Character, gmMode: boolean): string {
  if (gmMode) return char.scent || 'Không mùi';
  if (char.isDisguised) return char.publicScent || 'Không mùi (Ngụy trang)';
  return char.scent || 'Không mùi';
}

export function getCasteRingColor(caste: string): string {
  if (caste === 'Enigma') return '#f5c542';
  if (caste === 'Alpha') return '#f43f5e';
  if (caste === 'Beta') return '#14b8a6';
  if (caste === 'Omega') return '#f472b6';
  if (caste && caste.includes('Trùng')) return '#a855f7';
  return '#94a3b8';
}

export function getCasteTextClass(caste: string): string {
  if (caste === 'Enigma') return 'text-amber-300';
  if (caste === 'Alpha') return 'text-rose-400';
  if (caste === 'Beta') return 'text-teal-300';
  if (caste === 'Omega') return 'text-pink-300';
  if (caste && caste.includes('Trùng')) return 'text-purple-300';
  return 'text-slate-300';
}

export function getDangerMeta(danger: DangerLevel): {
  label: string;
  shortLabel: string;
  color: string;
  textClass: string;
  symbol: string;
} {
  switch (danger) {
    case 'safe':
      return {
        label: 'An toàn Tuyệt đối',
        shortLabel: 'An toàn',
        color: '#10b981',
        textClass: 'text-emerald-400',
        symbol: '●',
      };
    case 'semi':
      return {
        label: 'Bán An toàn',
        shortLabel: 'Bán an toàn',
        color: '#f59e0b',
        textClass: 'text-amber-400',
        symbol: '▲',
      };
    case 'lawless':
      return {
        label: 'Vô pháp / Khu Ngầm',
        shortLabel: 'Vô pháp',
        color: '#f97316',
        textClass: 'text-orange-400',
        symbol: '◆',
      };
    case 'red':
      return {
        label: 'Vùng Đỏ Trùng Tộc',
        shortLabel: 'Vùng Đỏ',
        color: '#f43f5e',
        textClass: 'text-rose-400',
        symbol: '✖',
      };
  }
}

export function getRelationshipColor(type: string): string {
  if (type.includes('Hôn ước') || type.includes('Liên hôn')) return '#f5c542';
  if (type.includes('Tình cảm') || type.includes('Đánh dấu')) return '#f472b6';
  if (type.includes('Đối thủ') || type.includes('Thù địch')) return '#f43f5e';
  if (type.includes('Bí mật') || type.includes('Thao túng')) return '#a855f7';
  if (type.includes('Miễn nhiễm')) return '#94a3b8';
  return '#38bdf8';
}

export function getInitials(name: string): string {
  const trimmed = (name || '').trim();
  if (!trimmed) return '?';
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
}

export function getFactionById(factions: Faction[], id: string): Faction {
  return (
    factions.find((f) => f.id === id) || {
      id: 'none',
      name: 'Độc lập',
      icon: '✦',
      color: '#94a3b8',
      hq: '',
      desc: '',
    }
  );
}

export function getLocById(locations: MapLocation[], id: string | null): MapLocation | null {
  if (!id) return null;
  return locations.find((l) => l.id === id) || null;
}

export function getLocChain(locations: MapLocation[], locId: string | null): MapLocation[] {
  const chain: MapLocation[] = [];
  let cur = getLocById(locations, locId);
  let guard = 0;
  while (cur && guard < 8) {
    chain.unshift(cur);
    cur = cur.parentId ? getLocById(locations, cur.parentId) : null;
    guard += 1;
  }
  return chain;
}

export function getLocPathString(locations: MapLocation[], locId: string | null): string {
  const chain = getLocChain(locations, locId);
  return chain.length > 0 ? chain.map((l) => l.name).join(' › ') : 'Chưa gán vị trí';
}

export function getSubtreeLocIds(locations: MapLocation[], locId: string): string[] {
  const ids = [locId];
  const queue = [locId];
  const visited = new Set<string>([locId]);
  while (queue.length > 0) {
    const pid = queue.shift()!;
    for (const child of locations) {
      if (child.parentId === pid && !visited.has(child.id)) {
        visited.add(child.id);
        ids.push(child.id);
        queue.push(child.id);
      }
    }
  }
  return ids;
}

export function getCharsInNodeAndSub(
  locations: MapLocation[],
  characters: Character[],
  locId: string
): Character[] {
  const validIds = new Set(getSubtreeLocIds(locations, locId));
  return characters.filter((c) => validIds.has(c.locationId));
}

export function getCharsDirectAtNode(characters: Character[], locId: string): Character[] {
  return characters.filter((c) => c.locationId === locId);
}

export function checkMechaSynergy(mentalGrade: string, mechaTier: string): SynergyEvaluation {
  if (!mechaTier || mechaTier === 'Không có') {
    return {
      status: 'none',
      title: 'Không kết nối Cơ giáp',
      detail: 'Nhân vật không điều khiển cơ giáp hoặc chuyên trách hậu cần / chỉ huy.',
    };
  }

  const mRank = MENTAL_RANK_INDEX[mentalGrade] ?? 3;
  const gRank = MECHA_TIER_INDEX[mechaTier] ?? 3;
  const diff = mRank - gRank;

  // Low mental power piloting S or SS/SSS mecha -> fatal neural hemorrhage
  if (gRank >= 6 && mRank < 5) {
    return {
      status: 'danger',
      title: 'Cảnh báo Quá tải Nơ-ron (Tử vong)',
      detail: `Tinh thần lực cấp ${mentalGrade} không đủ điều khiển Cơ giáp hạng ${mechaTier}. Kết nối cưỡng ép sẽ gây xuất huyết não tức thì!`,
    };
  }

  // Gap where mecha is 2+ tiers above mental power
  if (diff <= -2) {
    return {
      status: 'warning',
      title: 'Ngưỡng Cộng hưởng Thấp',
      detail: `Cơ giáp hạng ${mechaTier} vượt quá Tinh thần lực cấp ${mentalGrade}. Nguy cơ kích hoạt Bạo động Tinh thần khi chiến đấu kéo dài.`,
    };
  }

  // SSS/SS piloting C-tier -> circuit overload explosion
  if (mRank >= 7 && gRank <= 3) {
    return {
      status: 'danger',
      title: 'Cảnh báo Nổ mạch Cơ giáp',
      detail: `Tinh thần lực cấp ${mentalGrade} quá áp đảo so với khung cơ giáp hạng ${mechaTier} — xung nơ-ron sẽ đốt cháy toàn bộ mạch truyền động!`,
    };
  }

  // S+ piloting B or lower
  if (diff >= 3) {
    return {
      status: 'warning',
      title: 'Dư thừa Tinh thần lực',
      detail: `Khung cơ giáp hạng ${mechaTier} đang kìm hãm tiềm năng của phi công cấp ${mentalGrade}, dễ quá nhiệt lõi.`,
    };
  }

  return {
    status: 'optimal',
    title: 'Cộng hưởng Tương thích Tối ưu',
    detail: `Tinh thần lực cấp ${mentalGrade} tương thích ổn định với Cơ giáp hạng ${mechaTier}${
      gRank >= 6 ? ' (Hỗ trợ Áp súc Không gian).' : '.'
    }`,
  };
}

export function findDuplicateScent(
  characters: Character[],
  scent: string,
  excludeCharId?: string | null
): Character | null {
  const normalized = scent.trim().toLowerCase();
  if (
    !normalized ||
    normalized === 'không mùi' ||
    normalized.startsWith('không mùi')
  ) {
    return null;
  }
  return (
    characters.find(
      (c) =>
        c.id !== excludeCharId &&
        c.scent &&
        c.scent.trim().toLowerCase() === normalized
    ) || null
  );
}

export function pickUniqueRandomScent(
  characters: Character[],
  pool: string[] = SCENT_POOL,
  excludeCharId?: string | null,
  rng: () => number = Math.random
): string {
  const used = new Set(
    characters
      .filter((c) => c.id !== excludeCharId && c.scent)
      .map((c) => c.scent.trim().toLowerCase())
  );
  const available = pool.filter((s) => !used.has(s.toLowerCase()));
  const source = available.length > 0 ? available : pool;
  const idx = Math.floor(rng() * source.length);
  return source[Math.max(0, Math.min(source.length - 1, idx))];
}

export function advanceChronosPhase(chronos: ChronosState): ChronosState {
  const currentIdx = TIME_PHASES.indexOf(chronos.phase);
  const nextIdx = currentIdx === -1 ? 0 : currentIdx + 1;

  if (nextIdx < TIME_PHASES.length) {
    return {
      ...chronos,
      phase: TIME_PHASES[nextIdx],
    };
  }

  // Advance to next day; 1 season = 28 days
  const nextDay = chronos.day + 1;
  if (nextDay > 28) {
    const sIdx = SEASONS_ORDER.indexOf(chronos.season);
    const nextSeason = SEASONS_ORDER[(sIdx + 1) % SEASONS_ORDER.length];
    return {
      ...chronos,
      day: 1,
      season: nextSeason,
      phase: TIME_PHASES[0],
      fortune: null,
    };
  }

  return {
    ...chronos,
    day: nextDay,
    phase: TIME_PHASES[0],
    fortune: null,
  };
}

export function upsertCharacterWithRelations(
  characters: Character[],
  savedChar: Character,
  twoWayTargets: string[]
): Character[] {
  const exists = characters.some((c) => c.id === savedChar.id);
  const baseList = exists
    ? characters.map((c) => (c.id === savedChar.id ? savedChar : c))
    : [...characters, savedChar];

  if (twoWayTargets.length === 0) return baseList;

  const twoWaySet = new Set(twoWayTargets);
  return baseList.map((char) => {
    if (char.id === savedChar.id || !twoWaySet.has(char.id)) return char;
    const mirrorRel = savedChar.relationships.find((r) => r.targetId === char.id);
    if (!mirrorRel) return char;

    const existingIdx = char.relationships.findIndex((r) => r.targetId === savedChar.id);
    const syncedRel: Relationship = {
      targetId: savedChar.id,
      type: mirrorRel.type,
      stage: mirrorRel.stage,
      bioReaction: mirrorRel.bioReaction,
      note: mirrorRel.note,
    };

    const nextRels =
      existingIdx >= 0
        ? char.relationships.map((r, i) => (i === existingIdx ? syncedRel : r))
        : [...char.relationships, syncedRel];

    return { ...char, relationships: nextRels };
  });
}

export function deleteCharacterCascade(characters: Character[], charId: string): Character[] {
  return characters
    .filter((c) => c.id !== charId)
    .map((c) => ({
      ...c,
      relationships: c.relationships.filter((r) => r.targetId !== charId),
    }));
}

export function deleteLocationCascade(
  locations: MapLocation[],
  characters: Character[],
  locId: string
): { locations: MapLocation[]; characters: Character[] } {
  const removedIds = new Set(getSubtreeLocIds(locations, locId));
  const nextLocations = locations
    .filter((l) => !removedIds.has(l.id))
    .map((l) => ({
      ...l,
      routesTo: (l.routesTo || []).filter((rId) => !removedIds.has(rId)),
    }));
  const nextCharacters = characters.map((c) =>
    removedIds.has(c.locationId) ? { ...c, locationId: '' } : c
  );
  return { locations: nextLocations, characters: nextCharacters };
}

export function validateImportWorldData(raw: unknown): WorldData | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<WorldData>;
  if (
    !Array.isArray(candidate.locations) ||
    !Array.isArray(candidate.factions) ||
    !Array.isArray(candidate.characters)
  ) {
    return null;
  }
  const chronos: ChronosState =
    candidate.chronos &&
    typeof candidate.chronos.day === 'number' &&
    typeof candidate.chronos.season === 'string' &&
    typeof candidate.chronos.phase === 'string'
      ? {
          day: Math.max(1, Math.floor(candidate.chronos.day)),
          season: (SEASONS_ORDER.includes(candidate.chronos.season as ChronosState['season'])
            ? candidate.chronos.season
            : 'Xuân') as ChronosState['season'],
          phase: candidate.chronos.phase,
          fortune:
            typeof candidate.chronos.fortune === 'number' ? candidate.chronos.fortune : null,
        }
      : { day: 1, season: 'Xuân', phase: TIME_PHASES[0], fortune: 6 };

  return {
    chronos,
    factions: candidate.factions,
    locations: candidate.locations,
    characters: candidate.characters,
    ...(Array.isArray(candidate.bedrooms)
      ? { bedrooms: sanitizeBedrooms(candidate.bedrooms) }
      : {}),
    ...(Array.isArray(candidate.mechas)
      ? { mechas: sanitizeMechas(candidate.mechas) }
      : {}),
  };
}

const MIGRATABLE_EXPANSION_IDS = new Set([
  // Dormitory expansion
  'ktx-prenn-alpha',
  'ktx-prenn-beta',
  'ktx-prenn-omega',
  'ktx-prenn-chua-phan-hoa',
  'ktx-prenn-quy-toc',
  'ktx-prenn-cang-tin',
  'lierre-ktx-beta',
  'bouclier-ktx-quan-su',
  // Upper City expansion (7 Layer 3 districts + 4 Layer 4 sub-venues)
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
  // Transit Hub Layer 4 split (Maglev Station + Aircraft Skyport)
  'ga-tau-dien-tu-truong',
  'bai-dap-phi-hanh-khi',
  // Crystal Opera & Ancient Relics Museum Layer 4 split (2 wide open halls)
  'thinh-phong-nha-hat-pha-le',
  'bao-tang-di-vat-co',
  // Media Broadcast Tower & 360 Idol Stage Layer 4 split (2 wide open halls)
  'trung-tam-truyen-thong-quang-nao',
  'san-khau-idol-360',
  // Residential Apartment Complex Layer 4 split (2 wide open halls)
  'sanh-chung-cu-tien-loi',
  'can-ho-ap-mai-penthouse',
]);

export function migrateWorldDefaults(
  world: WorldData,
  defaultLocations: MapLocation[]
): WorldData {
  const existingIds = new Set(world.locations.map((l) => l.id));
  const missingAdditions = defaultLocations.filter(
    (loc) =>
      MIGRATABLE_EXPANSION_IDS.has(loc.id) &&
      !existingIds.has(loc.id) &&
      (loc.parentId === null || existingIds.has(loc.parentId) || MIGRATABLE_EXPANSION_IDS.has(loc.parentId))
  );

  if (missingAdditions.length === 0) return world;

  const addedIds = new Set(missingAdditions.map((l) => l.id));
  const defaultById = new Map(defaultLocations.map((l) => [l.id, l]));
  const upperCityExpanded = addedIds.has('san-van-dong-esports');

  const updatedExisting = world.locations.map((loc) => {
    // Upgrade unmodified legacy Transit Hub label when attaching its 2 Layer 4 wings
    if (
      loc.id === 'ga-tau-dem-tu-truong' &&
      addedIds.has('ga-tau-dien-tu-truong')
    ) {
      const def = defaultById.get('ga-tau-dem-tu-truong');
      if (def) {
        return {
          ...loc,
          subtitle: def.subtitle,
          zoneLabel: def.zoneLabel,
          desc: def.desc,
        };
      }
    }

    // Upgrade unmodified legacy Crystal Opera & Museum label when attaching its 2 Layer 4 wings
    if (
      loc.id === 'nha-hat-pha-le' &&
      addedIds.has('thinh-phong-nha-hat-pha-le')
    ) {
      const def = defaultById.get('nha-hat-pha-le');
      if (def) {
        return {
          ...loc,
          subtitle: def.subtitle,
          zoneLabel: def.zoneLabel,
          desc: def.desc,
        };
      }
    }

    // Upgrade unmodified legacy Media Tower & Idol Stage label when attaching its 2 Layer 4 wings
    if (
      loc.id === 'thap-quang-nao' &&
      addedIds.has('trung-tam-truyen-thong-quang-nao')
    ) {
      const def = defaultById.get('thap-quang-nao');
      if (def) {
        return {
          ...loc,
          subtitle: def.subtitle,
          zoneLabel: def.zoneLabel,
          desc: def.desc,
        };
      }
    }

    // Upgrade unmodified legacy Apartment Complex label when attaching its 2 Layer 4 wings
    if (
      loc.id === 'khu-dan-cu-cao-cap' &&
      addedIds.has('sanh-chung-cu-tien-loi')
    ) {
      const def = defaultById.get('khu-dan-cu-cao-cap');
      if (def) {
        return {
          ...loc,
          subtitle: def.subtitle,
          zoneLabel: def.zoneLabel,
          desc: def.desc,
        };
      }
    }

    // Upgrade unmodified legacy Prenn Dorm hub label/subtitle when attaching its 6 Layer 4 wings
    if (
      loc.id === 'prenn-ky-tuc-xa' &&
      loc.name === 'Khu Ký Túc Xá & Căng Tin' &&
      addedIds.has('ktx-prenn-alpha')
    ) {
      const def = defaultById.get('prenn-ky-tuc-xa');
      if (def) {
        return {
          ...loc,
          name: def.name,
          subtitle: def.subtitle,
          icon: def.icon,
          zoneLabel: def.zoneLabel,
          desc: def.desc,
        };
      }
    }

    // Upgrade unmodified Upper City hub & reposition its 3 original landmarks cleanly into the expanded 10-district layout
    if (upperCityExpanded) {
      const def = defaultById.get(loc.id);
      if (def && loc.id === 'do-thi-tang-tren' && loc.zoneLabel === 'Khu Đô Thị Hiện Đại') {
        return {
          ...loc,
          subtitle: def.subtitle,
          zoneLabel: def.zoneLabel,
          desc: def.desc,
        };
      }
      if (def && loc.id === 'thap-quang-nao' && loc.x === 500 && loc.y === 360) {
        return { ...loc, x: def.x, y: def.y, routesTo: def.routesTo };
      }
      if (def && loc.id === 'tap-doan-duoc' && loc.x === 1100 && loc.y === 360) {
        return { ...loc, x: def.x, y: def.y, routesTo: def.routesTo };
      }
      if (def && loc.id === 'pho-thuong-mai' && loc.x === 800 && loc.y === 690) {
        return {
          ...loc,
          x: def.x,
          y: def.y,
          subtitle: def.subtitle,
          zoneLabel: def.zoneLabel,
          routesTo: def.routesTo,
        };
      }
    }

    // Connect sibling routes to newly added Lierre / Bouclier dormitories cleanly
    if (
      (loc.id === 'lierre-nghien-cuu' || loc.id === 'lierre-chien-luoc') &&
      addedIds.has('lierre-ktx-beta') &&
      !(loc.routesTo || []).includes('lierre-ktx-beta')
    ) {
      return { ...loc, routesTo: [...(loc.routesTo || []), 'lierre-ktx-beta'] };
    }
    if (
      (loc.id === 'bouclier-trong-luc' || loc.id === 'bouclier-thuc-chien') &&
      addedIds.has('bouclier-ktx-quan-su') &&
      !(loc.routesTo || []).includes('bouclier-ktx-quan-su')
    ) {
      return { ...loc, routesTo: [...(loc.routesTo || []), 'bouclier-ktx-quan-su'] };
    }

    return loc;
  });

  return {
    ...world,
    locations: [...updatedExisting, ...missingAdditions],
  };
}

export function compressImageFile(file: File, maxSize = 260, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp hình ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Tệp hình ảnh không hợp lệ.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}
