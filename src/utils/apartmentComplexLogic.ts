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

export type ApartmentVenueKind = 'atrium' | 'penthouse';

/**
 * Architectural dimensions (1 unit = 1 meter) for the Grand Apartment Atrium & 24/7 Convenience Promenade
 * (`sanh-chung-cu-tien-loi`) — wide open two-level residential hall with zero standalone buildings inside.
 */
export const APARTMENT_ATRIUM_CONFIG = {
  width: 58,
  depth: 48,
  domeHeight: 21.0,
  mezzanineY: 5.6,
} as const;

/**
 * Architectural dimensions (1 unit = 1 meter) for the Grand Secret Penthouse & Duplex Loft
 * (`can-ho-ap-mai-penthouse`) — wide open panoramic duplex penthouse with zero standalone buildings inside.
 */
export const PENTHOUSE_LOFT_CONFIG = {
  width: 52,
  depth: 44,
  domeHeight: 16.5,
  loftY: 5.2,
} as const;

/**
 * Detects whether a location opens the Grand Apartment Atrium & 24/7 Convenience wide map.
 */
export function isGrandApartmentAtriumLocation(loc: MapLocation | null | undefined): boolean {
  if (!loc) return false;
  const id = loc.id.toLowerCase();
  if (id === 'sanh-chung-cu-tien-loi' || id === 'khu-dan-cu-cao-cap') return true;
  const text = `${loc.name} ${loc.zoneLabel}`.toLowerCase();
  return (
    (text.includes('sảnh chung cư') || text.includes('tiện lợi 24/7')) &&
    !text.includes('áp mái') &&
    !text.includes('penthouse')
  );
}

/**
 * Detects whether a location opens the Grand Secret Penthouse & Duplex Loft wide map.
 */
export function isGrandPenthouseLoftLocation(loc: MapLocation | null | undefined): boolean {
  if (!loc) return false;
  const id = loc.id.toLowerCase();
  if (id === 'can-ho-ap-mai-penthouse') return true;
  const text = `${loc.name} ${loc.zoneLabel}`.toLowerCase();
  return (
    text.includes('penthouse') ||
    text.includes('căn hộ áp mái') ||
    text.includes('loft bí mật')
  );
}

/**
 * Convenience helper matching either Apartment Atrium or Penthouse Loft.
 */
export function isGrandApartmentLocation(loc: MapLocation | null | undefined): boolean {
  return isGrandApartmentAtriumLocation(loc) || isGrandPenthouseLoftLocation(loc);
}

/**
 * 6 interactive 3D hotspots across the Grand Apartment Atrium & 24/7 Convenience Promenade.
 */
export const APARTMENT_ATRIUM_HOTSPOTS: RoomHotspotDef[] = [
  {
    id: 'hs-apt-courtyard',
    shortLabel: 'Vườn Sân Giếng & Hồ Phản Chiếu',
    title: '🌙 Hồ Phản Chiếu Đêm & Đảo Cây Sân Giếng Trung Tâm',
    desc: 'Khoảng thông tầng rộng thênh thang giữa lòng khu chung cư với hồ nước tĩnh lặng, cầu gỗ đá bước dạo và cây liễu ánh sao tạo bầu không khí đêm thư thái.',
    pos: [0, 2.8, -0.5],
    color: '#fbbf24',
  },
  {
    id: 'hs-apt-mart247',
    shortLabel: 'Tiệm Tiện Lợi 24/7 & Quầy Mì Khuya',
    title: '🏪 Quầy Tiện Lợi 24/7 & Tủ Mì Nóng Thực Phẩm Thật',
    desc: 'Không gian tiện lợi mở sáng ấm suốt đêm với tủ lạnh đồ uống, quầy pha mì nóng – cơm nắm thực phẩm thật và dãy ghế bar cho dân công sở lẫn sinh viên thức khuya.',
    pos: [-16.8, 2.6, -9.8],
    color: '#38bdf8',
  },
  {
    id: 'hs-apt-cafe',
    shortLabel: 'Quán Cà Phê Cư Dân & Góc Đọc',
    title: '☕ Quán Cà Phê Đêm Cư Dân & Bảng Tin Quang Não',
    desc: 'Đảo cà phê gỗ óc chó dưới vòng đèn pha lê ấm, nơi hàng xóm, phóng viên và sinh viên thuê ngoài trò chuyện, chia sẻ lịch trình và nhâm nhi cacao nóng.',
    pos: [16.5, 2.6, -9.2],
    color: '#f59e0b',
  },
  {
    id: 'hs-apt-concierge',
    shortLabel: 'Quầy Lễ Tân & Tủ Nhận Hàng Drone',
    title: '📦 Quầy Lễ Tân An Ninh & Dãy Tủ Nhận Bưu Kiện Drone',
    desc: 'Bàn lễ tân đá tối cong tích hợp bản đồ cư dân hologram, cổng quét thẻ sinh trắc học và hệ thống tủ khóa thông minh nhận đồ giao trực tiếp từ drone Đế Đô.',
    pos: [0, 2.6, 12.4],
    color: '#22d3ee',
  },
  {
    id: 'hs-apt-sky-corridor',
    shortLabel: 'Hành Lang Căn Hộ Tầng 2 (Ban Công Mở)',
    title: '🚪 Hành Lang Ban Công Căn Hộ Tầng Lửng (CH-1201 · 1205)',
    desc: 'Hành lang tầng 2 rỗng giữa ôm quanh giếng trời với hàng cửa căn hộ ánh vàng ấm, bồn cây hương thảo và góc ghế đọc nhìn thẳng xuống mặt hồ phản chiếu.',
    pos: [0, 7.5, -19.8],
    color: '#fb923c',
  },
  {
    id: 'hs-apt-penthouse-lift',
    shortLabel: 'Thang Máy Kính Lên Áp Mái Penthouse',
    title: '🛗 Sảnh Thang Máy Kính Riêng Lên Tầng Áp Mái',
    desc: 'Cụm thang máy kính trong suốt quét mã Quang Não riêng dẫn thẳng lên khu căn hộ áp mái Penthouse bí mật và bãi đáp phi hành khí cư dân.',
    pos: [18.2, 3.2, 12.2],
    color: '#c084fc',
  },
];

/**
 * 6 interactive 3D hotspots across the Grand Secret Penthouse & Duplex Loft.
 */
export const PENTHOUSE_LOFT_HOTSPOTS: RoomHotspotDef[] = [
  {
    id: 'hs-ph-sunken-living',
    shortLabel: 'Phòng Khách Âm Sàn & Lò Sưởi Holo',
    title: '🔥 Phòng Khách Âm Sàn & Lò Sưởi Than Hồng Hologram',
    desc: 'Khu sinh hoạt trung tâm hạ cốt sang trọng với sofa nhung xám chữ L, bàn đá cẩm thạch, lò sưởi ánh hổ phách ấm áp và màn hình chiếu phim nổi giữa trời đêm.',
    pos: [-6.2, 2.4, 2.2],
    color: '#f59e0b',
  },
  {
    id: 'hs-ph-kitchen-bar',
    shortLabel: 'Đảo Bếp Thực Phẩm Thật & Quầy Rượu',
    title: '🍷 Đảo Bếp Thực Phẩm Thật, Tủ Rượu & Bàn Ăn Toàn Cảnh',
    desc: 'Đảo bếp đá đen tích hợp bếp từ sinh học, đèn thả đồng ấm, tủ rượu vang – trà lá cổ và bàn ăn 6 ghế hướng thẳng ra đường chân trời Đế Tinh.',
    pos: [12.8, 2.6, -1.8],
    color: '#fb923c',
  },
  {
    id: 'hs-ph-sky-terrace',
    shortLabel: 'Ban Công Toàn Cảnh & Bể Ngâm Đêm',
    title: '🌌 Ban Công Kính Chân Trời, Bể Ngâm Spa & Kính Thiên Văn',
    desc: 'Sân hiên kính phía Bắc nhìn trọn đường chân trời Đế Đô về đêm với bể ngâm nước ấm phát sáng xanh ngọc, ghế nằm thư giãn và kính thiên văn ngắm sao.',
    pos: [-1.5, 2.6, -15.2],
    color: '#38bdf8',
  },
  {
    id: 'hs-ph-master-loft',
    shortLabel: 'Phòng Ngủ Master Gác Lửng (T2)',
    title: '🛏️ Gác Lửng Phòng Ngủ Master Dưới Mái Kính Sao (Tầng 2)',
    desc: 'Không gian nghỉ ngơi mở trên gác lửng cao 5.2m với giường lớn ga xanh đêm, đèn cầu đầu giường dịu mắt và mái kính trời nhìn thẳng ra dải ngân hà.',
    pos: [-11.5, 7.2, 13.8],
    color: '#f472b6',
  },
  {
    id: 'hs-ph-secret-study',
    shortLabel: 'Bàn Quang Não & Thư Phòng Bí Mật (T2)',
    title: '💻 Thư Phòng Cách Âm, 3 Màn Hình Quang Não & Két Mật',
    desc: 'Góc làm việc kín đáo trên gác lửng dành cho chủ nhân ẩn danh với bàn gỗ óc chó cong, ba màn hình phân tích tình báo và tủ sách kịch trần.',
    pos: [11.2, 7.2, 13.8],
    color: '#22d3ee',
  },
  {
    id: 'hs-ph-private-entry',
    shortLabel: 'Thang Máy Riêng & Lối Phi Hành Khí',
    title: '🔑 Sảnh Thang Máy Độc Lập & Tủ Đồ Bảo Mật',
    desc: 'Lối vào riêng biệt kết nối trực tiếp từ hầm phi hành khí không qua sảnh chung, đi kèm khóa sinh trắc học kép và tủ áo kính ánh sáng dịu.',
    pos: [-18.5, 2.8, -5.5],
    color: '#a855f7',
  },
];

/**
 * Character placement for both expansive Apartment Atrium and Penthouse Loft maps.
 */
export function buildApartmentCharacterTokens(
  kind: ApartmentVenueKind,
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

  const spots: [number, number][] =
    kind === 'atrium'
      ? [
          [0, 10.2],
          [-8.5, 9.8],
          [8.5, 9.8],
          [-11.5, -2.5],
          [11.5, -2.5],
          [0, -11.5],
        ]
      : [
          [2.2, 6.2],
          [-2.8, 7.8],
          [7.5, 3.8],
          [-9.5, -7.2],
          [6.5, -9.2],
          [0, -11.5],
        ];

  const halfW =
    (kind === 'atrium' ? APARTMENT_ATRIUM_CONFIG.width : PENTHOUSE_LOFT_CONFIG.width) / 2 - 2.4;
  const halfD =
    (kind === 'atrium' ? APARTMENT_ATRIUM_CONFIG.depth : PENTHOUSE_LOFT_CONFIG.depth) / 2 - 2.4;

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
