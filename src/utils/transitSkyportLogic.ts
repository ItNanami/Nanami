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

export type TransitVenueArchetype =
  | 'ticket-concourse'
  | 'vip-lounge'
  | 'rail-control'
  | 'customs-security'
  | 'station-cafe'
  | 'gravity-lift'
  | 'atc-tower'
  | 'craft-hangar'
  | 'skycab-terminal'
  | 'vip-sky-lounge'
  | 'cargo-bay'
  | 'pilot-briefing';

export type TransitDistrictStyle = 'maglev-station' | 'aircraft-skyport';

export interface TransitVenueDef {
  id: string;
  name: string;
  shortName: string;
  icon: string;
  archetype: TransitVenueArchetype;
  categoryLabel: string;
  tagline: string;
  desc: string;
  accent: string;
  secondaryAccent: string;
  openHours: string;
  priceTier: string;
  highlightsTitle: string;
  menuHighlights: string[];
  /** Center position on Layer 5 map (1 unit = 1m) */
  pos: { x: number; z: number };
  /** Footprint & building height on Layer 5 (meters) */
  size: { w: number; d: number; h: number };
  /** Main entrance orientation facing the tracks or central apron */
  facing: 'south' | 'north' | 'east' | 'west';
  /** Layer 6 bespoke interior room dimensions (1:1m) */
  interiorSize: { w: number; d: number };
  /** Interactive 3D hotspots inside Layer 6 */
  hotspots: RoomHotspotDef[];
}

export interface TransitDistrictSpec {
  locationId: string;
  title: string;
  subtitle: string;
  style: TransitDistrictStyle;
  streetLength: number;
  streetWidth: number;
  districtNoun: string;
  gateTitle: string;
  gateSubtitle: string;
  siblingLocationId?: string;
  siblingLabel?: string;
  venues: TransitVenueDef[];
}

export const TRANSIT_VENUE_ARCHETYPE_LABELS: Record<TransitVenueArchetype, string> = {
  'ticket-concourse': 'Đại Sảnh Soát Vé & Cổng Quang Não',
  'vip-lounge': 'Phòng Chờ VIP Quý Tộc & Hoàng Thất',
  'rail-control': 'Trạm Điều Hành Đường Ray Từ Trường',
  'customs-security': 'Trạm Hải Quan & Soi Chiếu An Ninh',
  'station-cafe': 'Quầy Cà Phê & Tiện Lợi Sân Ga',
  'gravity-lift': 'Trục Thang Máy Trọng Lực Tầng Sâu',
  'atc-tower': 'Tháp Không Lưu Trung Tâm (ATC)',
  'craft-hangar': 'Khoang Bảo Dưỡng & Tiếp Liệu Phi Thuyền',
  'skycab-terminal': 'Nhà Ga Đón Taxi Không Gian Tự Lái',
  'vip-sky-lounge': 'Sảnh Cầu Đáp VIP Hoàng Thất',
  'cargo-bay': 'Trung Tâm Logistics & Hải Quan Hàng Bay',
  'pilot-briefing': 'Phòng Phi Công & Hiệu Chuẩn Lộ Trình',
};

/**
 * Checks whether a location opens the Grand Layer 5 Open-Plan Futuristic Maglev Station
 * (ONE unified vaulted station hall with ZERO standalone buildings inside, like Skybar Mái Kính).
 */
export function isGrandMaglevStationLocation(loc: MapLocation | null | undefined): boolean {
  if (!loc) return false;
  const id = loc.id.toLowerCase();
  if (id === 'ga-tau-dien-tu-truong') return true;
  if (id === 'bai-dap-phi-hanh-khi' || id === 'ga-tau-dem-tu-truong') return false;
  const text = `${loc.name} ${loc.zoneLabel}`.toLowerCase();
  return (text.includes('ga tàu') || text.includes('tàu đệm từ')) && !text.includes('bãi đáp');
}

/**
 * Checks whether a location opens the 2-tier Expansive Aircraft Skyport / Spaceport map
 * (Layer 5 wide tarmac with 4 landing pads + 6 perimeter buildings -> Layer 6 interiors).
 */
export function isTransitDistrictLocation(loc: MapLocation | null | undefined): boolean {
  if (!loc) return false;
  const id = loc.id.toLowerCase();
  if (
    id === 'bai-dap-phi-hanh-khi' ||
    id === 'cang-vu-tru-trung-tam' ||
    id === 'cang-du-thuyen' ||
    id === 'cang-buon-lau'
  ) {
    return true;
  }
  if (id === 'ga-tau-dien-tu-truong' || id === 'ga-tau-dem-tu-truong') {
    return false;
  }
  const text = `${loc.name} ${loc.zoneLabel}`.toLowerCase();
  return (
    text.includes('bãi đáp phi hành khí') ||
    text.includes('cảng tinh hạm') ||
    text.includes('cảng không gian')
  );
}

/**
 * 6 interactive open-plan station hotspots for the Grand Layer 5 Futuristic Maglev Station
 * (ZERO boxy buildings inside — all sleek open-concourse futuristic transit architecture).
 */
export const MAGLEV_STATION_HOTSPOTS: RoomHotspotDef[] = [
  {
    id: 'hs-maglev-gates',
    shortLabel: 'Cổng Soát Vé Quang Học',
    title: '🎫 Dãy Cổng Sinh Trắc Quang Não & Trụ Tuyến 3D',
    desc: '8 làn cổng kính cảm biến tự động mở trong 0,3 giây khi chạm cổ tay Quang Não, kèm trụ hologram hiển thị 48 đoàn tàu đệm từ chạy khắp Đế Tinh.',
    pos: [-18.5, 2.25, -11.4],
    color: '#22d3ee',
  },
  {
    id: 'hs-maglev-vip',
    shortLabel: 'Khu Ghế Đợi VIP Mở',
    title: '👑 Khu Đợi Thượng Lưu & Quầy Trà Sân Ga Bắc',
    desc: 'Không gian ghế nhung cong ốp đá obsidian và viền vàng kim hoàn toàn mở dưới mái vòm kính, nơi quý tộc và học viên Cấp S+ nghỉ ngơi chờ Toa Hoàng Gia.',
    pos: [0, 2.1, -12.2],
    color: '#f5c542',
  },
  {
    id: 'hs-maglev-dispatch',
    shortLabel: 'Bàn Điều Độ Từ Trường',
    title: '📡 Trạm Điều Khiển Cuộn Cảm Đường Ray 620 km/h',
    desc: 'Bàn kính điều độ mở ngay Sân ga Bắc với màn hình sóng từ trường giám sát khoảng cách an toàn mili-giây giữa hai tuyến ray song song.',
    pos: [18.5, 2.15, -11.8],
    color: '#38bdf8',
  },
  {
    id: 'hs-maglev-skybridge',
    shortLabel: 'Cầu Vượt & Bảng Giờ Tàu',
    title: '🚄 Cầu Vượt Kính & Bảng Lịch Tàu Hologram Đế Đô',
    desc: 'Cầu vượt kính lơ lửng nối liền Sân ga Bắc – Nam qua hai đường ray đệm từ, treo bảng điện tử thời gian thực tuyến Prenn, Hoàng Cung, Lierre và Bouclier.',
    pos: [0, 6.9, 0],
    color: '#34d399',
  },
  {
    id: 'hs-maglev-cafe',
    shortLabel: 'Quầy Cà Phê Sân Ga Mở',
    title: '☕ Quầy Bar Espresso 30 Giây & Ghế Đợi Sân Ga Nam',
    desc: 'Quầy đảo cà phê mở giữa Sân ga Nam phục vụ Espresso nóng, bánh sừng bò và Bento mang lên tàu cao tốc không cần xếp hàng.',
    pos: [0, 2.15, 11.8],
    color: '#f59e0b',
  },
  {
    id: 'hs-maglev-lifts',
    shortLabel: 'Cửa Thang Máy Trọng Lực',
    title: '⬇️ 4 Cửa Thang Máy Trọng Lực Âm Tường Xuống Tầng Dưới',
    desc: 'Bốn cửa thang máy hợp kim viền cam lắp âm thẳng vào tường kính Nam của nhà ga, hạ độ cao 1.200m xuống Khu Tầng dưới trong 40 giây.',
    pos: [18.5, 2.35, 13.4],
    color: '#fb923c',
  },
];

/**
 * Safe open-platform character placement for the Grand Layer 5 Maglev Station
 * (characters stand on wide unobstructed North & South platforms, never on tracks).
 */
export function buildGrandMaglevCharacterTokens(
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

  const spots: [number, number][] = [
    [-11.5, -8.2],
    [-2.5, -8.6],
    [10.5, -8.2],
    [-11.5, 8.2],
    [2.5, 8.6],
    [11.5, 8.2],
  ];

  const maxX = 29.0;
  const maxZ = 14.8;

  return pool.map((ch, i) => {
    const caste = getVisibleCaste(ch, gmMode);
    const saved = sceneSaved[ch.id];
    const fallback = spots[i % spots.length];
    const rawPos: [number, number] = saved ? [saved[0], saved[1]] : fallback;
    const clampedX = Math.max(-maxX, Math.min(maxX, rawPos[0]));
    const clampedZ = Math.max(-maxZ, Math.min(maxZ, rawPos[1]));
    return {
      character: ch,
      heightM: parseCharacterHeightMeters(ch),
      color: getCasteRingColor(caste),
      casteLabel: caste,
      initialPos: [clampedX, clampedZ],
    };
  });
}

// =============================================================================
// MAP 2: BÃI ĐÁP PHI HÀNH KHÍ RỘNG RÃI (76m x 56m · 4 BẾN ĐÁP LỚN · 6 PHÂN KHU)
// =============================================================================
const AIRCRAFT_SKYPORT_VENUES: TransitVenueDef[] = [
  {
    id: 'thap-khong-luu',
    name: 'Tháp Không Lưu Trung Tâm (ATC Spire)',
    shortName: 'Tháp Không Lưu',
    icon: '🗼',
    archetype: 'atc-tower',
    categoryLabel: 'Điều Phối Không Phận Đế Đô 360°',
    tagline: 'Quả cầu radar 3D · Kiểm soát 4 bãi đáp & 18 làn bay tầng mây',
    desc: 'Ngọn tháp kính nghiêng cao vút phía Tây Bắc sân đáp, đỉnh tháp gắn đĩa radar quang phổ xoay không ngừng. Bên trong là đài chỉ huy 360 độ cấp phép cất hạ cánh cho mọi phi hành khí ra vào Đô thị Tầng trên.',
    accent: '#38bdf8',
    secondaryAccent: '#22d3ee',
    openHours: 'Trực chiến 24/7',
    priceTier: 'Quân đội & Không lưu Đế Quốc',
    highlightsTitle: 'Trang bị điều hành bay',
    menuHighlights: [
      'Quả cầu radar hologram 3D hiển thị 400+ phi hành khí thời gian thực',
      'Hệ thống đèn dẫn đường laser xuyên mây mù & bão từ',
      'Kênh ưu tiên khẩn cấp cho Hạm đội Hoàng gia & Cấp cứu Y tế',
      'Hệ thống kích hoạt tường trường lực chắn gió trên toàn bãi đáp',
    ],
    pos: { x: -15.0, z: -22.2 },
    size: { w: 11.0, d: 7.6, h: 15.6 },
    facing: 'south',
    interiorSize: { w: 15, d: 12 },
    hotspots: [
      {
        id: 'hs-atc-globe',
        shortLabel: 'Quả Cầu Radar 3D Vùng Trời',
        title: '🌐 Sa Bàn Không Phận Đế Tinh 360°',
        desc: 'Phóng chiếu từng vệt sáng quỹ đạo của phi hành khí tuần tra, du thuyền quý tộc và taxi bay.',
        pos: [0, 1.9, 0],
        color: '#38bdf8',
      },
      {
        id: 'hs-atc-desk',
        shortLabel: 'Bàn Kiểm Soát Cất Hạ Cánh',
        title: '🎙️ Dãy Ghế Kiểm Soát Viên Không Lưu',
        desc: 'Cấp mã tiếp cận cho 4 bãi đáp PAD 01 – PAD 04 và điều chỉnh luồng gió chắn bằng trường lực.',
        pos: [-3.8, 1.35, -3.2],
        color: '#22d3ee',
      },
      {
        id: 'hs-atc-weather',
        shortLabel: 'Bảng Cảnh Báo Tầng Mây',
        title: '🌩️ Màn Hình Áp Suất Khí Quyển & Làn Bay VIP',
        desc: 'Cập nhật tức thời các hành lang bay đang phong tỏa để đón đoàn xe bay Hoàng thất.',
        pos: [4.2, 1.7, -3.0],
        color: '#f5c542',
      },
    ],
  },
  {
    id: 'khoang-bao-duong-bay',
    name: 'Khoang Bảo Dưỡng & Tiếp Nhiên Liệu Phi Hành Khí',
    shortName: 'Khoang Bảo Dưỡng Bay',
    icon: '🔧',
    archetype: 'craft-hangar',
    categoryLabel: 'Xưởng Kỹ Thuật · Tiếp Lõi Ion · Sửa Vỏ Giáp',
    tagline: 'Cầu trục 30 tấn · Bơm plasma sạch · Hiệu chuẩn động cơ phản lực',
    desc: 'Nhà chứa mái vòm thép rộng lớn phía Đông Bắc bãi đáp với cánh cửa trượt khổng lồ mở thẳng ra đường băng. Bên trong trang bị cầu trục vàng, ống bơm nhiên liệu plasma xanh và khung kiểm định động cơ.',
    accent: '#f59e0b',
    secondaryAccent: '#38bdf8',
    openHours: '24/7',
    priceTier: '350 – 18.000 Tín dụng / gói',
    highlightsTitle: 'Dịch vụ kỹ thuật hàng không',
    menuHighlights: [
      'Nạp nhanh nhiên liệu lõi ion sạch trong 4 phút',
      'Kiểm tra rò rỉ trường lực phản trọng lực toàn thân tàu',
      'Đánh bóng & hàn vi nứt lớp vỏ hợp kim titan',
      'Cầu trục nâng thay thế trực tiếp cụm động cơ đẩy',
    ],
    pos: { x: 15.0, z: -22.2 },
    size: { w: 14.0, d: 8.2, h: 9.2 },
    facing: 'south',
    interiorSize: { w: 16, d: 13 },
    hotspots: [
      {
        id: 'hs-hangar-ship',
        shortLabel: 'Phi Hành Khí Đang Bảo Trì',
        title: '🛸 Khung Thân Phi Hành Khí Trên Bệ Thủy Lực',
        desc: 'Chiếc tàu trinh sát hạng nhẹ đang mở nắp khoang động cơ để kỹ sư kiểm tra lõi đẩy.',
        pos: [0, 1.9, -0.4],
        color: '#38bdf8',
      },
      {
        id: 'hs-hangar-fuel',
        shortLabel: 'Trạm Bơm Plasma Xanh',
        title: '⚡ Hệ Thống Ống Dẫn Tiếp Liệu Ion Sạch',
        desc: 'Cung cấp nguồn năng lượng ổn định không khói thải đạt chuẩn nội đô Đế Tinh.',
        pos: [-5.0, 1.5, -2.4],
        color: '#22d3ee',
      },
      {
        id: 'hs-hangar-tools',
        shortLabel: 'Kệ Chuẩn Đoán & Cầu Trục',
        title: '🛠️ Bàn Chẩn Đoán Mạch Bay & Cầu Trục Vàng',
        desc: 'Tủ dụng cụ chuẩn quân sự và bảng kiểm tra cân bằng khí động học.',
        pos: [5.0, 1.5, 1.6],
        color: '#f59e0b',
      },
    ],
  },
  {
    id: 'phong-phi-cong',
    name: 'Phòng Phi Công & Hiệu Chuẩn Lộ Trình',
    shortName: 'Phòng Phi Công',
    icon: '🧭',
    archetype: 'pilot-briefing',
    categoryLabel: 'Phòng Giao Ban Bay & Nghỉ Ngơi Phi Hành Đoàn',
    tagline: 'Bản đồ làn bay 3D · Tủ đồ phi công · Cà phê & Hồi phục phản xạ',
    desc: 'Nằm ngay sát Bãi đáp 01 của phi hành khí tuần tra. Nơi các phi công quân đội và dân sự nhận lệnh bay, kiểm tra thời tiết tầng bình lưu và nghỉ ngắn giữa các ca trực.',
    accent: '#2dd4bf',
    secondaryAccent: '#38bdf8',
    openHours: '24/7',
    priceTier: 'Dành cho Phi công có bằng lái',
    highlightsTitle: 'Khu vực chức năng phi hành đoàn',
    menuHighlights: [
      'Bàn chiến thuật 3D lập lộ trình tránh khu vực cấm bay Hoàng Cung',
      'Tủ bảo quản mũ bay hiển thị HUD & áo kháng lực G',
      'Ghế ngả giảm áp lực thần kinh sau chuyến bay dài',
      'Quầy đồ uống tỉnh táo & bản tin thời tiết tầng mây',
    ],
    pos: { x: -32.2, z: -3.5 },
    size: { w: 7.4, d: 11.0, h: 6.8 },
    facing: 'east',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-pilot-map',
        shortLabel: 'Bàn Lộ Trình Bay 3D',
        title: '🗺️ Bàn Sa Bàn Hành Lang Bay Tầng Cao',
        desc: 'Mô phỏng các luồng gió mạnh và đường bay tốc hành nối Đế Tinh với Cảng Tinh Hạm.',
        pos: [0, 1.45, -0.6],
        color: '#2dd4bf',
      },
      {
        id: 'hs-pilot-locker',
        shortLabel: 'Tủ Mũ & Đồ Bay',
        title: '🪖 Dãy Tủ Trang Bị Phi Công Tuần Tra',
        desc: 'Lưu giữ mũ bay quang học, bộ đàm mã hóa và thẻ định danh buồng lái.',
        pos: [-4.6, 1.65, -2.2],
        color: '#38bdf8',
      },
      {
        id: 'hs-pilot-rest',
        shortLabel: 'Khu Ghế Nghỉ Ca Trực',
        title: '☕ Góc Hồi Phục Phản Xạ & Cà Phê Đen',
        desc: 'Giúp phi công thư giãn nhanh trong 20 phút giữa hai chuyến hộ tống.',
        pos: [4.2, 1.35, 1.6],
        color: '#f59e0b',
      },
    ],
  },
  {
    id: 'nha-ga-taxi-bay',
    name: 'Nhà Ga Đón Taxi Không Gian Tự Lái',
    shortName: 'Bến Taxi Bay',
    icon: '🚕',
    archetype: 'skycab-terminal',
    categoryLabel: 'Làn Gọi Taxi Bay 24/7 (PAD 03)',
    tagline: 'Chạm Quang Não gọi xe 3 giây · Đội Taxi tự lái không trọng lực',
    desc: 'Nhà ga kính uốn cong hiện đại nằm ngay bên Bãi đáp 03. Hành khách chỉ cần chọn điểm đến trên trụ hologram, chiếc taxi không gian vàng–xanh tự lái sẽ trượt êm vào làn đón trước cửa kính.',
    accent: '#facc15',
    secondaryAccent: '#22d3ee',
    openHours: '24/7',
    priceTier: '45 – 320 Tín dụng / chuyến',
    highlightsTitle: 'Tuyến Taxi Không Gian phổ biến',
    menuHighlights: [
      'Taxi Tự Lái Tiêu Chuẩn (4 chỗ · Làn bay tầng trung)',
      'Taxi Tốc Hành Học Viện (Bay thẳng Prenn / Lierre / Bouclier)',
      'Chế độ Kính Mờ Riêng Tư chống nhìn trộm từ bên ngoài',
      'Trụ đặt xe cảm ứng kết nối trực tiếp định vị Quang Não',
    ],
    pos: { x: -32.2, z: 12.5 },
    size: { w: 7.4, d: 11.4, h: 6.8 },
    facing: 'east',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-taxi-totem',
        shortLabel: 'Trụ Gọi Taxi Không Gian',
        title: '🚕 Trụ Đặt Xe Hologram Kết Nối Quang Não',
        desc: 'Tính trước giá cước, thời gian bay và tự động gọi xe từ Bãi đáp 03 vào cổng đón.',
        pos: [-2.8, 1.6, -1.8],
        color: '#facc15',
      },
      {
        id: 'hs-taxi-board',
        shortLabel: 'Bản Đồ Làn Bay Đô Thị',
        title: '🛰️ Màn Hình Tình Trạng Kẹt Làn Bay Đế Đô',
        desc: 'Hiển thị lưu lượng phương tiện trên các trục đường không nối Đại lộ Hologram và Khu Quý Tộc.',
        pos: [0.4, 2.0, -4.4],
        color: '#22d3ee',
      },
      {
        id: 'hs-taxi-pods',
        shortLabel: 'Ghế Chờ Nhìn Ra PAD 03',
        title: '💺 Dãy Ghế Đợi Cạnh Cửa Lên Taxi Tự Lái',
        desc: 'Cổng kính tự động bật sáng xanh khi chiếc taxi đúng mã đặt chỗ của bạn đã sẵn sàng.',
        pos: [3.2, 1.3, 1.6],
        color: '#38bdf8',
      },
    ],
  },
  {
    id: 'sanh-dap-vip',
    name: 'Sảnh Cầu Đáp VIP Hoàng Thất & Tứ Gia Tộc',
    shortName: 'Sảnh Cầu Đáp VIP',
    icon: '⚜️',
    archetype: 'vip-sky-lounge',
    categoryLabel: 'Đón Du Thuyền Không Gian Quý Tộc (PAD 02)',
    tagline: 'Màn chắn chống phóng viên · Thang máy kín · Tiếp đón nghi lễ',
    desc: 'Công trình ốp đá obsidian và vàng kim nằm sát Bãi đáp 02 dành riêng cho du thuyền "Valois Star" và phi hành khí biển số Tứ Đại Gia Tộc. Trang bị màn nhiễu quang học ngăn tuyệt đối ống kính chụp lén.',
    accent: '#e5b949',
    secondaryAccent: '#c084fc',
    openHours: '24/7 (Đặt trước qua Quản gia)',
    priceTier: 'Đặc quyền Hoàng Thất / Tứ Gia Tộc',
    highlightsTitle: 'Tiện nghi đón tiếp thượng lưu',
    menuHighlights: [
      'Cầu ống lồng kính tối nối thẳng từ cửa du thuyền PAD 02 vào sảnh',
      'Trường nhiễu quang học chống mọi camera & flycam săn tin',
      'Sảnh tiếp tân đá đen sang trọng kèm quầy champagne cổ điển',
      'Thang máy sinh trắc đi thẳng xuống hầm xe bọc thép',
    ],
    pos: { x: 32.2, z: -3.5 },
    size: { w: 7.6, d: 11.2, h: 7.6 },
    facing: 'west',
    interiorSize: { w: 15, d: 11 },
    hotspots: [
      {
        id: 'hs-vsky-reception',
        shortLabel: 'Quầy Nghi Lễ Hoàng Gia',
        title: '⚜️ Bàn Tiếp Đón Quản Gia & Xác Thực Gia Huy',
        desc: 'Xác nhận mã biển số du thuyền và mở khóa thang máy kín chỉ trong 2 giây.',
        pos: [0, 1.45, -3.2],
        color: '#e5b949',
      },
      {
        id: 'hs-vsky-lounge',
        shortLabel: 'Khu Tiếp Khách Nhung Tím',
        title: '🍷 Phòng Đợi Kín Đáo Cho Các Cuộc Gặp Không Công Khai',
        desc: 'Nơi nhiều nhân vật quyền lực trao đổi nhanh trước khi cất cánh sang hành tinh khác.',
        pos: [-3.4, 1.35, 1.4],
        color: '#c084fc',
      },
      {
        id: 'hs-vsky-shield',
        shortLabel: 'Cổng Màn Chắn Quang Học',
        title: '🛡️ Hệ Thống Chống Chụp Lén & Lọc Mùi Pheromone',
        desc: 'Đảm bảo hành trình của các nhân vật VIP luôn tuyệt đối kín tiếng.',
        pos: [4.2, 1.75, 0.2],
        color: '#38bdf8',
      },
    ],
  },
  {
    id: 'trung-tam-hang-hoa',
    name: 'Trung Tâm Logistics & Hải Quan Hàng Bay',
    shortName: 'Kho Hàng Không Gian',
    icon: '📦',
    archetype: 'cargo-bay',
    categoryLabel: 'Phân Loại Kiện Hàng & Tàu Vận Tải (PAD 04)',
    tagline: 'Pallet đệm từ tự hành · Quét hải quan lượng tử · Kết nối Cảng Tinh Hạm',
    desc: 'Nhà kho công nghiệp hiện đại nằm cạnh Bãi đáp 04 của tàu vận tải "Atlas-IV". Các kiện hàng thực phẩm sinh học, linh kiện cơ giáp và thiết bị y tế từ quỹ đạo được bốc dỡ tự động qua băng chuyền từ trường.',
    accent: '#fb923c',
    secondaryAccent: '#22d3ee',
    openHours: '24/7',
    priceTier: 'Vận chuyển Thương mại & Quân nhu',
    highlightsTitle: 'Quy trình xử lý hàng bay',
    menuHighlights: [
      'Cổng quét container lượng tử kiểm định hàng nhập khẩu liên hành tinh',
      'Hệ thống pallet đệm từ nâng kiện hàng 5 tấn không cần xe nâng',
      'Kho lạnh bảo quản thực phẩm tự nhiên & dược phẩm Rousseau',
      'Trạm niêm phong kẹp chì điện tử gửi thẳng tới Học viện & Gia tộc',
    ],
    pos: { x: 32.2, z: 12.5 },
    size: { w: 7.4, d: 11.4, h: 7.4 },
    facing: 'west',
    interiorSize: { w: 15, d: 11 },
    hotspots: [
      {
        id: 'hs-cargo-conv',
        shortLabel: 'Băng Chuyền Phân Loại Từ Trường',
        title: '📦 Tuyến Băng Chuyền & Cổng Quét Container',
        desc: 'Tự động đọc mã vận đơn lượng tử và phân tách hàng lạnh, hàng dễ vỡ và hàng quân nhu.',
        pos: [-2.4, 1.5, -1.2],
        color: '#fb923c',
      },
      {
        id: 'hs-cargo-crates',
        shortLabel: 'Khu Kiện Hàng Đệm Từ',
        title: '🧊 Các Thùng Hàng Thực Phẩm & Hợp Kim Hiếm',
        desc: 'Xếp gọn trên đế phản trọng lực chờ tàu vận tải Atlas-IV mở cửa khoang sau tại PAD 04.',
        pos: [3.8, 1.55, 1.4],
        color: '#22d3ee',
      },
      {
        id: 'hs-cargo-term',
        shortLabel: 'Bàn Ký Nhận Vận Đơn',
        title: '📋 Trạm Hải Quan & Ký Nhận Hàng Hóa Quỹ Đạo',
        desc: 'Kiểm tra giấy phép thông quan và lưu dấu vết mọi lô hàng đi qua Đế Đô.',
        pos: [0.4, 1.45, -3.6],
        color: '#f59e0b',
      },
    ],
  },
];

export function getTransitDistrictSpec(loc: MapLocation): TransitDistrictSpec {
  const id = loc.id.toLowerCase();
  const text = `${loc.name} ${loc.zoneLabel}`.toLowerCase();

  const isSkyport =
    id === 'bai-dap-phi-hanh-khi' ||
    id === 'cang-vu-tru-trung-tam' ||
    id === 'cang-du-thuyen' ||
    id === 'cang-buon-lau' ||
    (text.includes('bãi đáp') && !text.includes('ga tàu')) ||
    text.includes('cảng tinh hạm') ||
    text.includes('cảng phi hành khí') ||
    text.includes('cảng không gian');

  if (isSkyport) {
    return {
      locationId: loc.id,
      title: loc.name,
      subtitle:
        'Bãi Đáp Tầng Mây Rộng Rãi 76m×56m · 4 Bãi Đáp Phát Sáng (Tuần Tra, Du Thuyền VIP, Taxi Bay, Vận Tải) · Bấm vào 6 phân khu để bước vào Tầng 6!',
      style: 'aircraft-skyport',
      streetLength: 76,
      streetWidth: 56,
      districtNoun: 'Bãi Đáp Phi Hành Khí',
      gateTitle: 'BÃI ĐÁP PHI HÀNH KHÍ ĐẾ ĐÔ · SKYPORT 01',
      gateSubtitle: '4 BẾN ĐÁP TỪ TRƯỜNG · THÁP KHÔNG LƯU · BẾN TAXI BAY & VIP',
      siblingLocationId: 'ga-tau-dien-tu-truong',
      siblingLabel: '🚄 Sang Ga Tàu Điện (T5)',
      venues: AIRCRAFT_SKYPORT_VENUES,
    };
  }

  return {
    locationId: loc.id,
    title: loc.name,
    subtitle:
      'Nhà Ga Đệm Từ Trường Tương Lai 64m×34m · Không gian mở hoàn toàn dưới mái vòm kính, không có tòa nhà bên trong · Bấm các điểm sáng để khám phá!',
    style: 'maglev-station',
    streetLength: 64,
    streetWidth: 34,
    districtNoun: 'Ga Tàu Điện Đệm Từ',
    gateTitle: 'GA TÀU ĐIỆN ĐỆM TỪ TRƯỜNG · ĐẾ ĐÔ',
    gateSubtitle: 'TUYẾN 3 HỌC VIỆN · HOÀNG CUNG · ĐƯỜNG RAY TỪ TRƯỜNG 620 KM/H',
    siblingLocationId: 'bai-dap-phi-hanh-khi',
    siblingLabel: '🛸 Sang Bãi Đáp Phi Hành Khí (T5)',
    venues: [],
  };
}

export function getTransitVenueById(
  spec: TransitDistrictSpec,
  venueId: string
): TransitVenueDef | undefined {
  return spec.venues.find((v) => v.id === venueId);
}

/**
 * Character placement on Layer 5 (safe open commuter platforms or skyport walkways)
 * with localStorage coordinate persistence.
 */
export function buildTransitDistrictCharacterTokens(
  spec: TransitDistrictSpec,
  locations: MapLocation[],
  characters: Character[],
  gmMode: boolean,
  savedCoords: SavedCharCoordsMap
): RealScaleCharacterToken[] {
  const direct = getCharsDirectAtNode(characters, spec.locationId);
  const loc = locations.find((l) => l.id === spec.locationId);
  const parentChars =
    direct.length > 0
      ? direct
      : loc?.parentId
        ? getCharsInNodeAndSub(locations, characters, loc.parentId).slice(0, 6)
        : [];
  const pool =
    parentChars.length > 0
      ? parentChars
      : getCharsInNodeAndSub(locations, characters, spec.locationId).slice(0, 6);

  const sceneKey = `street:${spec.locationId}`;
  const sceneSaved = savedCoords[sceneKey] || {};

  // Safe open pedestrian spawn spots (never colliding with tracks, parked craft, or buildings)
  const spots: [number, number][] =
    spec.style === 'aircraft-skyport'
      ? [
          [-2.8, -14.2],
          [2.8, -14.2],
          [-24.2, 6.2],
          [24.2, -9.8],
          [-4.2, 4.4],
          [4.2, 4.4],
        ]
      : [
          [-10.5, -7.8],
          [0, -7.8],
          [10.5, -7.8],
          [-10.5, 7.8],
          [0, 7.8],
          [10.5, 7.8],
        ];

  const maxX = spec.streetLength * 0.5 - 3.0;
  const maxZ = spec.streetWidth * 0.5 - 3.0;

  return pool.map((ch, i) => {
    const caste = getVisibleCaste(ch, gmMode);
    const saved = sceneSaved[ch.id];
    const fallback = spots[i % spots.length];
    const rawPos: [number, number] = saved ? [saved[0], saved[1]] : fallback;
    const clampedX = Math.max(-maxX, Math.min(maxX, rawPos[0]));
    const clampedZ = Math.max(-maxZ, Math.min(maxZ, rawPos[1]));
    return {
      character: ch,
      heightM: parseCharacterHeightMeters(ch),
      color: getCasteRingColor(caste),
      casteLabel: caste,
      initialPos: [clampedX, clampedZ],
    };
  });
}

/**
 * Character placement inside a specific Layer 6 facility interior (1:1m).
 */
export function buildTransitVenueCharacterTokens(
  spec: TransitDistrictSpec,
  venue: TransitVenueDef,
  locations: MapLocation[],
  characters: Character[],
  gmMode: boolean,
  savedCoords: SavedCharCoordsMap
): RealScaleCharacterToken[] {
  const direct = getCharsDirectAtNode(characters, spec.locationId);
  const loc = locations.find((l) => l.id === spec.locationId);
  const pool =
    direct.length > 0
      ? direct
      : loc?.parentId
        ? getCharsInNodeAndSub(locations, characters, loc.parentId).slice(0, 4)
        : [];

  const sceneKey = `venue:${spec.locationId}:${venue.id}`;
  const sceneSaved = savedCoords[sceneKey] || {};
  const maxX = venue.interiorSize.w * 0.5 - 1.4;
  const maxZ = venue.interiorSize.d * 0.5 - 1.4;

  const spots: [number, number][] = [
    [-2.4, 2.2],
    [2.4, 2.2],
    [-3.6, 0.2],
    [3.6, 0.2],
  ];

  return pool.map((ch, i) => {
    const caste = getVisibleCaste(ch, gmMode);
    const saved = sceneSaved[ch.id];
    const fallback = spots[i % spots.length];
    const rawPos: [number, number] = saved ? [saved[0], saved[1]] : fallback;
    const clampedX = Math.max(-maxX, Math.min(maxX, rawPos[0]));
    const clampedZ = Math.max(-maxZ, Math.min(maxZ, rawPos[1]));
    return {
      character: ch,
      heightM: parseCharacterHeightMeters(ch),
      color: getCasteRingColor(caste),
      casteLabel: caste,
      initialPos: [clampedX, clampedZ],
    };
  });
}
