import type { Character, Faction, MapLocation } from '../types/world';
import {
  getCasteRingColor,
  getCharsDirectAtNode,
  getCharsInNodeAndSub,
  getDangerMeta,
  getFactionById,
  getLocById,
  getLocChain,
  getVisibleCaste,
} from './worldLogic';

export type ExteriorThemeId =
  | 'galactic-sector'
  | 'imperial-noble'
  | 'academy'
  | 'imperial-metro'
  | 'cyber-undercity'
  | 'frontline-war'
  | 'frontier-jungle'
  | 'frontier-ocean';

export type InteriorArchetypeId =
  | 'lab-command'
  | 'arena-combat'
  | 'mecha-hangar'
  | 'dining-commercial'
  | 'private-quarters'
  | 'grand-hall';

export type Map3DSceneMode =
  | { kind: 'exterior'; parentId: string | null }
  | { kind: 'interior'; locationId: string };

export interface ExteriorBuildingSpecs {
  heightLabel: string;
  scaleLabel: string;
  scannerLabel: string;
  accessLabel: string;
  interiorArchetypeLabel: string;
}

export interface ExteriorBuildingLayout {
  location: MapLocation;
  pos: { x: number; z: number };
  size: { w: number; d: number; h: number };
  floors: number;
  doorSide: 'front' | 'back';
  accent: string;
  factionName: string;
  factionColor: string;
  factionIcon: string;
  securityLabel: string;
  securityColor: string;
  theme: ExteriorThemeId;
  interiorArchetype: InteriorArchetypeId;
  childCount: number;
  characterCount: number;
  specs: ExteriorBuildingSpecs;
  seed: number;
}

export interface ExteriorDistrictLayout {
  parentId: string | null;
  parentLocation: MapLocation | null;
  theme: ExteriorThemeId;
  deckWidth: number;
  deckDepth: number;
  buildings: ExteriorBuildingLayout[];
  routes: { fromId: string; toId: string; from: [number, number]; to: [number, number]; danger: MapLocation['danger'] }[];
}

export interface RealScaleCharacterToken {
  character: Character;
  heightM: number;
  color: string;
  casteLabel: string;
  initialPos: [number, number];
}

export interface RoomHotspotDef {
  id: string;
  pos: [number, number, number];
  color: string;
  shortLabel: string;
  title: string;
  desc: string;
}

export interface InteriorSceneSpec {
  location: MapLocation;
  archetype: InteriorArchetypeId;
  theme: ExteriorThemeId;
  width: number;
  depth: number;
  accent: string;
  secondaryAccent: string;
  bayCode: string;
  signTitle: string;
  signSub: string;
  seed: number;
  mirrored: boolean;
  hotspots: RoomHotspotDef[];
}

export const MAP3D_CHAR_COORDS_KEY = 'star_empire_map3d_char_coords_v1';

export type SavedCharCoordsMap = Record<string, Record<string, [number, number]>>;

export const INTERIOR_ARCHETYPE_LABELS: Record<InteriorArchetypeId, string> = {
  'lab-command': 'Lab & Sa Bàn Quang Não',
  'arena-combat': 'Sàn Đấu & Khán Đài',
  'mecha-hangar': 'Xưởng & Khoang Cơ Giáp',
  'dining-commercial': 'Quán Ăn & Khu Thương Mại',
  'private-quarters': 'Phòng Riêng Tư / Nội Trú',
  'grand-hall': 'Đại Sảnh & Giảng Đường',
};

export const EXTERIOR_THEME_LABELS: Record<ExteriorThemeId, string> = {
  'galactic-sector': 'Tinh Hệ Thiên Hà',
  'imperial-noble': 'Quý Tộc Đá Trắng & Vàng Kim',
  academy: 'Học Viện Kính Xanh Hiện Đại',
  'imperial-metro': 'Đô Thị Đế Đô Hologram',
  'cyber-undercity': 'Tầng Dưới Cyberpunk Neon',
  'frontline-war': 'Pháo Đài Chiến Sự Vùng Đỏ',
  'frontier-jungle': 'Hành Tinh Rừng Thực Địa',
  'frontier-ocean': 'Quần Đảo Đại Dương Nghỉ Dưỡng',
};

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function createSeededRng(seed: number): () => number {
  let s = (seed % 2147483647) || 1;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function getShortLocationName(name: string): string {
  return name
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/^Hành tinh\s+/i, '')
    .replace(/^Vệ tinh\s+/i, '')
    .replace(/^Quần thể\s+/i, '')
    .replace(/^Khu\s+Vực\s+/i, '')
    .trim();
}

export function isGrandSkybarLocation(loc: MapLocation | null | undefined): boolean {
  if (!loc) return false;
  const id = loc.id.toLowerCase();
  if (id === 'skybar-anh-sao') return true;
  const text = `${loc.name} ${loc.zoneLabel}`.toLowerCase();
  return text.includes('skybar mái kính') || text.includes('skybar');
}

/**
 * Resolves the architectural theme of an exterior parent region across all 73 locations.
 */
export function resolveExteriorTheme(
  parentId: string | null,
  locations: MapLocation[]
): ExteriorThemeId {
  if (!parentId) return 'galactic-sector';
  const chain = getLocChain(locations, parentId);
  const ids = new Set(chain.map((l) => l.id));
  const current = chain[chain.length - 1];

  if (ids.has('khu-tang-duoi') || ids.has('ve-tinh-vo-phap')) {
    return 'cyber-undercity';
  }
  if (ids.has('tien-tuyen') || ids.has('ky-ham-de-quoc') || ids.has('vanh-dai-ngoai')) {
    return 'frontline-war';
  }
  if (ids.has('hoang-cung') || ids.has('khu-tu-dai')) {
    return 'imperial-noble';
  }
  if (
    ids.has('hoc-vien-prenn') ||
    ids.has('hoc-vien-lierre') ||
    ids.has('hoc-vien-bouclier')
  ) {
    return 'academy';
  }
  if (ids.has('hanh-tinh-thuc-tap')) {
    return 'frontier-jungle';
  }
  if (ids.has('hanh-tinh-nghi-duong')) {
    return 'frontier-ocean';
  }
  if (current) {
    if (current.danger === 'red') return 'frontline-war';
    if (current.danger === 'lawless') return 'cyber-undercity';
    if (
      current.factionId === 'hoang-that' ||
      current.factionId === 'lavigne' ||
      current.factionId === 'bernard' ||
      current.factionId === 'rousseau' ||
      current.factionId === 'auclair'
    ) {
      if (current.id !== 'de-tinh') return 'imperial-noble';
    }
  }
  return 'imperial-metro';
}

/**
 * Resolves the exterior facade/roof architectural theme for an individual building on the map.
 * Ensures noble estates never get black-market neon, academies get glass towers, etc.
 */
export function resolveBuildingExteriorTheme(
  loc: MapLocation,
  parentTheme: ExteriorThemeId
): ExteriorThemeId {
  if (parentTheme === 'galactic-sector') {
    if (loc.id === 'hanh-tinh-thuc-tap') return 'frontier-jungle';
    if (loc.id === 'hanh-tinh-nghi-duong') return 'frontier-ocean';
    if (loc.id === 've-tinh-vo-phap') return 'cyber-undercity';
    if (loc.id === 'tien-tuyen' || loc.id === 'vanh-dai-ngoai') return 'frontline-war';
    return 'imperial-metro';
  }

  const id = loc.id.toLowerCase();
  const text = `${loc.name} ${loc.subtitle} ${loc.zoneLabel}`.toLowerCase();

  if (
    id === 'hoang-cung' ||
    id === 'khu-tu-dai' ||
    id.startsWith('phu-') ||
    id === 'dai-sanh-hoang-gia' ||
    id === 'ktx-prenn-quy-toc' ||
    id === 'nha-hat-pha-le'
  ) {
    return 'imperial-noble';
  }
  if (
    id.startsWith('hoc-vien-') ||
    id.startsWith('prenn-') ||
    id.startsWith('lierre-') ||
    id.startsWith('bouclier-') ||
    id.startsWith('ktx-prenn-')
  ) {
    return 'academy';
  }
  if (
    id === 'khu-tang-duoi' ||
    id === 've-tinh-vo-phap' ||
    id.includes('cho-den') ||
    id.includes('tang-duoi') ||
    id.includes('buon-lau') ||
    id.includes('neon')
  ) {
    return 'cyber-undercity';
  }
  if (
    loc.danger === 'red' ||
    id.includes('tien-tuyen') ||
    id.includes('ky-ham') ||
    id.includes('tien-don') ||
    id.includes('trung-sao') ||
    id.includes('vanh-dai')
  ) {
    return 'frontline-war';
  }
  if (id.includes('rung') || id.includes('thuc-tap')) return 'frontier-jungle';
  if (id.includes('dao-tu-nhan') || id.includes('du-thuyen') || id.includes('azurea')) {
    return 'frontier-ocean';
  }
  if (text.includes('hoàng gia') || text.includes('quý tộc') || text.includes('dinh thự')) {
    return parentTheme === 'cyber-undercity' ? 'cyber-undercity' : 'imperial-noble';
  }
  return parentTheme;
}

/**
 * Dynamically maps ANY of the 73 locations (or custom user locations) to one of the 6 interior 1:1m templates.
 */
export function resolveInteriorArchetype(loc: MapLocation): InteriorArchetypeId {
  const id = loc.id.toLowerCase();
  const text = `${loc.name} ${loc.subtitle} ${loc.zoneLabel}`.toLowerCase();

  // 1. Arena & Combat Training
  if (
    id.includes('co-giap') ||
    id.includes('dau-truong') ||
    id.includes('san-dau') ||
    id.includes('phong-vip-dau-truong') ||
    id.includes('esports') ||
    id.includes('trong-luc') ||
    id.includes('thuc-chien') ||
    id.includes('tien-don') ||
    id.includes('trung-sao') ||
    text.includes('đấu trường') ||
    text.includes('sàn đấu') ||
    text.includes('thao trường') ||
    text.includes('chiến thuật') && text.includes('phòng thủ')
  ) {
    return 'arena-combat';
  }

  // 2. Mecha Hangar, Workshop & Starport
  if (
    id.includes('che-tao') ||
    id.includes('khoang-giap') ||
    (id.includes('cang-') && !id.includes('cang-tin')) ||
    id.includes('ga-tau') ||
    id.includes('mo-hop-kim') ||
    id === 'phu-bernard' ||
    text.includes('xưởng') ||
    text.includes('chế tạo') ||
    text.includes('khoang cơ giáp') ||
    text.includes('cảng tinh hạm') ||
    text.includes('bến đỗ') ||
    text.includes('khai thác')
  ) {
    return 'mecha-hangar';
  }

  // 3. Dining, Cafeteria, Commercial Boulevard & Nightlife
  if (
    id.includes('cang-tin') ||
    id.includes('lau') ||
    id.includes('am-thuc') ||
    id.includes('pho-thuong-mai') ||
    id.includes('tiem-huong') ||
    id.includes('skybar') ||
    id.includes('cho-cong-nghe') ||
    text.includes('căng tin') ||
    text.includes('quán lẩu') ||
    text.includes('ẩm thực') ||
    text.includes('đại lộ') ||
    text.includes('skybar') ||
    text.includes('boutique')
  ) {
    return 'dining-commercial';
  }

  // 4. Lab, Command Center, Medical, Gen Bureau & Data Market
  if (
    id.includes('chi-huy') ||
    id.includes('cuc-tham-dinh-gen') ||
    id.includes('ho-tro') ||
    id.includes('benh-vien') ||
    id.includes('benh-xa') ||
    id.includes('duoc') ||
    id.includes('nghien-cuu') ||
    id.includes('cho-den') ||
    id.includes('du-lieu-ngam') ||
    id.includes('nhieu-song') ||
    id.includes('tau-giam-sat') ||
    id === 'phu-rousseau' ||
    id === 'phu-auclair' ||
    text.includes('chỉ huy') ||
    text.includes('sa bàn') ||
    text.includes('y tế') ||
    text.includes('bệnh viện') ||
    text.includes('xét nghiệm') ||
    text.includes('gen') ||
    text.includes('lab') ||
    text.includes('dược phẩm') ||
    text.includes('chợ đen')
  ) {
    return 'lab-command';
  }

  // 5. Private Quarters, Dormitories, Mansions & Apartments
  if (
    id.includes('ktx-') ||
    id.includes('ky-tuc-xa') ||
    id.includes('dan-cu') ||
    id.includes('dao-tu-nhan') ||
    id === 'phu-lavigne' ||
    id === 'khu-tu-dai' ||
    text.includes('ký túc xá') ||
    text.includes('phòng ngủ') ||
    text.includes('căn hộ') ||
    text.includes('chung cư') ||
    text.includes('dinh thự') ||
    text.includes('biệt thự')
  ) {
    return 'private-quarters';
  }

  // 6. Grand Hall, Lecture Auditorium, Opera, Parks & Military Barracks
  return 'grand-hall';
}

function getScannerAndAccessSpecs(
  loc: MapLocation,
  theme: ExteriorThemeId
): { scannerLabel: string; accessLabel: string } {
  if (theme === 'imperial-noble') {
    return {
      scannerLabel: 'Quét Huyết Thống & Pheromone',
      accessLabel: 'Thiệp Mời Hoàng Gia / Quý Tộc',
    };
  }
  if (theme === 'academy') {
    return {
      scannerLabel: 'Quang Não Học Viên & Cổng Lọc',
      accessLabel: 'Thẻ Học Viên / Giảng Viên',
    };
  }
  if (theme === 'cyber-undercity') {
    return {
      scannerLabel: loc.danger === 'lawless' ? 'Chặn Quét Danh Tính' : 'Cảm Biến Hẻm Tối',
      accessLabel: loc.danger === 'lawless' ? 'Khế Ước / Tín Dụng Ẩn Danh' : 'Tự Do Giao Dịch',
    };
  }
  if (theme === 'frontline-war') {
    return {
      scannerLabel: 'Radar Sinh Học Trùng Tộc',
      accessLabel: 'Lệnh Điều Động Quân Sự',
    };
  }
  if (theme === 'frontier-jungle') {
    return {
      scannerLabel: 'Định Vị Vệ Tinh Thực Địa',
      accessLabel: 'Đội Hình Thực Tập Năm 3',
    };
  }
  if (theme === 'frontier-ocean') {
    return {
      scannerLabel: 'An Ninh Du Thuyền Tư Nhân',
      accessLabel: 'Vé Đặc Quyền Nghỉ Dưỡng',
    };
  }
  return {
    scannerLabel: 'Mạng Lưới Quang Não Đế Đô',
    accessLabel: 'Công Dân Đế Quốc Tinh Tế',
  };
}

function getInteriorDimensions(archetype: InteriorArchetypeId): { w: number; d: number } {
  switch (archetype) {
    case 'lab-command':
      return { w: 22, d: 14 };
    case 'arena-combat':
      return { w: 22, d: 18 };
    case 'mecha-hangar':
      return { w: 18, d: 14 };
    case 'dining-commercial':
      return { w: 13, d: 10 };
    case 'private-quarters':
      return { w: 12, d: 10 };
    case 'grand-hall':
      return { w: 20, d: 15 };
  }
}

function getAccentForBuilding(
  loc: MapLocation,
  theme: ExteriorThemeId,
  factionColor: string
): string {
  if (theme === 'imperial-noble') {
    return loc.factionId === 'rousseau'
      ? '#34d399'
      : loc.factionId === 'auclair'
      ? '#a78bfa'
      : '#f5c542';
  }
  if (theme === 'academy') {
    if (loc.id.includes('alpha')) return '#f43f5e';
    if (loc.id.includes('omega')) return '#f472b6';
    if (loc.id.includes('beta') || loc.factionId === 'lierre') return '#14b8a6';
    if (loc.factionId === 'bouclier') return '#f97316';
    return '#38bdf8';
  }
  if (theme === 'frontline-war') {
    return loc.danger === 'red' ? '#f43f5e' : '#f59e0b';
  }
  if (theme === 'cyber-undercity') {
    if (loc.id.includes('dau-truong') || loc.id.includes('san-dau')) return '#e879f9';
    if (loc.id.includes('lau') || loc.id.includes('neon')) return '#fb923c';
    if (loc.id.includes('cho-den') || loc.id.includes('du-lieu')) return '#00f0ff';
    return '#c084fc';
  }
  if (theme === 'frontier-jungle') return '#10b981';
  if (theme === 'frontier-ocean') return '#38bdf8';
  return factionColor || '#38bdf8';
}

/**
 * Arranges ALL direct child locations of `parentId` into a clean, collision-free
 * real-scale 3D plaza/street grid (1 unit = 2 meters).
 */
export function computeExteriorDistrictLayout(
  parentId: string | null,
  locations: MapLocation[],
  characters: Character[],
  factions: Faction[]
): ExteriorDistrictLayout {
  const parentLocation = getLocById(locations, parentId);
  const theme = resolveExteriorTheme(parentId, locations);
  const children = locations.filter((l) => (l.parentId ?? null) === (parentId ?? null));
  const count = children.length;

  // Dynamic deck dimensions so 2..12+ buildings always have generous avenues and zero overlap
  const cols = count <= 2 ? Math.max(1, count) : count <= 4 ? 2 : count <= 6 ? 3 : count <= 9 ? 3 : 4;
  const rows = Math.max(1, Math.ceil(count / cols));

  // Spacing between slot centers (building max width ~6.8u + wide 4.2u plaza/street gap)
  const cellW = count <= 4 ? 12.2 : count <= 6 ? 10.6 : 9.4;
  const cellD = rows <= 2 ? 12.4 : 10.6;
  const deckWidth = Math.max(28, Math.ceil((cols * cellW + 6) / 2) * 2);
  const deckDepth = Math.max(26, Math.ceil((rows * cellD + 6) / 2) * 2);

  // Sort children gently by their original 2D map Y then X so spatial intuition matches Map 2D!
  const sorted = [...children].sort((a, b) => {
    const rowA = Math.floor((a.y / 1000) * rows);
    const rowB = Math.floor((b.y / 1000) * rows);
    if (rowA !== rowB) return rowA - rowB;
    return a.x - b.x;
  });

  const buildings: ExteriorBuildingLayout[] = sorted.map((loc, idx) => {
    const seed = hashString(loc.id);
    const rng = createSeededRng(seed);
    const bTheme = resolveBuildingExteriorTheme(loc, theme);
    const interiorArchetype = resolveInteriorArchetype(loc);
    const fac = getFactionById(factions, loc.factionId);
    const dangerMeta = getDangerMeta(loc.danger);
    const childCount = locations.filter((c) => c.parentId === loc.id).length;
    const characterCount = getCharsInNodeAndSub(locations, characters, loc.id).length;

    const r = Math.floor(idx / cols);
    const itemsInRow = r === rows - 1 ? count - r * cols : cols;
    const c = idx - r * cols;

    // Center each row symmetrically around x = 0, leaving a central avenue between north/south rows
    const rowSpanX = (itemsInRow - 1) * cellW;
    const baseX = itemsInRow === 1 ? 0 : -rowSpanX / 2 + c * cellW;

    const rowSpanZ = (rows - 1) * cellD;
    let baseZ = rows === 1 ? -2.2 : -rowSpanZ / 2 + r * cellD;
    // Widen central promenade slightly when rows === 2 so characters walk comfortably along z = 0
    if (rows === 2) {
      baseZ = r === 0 ? -6.6 : 6.6;
    }

    // Subtle organic jitter (±0.35u) so plazas feel alive while guaranteed overlap-free
    const jitterX = count > 2 ? (rng() - 0.5) * 0.6 : 0;
    const jitterZ = count > 2 ? (rng() - 0.5) * 0.5 : 0;
    const px = Math.round((baseX + jitterX) * 100) / 100;
    const pz = Math.round((baseZ + jitterZ) * 100) / 100;

    // Realistic floor counts (1 floor = 1.8 units = 3.6m real height)
    let floors = 4;
    if (interiorArchetype === 'arena-combat') floors = 6 + (seed % 2);
    else if (interiorArchetype === 'mecha-hangar') floors = 3 + (seed % 2);
    else if (interiorArchetype === 'dining-commercial') floors = 2 + (seed % 2);
    else if (interiorArchetype === 'private-quarters') floors = 5 + (seed % 3);
    else if (interiorArchetype === 'lab-command') floors = 4 + (seed % 3);
    else floors = 4 + (seed % 3);

    if (loc.id === 'hoang-cung' || loc.id === 'dai-sanh-hoang-gia') floors = 6;
    if (loc.id === 'thap-quang-nao' || loc.id === 'trung-tam-tai-chinh') floors = 8;
    if (childCount > 0) floors = Math.max(floors, 5);

    const maxW = Math.min(7.2, cellW - 3.2);
    const maxD = Math.min(6.4, cellD - 4.0);
    const w = Math.round((maxW * (0.78 + rng() * 0.2)) * 100) / 100;
    const d = Math.round((maxD * (0.78 + rng() * 0.2)) * 100) / 100;
    const h = Math.round(floors * 1.8 * 100) / 100;

    // Doors face the central avenue (z = 0)
    const doorSide: 'front' | 'back' = pz <= 0 ? 'front' : 'back';
    const accent = getAccentForBuilding(loc, bTheme, fac.color);
    const roomDims = getInteriorDimensions(interiorArchetype);
    const secSpecs = getScannerAndAccessSpecs(loc, bTheme);

    return {
      location: loc,
      pos: { x: px, z: pz },
      size: { w, d, h },
      floors,
      doorSide,
      accent,
      factionName: fac.name,
      factionColor: fac.color,
      factionIcon: fac.icon,
      securityLabel: dangerMeta.label,
      securityColor: dangerMeta.color,
      theme: bTheme,
      interiorArchetype,
      childCount,
      characterCount,
      specs: {
        heightLabel: `${(h * 2).toFixed(1)}m (${floors} tầng)`,
        scaleLabel: `Nội thất 1:1m (${roomDims.w}m × ${roomDims.d}m)`,
        scannerLabel: secSpecs.scannerLabel,
        accessLabel: secSpecs.accessLabel,
        interiorArchetypeLabel: INTERIOR_ARCHETYPE_LABELS[interiorArchetype],
      },
      seed,
    };
  });

  const byId = new Map(buildings.map((b) => [b.location.id, b]));
  const seen = new Set<string>();
  const routes: ExteriorDistrictLayout['routes'] = [];

  for (const b of buildings) {
    for (const targetId of b.location.routesTo || []) {
      const target = byId.get(targetId);
      if (!target) continue;
      const key = [b.location.id, targetId].sort().join('::');
      if (seen.has(key)) continue;
      seen.add(key);
      const danger =
        b.location.danger === 'red' || target.location.danger === 'red'
          ? 'red'
          : b.location.danger === 'lawless' || target.location.danger === 'lawless'
          ? 'lawless'
          : b.location.danger === 'semi' || target.location.danger === 'semi'
          ? 'semi'
          : 'safe';
      routes.push({
        fromId: b.location.id,
        toId: targetId,
        from: [b.pos.x, b.pos.z],
        to: [target.pos.x, target.pos.z],
        danger,
      });
    }
  }

  return {
    parentId,
    parentLocation,
    theme,
    deckWidth,
    deckDepth,
    buildings,
    routes,
  };
}

/**
 * Builds the 1:1m Interior Scene specification for ANY of the 73 locations,
 * with deterministic variations by `location.id` so no two rooms look identical.
 */
export function buildInteriorSceneSpec(
  loc: MapLocation,
  locations: MapLocation[],
  factions: Faction[]
): InteriorSceneSpec {
  const seed = hashString(loc.id);
  const parentTheme = resolveExteriorTheme(loc.parentId, locations);
  const theme = resolveBuildingExteriorTheme(loc, parentTheme);
  const archetype = resolveInteriorArchetype(loc);
  const fac = getFactionById(factions, loc.factionId);
  const isGrandSkybar = isGrandSkybarLocation(loc);
  const dims = isGrandSkybar ? { w: 28, d: 22 } : getInteriorDimensions(archetype);
  const accent = isGrandSkybar ? '#c084fc' : getAccentForBuilding(loc, theme, fac.color);

  const secondaryPool =
    theme === 'imperial-noble'
      ? ['#fde68a', '#e2e8f0', '#38bdf8']
      : theme === 'frontline-war'
      ? ['#f97316', '#38bdf8', '#fb7185']
      : theme === 'academy'
      ? ['#60a5fa', '#2dd4bf', '#a78bfa']
      : ['#00f0ff', '#e879f9', '#fb923c', '#22c55e'];
  const secondaryAccent = secondaryPool[seed % secondaryPool.length];
  const bayCode = String(10 + (seed % 89));
  const mirrored = seed % 2 === 1;

  const shortName = getShortLocationName(loc.name).toUpperCase();
  const signTitle = shortName.length > 22 ? `${shortName.slice(0, 21)}…` : shortName;
  const signSub = (loc.subtitle || loc.zoneLabel || INTERIOR_ARCHETYPE_LABELS[archetype]).toUpperCase();

  const mirrorX = (x: number) => (mirrored ? -x : x);

  let hotspots: RoomHotspotDef[] = [];
  if (isGrandSkybar) {
    hotspots = [
      {
        id: 'hs-skybar-bar',
        pos: [0, 2.35, 0],
        color: '#c084fc',
        shortLabel: '🍸 Quầy Đá Onyx',
        title: '🍸 Quầy Cocktail Đá Onyx Tròn Trung Tâm',
        desc: 'Trái tim của Skybar Mái Kính với tháp pha chế 30 dòng rượu tinh tế, cocktail trung hòa pheromone và đèn chùm thiên văn xoay phía trên.',
      },
      {
        id: 'hs-skybar-piano',
        pos: [-8.4, 2.05, -4.6],
        color: '#38bdf8',
        shortLabel: '🎹 Sân Khấu Piano',
        title: '🎹 Sân Khấu Đại Dương Cầm & Nhạc Sống',
        desc: 'Sân khấu gỗ óc chó biểu diễn độc tấu piano và nhạc cổ điển nhẹ nhàng mỗi tối giữa không gian tầng thượng rộng mở.',
      },
      {
        id: 'hs-skybar-tea',
        pos: [8.4, 1.85, -4.6],
        color: '#fbbf24',
        shortLabel: '🍵 Góc Trà Đêm',
        title: '🍵 Khu Phòng Trà Đêm Yên Tĩnh',
        desc: 'Sàn gỗ mở ngăn cách bằng bình phong đồng thưa, phục vụ trà thảo mộc ấm dịu giúp thư giãn tinh thần lực về khuya.',
      },
      {
        id: 'hs-skybar-lounge',
        pos: [-8.4, 1.65, 4.8],
        color: '#f472b6',
        shortLabel: '🛋️ Sảnh Sofa Đêm',
        title: '🛋️ Khu Sảnh Sofa Nhung Ngắm Đế Tinh',
        desc: 'Không gian tụ tập rộng rãi với bàn kính phát sáng ấm áp và tầm nhìn xuyên qua lan can kính ra đại lộ tầng trên.',
      },
      {
        id: 'hs-skybar-telescope',
        pos: [0, 2.0, 8.8],
        color: '#34d399',
        shortLabel: '🔭 Ban Công Kính',
        title: '🔭 Ban Công Ngắm Phi Hành Khí & Kính Thiên Văn',
        desc: 'Góc ngắm toàn cảnh đường bay phi hành khí Đế Tinh và bầu trời sao xuyên qua mái vòm kính khổng lồ.',
      },
    ];
  } else if (archetype === 'lab-command') {
    hotspots = [
      {
        id: 'hs-console',
        pos: [mirrorX(-0.8), 2.35, 0.2],
        color: accent,
        shortLabel: '🧭 Sa Bàn Quang Não',
        title: `🧭 Cụm Quang Não · ${getShortLocationName(loc.name)}`,
        desc: loc.desc || 'Trạm phân tích dữ liệu Quang Não trung tâm và điều phối chiến thuật.',
      },
      {
        id: 'hs-biopod',
        pos: [mirrorX(-1.8), 2.95, -5.6],
        color: secondaryAccent,
        shortLabel: '🧪 Bồn Sinh Học',
        title: '🧪 Bồn An Thần Tuyến Thể & Mẫu Gen',
        desc: 'Thiết bị ổn định Tinh thần lực, kiểm định tuyến thể EABO và bảo quản dung dịch ức chế.',
      },
      {
        id: 'hs-vault',
        pos: [mirrorX(7.2), 2.4, 0.3],
        color: '#4ade80',
        shortLabel: '🔐 Phòng Kính Dữ Liệu',
        title: '🔐 Kho Máy Chủ & Hồ Sơ Mã Hóa',
        desc: `Khu vực cách ly bảo mật của ${fac.name}. Lưu trữ hồ sơ mật và nhật ký kiểm nghiệm.`,
      },
    ];
  } else if (archetype === 'arena-combat') {
    hotspots = [
      {
        id: 'hs-pit',
        pos: [mirrorX(-1.5), 3.7, 0.5],
        color: accent,
        shortLabel: '⚔️ Sàn Đấu Lục Giác',
        title: `⚔️ Sàn Đấu · ${getShortLocationName(loc.name)}`,
        desc: loc.desc || 'Hố đấu Cơ giáp & đối kháng chiến thuật trung tâm.',
      },
      {
        id: 'hs-vip',
        pos: [mirrorX(7.6), 2.8, 0.0],
        color: theme === 'academy' ? '#38bdf8' : '#f5c542',
        shortLabel: theme === 'academy' ? '📊 Đài Giám Sát' : '🍷 Khán Đài VIP',
        title: theme === 'academy' ? '📊 Đài Quan Sát Giảng Viên' : '🍷 Khán Đài Kính Chống Đạn',
        desc:
          theme === 'academy'
            ? 'Khu quan sát nâng cao theo dõi chỉ số đồng bộ nơ-ron và điểm đánh giá thực chiến của học viên.'
            : 'Sau lớp kính chống đạn, các nhân vật VIP quan sát trận đấu và ghi nhận diễn biến chiến trường.',
      },
    ];
  } else if (archetype === 'mecha-hangar') {
    hotspots = [
      {
        id: 'hs-mecha',
        pos: [mirrorX(1.5), 3.85, -1.2],
        color: accent,
        shortLabel: '🤖 Khung Cơ Giáp',
        title: `🤖 Khoang Bảo Trì · ${getShortLocationName(loc.name)}`,
        desc: loc.desc || 'Bệ nâng thủy lực hạng nặng hiệu chuẩn Lõi Áp Súc và thay giáp hợp kim.',
      },
      {
        id: 'hs-bench',
        pos: [mirrorX(-6.8), 1.85, -0.5],
        color: '#f59e0b',
        shortLabel: '🔧 Bàn Kỹ Thuật',
        title: '🔧 Trạm Chẩn Đoán & Giải Phẫu Cơ Giáp',
        desc: 'Đầy bản vẽ mạch truyền động, cảm biến nhiệt và bộ dụng cụ hiệu chỉnh độ đồng bộ nơ-ron.',
      },
    ];
  } else if (archetype === 'dining-commercial') {
    hotspots = [
      {
        id: 'hs-counter',
        pos: [0, 2.05, -3.2],
        color: accent,
        shortLabel: '🍲 Quầy Phục Vụ',
        title: `🍲 Quầy Trung Tâm · ${getShortLocationName(loc.name)}`,
        desc: loc.desc || 'Không gian ẩm thực, giao lưu và trao đổi tin tức sôi động của cư dân.',
      },
      {
        id: 'hs-booth',
        pos: [mirrorX(-3.0), 1.45, 1.2],
        color: secondaryAccent,
        shortLabel: '🥢 Bàn Tụ Tập',
        title: '🥢 Góc Bàn Quen Thuộc',
        desc: 'Vị trí ngồi lý tưởng để các nhân vật trò chuyện, chia sẻ đồ ăn thật và bàn kế hoạch.',
      },
    ];
  } else if (archetype === 'private-quarters') {
    hotspots = [
      {
        id: 'hs-bed',
        pos: [mirrorX(-3.2), 1.45, -2.5],
        color: accent,
        shortLabel: '🛏️ Giường Nghỉ',
        title: `🛏️ Không Gian Riêng Tư · ${getShortLocationName(loc.name)}`,
        desc: loc.desc || 'Khu vực nghỉ ngơi kín đáo, cách âm và bảo vệ sự riêng tư tuyệt đối.',
      },
      {
        id: 'hs-fridge',
        pos: [mirrorX(-5.2), 1.55, 2.2],
        color: '#00f0ff',
        shortLabel: '💊 Tủ Thuốc 4°C',
        title: '💊 Tủ Y Tế & Thuốc Ức Chế',
        desc: 'Duy trì nhiệt độ 4°C cho thuốc ức chế khẩn cấp, xịt trung hòa mùi và băng dán tuyến thể.',
      },
      {
        id: 'hs-desk',
        pos: [mirrorX(3.2), 1.8, -3.8],
        color: secondaryAccent,
        shortLabel: '💻 Quang Não',
        title: '💻 Bàn Làm Việc & Quang Não Cá Nhân',
        desc: 'Kết nối Tinh Võng, ghi chép nhật ký cá nhân và tài liệu mật.',
      },
    ];
  } else {
    hotspots = [
      {
        id: 'hs-podium',
        pos: [0, 2.75, -5.2],
        color: accent,
        shortLabel: '🏛️ Lễ Đài / Màn Chiếu',
        title: `🏛️ Trung Tâm · ${getShortLocationName(loc.name)}`,
        desc: loc.desc || 'Sảnh chính tổ chức nghi lễ, bài giảng học thuật và hội nghị cấp cao.',
      },
      {
        id: 'hs-seats',
        pos: [mirrorX(4.8), 1.7, 1.6],
        color: secondaryAccent,
        shortLabel: '🪑 Khu Khán Giả',
        title: '🪑 Hàng Ghế Đại Sảnh',
        desc: `Khu vực dành cho khách mời và thành viên trực thuộc ${fac.name}.`,
      },
    ];
  }

  return {
    location: loc,
    archetype,
    theme,
    width: dims.w,
    depth: dims.d,
    accent,
    secondaryAccent,
    bayCode,
    signTitle,
    signSub,
    seed,
    mirrored,
    hotspots,
  };
}

/**
 * Extracts realistic human height (meters) from a character's bio/quirk/morphology,
 * falling back to believable sex/caste defaults (e.g. Théo Garnier = 2.02m).
 */
export function parseCharacterHeightMeters(char: Character): number {
  const combined = `${char.quirk || ''} ${char.morphology || ''} ${char.bio || ''}`;
  // Match "2m02", "1m85", "1m74"
  const mCompact = combined.match(/\b([12])m(\d{2})\b/i);
  if (mCompact) {
    const val = Number(`${mCompact[1]}.${mCompact[2]}`);
    if (val >= 1.45 && val <= 2.2) return val;
  }
  // Match "2.02m", "1.84 m"
  const mDecimal = combined.match(/\b([12]\.\d{2})\s*m\b/i);
  if (mDecimal) {
    const val = Number(mDecimal[1]);
    if (val >= 1.45 && val <= 2.2) return val;
  }
  // Match "185cm"
  const mCm = combined.match(/\b(1\d{2}|2[01]\d)\s*cm\b/i);
  if (mCm) {
    const val = Number(mCm[1]) / 100;
    if (val >= 1.45 && val <= 2.2) return Math.round(val * 100) / 100;
  }
  // Match "2m" in morphology like "(2m, sẹo...)"
  if (/\b2m\b/i.test(combined)) return 2.0;

  // Deterministic believable fallback by bodySex & caste
  const h = hashString(char.id);
  const isFemale = (char.bodySex || '').toLowerCase().includes('nữ');
  if (isFemale) {
    const base = char.trueCaste === 'Alpha' || char.trueCaste === 'Enigma' ? 1.72 : 1.65;
    return Math.round((base + (h % 8) * 0.01) * 100) / 100;
  }
  const base =
    char.trueCaste === 'Alpha' || char.trueCaste === 'Enigma'
      ? 1.84
      : char.trueCaste === 'Omega'
      ? 1.75
      : 1.78;
  return Math.round((base + (h % 10) * 0.01) * 100) / 100;
}

export function loadSavedCharCoords(): SavedCharCoordsMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(MAP3D_CHAR_COORDS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as SavedCharCoordsMap) : {};
  } catch {
    return {};
  }
}

export function saveCharCoordToStorage(
  sceneKey: string,
  charId: string,
  x: number,
  z: number
): void {
  if (typeof window === 'undefined') return;
  try {
    const all = loadSavedCharCoords();
    if (!all[sceneKey]) all[sceneKey] = {};
    all[sceneKey][charId] = [Math.round(x * 100) / 100, Math.round(z * 100) / 100];
    window.localStorage.setItem(MAP3D_CHAR_COORDS_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Resolves the real characters to spawn on an Exterior District street/plaza
 * (positioned neatly along the open avenue near their stationed building, or at saved coords).
 */
export function buildExteriorCharacterTokens(
  district: ExteriorDistrictLayout,
  locations: MapLocation[],
  characters: Character[],
  gmMode: boolean,
  savedCoords: SavedCharCoordsMap
): RealScaleCharacterToken[] {
  const sceneKey = `ext:${district.parentId || 'root'}`;
  const sceneSaved = savedCoords[sceneKey] || {};

  // Gather characters stationed directly in this region OR inside any child building
  const relevantChars = district.parentId
    ? getCharsInNodeAndSub(locations, characters, district.parentId)
    : characters;

  // Map each child building to its subtree IDs so characters spawn right outside their building's door
  const buildingSubtrees = district.buildings.map((b) => ({
    building: b,
    ids: new Set(
      [b.location.id].concat(
        locations
          .filter((l) => l.parentId === b.location.id)
          .map((l) => l.id)
      )
    ),
  }));

  const perBuildingCount = new Map<string, number>();

  return relevantChars.map((ch, idx) => {
    const casteLabel = getVisibleCaste(ch, gmMode);
    const color = getCasteRingColor(casteLabel);
    const heightM = parseCharacterHeightMeters(ch);

    const saved = sceneSaved[ch.id];
    if (saved && Number.isFinite(saved[0]) && Number.isFinite(saved[1])) {
      const clampedX = Math.max(-district.deckWidth * 0.46, Math.min(district.deckWidth * 0.46, saved[0]));
      const clampedZ = Math.max(-district.deckDepth * 0.46, Math.min(district.deckDepth * 0.46, saved[1]));
      return { character: ch, heightM, color, casteLabel, initialPos: [clampedX, clampedZ] };
    }

    // Find which building in this district hosts this character
    const host = buildingSubtrees.find((entry) => {
      if (entry.ids.has(ch.locationId)) return true;
      // Check deeper ancestors
      const chain = getLocChain(locations, ch.locationId);
      return chain.some((c) => c.id === entry.building.location.id);
    });

    if (host) {
      const b = host.building;
      const n = perBuildingCount.get(b.location.id) || 0;
      perBuildingCount.set(b.location.id, n + 1);
      const sideOffset = (n - 0.5 * Math.min(n, 2)) * 1.15;
      const doorOffsetZ = b.doorSide === 'front' ? b.size.d * 0.5 + 1.35 : -(b.size.d * 0.5 + 1.35);
      const sx = Math.max(-district.deckWidth * 0.44, Math.min(district.deckWidth * 0.44, b.pos.x + sideOffset));
      const sz = Math.max(-district.deckDepth * 0.44, Math.min(district.deckDepth * 0.44, b.pos.z + doorOffsetZ));
      return {
        character: ch,
        heightM,
        color,
        casteLabel,
        initialPos: [Math.round(sx * 100) / 100, Math.round(sz * 100) / 100],
      };
    }

    // Fallback: line along the central avenue (z ≈ 0)
    const spreadX = (idx - (relevantChars.length - 1) / 2) * 1.8;
    const clampedX = Math.max(-district.deckWidth * 0.4, Math.min(district.deckWidth * 0.4, spreadX));
    return {
      character: ch,
      heightM,
      color,
      casteLabel,
      initialPos: [Math.round(clampedX * 100) / 100, (idx % 2 === 0 ? 0.6 : -0.6)],
    };
  });
}

/**
 * Resolves the real characters currently stationed inside a specific interior room
 * (uses saved coordinates from localStorage, or collision-free floor spots per archetype).
 */
export function buildInteriorCharacterTokens(
  spec: InteriorSceneSpec,
  locations: MapLocation[],
  characters: Character[],
  gmMode: boolean,
  savedCoords: SavedCharCoordsMap
): RealScaleCharacterToken[] {
  const sceneKey = `int:${spec.location.id}`;
  const sceneSaved = savedCoords[sceneKey] || {};

  // Direct characters first; if this location is a parent hub with sub-locations, include subtree characters too
  const direct = getCharsDirectAtNode(characters, spec.location.id);
  const chars =
    direct.length > 0 ? direct : getCharsInNodeAndSub(locations, characters, spec.location.id);

  // Clean open walkway spawn coordinates per interior archetype (1:1m)
  const presets: Record<InteriorArchetypeId, [number, number][]> = {
    'lab-command': [
      [-4.2, 2.2],
      [2.6, 2.6],
      [-4.5, -2.8],
      [2.4, -3.2],
      [-1.0, 4.4],
    ],
    'arena-combat': [
      [-1.5, 3.6],
      [2.6, 2.4],
      [-4.2, 1.8],
      [7.4, 2.2],
      [-5.2, -3.4],
    ],
    'mecha-hangar': [
      [-3.0, 2.8],
      [1.8, 3.2],
      [-4.6, -2.4],
      [5.4, 1.2],
      [0.2, 4.4],
    ],
    'dining-commercial': [
      [-0.4, 0.2],
      [0.2, 2.6],
      [-4.2, -1.0],
      [3.8, -1.0],
      [0.0, 4.0],
    ],
    'private-quarters': [
      [0.4, 0.2],
      [-1.2, 2.4],
      [2.4, -1.0],
      [-2.8, 2.2],
      [1.6, 3.2],
    ],
    'grand-hall': [
      [0.0, 1.2],
      [-2.2, 2.6],
      [2.2, 2.6],
      [0.0, -2.0],
      [-3.2, -1.2],
    ],
  };

  const slots = presets[spec.archetype];
  const halfW = spec.width * 0.5 - 1.1;
  const halfD = spec.depth * 0.5 - 1.1;

  return chars.map((ch, idx) => {
    const casteLabel = getVisibleCaste(ch, gmMode);
    const color = getCasteRingColor(casteLabel);
    const heightM = parseCharacterHeightMeters(ch);

    const saved = sceneSaved[ch.id];
    if (saved && Number.isFinite(saved[0]) && Number.isFinite(saved[1])) {
      const cx = Math.max(-halfW, Math.min(halfW, saved[0]));
      const cz = Math.max(-halfD, Math.min(halfD, saved[1]));
      return { character: ch, heightM, color, casteLabel, initialPos: [cx, cz] };
    }

    const baseSlot = slots[idx % slots.length];
    const overflow = Math.floor(idx / slots.length);
    const rawX = (spec.mirrored ? -baseSlot[0] : baseSlot[0]) + overflow * 1.1;
    const rawZ = baseSlot[1] + overflow * 0.9;
    return {
      character: ch,
      heightM,
      color,
      casteLabel,
      initialPos: [
        Math.max(-halfW, Math.min(halfW, Math.round(rawX * 100) / 100)),
        Math.max(-halfD, Math.min(halfD, Math.round(rawZ * 100) / 100)),
      ],
    };
  });
}
