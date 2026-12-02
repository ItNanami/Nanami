import type { Character, MapLocation } from '../types/world';
import {
  getCasteRingColor,
  getCharsDirectAtNode,
  getCharsInNodeAndSub,
  getVisibleCaste,
} from './worldLogic';
import {
  parseCharacterHeightMeters,
  type RealScaleCharacterToken,
  type RoomHotspotDef,
  type SavedCharCoordsMap,
} from './map3dRealScaleLogic';

export type CrystalArtsVenueKind = 'opera' | 'museum';

/**
 * Architectural dimensions (1 unit = 1 meter) for the Grand Crystal Opera House
 * (`thinh-phong-nha-hat-pha-le`) — expansive open hall with zero standalone buildings inside.
 */
export const CRYSTAL_OPERA_CONFIG = {
  /** Expansive hall width (X: -29..+29m) */
  width: 58,
  /** Expansive hall depth (Z: -22..+22m) */
  depth: 44,
  /** Soaring crystal dome apex height */
  domeHeight: 22.5,
  /** Walkable curved Mezzanine Balcony elevation */
  mezzanineY: 6.2,
  /** Raised orchestral stage elevation */
  stageY: 1.15,
} as const;

/**
 * Architectural dimensions (1 unit = 1 meter) for the Grand Ancient Earth Relics Museum
 * (`bao-tang-di-vat-co`) — expansive open rotunda & colonnade with zero standalone buildings inside.
 */
export const RELIC_MUSEUM_CONFIG = {
  /** Expansive museum hall width (X: -29..+29m) */
  width: 58,
  /** Expansive museum hall depth (Z: -23..+23m) */
  depth: 46,
  /** Crystal rotunda vault apex height */
  vaultHeight: 21.5,
  /** Rotunda main perimeter colonnade radius */
  colonnadeRadius: 21.5,
} as const;

/**
 * Detects whether a location represents the Grand Crystal Opera House wide map.
 */
export function isGrandCrystalOperaLocation(loc: MapLocation | null | undefined): boolean {
  if (!loc) return false;
  const id = loc.id.toLowerCase();
  if (id === 'thinh-phong-nha-hat-pha-le' || id === 'nha-hat-pha-le') return true;
  const text = `${loc.name} ${loc.zoneLabel}`.toLowerCase();
  return (
    (text.includes('nhà hát pha lê') || text.includes('thính phòng pha lê')) &&
    !text.includes('bảo tàng')
  );
}

/**
 * Detects whether a location represents the Grand Ancient Earth Relics Museum wide map.
 */
export function isGrandRelicMuseumLocation(loc: MapLocation | null | undefined): boolean {
  if (!loc) return false;
  const id = loc.id.toLowerCase();
  if (id === 'bao-tang-di-vat-co') return true;
  const text = `${loc.name} ${loc.zoneLabel}`.toLowerCase();
  return (
    text.includes('bảo tàng di vật') ||
    text.includes('bảo tàng cổ vật') ||
    (text.includes('bảo tàng') && text.includes('trái đất'))
  );
}

/**
 * Convenience helper for either of the two expansive Crystal Arts wide maps.
 */
export function isGrandCrystalArtsLocation(loc: MapLocation | null | undefined): boolean {
  return isGrandCrystalOperaLocation(loc) || isGrandRelicMuseumLocation(loc);
}

/**
 * 6 interactive 3D hotspots across the Grand Crystal Opera House (Level 1 + Level 2 Mezzanine).
 */
export const CRYSTAL_OPERA_HOTSPOTS: RoomHotspotDef[] = [
  {
    id: 'hs-opera-stage',
    shortLabel: 'Sân Khấu Dàn Nhạc 120 Người',
    title: '🎹 Sân Khấu Vỏ Sò Pha Lê & Đại Dương Cầm Hòa Nhạc',
    desc: 'Sân khấu gỗ mun viền vàng rộng 24m dưới mái vỏ sò pha lê phản âm tự nhiên, đặt đại dương cầm hòa nhạc, bục nhạc trưởng và dàn nhạc giao hưởng 120 nghệ sĩ.',
    pos: [0, 3.0, -13.2],
    color: '#f5c542',
  },
  {
    id: 'hs-opera-chandelier',
    shortLabel: 'Chùm Đèn Pha Lê Lơ Lửng',
    title: '✨ Chùm Đèn Tinh Thể Đế Đô Xoay Giữa Mái Vòm',
    desc: 'Kiệt tác gồm 3 vòng vàng champagne và hàng chục khối pha lê tán sắc treo lơ lửng bằng trường phản trọng lực ngay tâm mái vòm đại thính phòng.',
    pos: [0, 10.6, 0.5],
    color: '#fde68a',
  },
  {
    id: 'hs-opera-auditorium',
    shortLabel: 'Khán Đài Vòng Cung Nhung Đỏ',
    title: '🎻 Khán Đài Móng Ngựa 3 Bậc & Thảm Đỏ Trung Tâm',
    desc: 'Hàng trăm ghế nhung đỏ viền đồng vàng xếp theo vòng cung ôm trọn sân khấu, bảo đảm tầm nhìn thoáng đãng không một cây cột chắn giữa sảnh.',
    pos: [-8.5, 2.2, 4.2],
    color: '#f43f5e',
  },
  {
    id: 'hs-opera-royal-box',
    shortLabel: 'Lô Hoàng Gia Valois (T2)',
    title: '👑 Lô Hoàng Gia Tầng Lửng Đối Diện Sân Khấu',
    desc: 'Ban công danh dự cao 6.2m phủ rèm nhung đỏ thêu chỉ vàng dành riêng cho Hoàng thất Valois và khách quốc yến, nhìn bao quát toàn sân khấu và đèn chùm.',
    pos: [0, 8.2, 15.8],
    color: '#fbbf24',
  },
  {
    id: 'hs-opera-tea-mezzanine',
    shortLabel: 'Ban Công Tiệc Trà Quý Tộc (T2)',
    title: '🥂 Hành Lang Vòng Cung Đông & Tiệc Trà Giải Lao',
    desc: 'Hành lang tầng lửng phía Đông đặt bàn trà champagne ánh nến, nơi các gia tộc trò chuyện tinh tế và trao đổi thỏa thuận ngầm giữa hai hồi nhạc.',
    pos: [17.8, 8.1, 3.5],
    color: '#e879f9',
  },
  {
    id: 'hs-opera-foyer-stairs',
    shortLabel: 'Cầu Thang Pha Lê Đại Sảnh',
    title: '🏛️ Đôi Cầu Thang Pha Lê & Sảnh Đón Cẩm Thạch',
    desc: 'Đôi cầu thang uốn cong bậc pha lê phát sáng dẫn từ sảnh đón cẩm thạch đen lên hai cánh ban công lửng, là nơi giới thượng lưu dạo bước trước giờ mở màn.',
    pos: [-16.2, 2.3, 15.2],
    color: '#38bdf8',
  },
];

/**
 * 6 interactive 3D hotspots across the Grand Ancient Earth Relics Museum (wide open rotunda).
 */
export const RELIC_MUSEUM_HOTSPOTS: RoomHotspotDef[] = [
  {
    id: 'hs-museum-orrery',
    shortLabel: 'Tinh Cầu Trái Đất Cổ',
    title: '🌍 Tinh Cầu Cơ Học & Hologram Địa Cầu Tiền Kỷ Nguyên',
    desc: 'Trái tim trung tâm bảo tàng: mô hình Trái Đất cổ đại phát sáng xanh lục lam bao quanh bởi 3 vòng thiên văn bằng đồng vàng xoay chậm dưới mái vòm pha lê.',
    pos: [0, 4.6, 0],
    color: '#38bdf8',
  },
  {
    id: 'hs-museum-leviathan',
    shortLabel: 'Hóa Thạch Cá Voi Cổ Đại',
    title: '🦴 Bộ Xương Hóa Thạch Sinh Vật Biển Trái Đất Treo Trên Vòm',
    desc: 'Bộ xương hóa thạch dài 18 mét của loài cá voi đại dương Trái Đất cổ đại treo lơ lửng bằng cáp vàng phía trên đại sảnh, nhắc nhớ về hành tinh xanh đã mất.',
    pos: [0, 10.6, -6.5],
    color: '#fde68a',
  },
  {
    id: 'hs-museum-classical-art',
    shortLabel: 'Dương Cầm Gỗ & Tranh Cổ',
    title: '🖼️ Đảo Nghệ Thuật Cổ: Dương Cầm Gỗ, Tượng Đá & Sơn Dầu',
    desc: 'Khu trưng bày mở phía Tây lưu giữ cây đàn dương cầm gỗ gụ thật nguyên bản, tượng bán thân đá cẩm thạch trắng và các bức tranh sơn dầu hàng nghìn năm tuổi.',
    pos: [-16.2, 2.8, -1.8],
    color: '#f59e0b',
  },
  {
    id: 'hs-museum-mecha-gen1',
    shortLabel: 'Khung Cơ Giáp Thế Hệ I',
    title: '🤖 Khung Cơ Giáp Đời Đầu & Đài Tưởng Niệm Hạm Đội Kiến Quốc',
    desc: 'Bộ khung Cơ giáp Thế hệ I nguyên bản cao gần 8 mét đứng uy nghiêm trên bệ đá phía Đông, bên cạnh bia sáng khắc danh sách các chiến hạm chống Trùng tộc đầu tiên.',
    pos: [16.2, 3.8, -1.8],
    color: '#60a5fa',
  },
  {
    id: 'hs-museum-space-archive',
    shortLabel: 'Khoang Tàu Cổ & Bản Đồ Giấy',
    title: '🚀 Khoang Đổ Bộ Vũ Trụ Tiền Kỷ Nguyên & Tủ Bản Đồ Giấy Cổ',
    desc: 'Góc Tây Bắc đặt khoang tàu vũ trụ cổ đại còn vết cháy khí quyển bên cạnh các tủ kính chân không bảo quản sách da và bản đồ giấy vẽ tay quý hiếm.',
    pos: [-13.0, 2.6, -14.2],
    color: '#34d399',
  },
  {
    id: 'hs-museum-laser-crown',
    shortLabel: 'Lồng Laser Vương Miện Cổ',
    title: '👑 Lồng Cảm Biến Laser Trong Suốt & Vương Miện Di Sản',
    desc: 'Hệ thống lưới laser đỏ vàng trong suốt bao bọc Vương miện Tinh Tú và quyền trượng cổ vô giá — cho phép chiêm ngưỡng từ mọi góc mà không cần phòng kín.',
    pos: [13.0, 2.8, -14.2],
    color: '#f43f5e',
  },
];

/**
 * Character placement for both expansive Crystal Arts wide maps (Opera House & Relics Museum).
 * Saved coordinates use [x, z] tuples, safely clamped inside the wide walkable hall bounds.
 */
export function buildCrystalArtsCharacterTokens(
  kind: CrystalArtsVenueKind,
  locationId: string,
  locations: MapLocation[],
  characters: Character[],
  gmMode: boolean,
  savedCoords: SavedCharCoordsMap
): RealScaleCharacterToken[] {
  const direct = getCharsDirectAtNode(characters, locationId);
  const loc = locations.find((l) => l.id === locationId);
  const pool =
    direct.length > 0
      ? direct
      : loc?.parentId
        ? getCharsInNodeAndSub(locations, characters, loc.parentId).slice(0, 6)
        : [];

  const sceneKey = `int:${locationId}`;
  const sceneSaved = savedCoords[sceneKey] || {};

  // Safe open-floor promenade coordinates (avoiding central seating blocks or pedestals)
  const spots: [number, number][] =
    kind === 'opera'
      ? [
          [0, 14.2],
          [-4.2, 16.5],
          [4.2, 16.5],
          [-13.5, 11.0],
          [13.5, 11.0],
          [0, -4.2],
        ]
      : [
          [-5.5, 11.5],
          [5.5, 11.5],
          [-10.2, 4.5],
          [10.2, 4.5],
          [0, 15.2],
          [0, -9.8],
        ];

  const halfW = (kind === 'opera' ? CRYSTAL_OPERA_CONFIG.width : RELIC_MUSEUM_CONFIG.width) / 2 - 2.4;
  const halfD = (kind === 'opera' ? CRYSTAL_OPERA_CONFIG.depth : RELIC_MUSEUM_CONFIG.depth) / 2 - 2.4;

  return pool.map((ch, i) => {
    const caste = getVisibleCaste(ch, gmMode);
    const saved = sceneSaved[ch.id];
    const fallback = spots[i % spots.length];
    const rawX = saved ? saved[0] : fallback[0];
    const rawZ = saved ? saved[1] : fallback[1];
    const clampedX = Math.max(-halfW, Math.min(halfW, rawX));
    const clampedZ = Math.max(-halfD, Math.min(halfD, rawZ));
    return {
      character: ch,
      heightM: parseCharacterHeightMeters(ch),
      color: getCasteRingColor(caste),
      casteLabel: caste,
      initialPos: [clampedX, clampedZ],
    };
  });
}
