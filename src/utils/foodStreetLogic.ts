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

export type FoodVenueArchetype =
  | 'milk-tea-house'
  | 'hotpot-mansion'
  | 'bbq-izakaya'
  | 'patisserie-cafe'
  | 'noodle-dimsum'
  | 'organic-market-hall'
  | 'zen-teahouse'
  | 'food-hall-plaza';

export type FoodStreetStyle = 'upper-organic-boulevard' | 'undercity-neon-alley';

export interface FoodVenueDef {
  id: string;
  name: string;
  shortName: string;
  icon: string;
  archetype: FoodVenueArchetype;
  categoryLabel: string;
  tagline: string;
  desc: string;
  accent: string;
  secondaryAccent: string;
  openHours: string;
  priceTier: string;
  menuHighlights: string[];
  /** Position on the Tầng 5 Food Street (1 unit = 1 meter, street runs along X) */
  pos: { x: number; z: number };
  /** Footprint & building height on Tầng 5 (meters) */
  size: { w: number; d: number; h: number };
  /** Which direction the storefront entrance faces toward the central promenade */
  facing: 'south' | 'north' | 'west';
  /** Tầng 6 interior room footprint (1:1m) */
  interiorSize: { w: number; d: number };
  /** Interactive 3D hotspots inside Tầng 6 */
  hotspots: RoomHotspotDef[];
}

export interface FoodStreetSpec {
  locationId: string;
  title: string;
  subtitle: string;
  style: FoodStreetStyle;
  streetLength: number;
  streetWidth: number;
  venues: FoodVenueDef[];
}

export const FOOD_VENUE_ARCHETYPE_LABELS: Record<FoodVenueArchetype, string> = {
  'milk-tea-house': 'Quán Trà Sữa Hữu Cơ',
  'hotpot-mansion': 'Lầu Lẩu Nấm & Hải Sản',
  'bbq-izakaya': 'Quán Xiên Nướng Than Hồng',
  'patisserie-cafe': 'Tiệm Bánh Ngọt & Kem Pha Lê',
  'noodle-dimsum': 'Tiệm Mì Kéo Tay & Dimsum',
  'organic-market-hall': 'Nhà Kính Nông Sản & Sinh Tố',
  'zen-teahouse': 'Trà Đạo Sân Vườn & Mochi',
  'food-hall-plaza': 'Trung Tâm Ẩm Thực & Sân Khấu',
};

/**
 * Checks whether a location opens an expansive 2-tier Culinary Street (Layer 5 Street -> Layer 6 Venues)
 * instead of a single indoor room.
 */
export function isFoodStreetLocation(loc: MapLocation | null | undefined): boolean {
  if (!loc) return false;
  const id = loc.id.toLowerCase();
  if (id === 'pho-am-thuc-sinh-hoc' || id === 'pho-neon-lau') return true;
  const text = `${loc.name} ${loc.zoneLabel}`.toLowerCase();
  return text.includes('phố ẩm thực') || (text.includes('phố đèn neon') && text.includes('lẩu'));
}

const UPPER_CITY_ORGANIC_VENUES: FoodVenueDef[] = [
  {
    id: 'tra-sua-may-trang',
    name: 'Trà Sữa Lá Trà Hữu Cơ "Mây Trắng"',
    shortName: 'Trà Sữa Mây Trắng',
    icon: '🧋',
    archetype: 'milk-tea-house',
    categoryLabel: 'Trà Sữa & Đồ Uống Hữu Cơ',
    tagline: 'Lá trà núi cao tươi 100% · Trân châu đường đen thủ công',
    desc: 'Quán trà sữa nổi tiếng nhất giới sinh viên Học viện Prenn. Toàn bộ lá trà được vận chuyển trực tiếp từ vườn sinh quyển, pha cùng sữa tươi hữu cơ và trân châu nấu mật mía ấm nóng, không dùng hương liệu tổng hợp.',
    accent: '#2dd4bf',
    secondaryAccent: '#fbbf24',
    openHours: '08:00 – 23:30',
    priceTier: '45 – 120 Tín dụng',
    menuHighlights: [
      'Trà sữa Ô Long Mây Trắng kem phô mai',
      'Sữa tươi trân châu đường đen lửa khò',
      'Trà hoa nhài ủ lạnh dịu Pheromone',
      'Matcha đá xay vụn bánh quy bơ',
    ],
    pos: { x: -14.5, z: -8.6 },
    size: { w: 7.4, d: 6.2, h: 6.4 },
    facing: 'south',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-boba-bar',
        pos: [0, 1.5, -3.4],
        color: '#2dd4bf',
        shortLabel: '🧋 Quầy Pha Chế',
        title: 'Quầy Pha Chế Trà Tươi & Bình Topping',
        desc: 'Máy chiết xuất trà áp suất cao bằng đồng thau cùng dãy hũ thủy tinh đựng trân châu đường đen, thạch ô long và pudding trứng nướng.',
      },
      {
        id: 'hs-boba-booth',
        pos: [-4.4, 1.3, 1.5],
        color: '#fbbf24',
        shortLabel: '🛋️ Góc Sofa Học Viên',
        title: 'Góc Sofa Nhung Tụ Tập Cuối Tuần',
        desc: 'Dãy ghế nhung xanh bạc hà êm ái nơi sinh viên Prenn hay hẹn nhau trốn ký túc xá ra tán gẫu và chia sẻ đồ ăn vặt.',
      },
      {
        id: 'hs-boba-window',
        pos: [4.6, 1.4, 2.8],
        color: '#f472b6',
        shortLabel: '🪟 Bàn Ngắm Phố',
        title: 'Quầy Bar Cửa Kính Ngắm Phố Đèn Lồng',
        desc: 'Góc ghế cao sát khung kính lớn nhìn thẳng ra đại lộ đèn lồng ấm áp và dòng người qua lại.',
      },
    ],
  },
  {
    id: 'lau-hoa-long',
    name: 'Lầu Lẩu Nấm & Hải Sản "Hỏa Long"',
    shortName: 'Lẩu Hỏa Long',
    icon: '🍲',
    archetype: 'hotpot-mansion',
    categoryLabel: 'Lẩu Tứ Xuyên & Nấm Sinh Học',
    tagline: 'Nồi Uyên Ương 2 ngăn · Nấm rừng hữu cơ & Hải sản Azurea',
    desc: 'Tòa lầu 3 tầng mái cong sơn son thếp vàng luôn nghi ngút hương thơm thảo mộc. Nước lẩu ninh 12 giờ từ xương thật và 18 loại gia vị cổ đại, kèm khay thịt bò tươi cắt lát mỏng và hải sản chở từ hành tinh Azurea.',
    accent: '#f43f5e',
    secondaryAccent: '#f59e0b',
    openHours: '11:00 – 01:00',
    priceTier: '220 – 680 Tín dụng',
    menuHighlights: [
      'Lẩu Uyên Ương cay tê & nấm tuyết thanh ngọt',
      'Thịt bò vân cẩm thạch sinh học thượng hạng',
      'Tôm hùm lam Azurea sống thả nồi',
      'Quầy 24 loại nước chấm tự pha bí truyền',
    ],
    pos: { x: -4.8, z: -9.0 },
    size: { w: 8.6, d: 6.8, h: 8.2 },
    facing: 'south',
    interiorSize: { w: 16, d: 13 },
    hotspots: [
      {
        id: 'hs-hotpot-center',
        pos: [-3.2, 1.35, -1.2],
        color: '#f43f5e',
        shortLabel: '🍲 Nồi Lẩu Uyên Ương',
        title: 'Bàn Lẩu Đồng Nồi Uyên Ương',
        desc: 'Nồi đồng hai ngăn sôi sùng sục giữa một bên sa tế hoa tiêu đỏ rực và một bên nước hầm nấm trắng ngọt thanh.',
      },
      {
        id: 'hs-hotpot-sauce',
        pos: [0, 1.5, -4.4],
        color: '#f59e0b',
        shortLabel: '🥣 Quầy Nước Chấm',
        title: 'Quầy Nước Chấm 24 Gia Vị & Nấm Tươi',
        desc: 'Khay đá lạnh trưng bày nấm tùng nhung, nấm kim châm, tương mè rang, dầu ớt cổ truyền và hành ngò cắt mới mỗi giờ.',
      },
      {
        id: 'hs-hotpot-vip',
        pos: [5.0, 1.4, 2.2],
        color: '#fb7185',
        shortLabel: '🏮 Khoang Bình Phong VIP',
        title: 'Khoang Ăn Riêng Che Bình Phong Gỗ',
        desc: 'Bàn lớn kín đáo ngăn cách bởi bình phong gỗ chạm trổ và màn khử mùi Pheromone dành cho nhóm quý tộc.',
      },
    ],
  },
  {
    id: 'xien-nuong-than-hong',
    name: 'Quán Xiên Nướng Than Hồng & Bia Mạch Nha',
    shortName: 'Xiên Nướng Than Hồng',
    icon: '🍢',
    archetype: 'bbq-izakaya',
    categoryLabel: 'Xiên Nướng Đêm & Izakaya',
    tagline: 'Nướng than hoa sống · Mùi khói thơm lừng cả góc phố',
    desc: 'Quán nướng gỗ ấm áp nằm ở góc phố với bếp than hồng đặt ngay sát quầy bar mở. Thực khách có thể nghe tiếng xèo xèo của xiên thịt cừu rắc thì là, bạch tuộc nướng muối ớt và gọi thêm cốc bia lúa mạch ủ lạnh.',
    accent: '#fb923c',
    secondaryAccent: '#ef4444',
    openHours: '16:30 – 03:00',
    priceTier: '35 – 180 Tín dụng',
    menuHighlights: [
      'Xiên thịt cừu nướng than rắc thì là',
      'Bạch tuộc khổng lồ phết sốt mật ong cay',
      'Bánh mì bơ tỏi nướng giòn kẹp phô mai',
      'Bia lúa mạch không cồn vị táo xanh ủ lạnh',
    ],
    pos: { x: 5.2, z: -8.6 },
    size: { w: 7.6, d: 6.2, h: 5.6 },
    facing: 'south',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-bbq-grill',
        pos: [0, 1.45, -2.2],
        color: '#fb923c',
        shortLabel: '🔥 Bếp Than Robata',
        title: 'Bếp Nướng Than Hồng Trung Tâm',
        desc: 'Vỉ nướng than gỗ bốc khói nghi ngút dưới ống hút đồng đỏ, đầu bếp trở tay liên tục hàng chục xiên thịt và hải sản.',
      },
      {
        id: 'hs-bbq-barrels',
        pos: [-4.8, 1.6, -3.8],
        color: '#f59e0b',
        shortLabel: '🍺 Thùng Bia Mạch Nha',
        title: 'Kệ Thùng Gỗ Ủ Bia Mạch Nha & Rượu Mơ',
        desc: 'Dãy thùng gỗ sồi đánh số lô ủ phục vụ cả bia thủ công lẫn nước táo lên men nhẹ cho học viên dưới 20 tuổi.',
      },
      {
        id: 'hs-bbq-booth',
        pos: [4.4, 1.25, 2.4],
        color: '#ef4444',
        shortLabel: '🍢 Bàn Nướng Nhóm',
        title: 'Bàn Gỗ Bếp Mini Tự Nướng',
        desc: 'Góc bàn gỗ mộc với bếp than nhỏ giữa bàn, lý tưởng cho những đêm mưa ngồi sưởi ấm và ăn xiên nóng.',
      },
    ],
  },
  {
    id: 'tiem-banh-lumiere',
    name: 'Tiệm Bánh Ngọt & Kem Hoa Quả "Lumière"',
    shortName: 'Tiệm Bánh Lumière',
    icon: '🧁',
    archetype: 'patisserie-cafe',
    categoryLabel: 'Bánh Ngọt Pháp Cổ & Kem Gelato',
    tagline: 'Mái vòm kính pha lê · Bánh tart dâu sinh quyển & Macaron',
    desc: 'Công trình đá trắng viền đồng vàng mang phong cách cổ điển thanh lịch, nổi tiếng với tủ kính trưng bày bánh tart dâu tươi, bánh sừng bò bơ Pháp và kem gelato làm từ trái cây thật 100%.',
    accent: '#f472b6',
    secondaryAccent: '#f5c542',
    openHours: '07:30 – 22:00',
    priceTier: '60 – 240 Tín dụng',
    menuHighlights: [
      'Tart dâu tây sinh quyển kem vani Bourbon',
      'Hộp Macaron 7 hương hoa Đế Đô',
      'Bánh ngàn lớp Mille-Feuille sốt caramel muối',
      'Kem Gelato hạt dẻ cười & quả mọng',
    ],
    pos: { x: -14.5, z: 8.6 },
    size: { w: 7.8, d: 6.4, h: 7.2 },
    facing: 'north',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-pat-showcase',
        pos: [0, 1.4, -3.2],
        color: '#f472b6',
        shortLabel: '🎂 Tủ Kính Bánh Ngọt',
        title: 'Tủ Kính Cong Trưng Bày Bánh & Macaron',
        desc: 'Ánh đèn vàng ấm rọi lên hàng chục khay bánh tart dâu, bánh kem nhiều tầng và tháp macaron pastel rực rỡ.',
      },
      {
        id: 'hs-pat-espresso',
        pos: [-4.8, 1.5, -3.3],
        color: '#f5c542',
        shortLabel: '☕ Quầy Cà Phê Đồng',
        title: 'Máy Pha Cà Phê & Sô-cô-la Nóng Cổ Điển',
        desc: 'Cỗ máy pha chế đồng thau đánh bóng gương chuyên pha cappuccino sữa tươi và sô-cô-la nóng nguyên chất.',
      },
      {
        id: 'hs-pat-table',
        pos: [3.8, 1.3, 1.8],
        color: '#c084fc',
        shortLabel: '🍰 Bàn Trà Chiều',
        title: 'Bàn Đá Cẩm Thạch Trà Chiều',
        desc: 'Kệ bánh 3 tầng đặt trên mặt đá cẩm thạch viền vàng dưới ánh đèn chùm hoa pha lê.',
      },
    ],
  },
  {
    id: 'mi-keo-tay-phuc-gia',
    name: 'Mì Kéo Tay & Dimsum Lồng Hấp "Phúc Gia"',
    shortName: 'Mì & Dimsum Phúc Gia',
    icon: '🥟',
    archetype: 'noodle-dimsum',
    categoryLabel: 'Mì Kéo Tay & Điểm Tâm Nóng',
    tagline: 'Bếp kính kéo sợi trực tiếp · Tháp xửng tre há cảo nghi ngút',
    desc: 'Quán mì hai tầng tường đất nung ấm áp kết hợp lam tre tinh tế. Ngay tầng trệt là gian bếp kính nơi nghệ nhân kéo từng sợi mì tươi dẻo dai và mở nắp những chồng xửng tre há cảo tôm, tiểu long bao đầy nước súp.',
    accent: '#f59e0b',
    secondaryAccent: '#38bdf8',
    openHours: '06:30 – 23:00',
    priceTier: '55 – 190 Tín dụng',
    menuHighlights: [
      'Mì bò hầm 8 giờ sợi kéo tay tươi',
      'Tiểu long bao nhân thịt cua súp nóng',
      'Há cảo tôm pha lê hấp xửng tre',
      'Bánh bao kim sa trứng muối tan chảy',
    ],
    pos: { x: -4.8, z: 8.6 },
    size: { w: 7.4, d: 6.2, h: 6.8 },
    facing: 'north',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-noodle-kitchen',
        pos: [0, 1.55, -3.6],
        color: '#f59e0b',
        shortLabel: '🥟 Bếp Hấp Xửng Tre',
        title: 'Gian Bếp Mở Kéo Mì & Tháp Xửng Dimsum',
        desc: 'Chảo nước dùng sôi liên tục cùng hàng chục chồng xửng tre bốc khói trắng thơm phức mùi gừng và tôm tươi.',
      },
      {
        id: 'hs-noodle-table',
        pos: [-3.6, 1.3, 1.6],
        color: '#fb923c',
        shortLabel: '🍜 Bàn Xoay Gia Đình',
        title: 'Bàn Tròn Mâm Xoay Gỗ Lim',
        desc: 'Bàn tròn lớn có mâm xoay kính ở giữa chất đầy xửng há cảo, bánh cuốn và bát mì bò nóng hổi.',
      },
      {
        id: 'hs-noodle-tea',
        pos: [4.6, 1.4, 1.4],
        color: '#38bdf8',
        shortLabel: '🫖 Quầy Trà Phổ Nhĩ',
        title: 'Quầy Tráng Ấm Trà Phổ Nhĩ Cổ Thụ',
        desc: 'Trà Phổ Nhĩ ấm giúp giải ngấy sau bữa dimsum thịnh soạn.',
      },
    ],
  },
  {
    id: 'nha-kinh-nong-san',
    name: 'Nhà Kính Nông Sản & Sinh Tố Tươi Sống',
    shortName: 'Nhà Kính Nông Sản',
    icon: '🍓',
    archetype: 'organic-market-hall',
    categoryLabel: 'Chợ Nông Sản Sinh Quyển & Nước Ép',
    tagline: 'Mái vòm kính xanh · Trái cây hái tại cành & Sinh tố lạnh',
    desc: 'Khu chợ vòm kính ngập tràn sắc xanh thực vật. Những kệ gỗ bậc thang đầy ắp dâu tây, cam mật, dưa lưới và rau thủy canh trồng tại chỗ, kết hợp quầy ép sinh tố tươi ngay trước mắt khách.',
    accent: '#10b981',
    secondaryAccent: '#84cc16',
    openHours: '07:00 – 21:30',
    priceTier: '40 – 160 Tín dụng',
    menuHighlights: [
      'Sinh tố dâu tây – xoài chín nguyên chất',
      'Giỏ trái cây hữu cơ 4 mùa hái tại vườn',
      'Salad rau mầm thủy canh sốt mè rang',
      'Nước ép cần tây – táo xanh thanh lọc',
    ],
    pos: { x: 5.2, z: 8.6 },
    size: { w: 8.0, d: 6.4, h: 6.0 },
    facing: 'north',
    interiorSize: { w: 15, d: 11 },
    hotspots: [
      {
        id: 'hs-mkt-crates',
        pos: [-3.2, 1.35, 0.2],
        color: '#10b981',
        shortLabel: '🍓 Đảo Trái Cây Tươi',
        title: 'Kệ Gỗ Trưng Bày Trái Cây Hữu Cơ',
        desc: 'Hàng chục sọt gỗ đầy ắp dâu đỏ, cam vàng, táo xanh và nho chùm còn đọng sương mát lạnh.',
      },
      {
        id: 'hs-mkt-juice',
        pos: [4.2, 1.45, -2.8],
        color: '#84cc16',
        shortLabel: '🥤 Quầy Ép Sinh Tố',
        title: 'Quầy Nước Ép Lạnh & Detox Tự Chọn',
        desc: 'Khách tự chọn trái cây ngay tại kệ để máy ép chậm chiết xuất thành ly nước ép nguyên chất trong 30 giây.',
      },
      {
        id: 'hs-mkt-hydro',
        pos: [-4.6, 1.8, -4.4],
        color: '#34d399',
        shortLabel: '🌿 Tường Thảo Mộc',
        title: 'Tường Rau Thủy Canh & Bạc Hà Tươi',
        desc: 'Hệ thống đèn quang phổ nuôi trồng húng quế, bạc hà và hương thảo sống ngay trong sảnh chợ.',
      },
    ],
  },
  {
    id: 'tra-dao-san-vuon',
    name: 'Trà Đạo Sân Vườn & Bánh Mochi "Tĩnh Tâm"',
    shortName: 'Trà Đạo Tĩnh Tâm',
    icon: '🍵',
    archetype: 'zen-teahouse',
    categoryLabel: 'Trà Đạo Yên Tĩnh & Wagashi',
    tagline: 'Hồ cá Koi ánh sáng · Đệm Tatami & Bánh Mochi thủ công',
    desc: 'Ốc đảo bình yên tách biệt khỏi sự náo nhiệt của phố ẩm thực. Lối vào băng qua cây cầu gỗ nhỏ bắc ngang hồ cá ánh sáng, bên trong là chiếu tatami thơm mùi cói, ấm gang đun trà matcha và khay bánh mochi mềm mịn.',
    accent: '#34d399',
    secondaryAccent: '#e2c48c',
    openHours: '09:00 – 22:30',
    priceTier: '90 – 260 Tín dụng',
    menuHighlights: [
      'Matcha nghi lễ đánh tay chổi tre',
      'Bánh Mochi nhân kem dâu & đậu đỏ Hokkaido',
      'Trà gạo lứt rang Genmaicha ấm bụng',
      'Set Wagashi tạo hình bốn mùa tinh xảo',
    ],
    pos: { x: 14.8, z: -8.2 },
    size: { w: 7.4, d: 6.4, h: 5.4 },
    facing: 'south',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-zen-hearth',
        pos: [0, 1.25, -1.8],
        color: '#34d399',
        shortLabel: '🍵 Bếp Ấm Trà Gang',
        title: 'Bàn Trà Đạo & Ấm Gang Đun Nước',
        desc: 'Ấm gang tetsubin đun trên bếp than không khói, cạnh bộ chén gốm thủ công và khay bánh mochi mới nặn.',
      },
      {
        id: 'hs-zen-stream',
        pos: [4.4, 1.1, 1.4],
        color: '#38bdf8',
        shortLabel: '🪷 Suối Đá & Đèn Lồng',
        title: 'Tiểu Cảnh Suối Sỏi & Đèn Lồng Cá Koi',
        desc: 'Dòng suối trong vắt chảy dọc hành lang gỗ mang lại tiếng nước róc rách giúp ổn định tinh thần lực.',
      },
      {
        id: 'hs-zen-alcove',
        pos: [-4.4, 1.6, -4.2],
        color: '#e2c48c',
        shortLabel: '🎋 Hốc Nghệ Thuật Hoa',
        title: 'Hốc Tokonoma Cắm Hoa & Thư Pháp',
        desc: 'Góc trưng bày bình gốm cắm cành mai trắng và bức thư pháp cổ tĩnh tại.',
      },
    ],
  },
  {
    id: 'thap-am-thuc-acoustic',
    name: 'Sảnh Ẩm Thực Hologram & Sân Khấu Acoustic',
    shortName: 'Sảnh Ẩm Thực & Acoustic',
    icon: '🎸',
    archetype: 'food-hall-plaza',
    categoryLabel: 'Khu Ẩm Thực Đa Quốc Gia & Nhạc Sống',
    tagline: 'Biểu tượng cuối đại lộ · 3 quầy món nhanh & Sân khấu nhạc gỗ',
    desc: 'Tòa nhà kính đồng 3 tầng tọa lạc cuối con phố với không gian mở rộng lớn. Bên trong quy tụ 3 gian hàng món ăn đường phố từ nhiều tinh hệ, bàn dài giao lưu và sân khấu acoustic nơi sinh viên tự do lên hát vào cuối tuần.',
    accent: '#38bdf8',
    secondaryAccent: '#a855f7',
    openHours: '10:00 – 00:30',
    priceTier: '50 – 220 Tín dụng',
    menuHighlights: [
      'Combo 3 món ăn vặt liên tinh hệ',
      'Khoai tây nghiền phô mai đút lò nóng',
      'Mocktail Ánh Sao đổi màu theo nhạc',
      'Đêm nhạc Acoustic mở tự do lúc 20:00',
    ],
    pos: { x: 15.2, z: 8.4 },
    size: { w: 8.6, d: 6.8, h: 8.6 },
    facing: 'north',
    interiorSize: { w: 18, d: 13 },
    hotspots: [
      {
        id: 'hs-hall-stage',
        pos: [-5.4, 1.6, -3.4],
        color: '#a855f7',
        shortLabel: '🎸 Sân Khấu Acoustic',
        title: 'Sân Khấu Gỗ Acoustic & Đèn Chiếu Ấm',
        desc: 'Bục gỗ nhỏ đặt đàn guitar, micro cổ điển và ánh đèn vàng dịu dành cho các tiết mục hát mộc mỗi tối.',
      },
      {
        id: 'hs-hall-kiosks',
        pos: [3.2, 1.6, -4.6],
        color: '#38bdf8',
        shortLabel: '🍔 Dãy Kiosk Món Nhanh',
        title: '3 Kiosk Ẩm Thực Liên Tinh Hệ',
        desc: 'Kiosk burger thịt thật, kiosk takoyaki bạch tuộc và quầy mocktail ánh sáng rực rỡ sắc màu.',
      },
      {
        id: 'hs-hall-holo',
        pos: [0.4, 2.0, 0.8],
        color: '#fbbf24',
        shortLabel: '✨ Đèn Chùm Hologram',
        title: 'Quảng Trường Bàn Dài & Biểu Tượng Hologram',
        desc: 'Khu bàn gỗ dài nằm ngay dưới quả cầu ẩm thực hologram xoay nhẹ, nơi bạn bè tụ tập nghe nhạc và dùng bữa.',
      },
    ],
  },
];

const UNDERCITY_NEON_VENUES: FoodVenueDef[] = [
  {
    id: 'neon-lau-lo-than',
    name: 'Quán Lẩu Cay Tổng Hợp "Lò Than 09"',
    shortName: 'Lẩu Lò Than 09',
    icon: '🍲',
    archetype: 'hotpot-mansion',
    categoryLabel: 'Lẩu Tổng Hợp Tầng Dưới',
    tagline: 'Nồi gang sôi rực · Mở xuyên đêm cho dân lao động & đấu sĩ',
    desc: 'Quán lẩu trứ danh nhất Khu Tầng Dưới với bếp than rực hồng bất kể mùa đông giá rét. Nồi lẩu tổng hợp đầy ắp thịt hầm, đậu phụ, mì sợi và nước dùng cay nồng giúp xua tan cái lạnh ống thông gió.',
    accent: '#fb923c',
    secondaryAccent: '#f43f5e',
    openHours: '17:00 – 06:00',
    priceTier: '25 – 95 Tín dụng',
    menuHighlights: [
      'Nồi lẩu tổng hợp Tầng Dưới siêu cay',
      'Đậu phụ chiên giòn thấm nước cốt xương',
      'Mì ống hầm cay nóng hổi',
      'Trà gừng đường nâu giải lạnh',
    ],
    pos: { x: -11.5, z: -8.4 },
    size: { w: 8.2, d: 6.4, h: 7.4 },
    facing: 'south',
    interiorSize: { w: 16, d: 13 },
    hotspots: [
      {
        id: 'hs-ulau-pot',
        pos: [-3.2, 1.35, -1.2],
        color: '#fb923c',
        shortLabel: '🍲 Bàn Lẩu Gang Nóng',
        title: 'Nồi Lẩu Gang Tổng Hợp Nghi Ngút Khói',
        desc: 'Nồi lẩu luôn sôi sùng sục giữa bàn, nơi những người xa lạ cũng có thể ngồi chung sưởi ấm.',
      },
      {
        id: 'hs-ulau-bar',
        pos: [0, 1.5, -4.4],
        color: '#f43f5e',
        shortLabel: '🌶️ Quầy Gia Vị Cay',
        title: 'Quầy Sa Tế Tầng Dưới & Rau Củ',
        desc: 'Các hũ tương ớt cay xé lưỡi và rau củ tươi nhập lậu từ tuyến tàu vận tải.',
      },
      {
        id: 'hs-ulau-corner',
        pos: [5.0, 1.4, 2.2],
        color: '#00f0ff',
        shortLabel: '🕵️ Góc Kín Giao Dịch',
        title: 'Góc Bàn Khuất Camera Ngắm Hẻm',
        desc: 'Góc bàn che rèm vải nặng nơi dân tình báo ngầm hay ngồi ăn lẩu vừa trao đổi tin tức.',
      },
    ],
  },
  {
    id: 'neon-xien-dem-hem',
    name: 'Hẻm Xiên Nướng & Đậu Hũ Chiên "Tia Lửa"',
    shortName: 'Xiên Nướng Tia Lửa',
    icon: '🔥',
    archetype: 'bbq-izakaya',
    categoryLabel: 'Xiên Nướng Hẻm Neon',
    tagline: 'Xiên nướng giòn rụm · Quạt hút khói ồn ào đầy sức sống',
    desc: 'Quán nướng mái tôn đặt dọc hẻm đèn neon tím cam. Chủ quán là cựu thợ cơ khí chuyển nghề, dùng lò nướng tự chế giữ nhiệt cực chuẩn khiến xiên thịt chín vàng đều chỉ trong vài phút.',
    accent: '#e879f9',
    secondaryAccent: '#fb923c',
    openHours: '18:00 – 05:00',
    priceTier: '15 – 75 Tín dụng',
    menuHighlights: [
      'Xiên sụn nướng sốt tiêu đen bốc khói',
      'Đậu hũ chiên giòn chấm tương tỏi ớt',
      'Cánh gà nướng mật ong cay kiểu Tầng Dưới',
      'Soda chanh muối đá bào lạnh buốt',
    ],
    pos: { x: 0, z: -8.6 },
    size: { w: 7.6, d: 6.2, h: 5.8 },
    facing: 'south',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-ubbq-grill',
        pos: [0, 1.45, -2.2],
        color: '#fb923c',
        shortLabel: '🔥 Lò Nướng Tự Chế',
        title: 'Lò Nướng Than Hợp Kim Tự Chế',
        desc: 'Chiếc lò nướng cải tiến từ vỏ động cơ cũ tạo nhiệt đều hoàn hảo cho hàng trăm xiên thịt mỗi đêm.',
      },
      {
        id: 'hs-ubbq-drink',
        pos: [-4.8, 1.6, -3.8],
        color: '#e879f9',
        shortLabel: '🍺 Kệ Bia & Soda Lạnh',
        title: 'Tủ Lạnh Công Nghiệp Bia & Soda',
        desc: 'Chất đầy lon bia lên men địa phương và chai soda phát sáng giá bình dân.',
      },
      {
        id: 'hs-ubbq-booth',
        pos: [4.4, 1.25, 2.4],
        color: '#00f0ff',
        shortLabel: '🍢 Bàn Đấu Sĩ Nghỉ Chân',
        title: 'Bàn Thép Quán Nướng',
        desc: 'Nơi các đấu sĩ sau trận đấu ngầm tháo mặt nạ ngồi nạp lại năng lượng.',
      },
    ],
  },
  {
    id: 'neon-mi-hoi-nuoc',
    name: 'Tiệm Mì Đêm 24/7 "Hơi Nước"',
    shortName: 'Mì Đêm Hơi Nước',
    icon: '🍜',
    archetype: 'noodle-dimsum',
    categoryLabel: 'Mì Nước 24/7 & Bánh Bao Nóng',
    tagline: 'Đèn vàng không bao giờ tắt · Bát mì nóng lúc 3 giờ sáng',
    desc: 'Tiệm mì nhỏ nhưng lúc nào cũng sáng đèn giữa màn sương ẩm Tầng Dưới. Nước dùng hầm xương đậm đà, ăn kèm bánh bao hấp nóng hổi và trứng lòng đào.',
    accent: '#00f0ff',
    secondaryAccent: '#fbbf24',
    openHours: '24/7 Không Nghỉ',
    priceTier: '20 – 65 Tín dụng',
    menuHighlights: [
      'Mì xương hầm trứng lòng đào đặc biệt',
      'Bánh bao nhân thịt nấm nóng bỏng tay',
      'Hoành thánh chiên chấm sốt chua ngọt',
      'Trà lúa mạch nóng miễn phí tự rót',
    ],
    pos: { x: 11.5, z: -8.4 },
    size: { w: 7.4, d: 6.2, h: 6.4 },
    facing: 'south',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-unoodle-pot',
        pos: [0, 1.55, -3.6],
        color: '#00f0ff',
        shortLabel: '🍜 Nồi Nước Dùng 24h',
        title: 'Chảo Nước Dùng Ninh Liên Tục 24 Giờ',
        desc: 'Khói nước dùng bốc lên ấm áp quyện ánh đèn neon xanh cyan ngoài cửa kính.',
      },
      {
        id: 'hs-unoodle-seat',
        pos: [-3.6, 1.3, 1.6],
        color: '#fbbf24',
        shortLabel: '🪑 Bàn Mì Khuya',
        title: 'Dãy Bàn Ăn Khuya Bình Dân',
        desc: 'Bàn gỗ sơn sẫm có sẵn hũ tỏi ngâm, giấm đen và ớt chưng tự làm.',
      },
      {
        id: 'hs-unoodle-tea',
        pos: [4.6, 1.4, 1.4],
        color: '#38bdf8',
        shortLabel: '🫖 Bình Trà Nóng',
        title: 'Quầy Trà Lúa Mạch Nóng Miễn Phí',
        desc: 'Bình giữ nhiệt lớn để bất kỳ ai bước vào từ màn mưa lạnh đều có thể rót ngay một cốc ấm.',
      },
    ],
  },
  {
    id: 'neon-tra-giai-nhiet',
    name: 'Quầy Trà Thảo Mộc & Trà Sữa "Tín Hiệu"',
    shortName: 'Trà Sữa Tín Hiệu',
    icon: '🧋',
    archetype: 'milk-tea-house',
    categoryLabel: 'Trà Sữa & Nước Thảo Mộc',
    tagline: 'Pha chế nhanh bằng ống dẫn sáng · Dịu cổ họng sau khói bụi',
    desc: 'Quán đồ uống phong cách neon-pastel hiếm hoi ở Tầng Dưới, chuyên các loại trà thảo mộc giải nhiệt, trà sữa trân châu giá mềm và nước khoáng bù điện giải.',
    accent: '#22d3ee',
    secondaryAccent: '#f472b6',
    openHours: '10:00 – 02:00',
    priceTier: '18 – 55 Tín dụng',
    menuHighlights: [
      'Trà thảo mộc bạc hà giải nhiệt Tầng Dưới',
      'Trà sữa nướng caramel trân châu trắng',
      'Nước chanh mật ong gừng ấm',
      'Thạch dừa mát lạnh pha siro quả mọng',
    ],
    pos: { x: -11.5, z: 8.4 },
    size: { w: 7.4, d: 6.2, h: 6.2 },
    facing: 'north',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-uboba-bar',
        pos: [0, 1.5, -3.4],
        color: '#22d3ee',
        shortLabel: '🧋 Quầy Ống Dẫn Neon',
        title: 'Quầy Pha Trà Sữa Ánh Sáng Neon',
        desc: 'Hệ thống vòi chiết xuất sáng rực pha trà sữa và trà thảo mộc cực nhanh.',
      },
      {
        id: 'hs-uboba-seat',
        pos: [-4.4, 1.3, 1.5],
        color: '#f472b6',
        shortLabel: '🛋️ Ghế Băng Nhựa',
        title: 'Góc Ngồi Nghỉ Chân Tránh Mưa',
        desc: 'Góc ghế có cổng sạc Quang Não miễn phí cho cư dân khu phố.',
      },
      {
        id: 'hs-uboba-win',
        pos: [4.6, 1.4, 2.8],
        color: '#fbbf24',
        shortLabel: '🪟 Cửa Sổ Ngắm Hẻm',
        title: 'Bàn Cửa Kính Nhìn Ra Hẻm Neon',
        desc: 'Mặt kính phản chiếu rực rỡ những bảng hiệu hologram ngoài đường phố ẩm ướt.',
      },
    ],
  },
  {
    id: 'neon-banh-nuong-dem',
    name: 'Lò Bánh Mì Nướng & Cà Phê Rang "Hổ Phách"',
    shortName: 'Lò Bánh Hổ Phách',
    icon: '🥐',
    archetype: 'patisserie-cafe',
    categoryLabel: 'Lò Bánh Nóng & Cà Phê Đêm',
    tagline: 'Mùi bơ nướng quyện cà phê rang đậm giữa lòng Tầng Dưới',
    desc: 'Một tiệm bánh ấm cúng ẩn mình dưới dãy ống dẫn hơi nước, lúc nào cũng thoang thoảng mùi bánh mì nướng giòn, bánh tart trứng nóng và cà phê rang đậm đặc.',
    accent: '#fbbf24',
    secondaryAccent: '#f97316',
    openHours: '06:00 – 01:00',
    priceTier: '22 – 85 Tín dụng',
    menuHighlights: [
      'Bánh tart trứng vỏ ngàn lớp mới ra lò',
      'Bánh mì kẹp thịt hầm sốt tiêu nóng',
      'Cà phê rang đậm phin đồng Tầng Dưới',
      'Sô-cô-la nóng quế hồi chống rét',
    ],
    pos: { x: 0, z: 8.6 },
    size: { w: 7.8, d: 6.4, h: 6.8 },
    facing: 'north',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-upat-case',
        pos: [0, 1.4, -3.2],
        color: '#fbbf24',
        shortLabel: '🥐 Tủ Bánh Nóng',
        title: 'Tủ Kính Giữ Ấm Bánh Tart & Bánh Mì',
        desc: 'Đèn nhiệt màu hổ phách giữ từng mẻ bánh tart trứng và bánh sừng bò giòn rụm cả đêm.',
      },
      {
        id: 'hs-upat-coffee',
        pos: [-4.8, 1.5, -3.3],
        color: '#f97316',
        shortLabel: '☕ Máy Rang Cà Phê',
        title: 'Quầy Rang & Pha Cà Phê Đậm Đặc',
        desc: 'Cà phê hạt rang đậm cho những ca trực đêm dài đằng đẵng của dân cơ khí.',
      },
      {
        id: 'hs-upat-seat',
        pos: [3.8, 1.3, 1.8],
        color: '#c084fc',
        shortLabel: '🕯️ Bàn Góc Ấm Cúng',
        title: 'Góc Bàn Đèn Hổ Phách',
        desc: 'Không gian nhỏ yên ả có nhạc đĩa than cổ phát khe khẽ.',
      },
    ],
  },
  {
    id: 'neon-cho-dem-am-thuc',
    name: 'Chợ Đêm Ẩm Thực Tầng Sâu & Sân Khấu Rock',
    shortName: 'Chợ Đêm Tầng Sâu',
    icon: '⚡',
    archetype: 'food-hall-plaza',
    categoryLabel: 'Tổ Hợp Ẩm Thực & Nhạc Sống Tầng Dưới',
    tagline: '3 quầy ăn nhanh xuyên đêm · Sân khấu ban nhạc ngầm',
    desc: 'Nhà xưởng cũ cải tạo thành tổ hợp ẩm thực náo nhiệt nhất Tầng Dưới, nơi các ban nhạc trẻ biểu diễn mỗi tối bên cạnh ba quầy đồ ăn đường phố bốc khói.',
    accent: '#c084fc',
    secondaryAccent: '#00f0ff',
    openHours: '18:00 – 04:00',
    priceTier: '30 – 140 Tín dụng',
    menuHighlights: [
      'Khay đồ chiên hỗn hợp chia nhóm',
      'Burger thịt nướng than hai tầng',
      'Nước tăng lực thảo mộc phát sáng',
      'Sân khấu nhạc sống hàng đêm từ 21:00',
    ],
    pos: { x: 11.5, z: 8.4 },
    size: { w: 8.4, d: 6.6, h: 8.0 },
    facing: 'north',
    interiorSize: { w: 18, d: 13 },
    hotspots: [
      {
        id: 'hs-uhall-stage',
        pos: [-5.4, 1.6, -3.4],
        color: '#c084fc',
        shortLabel: '🎸 Sân Khấu Nhạc Ngầm',
        title: 'Sân Khấu Biểu Diễn Đêm Tầng Dưới',
        desc: 'Đèn chiếu tím-cyan rọi xuống sàn gỗ nơi các nghệ sĩ đường phố khuấy động cả khu chợ.',
      },
      {
        id: 'hs-uhall-kiosk',
        pos: [3.2, 1.6, -4.6],
        color: '#00f0ff',
        shortLabel: '🍔 3 Quầy Món Nóng',
        title: 'Dãy Quầy Container Ẩm Thực',
        desc: 'Ba gian bếp container sơn neon bán đồ chiên, burger nướng và nước giải khát xuyên đêm.',
      },
      {
        id: 'hs-uhall-center',
        pos: [0.4, 2.0, 0.8],
        color: '#fb923c',
        shortLabel: '✨ Quảng Trường Bàn Dài',
        title: 'Khu Bàn Ăn Chung Dưới Lồng Đèn Neon',
        desc: 'Không khí náo nhiệt đầy ắp tiếng cụng ly và tiếng cười của cư dân Tầng Dưới.',
      },
    ],
  },
];

export function getFoodStreetSpec(loc: MapLocation): FoodStreetSpec {
  const isUndercity =
    loc.id === 'pho-neon-lau' ||
    loc.parentId === 'khu-tang-duoi' ||
    loc.danger === 'lawless' ||
    loc.name.toLowerCase().includes('neon');

  if (isUndercity) {
    return {
      locationId: loc.id,
      title: loc.name,
      subtitle: loc.subtitle || 'Khu Phố Đèn Neon & Quán Lẩu Tầng Dưới',
      style: 'undercity-neon-alley',
      streetLength: 38,
      streetWidth: 28,
      venues: UNDERCITY_NEON_VENUES,
    };
  }

  return {
    locationId: loc.id,
    title: loc.name,
    subtitle: loc.subtitle || 'Đại Lộ Ẩm Thực Sinh Học & Trà Sữa Hữu Cơ',
    style: 'upper-organic-boulevard',
    streetLength: 46,
    streetWidth: 30,
    venues: UPPER_CITY_ORGANIC_VENUES,
  };
}

export function getFoodVenueById(spec: FoodStreetSpec, venueId: string): FoodVenueDef | null {
  return spec.venues.find((v) => v.id === venueId) || null;
}

/**
 * Builds real-scale character tokens for the Layer 5 Food Street promenade.
 * Shows characters directly stationed at the food street (or inside its parent boulevard if empty).
 */
export function buildFoodStreetCharacterTokens(
  spec: FoodStreetSpec,
  locations: MapLocation[],
  characters: Character[],
  gmMode: boolean,
  savedCoords: SavedCharCoordsMap
): RealScaleCharacterToken[] {
  const sceneKey = `street:${spec.locationId}`;
  const sceneSaved = savedCoords[sceneKey] || {};

  const direct = getCharsDirectAtNode(characters, spec.locationId);
  const chars =
    direct.length > 0 ? direct : getCharsInNodeAndSub(locations, characters, spec.locationId);

  const halfW = spec.streetLength * 0.5 - 2.2;
  const halfD = spec.streetWidth * 0.5 - 2.2;

  return chars.map((ch, idx) => {
    const casteLabel = getVisibleCaste(ch, gmMode);
    const color = getCasteRingColor(casteLabel);
    const heightM = parseCharacterHeightMeters(ch);

    const saved = sceneSaved[ch.id];
    if (saved && Number.isFinite(saved[0]) && Number.isFinite(saved[1])) {
      return {
        character: ch,
        heightM,
        color,
        casteLabel,
        initialPos: [
          Math.max(-halfW, Math.min(halfW, saved[0])),
          Math.max(-halfD, Math.min(halfD, saved[1])),
        ],
      };
    }

    // Place strolling naturally along the central pedestrian promenade (z ∈ [-2.5, 2.5])
    const spreadX = (idx - (chars.length - 1) / 2) * 3.4;
    const zSpot = idx % 2 === 0 ? 1.6 : -1.6;
    return {
      character: ch,
      heightM,
      color,
      casteLabel,
      initialPos: [
        Math.max(-halfW, Math.min(halfW, Math.round(spreadX * 100) / 100)),
        zSpot,
      ],
    };
  });
}

/**
 * Builds real-scale 1:1m character tokens inside a specific Layer 6 Food Venue.
 */
export function buildFoodVenueCharacterTokens(
  spec: FoodStreetSpec,
  venue: FoodVenueDef,
  locations: MapLocation[],
  characters: Character[],
  gmMode: boolean,
  savedCoords: SavedCharCoordsMap
): RealScaleCharacterToken[] {
  const sceneKey = `venue:${spec.locationId}:${venue.id}`;
  const sceneSaved = savedCoords[sceneKey] || {};

  const direct = getCharsDirectAtNode(characters, spec.locationId);
  const chars =
    direct.length > 0 ? direct : getCharsInNodeAndSub(locations, characters, spec.locationId);

  const halfW = venue.interiorSize.w * 0.5 - 1.2;
  const halfD = venue.interiorSize.d * 0.5 - 1.2;
  const spots: [number, number][] = [
    [0.2, 1.8],
    [-2.4, 2.6],
    [2.6, 2.2],
    [-1.4, -0.4],
    [1.8, -0.8],
  ];

  return chars.map((ch, idx) => {
    const casteLabel = getVisibleCaste(ch, gmMode);
    const color = getCasteRingColor(casteLabel);
    const heightM = parseCharacterHeightMeters(ch);

    const saved = sceneSaved[ch.id];
    if (saved && Number.isFinite(saved[0]) && Number.isFinite(saved[1])) {
      return {
        character: ch,
        heightM,
        color,
        casteLabel,
        initialPos: [
          Math.max(-halfW, Math.min(halfW, saved[0])),
          Math.max(-halfD, Math.min(halfD, saved[1])),
        ],
      };
    }

    const slot = spots[idx % spots.length];
    return {
      character: ch,
      heightM,
      color,
      casteLabel,
      initialPos: [
        Math.max(-halfW, Math.min(halfW, slot[0])),
        Math.max(-halfD, Math.min(halfD, slot[1])),
      ],
    };
  });
}
