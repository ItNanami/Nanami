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

export type TechVenueArchetype =
  | 'optical-flagship'
  | 'mecha-museum'
  | 'hobby-workshop'
  | 'vr-arena-dome'
  | 'chip-foundry'
  | 'parts-depot'
  | 'tech-book-lounge'
  | 'collectors-vault'
  | 'luxury-atelier'
  | 'skybar-lounge';

export type TechDistrictStyle =
  | 'imperial-tech-plaza'
  | 'black-market-tech-alley'
  | 'boutique-gallery-avenue'
  | 'starlight-sky-terrace';

export interface TechVenueDef {
  id: string;
  name: string;
  shortName: string;
  icon: string;
  archetype: TechVenueArchetype;
  categoryLabel: string;
  tagline: string;
  desc: string;
  accent: string;
  secondaryAccent: string;
  openHours: string;
  priceTier: string;
  highlightsTitle: string;
  menuHighlights: string[];
  /** Position on Tầng 5 District Plaza (1 unit = 1m, avenue runs along X) */
  pos: { x: number; z: number };
  /** Footprint & building height on Tầng 5 (meters) */
  size: { w: number; d: number; h: number };
  /** Storefront orientation facing the central promenade */
  facing: 'south' | 'north' | 'west';
  /** Tầng 6 interior room footprint (1:1m) */
  interiorSize: { w: number; d: number };
  /** Interactive 3D hotspots inside Tầng 6 */
  hotspots: RoomHotspotDef[];
}

export interface TechDistrictSpec {
  locationId: string;
  title: string;
  subtitle: string;
  style: TechDistrictStyle;
  streetLength: number;
  streetWidth: number;
  districtNoun: string;
  gateTitle: string;
  gateSubtitle: string;
  venues: TechVenueDef[];
}

export const TECH_VENUE_ARCHETYPE_LABELS: Record<TechVenueArchetype, string> = {
  'optical-flagship': 'Showroom Quang Não Cao Cấp',
  'mecha-museum': 'Sảnh Trưng Bày Mô Hình Cơ Giáp',
  'hobby-workshop': 'Xưởng Lắp Ráp & Sơn Mô Hình',
  'vr-arena-dome': 'Đấu Trường Mô Phỏng VR Cơ Giáp',
  'chip-foundry': 'Phòng Độ Chip & Mạch Nơ-ron',
  'parts-depot': 'Kho Linh Kiện & Hợp Kim Hiếm',
  'tech-book-lounge': 'Thư Quán Bản Vẽ & Cà Phê',
  'collectors-vault': 'Sàn Đấu Giá Bản Giới Hạn',
  'luxury-atelier': 'Boutique & Phòng Chế Tác Cao Cấp',
  'skybar-lounge': 'Skybar Kính & Phòng Trà Đêm',
};

/**
 * Checks whether a location opens a 2-tier Tech/Mecha/Boutique/Skybar Multi-Building District
 * (Layer 5 District Overview -> Layer 6 Bespoke Building Interior).
 */
export function isTechDistrictLocation(loc: MapLocation | null | undefined): boolean {
  if (!loc) return false;
  const id = loc.id.toLowerCase();
  if (
    id === 'cho-cong-nghe-quang-nao' ||
    id === 'cho-den-tang-duoi' ||
    id === 'cho-du-lieu-ngam' ||
    id === 'tiem-huong-pheromone'
  ) {
    return true;
  }
  const text = `${loc.name} ${loc.zoneLabel}`.toLowerCase();
  return (
    (text.includes('quang não') && text.includes('cơ giáp')) ||
    text.includes('chợ đen') ||
    text.includes('boutique hương liệu')
  );
}

// =============================================================================
// 1. TRUNG TÂM QUANG NÃO & MÔ HÌNH CƠ GIÁP (8 TÒA NHÀ ĐA DẠNG · 48m x 32m)
// =============================================================================
const IMPERIAL_TECH_MECHA_VENUES: TechVenueDef[] = [
  {
    id: 'auclair-flagship',
    name: 'Auclair Quang Não Flagship — Tháp Pha Lê IX',
    shortName: 'Auclair Quang Não',
    icon: '⌚',
    archetype: 'optical-flagship',
    categoryLabel: 'Showroom Quang Não Đời Mới',
    tagline: 'Quang não dòng Imperial IX · Màn chiếu 360° không độ trễ',
    desc: 'Cửa hàng trưng bày chính hãng lớn nhất của Gia tộc Auclair tại Đại lộ Hologram. Khách hàng có thể đo sóng tinh thần lực miễn phí, chọn dây đeo hợp kim titan siêu nhẹ và đồng bộ dữ liệu học viện chỉ trong 3 giây.',
    accent: '#38bdf8',
    secondaryAccent: '#f5c542',
    openHours: '09:00 – 22:30',
    priceTier: '1.200 – 28.000 Tín dụng',
    highlightsTitle: 'Thiết bị & Dịch vụ nổi bật',
    menuHighlights: [
      'Quang Não Auclair Series IX bản Titan Khói',
      'Kính áp tròng Hologram chiến thuật không dây',
      'Gói nâng cấp tường lửa chống quét Pheromone',
      'Trạm đồng bộ dữ liệu Học viện Prenn 3 giây',
    ],
    pos: { x: -16.8, z: -10.2 },
    size: { w: 8.6, d: 6.4, h: 7.4 },
    facing: 'south',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-auclair-core',
        shortLabel: 'Trụ Chiếu Quang Não IX',
        title: '⌚ Trụ Chiếu Hologram Quang Não Series IX',
        desc: 'Mô phỏng giao diện 360° của đời Quang Não mới nhất với lõi lượng tử Auclair và vỏ tinh thể sapphire.',
        pos: [0, 1.8, -0.4],
        color: '#38bdf8',
      },
      {
        id: 'hs-auclair-bar',
        shortLabel: 'Bàn Thử Dây Đeo',
        title: '💎 Quầy Đá Cẩm Thạch Thử Thiết Bị',
        desc: '12 mẫu dây đeo hợp kim không gian và đồng hồ quang não bản dành riêng cho học viên Khoa Chỉ Huy.',
        pos: [-3.8, 1.35, -3.2],
        color: '#f5c542',
      },
      {
        id: 'hs-auclair-booth',
        shortLabel: 'Buồng Hiệu Chuẩn Sóng',
        title: '🧠 Buồng Hiệu Chuẩn Tinh Thần Lực VIP',
        desc: 'Đo độ nhạy nơ-ron cá nhân để tinh chỉnh tốc độ phản hồi cảm ứng quang học theo từng cấp bậc EABO.',
        pos: [4.2, 1.5, -2.8],
        color: '#a855f7',
      },
    ],
  },
  {
    id: 'mecha-gallery-s',
    name: 'Sảnh Trưng Bày Mô Hình Cơ Giáp Hạng S "Valois"',
    shortName: 'Mô Hình Cơ Giáp S',
    icon: '🤖',
    archetype: 'mecha-museum',
    categoryLabel: 'Bảo Tàng & Cửa Hàng Mô Hình 1:5',
    tagline: 'Tượng cơ giáp đúc hợp kim thật · Bản quyền Quân đoàn Đế Quốc',
    desc: 'Thánh địa của người mê cơ giáp toàn Đế Tinh. Trung tâm đại sảnh đặt tượng mô hình Cơ giáp Hạng S cao 3,2m xoay trên bệ từ trường, cùng hơn 40 tủ kính trưng bày các mẫu chiến giáp huyền thoại từng tham chiến tại Vùng Đỏ.',
    accent: '#f59e0b',
    secondaryAccent: '#38bdf8',
    openHours: '09:30 – 23:00',
    priceTier: '350 – 45.000 Tín dụng',
    highlightsTitle: 'Mô hình trưng bày & Mở bán',
    menuHighlights: [
      'Mô hình 1:10 "Thiên Lang Hạng S" khung kim loại đầy đủ',
      'Tượng bán thân Cơ giáp Hoàng Gia mạ vàng 24K',
      'Bộ khung xương cơ khí có đèn LED lõi phản ứng',
      'Album ảnh chiến dịch Tiền tuyến Vùng Đỏ có chữ ký',
    ],
    pos: { x: -5.6, z: -10.4 },
    size: { w: 9.2, d: 6.8, h: 8.2 },
    facing: 'south',
    interiorSize: { w: 16, d: 13 },
    hotspots: [
      {
        id: 'hs-museum-mecha',
        shortLabel: 'Tượng Cơ Giáp 1:5',
        title: '🤖 Tượng Cơ Giáp Hạng S "Bạch Ưng Đế Quốc" (Tỷ lệ 1:5)',
        desc: 'Mô hình đúc hợp kim nguyên khối cao 3,2m xoay trên bệ phản trọng lực, tái hiện chuẩn xác từng khớp thủy lực và cánh đẩy.',
        pos: [0, 2.3, -0.4],
        color: '#f59e0b',
      },
      {
        id: 'hs-museum-vitrine',
        shortLabel: 'Dãy Tủ Kính Huyền Thoại',
        title: '🛡️ Hành Lang Tủ Kính Chiến Giáp Tiền Tuyến',
        desc: 'Trưng bày 6 phiên bản cơ giáp trinh sát, trọng giáp Bernard và nguyên mẫu thử nghiệm của Học viện Prenn.',
        pos: [-5.2, 1.5, -2.5],
        color: '#38bdf8',
      },
      {
        id: 'hs-museum-blueprint',
        shortLabel: 'Màn Chiếu Giải Phẫu Giáp',
        title: '📐 Bảng Giải Phẫu Khớp Nối Nơ-ron 3D',
        desc: 'Cho phép phóng to cấu trúc buồng lái, bộ tản nhiệt và lõi năng lượng của cơ giáp hạng S.',
        pos: [5.0, 1.65, -3.5],
        color: '#2dd4bf',
      },
    ],
  },
  {
    id: 'gunpla-hobby-studio',
    name: 'Xưởng Lắp Ráp & Sơn Mô Hình Prenn Craft',
    shortName: 'Xưởng Lắp Mô Hình',
    icon: '🛠️',
    archetype: 'hobby-workshop',
    categoryLabel: 'Maker Studio & Dụng Cụ Mô Hình',
    tagline: 'Thuê bàn lắp ráp · Buồng phun sơn tĩnh điện · Linh kiện tự chế',
    desc: 'Điểm hẹn quen thuộc cuối tuần của sinh viên Khoa Chế Tạo. Không gian rộng rãi với hàng chục bàn cắt chuẩn kỹ thuật, kệ hàng trăm lọ sơn ánh kim, kính lúp quang học và buồng hút mùi để tự tay độ chiếc cơ giáp thu nhỏ của riêng mình.',
    accent: '#fb923c',
    secondaryAccent: '#38bdf8',
    openHours: '10:00 – 23:30',
    priceTier: '80 – 1.500 Tín dụng',
    highlightsTitle: 'Dịch vụ & Vật tư chế tác',
    menuHighlights: [
      'Thuê bàn lắp ráp chuyên dụng kèm đèn kính lúp (2 giờ)',
      'Bộ sơn ánh kim Titan & Giáp Xước Chiến Trường (24 màu)',
      'Bộ decal kim loại phù hiệu Học viện Prenn & Tứ Gia Tộc',
      'Khóa hướng dẫn gắn mạch đèn LED mini cho lõi cơ giáp',
    ],
    pos: { x: 5.6, z: -10.2 },
    size: { w: 8.6, d: 6.4, h: 6.8 },
    facing: 'south',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-hobby-bench',
        shortLabel: 'Bàn Lắp Ráp Kỹ Thuật',
        title: '🔧 Dãy Bàn Lắp Ráp & Thảm Cắt Quang Học',
        desc: 'Trang bị đầy đủ kìm cắt siêu mịn, đèn LED chuẩn màu và giá đỡ vỉ nhựa mô hình cơ giáp.',
        pos: [-2.6, 1.25, 0.8],
        color: '#fb923c',
      },
      {
        id: 'hs-hobby-paint',
        shortLabel: 'Buồng Phun Sơn Ánh Kim',
        title: '🎨 Buồng Phun Sơn Hút Mùi & Kệ 200 Màu Sơn',
        desc: 'Sơn phủ kim loại chống trầy mô phỏng giáp chiến đấu của Gia tộc Bernard và Quân đoàn Tiền tuyến.',
        pos: [0.4, 1.5, -3.8],
        color: '#38bdf8',
      },
      {
        id: 'hs-hobby-shelf',
        shortLabel: 'Kệ Tác Phẩm Học Viên',
        title: '🏆 Tủ Trưng Bày Tác Phẩm Cuộc Thi Độ Mô Hình',
        desc: 'Lưu giữ những mẫu cơ giáp tự độ đạt giải cao nhất của sinh viên Khoa Chế Tạo qua nhiều khóa.',
        pos: [4.8, 1.5, -1.2],
        color: '#facc15',
      },
    ],
  },
  {
    id: 'vr-mecha-arcade',
    name: 'Đấu Trường Mô Phỏng VR Cơ Giáp 4D "Valkyrie"',
    shortName: 'Đấu Trường VR 4D',
    icon: '🎮',
    archetype: 'vr-arena-dome',
    categoryLabel: 'Giả Lập Buồng Lái & E-Sports',
    tagline: '4 Buồng lái thủy lực 360° · Đấu hạng 2v2 mô phỏng thực chiến',
    desc: 'Mái vòm địa trắc hiện đại bậc nhất khu phố công nghệ. Người chơi bước vào buồng lái thủy lực rung lắc theo từng đòn va chạm, đồng thời khán giả bên ngoài có thể theo dõi trận đấu trực tiếp qua hố chiếu hologram 3D ở giữa phòng.',
    accent: '#c084fc',
    secondaryAccent: '#22d3ee',
    openHours: '10:00 – 02:00',
    priceTier: '120 – 650 Tín dụng / trận',
    highlightsTitle: 'Chế độ đấu & Trang bị VR',
    menuHighlights: [
      'Đấu hạng 1v1 Buồng lái Thủy lực Đồng bộ Nơ-ron',
      'Chế độ Co-op 4 người Phòng thủ Tiền Đồn Alpha',
      'Ghi hình góc nhìn 360° xuất thẳng về Quang Não',
      'Bảng xếp hạng tuần — Quán quân nhận mô hình bản giới hạn',
    ],
    pos: { x: 16.8, z: -10.2 },
    size: { w: 8.8, d: 6.6, h: 7.8 },
    facing: 'south',
    interiorSize: { w: 15, d: 12 },
    hotspots: [
      {
        id: 'hs-vr-pit',
        shortLabel: 'Hố Chiến Trường Hologram',
        title: '⚔️ Hố Chiếu Trận Đấu Cơ Giáp 3D Trực Tiếp',
        desc: 'Tái hiện từng pha né đạn, kích hoạt kiếm năng lượng của các tuyển thủ đang ngồi trong buồng VR.',
        pos: [0, 1.55, 0.2],
        color: '#22d3ee',
      },
      {
        id: 'hs-vr-pods',
        shortLabel: 'Buồng Lái Thủy Lực VR',
        title: '🛸 4 Khoang Buồng Lái Mô Phỏng 360°',
        desc: 'Ghế phản hồi lực G kết hợp mũ kết nối sóng não an toàn, mang lại cảm giác lái cơ giáp chân thực tới 92%.',
        pos: [-4.2, 1.5, -2.4],
        color: '#c084fc',
      },
      {
        id: 'hs-vr-board',
        shortLabel: 'Bảng Xếp Hạng Đế Đô',
        title: '📊 Bảng Điểm Cao Thủ Đấu Trường Valkyrie',
        desc: 'Cập nhật thời gian thực các tổ đội sinh viên Prenn, Lierre và Bouclier đang giữ kỷ lục tuần.',
        pos: [0, 2.35, -4.9],
        color: '#f43f5e',
      },
    ],
  },
  {
    id: 'neural-chip-lab',
    name: 'Phòng Độ Chip & Mạch Nơ-ron "Synapse"',
    shortName: 'Phòng Độ Chip',
    icon: '💾',
    archetype: 'chip-foundry',
    categoryLabel: 'Vi Mạch & Tinh Chỉnh Quang Não',
    tagline: 'Ép xung bộ xử lý quang học · Làm mát dung dịch · Chống gián điệp',
    desc: 'Phòng lab kính sạch với những hàng cột tản nhiệt đồng sáng bóng. Các kỹ sư Beta lành nghề chuyên thay thế lõi pin lượng tử, hàn vi mạch siêu nhỏ cho thiết bị học thuật và cài đặt lớp mã hóa chống nghe lén cho giới sinh viên lẫn thương nhân.',
    accent: '#2dd4bf',
    secondaryAccent: '#38bdf8',
    openHours: '09:00 – 22:00',
    priceTier: '250 – 8.500 Tín dụng',
    highlightsTitle: 'Dịch vụ kỹ thuật chuyên sâu',
    menuHighlights: [
      'Nâng cấp chip giải mã bản đồ 3D siêu tốc',
      'Bảo dưỡng & thay keo tản nhiệt lõi Quang Não',
      'Lập trình AI trợ lý học tập ngoại tuyến không theo dõi',
      'Khôi phục dữ liệu từ ổ cứng hư hại ngoài thực địa',
    ],
    pos: { x: -16.8, z: 10.2 },
    size: { w: 8.6, d: 6.4, h: 7.2 },
    facing: 'north',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-chip-racks',
        shortLabel: 'Tủ Máy Chủ Tản Nhiệt Lỏng',
        title: '🧊 Hệ Thống Máy Chủ Giải Mã Tản Nhiệt Đồng',
        desc: 'Cụm máy chủ kiểm thử độ ổn định xung nhịp cho từng con chip trước khi gắn vào Quang Não khách hàng.',
        pos: [-4.4, 1.8, -3.6],
        color: '#2dd4bf',
      },
      {
        id: 'hs-chip-desk',
        shortLabel: 'Bàn Vi Hàn Laser',
        title: '🔬 Trạm Vi Hàn Quang Học Không Bụi',
        desc: 'Kính hiển vi laser độ chính xác nanomet dùng để hiệu chỉnh mạch đồng bộ nơ-ron.',
        pos: [0, 1.35, -1.4],
        color: '#38bdf8',
      },
      {
        id: 'hs-chip-rig',
        shortLabel: 'Kệ Kiểm Định Lõi Pin',
        title: '⚡ Bàn Đo Xung Điện & Lõi Pin Lượng Tử',
        desc: 'Kiểm tra tuổi thọ và chống quá nhiệt cho các thiết bị liên lạc mang theo khi thực tập hành tinh.',
        pos: [4.4, 1.4, 1.2],
        color: '#f59e0b',
      },
    ],
  },
  {
    id: 'rare-parts-emporium',
    name: 'Siêu Thị Linh Kiện & Hợp Kim Hiếm "Vulcan"',
    shortName: 'Kho Linh Kiện Hiếm',
    icon: '⚙️',
    archetype: 'parts-depot',
    categoryLabel: 'Phụ Tùng Cơ Khí & Hợp Kim Mẫu',
    tagline: 'Hợp kim Titan-V · Khớp servo siêu nhỏ · Pin lõi dự phòng',
    desc: 'Nhà kho kết cấu thép kiên cố gắn cầu trục vàng ngay mặt tiền. Đây là nơi cung cấp đủ mọi phụ tùng từ ốc vít hợp kim chịu nhiệt, dây cáp quang chịu lực cho đến các khối giáp mẫu dùng cho đồ án tốt nghiệp của sinh viên Khoa Chế Tạo.',
    accent: '#eab308',
    secondaryAccent: '#f97316',
    openHours: '08:00 – 21:30',
    priceTier: '50 – 12.000 Tín dụng',
    highlightsTitle: 'Vật tư & Phụ tùng chủ lực',
    menuHighlights: [
      'Tấm hợp kim Titan-V cán mỏng chống ăn mòn axit',
      'Bộ khớp thủy lực mini cho tay robot & mô hình hoạt động',
      'Ống dẫn năng lượng cao áp đạt chuẩn Học viện Quân sự',
      'Hộp dụng cụ sửa chữa dã chiến 64 món vỏ chống sốc',
    ],
    pos: { x: -5.6, z: 10.2 },
    size: { w: 8.8, d: 6.4, h: 6.6 },
    facing: 'north',
    interiorSize: { w: 15, d: 11 },
    hotspots: [
      {
        id: 'hs-parts-rack',
        shortLabel: 'Kệ Tấm Giáp Hợp Kim',
        title: '🏗️ Dãy Kệ Thép Chứa Hợp Kim & Lõi Năng Lượng',
        desc: 'Phân loại ngăn nắp từng mã hợp kim hiếm khai thác từ Vành đai Ngoài kèm giấy kiểm định hợp pháp.',
        pos: [-4.2, 1.65, -2.2],
        color: '#eab308',
      },
      {
        id: 'hs-parts-bench',
        shortLabel: 'Bàn Thử Khớp Thủy Lực',
        title: '🦾 Bàn Kiểm Thử Lực Kéo Tay Máy Cơ Khí',
        desc: 'Cho phép khách hàng chạy thử mô-men xoắn và độ bền khớp servo trước khi xuất kho.',
        pos: [1.6, 1.35, 0.8],
        color: '#f97316',
      },
      {
        id: 'hs-parts-hoist',
        shortLabel: 'Cầu Trục Vận Chuyển',
        title: '⛓️ Hệ Thống Cầu Trục Nâng Khối Động Cơ Mẫu',
        desc: 'Hỗ trợ di chuyển các khối động cơ đẩy và khung xương kim loại nặng tới khu đóng gói phi hành khí.',
        pos: [0, 2.7, -3.5],
        color: '#38bdf8',
      },
    ],
  },
  {
    id: 'holo-bookstore-cafe',
    name: 'Thư Quán Bản Vẽ Cơ Giáp & Cà Phê "Archimedes"',
    shortName: 'Thư Quán Bản Vẽ',
    icon: '📐',
    archetype: 'tech-book-lounge',
    categoryLabel: 'Sách Kỹ Thuật · Bản Vẽ · Cà Phê',
    tagline: 'Kho bản vẽ cơ giáp cổ điển · Bàn vẽ ánh sáng · Espresso rang mộc',
    desc: 'Góc yên tĩnh ấm áp mùi gỗ sồi và cà phê giữa khu phố công nghệ sôi động. Những giá sách cao kịch trần lưu giữ bản vẽ thiết kế cơ giáp từ ba thế kỷ trước, cùng các bàn nghiêng chiếu sáng để sinh viên thảo luận chiến thuật và vẽ phác thảo.',
    accent: '#34d399',
    secondaryAccent: '#fbbf24',
    openHours: '07:30 – 23:00',
    priceTier: '65 – 480 Tín dụng',
    highlightsTitle: 'Tài liệu & Đồ uống đặc trưng',
    menuHighlights: [
      'Tuyển tập Bản vẽ Cơ giáp Đế Quốc qua 3 Thế kỷ (Bìa cứng)',
      'Sổ tay Chiến thuật Phối hợp Đội hình 5v5 Học viện',
      'Cà phê Cold Brew Hạt Đế Tinh tỉnh táo 8 giờ',
      'Thuê bàn vẽ kỹ thuật Hologram cho nhóm đồ án',
    ],
    pos: { x: 5.6, z: 10.2 },
    size: { w: 8.6, d: 6.4, h: 6.8 },
    facing: 'north',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-book-wall',
        shortLabel: 'Tường Sách Bản Vẽ Cổ',
        title: '📚 Kho Lưu Trữ Bản Vẽ & Giáo Trình Cơ Giáp',
        desc: 'Hàng nghìn đầu sách giấy thật hiếm có và cuộn bản vẽ cơ khí từ thời kỳ đầu kỷ nguyên Tinh tế.',
        pos: [-3.6, 1.85, -4.4],
        color: '#34d399',
      },
      {
        id: 'hs-book-draft',
        shortLabel: 'Bàn Vẽ Chiếu Sáng 3D',
        title: '📐 Bàn Phác Thảo Kỹ Thuật Màn Hình Nghiêng',
        desc: 'Sinh viên thường tụ họp tại đây vẽ lại cấu trúc giáp và tính toán cân bằng trọng tâm.',
        pos: [0.4, 1.25, 0.8],
        color: '#38bdf8',
      },
      {
        id: 'hs-book-coffee',
        shortLabel: 'Quầy Cà Phê Rang Mộc',
        title: '☕ Quầy Pha Chế Espresso & Trà Thảo Mộc',
        desc: 'Phục vụ đồ uống thật giúp giữ tỉnh táo cho các buổi thức đêm chạy đồ án kỹ thuật.',
        pos: [4.6, 1.35, -3.2],
        color: '#fbbf24',
      },
    ],
  },
  {
    id: 'collectors-auction-house',
    name: 'Sàn Đấu Giá Mô Hình Bản Giới Hạn "Aurelia"',
    shortName: 'Sàn Đấu Giá VIP',
    icon: '🏆',
    archetype: 'collectors-vault',
    categoryLabel: 'Đấu Giá & Kho Sưu Tầm Hiếm',
    tagline: 'Phiên bản đánh số độc bản · Giám định chính hãng · Phòng đấu giá kín',
    desc: 'Tòa sảnh đá đen viền vàng kim trang trọng cuối đại lộ. Mỗi tối Thứ Bảy, các nhà sưu tầm thượng lưu và người thừa kế quý tộc tụ họp tại đây để đấu giá những mẫu Quang Não cổ điển, mô hình cơ giáp mạ vàng số hiệu #001 và kỷ vật chiến trường.',
    accent: '#f5c542',
    secondaryAccent: '#f43f5e',
    openHours: '14:00 – 23:30',
    priceTier: '5.000 – 500.000+ Tín dụng',
    highlightsTitle: 'Phiên đấu giá & Hiện vật nổi bật',
    menuHighlights: [
      'Mô hình Cơ giáp "Hoàng Kim Sư Tử" số hiệu #001/010',
      'Quang Não cổ điển thế hệ I vẫn hoạt động nguyên bản',
      'Dịch vụ giám định & cấp chứng thư sưu tầm chuẩn Đế Quốc',
      'Két trưng bày bảo mật sinh trắc học cho giới sưu tầm',
    ],
    pos: { x: 16.8, z: 10.2 },
    size: { w: 8.8, d: 6.6, h: 8.0 },
    facing: 'north',
    interiorSize: { w: 15, d: 12 },
    hotspots: [
      {
        id: 'hs-auc-vault',
        shortLabel: 'Lồng Kính Cơ Giáp Vàng',
        title: '🏆 Lồng Kính Chống Đạn Trưng Bày Hiện Vật #001',
        desc: 'Tác phẩm mô hình Cơ giáp Hoàng Kim xoay nhẹ dưới ánh đèn tiêu điểm trước giờ gõ búa đấu giá.',
        pos: [0, 1.9, -2.6],
        color: '#f5c542',
      },
      {
        id: 'hs-auc-podium',
        shortLabel: 'Bục Đấu Giá Viền Vàng',
        title: '🔨 Bục Điều Phối Đấu Giá & Màn Hình Giá Trực Tuyến',
        desc: 'Kết nối đặt giá ẩn danh từ cả khán phòng lẫn các phòng VIP quý tộc qua mạng Quang Não mã hóa.',
        pos: [-3.2, 1.45, -3.6],
        color: '#f43f5e',
      },
      {
        id: 'hs-auc-seats',
        shortLabel: 'Hàng Ghế Nhung VIP',
        title: '🛋️ Khán Phòng Đấu Giá Ghế Nhung Đỏ Thẫm',
        desc: 'Mỗi ghế đều gắn thiết bị bấm giá bí mật có màn che góc nhìn đảm bảo riêng tư tuyệt đối.',
        pos: [0.4, 1.25, 2.2],
        color: '#38bdf8',
      },
    ],
  },
];

// =============================================================================
// 2. CHỢ ĐEN LINH KIỆN, THUỐC ỨC CHẾ & DỮ LIỆU NGẦM (6 TÒA · 40m x 28m)
// =============================================================================
const BLACK_MARKET_TECH_VENUES: TechVenueDef[] = [
  {
    id: 'scrap-mecha-yard',
    name: 'Xưởng Tháo Dỡ Cơ Giáp Lậu "Hàm Cá Mập"',
    shortName: 'Xưởng Cơ Giáp Lậu',
    icon: '🔧',
    archetype: 'parts-depot',
    categoryLabel: 'Phụ Tùng Tháo Dỡ Không Số Hiệu',
    tagline: 'Linh kiện chiến trường · Không hỏi nguồn gốc · Giao tiền mặt',
    desc: 'Xưởng thép tối om sặc mùi dầu máy và tia lửa hàn, nơi các đấu sĩ sàn đấu sinh tử tìm mua khớp thủy lực cũ, tấm giáp chắp vá và lõi pin độ với giá rẻ bằng một phần năm tầng trên.',
    accent: '#f97316',
    secondaryAccent: '#ef4444',
    openHours: '18:00 – 06:00',
    priceTier: '300 – 15.000 Tín dụng (tiền mặt)',
    highlightsTitle: 'Hàng tháo dỡ đang có sẵn',
    menuHighlights: [
      'Khớp khuỷu tay cơ giáp hạng B tháo từ xác đấu trường',
      'Lõi tụ năng lượng ép xung (không bảo hành quá tải)',
      'Giáp vai hợp kim đã xóa sạch số seri quân đội',
      'Dịch vụ vá khung cơ giáp khẩn cấp trong 2 giờ',
    ],
    pos: { x: -12.4, z: -9.4 },
    size: { w: 8.6, d: 6.2, h: 6.8 },
    facing: 'south',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-bm-rack',
        shortLabel: 'Kệ Giáp Xóa Seri',
        title: '⚙️ Giá Chứa Tấm Giáp & Động Cơ Tháo Dỡ',
        desc: 'Hàng chục chi tiết cơ giáp đầy vết trầy chiến đấu được phân loại theo tải trọng.',
        pos: [-4.0, 1.6, -2.2],
        color: '#f97316',
      },
      {
        id: 'hs-bm-bench',
        shortLabel: 'Bàn Thử Xung Lõi',
        title: '⚡ Bàn Kiểm Tra Lõi Tụ Năng Lượng Lậu',
        desc: 'Kiểm thử dòng xả cực đại trước khi giao hàng trong im lặng.',
        pos: [1.6, 1.35, 0.8],
        color: '#ef4444',
      },
      {
        id: 'hs-bm-hoist',
        shortLabel: 'Cầu Trục Đêm',
        title: '🏗️ Cầu Trục Nâng Khung Cơ Giáp Đấu Trường',
        desc: 'Treo sẵn khung xương cơ giáp đang được hàn lại khớp gối.',
        pos: [0, 2.65, -3.4],
        color: '#facc15',
      },
    ],
  },
  {
    id: 'cipher-breaker-den',
    name: 'Hầm Bẻ Khóa Quang Não & Dữ Liệu "Ghost-04"',
    shortName: 'Hầm Bẻ Khóa 04',
    icon: '💾',
    archetype: 'chip-foundry',
    categoryLabel: 'Tin Tặc · Xóa Dấu Vết · Mạng Ngầm',
    tagline: 'Phá định vị Quang Não · Danh tính giả · Mua bán tin mật',
    desc: 'Phòng máy chủ lạnh lẽo ẩn sau cánh cửa thép gỉ. Tin tặc bậc thầy tại đây có thể cắt sóng theo dõi của Hoàng thất trong 15 phút hoặc bán những hồ sơ mật rò rỉ từ Tứ Đại Gia Tộc.',
    accent: '#00f0ff',
    secondaryAccent: '#c084fc',
    openHours: '20:00 – 05:00',
    priceTier: '800 – 80.000 Tín dụng',
    highlightsTitle: 'Dịch vụ mạng ngầm',
    menuHighlights: [
      'Chip nhiễu sóng định vị Quang Não (dùng một lần)',
      'Gói lọc xóa lịch sử giao dịch Tầng Dưới',
      'Thẻ thông hành tạm thời qua cổng kiểm soát Vành đai',
      'Hồ sơ tình báo thị trường ngầm cập nhật theo giờ',
    ],
    pos: { x: 0, z: -9.4 },
    size: { w: 8.6, d: 6.2, h: 7.4 },
    facing: 'south',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-bm-server',
        shortLabel: 'Cụm Máy Chủ Ẩn Danh',
        title: '💻 Cụm Máy Chủ Chuyển Tiếp 12 Tầng Mã Hóa',
        desc: 'Định tuyến tín hiệu qua Vệ tinh Vô Pháp K-47 để tránh tường lửa của Gia tộc Auclair.',
        pos: [-4.3, 1.8, -3.5],
        color: '#00f0ff',
      },
      {
        id: 'hs-bm-solder',
        shortLabel: 'Trạm Cấy Chip Nhiễu',
        title: '🔌 Bàn Cấy Vi Mạch Giả Lập Tín Hiệu',
        desc: 'Tùy biến bộ phát tín hiệu đánh lừa máy quét an ninh tầng trên.',
        pos: [0, 1.35, -1.4],
        color: '#c084fc',
      },
      {
        id: 'hs-bm-vault',
        shortLabel: 'Két Ổ Cứng Mật',
        title: '🔐 Két Dữ Liệu Lạnh Không Kết Nối Mạng',
        desc: 'Chứa các cuộn băng ghi âm và dữ liệu gen bị đánh cắp.',
        pos: [4.3, 1.4, 1.1],
        color: '#f43f5e',
      },
    ],
  },
  {
    id: 'underground-inhibitor-lab',
    name: 'Tiệm Thuốc Ức Chế Đậm Đặc & Xịt Ngụy Trang "Đêm Đen"',
    shortName: 'Thuốc Ức Chế Đen',
    icon: '🧪',
    archetype: 'luxury-atelier',
    categoryLabel: 'Dược Phẩm Cấm & Ngụy Trang EABO',
    tagline: 'Ức chế nồng độ cực mạnh · Xịt hóa Beta 24h · Không cần đơn bác sĩ',
    desc: 'Quầy thuốc kính mờ kín đáo nhất hẻm sâu. Dù tác dụng phụ nặng nề hơn thuốc hợp pháp của Rousseau, đây vẫn là phao cứu sinh duy nhất cho những Omega nghèo hoặc kẻ đào tẩu cần giấu tuyệt đối mùi pheromone.',
    accent: '#e879f9',
    secondaryAccent: '#38bdf8',
    openHours: '19:00 – 05:30',
    priceTier: '180 – 4.500 Tín dụng',
    highlightsTitle: 'Hàng dược phẩm kín',
    menuHighlights: [
      'Ống tiêm ức chế khẩn cấp tác dụng trong 10 giây',
      'Xịt ngụy trang mùi trung tính chuẩn Beta (24 giờ)',
      'Miếng dán tuyến thể hợp kim chống máy quét nhiệt',
      'Thuốc giảm đau thần kinh sau trận đấu cơ giáp',
    ],
    pos: { x: 12.4, z: -9.4 },
    size: { w: 8.4, d: 6.2, h: 6.6 },
    facing: 'south',
    interiorSize: { w: 13, d: 11 },
    hotspots: [
      {
        id: 'hs-bm-organ',
        shortLabel: 'Tủ Ống Tiêm Lạnh',
        title: '🧪 Tủ Bảo Quản Lạnh Thuốc Ức Chế Nồng Độ Cao',
        desc: 'Các lọ dung dịch phát quang nhẹ được phân loại theo ngưỡng pheromone A/O.',
        pos: [0, 1.5, -3.5],
        color: '#e879f9',
      },
      {
        id: 'hs-bm-mask',
        shortLabel: 'Quầy Xịt Ngụy Trang',
        title: '🌫️ Quầy Thử Tinh Chất Xóa Mùi Tuyến Thể',
        desc: 'Khử sạch dấu vết mùi hương sinh học chỉ sau hai lần xịt vào gáy.',
        pos: [-3.8, 1.35, 0.8],
        color: '#38bdf8',
      },
      {
        id: 'hs-bm-booth',
        shortLabel: 'Góc Giao Dịch Kín',
        title: '🕶️ Rèm Che Giao Dịch Không Hỏi Tên',
        desc: 'Mọi cuộc trao đổi chỉ dùng tín dụng vật lý và mật khẩu ngắn.',
        pos: [4.0, 1.4, 1.2],
        color: '#f43f5e',
      },
    ],
  },
  {
    id: 'illegal-vr-pit',
    name: 'Hầm Đấu VR Cá Cược Ngầm "Máu Thép"',
    shortName: 'Hầm VR Cá Cược',
    icon: '💀',
    archetype: 'vr-arena-dome',
    categoryLabel: 'Mô Phỏng Tháo Giới Hạn Đau',
    tagline: 'Phản hồi xúc giác 100% · Kèo đấu ẩn danh · Thưởng nóng',
    desc: 'Khác hẳn đấu trường giải trí tầng trên, buồng VR tại đây đã bị bẻ khóa giới hạn an toàn để các đấu sĩ tập dượt phản xạ sống còn trước khi bước ra Sàn đấu Sinh tử thật.',
    accent: '#f43f5e',
    secondaryAccent: '#fb923c',
    openHours: '21:00 – 06:00',
    priceTier: '200 – 5.000 Tín dụng / kèo',
    highlightsTitle: 'Sảnh mô phỏng & Kèo ngầm',
    menuHighlights: [
      'Buồng VR tháo khóa cảm giác va chạm chiến trường',
      'Kèo đấu ẩn danh 1v1 cược tín dụng trực tiếp',
      'Bản đồ giả lập Sàn đấu Sinh tử K-47',
      'Thuê huấn luyện viên đấu sĩ ẩn danh theo giờ',
    ],
    pos: { x: -12.4, z: 9.4 },
    size: { w: 8.6, d: 6.2, h: 7.0 },
    facing: 'north',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-bm-vrpit',
        shortLabel: 'Hố Chiếu Kèo Đấu',
        title: '🔥 Hố Hologram Theo Dõi Kèo Đấu Sinh Tử',
        desc: 'Đám đông tầng dưới vây quanh đặt cược bằng thẻ tín dụng không định danh.',
        pos: [0, 1.55, 0.2],
        color: '#f43f5e',
      },
      {
        id: 'hs-bm-vrpod',
        shortLabel: 'Buồng Lái Bẻ Khóa',
        title: '⚡ 4 Buồng Lái Mô Phỏng Đã Gỡ Giới Hạn An Toàn',
        desc: 'Tăng cường tốc độ đồng bộ nơ-ron lên mức cực đoan để luyện phản xạ né đòn.',
        pos: [-4.0, 1.5, -2.4],
        color: '#fb923c',
      },
      {
        id: 'hs-bm-odds',
        shortLabel: 'Bảng Tỷ Lệ Cược',
        title: '📉 Bảng Tỷ Lệ Kèo Đêm Nay',
        desc: 'Hiển thị biệt danh của các tay lái đeo mặt nạ đang bất bại trong hẻm.',
        pos: [0, 2.35, -4.6],
        color: '#c084fc',
      },
    ],
  },
  {
    id: 'smuggler-mecha-models',
    name: 'Kho Mô Hình & Bản Vẽ Quân Sự Rò Rỉ "Sắt Rỉ"',
    shortName: 'Kho Bản Vẽ Rò Rỉ',
    icon: '🤖',
    archetype: 'mecha-museum',
    categoryLabel: 'Cơ Giáp Cũ & Bản Vẽ Cấm',
    tagline: 'Mẫu thử nghiệm bị hủy · Bản vẽ giáp quân đội · Kỷ vật Vành đai',
    desc: 'Trưng bày lộn xộn những khung mô hình cơ giáp quân sự bị thanh lý, bản vẽ thiết kế từ Vành đai Ngoài và các linh kiện độc bản không bao giờ xuất hiện trên tầng trên.',
    accent: '#fbbf24',
    secondaryAccent: '#38bdf8',
    openHours: '19:00 – 04:00',
    priceTier: '400 – 35.000 Tín dụng',
    highlightsTitle: 'Hiện vật & Bản vẽ ngầm',
    menuHighlights: [
      'Khung mô hình nguyên mẫu cơ giáp Vành đai Ngoài',
      'Bản vẽ điểm yếu giáp hạng nặng (bản sao lậu)',
      'Mũ phi công tiền tuyến cũ còn nguyên kính hiển thị',
      'Mô hình lắp ráp thủ công từ phế liệu hợp kim thật',
    ],
    pos: { x: 0, z: 9.4 },
    size: { w: 8.6, d: 6.2, h: 7.4 },
    facing: 'north',
    interiorSize: { w: 15, d: 12 },
    hotspots: [
      {
        id: 'hs-bm-mech',
        shortLabel: 'Khung Giáp Nguyên Mẫu',
        title: '🤖 Khung Cơ Giáp Vành Đai Ngoài Tỷ Lệ 1:5',
        desc: 'Mẫu khung chiến đấu chắp vá đầy uy lực từng xuất hiện trong các cuộc đụng độ biên giới.',
        pos: [0, 2.25, -0.4],
        color: '#fbbf24',
      },
      {
        id: 'hs-bm-case',
        shortLabel: 'Tủ Kỷ Vật Chiến Trường',
        title: '🪖 Tủ Kính Mũ Phi Công & Lõi Phế Liệu',
        desc: 'Những món đồ được thương nhân buôn lậu mang về từ vùng ven Tiền tuyến Vùng Đỏ.',
        pos: [-4.8, 1.5, -2.4],
        color: '#38bdf8',
      },
      {
        id: 'hs-bm-map',
        shortLabel: 'Bản Đồ Điểm Mù',
        title: '🗺️ Sơ Đồ Đường Hầm & Điểm Mù Camera Tầng Dưới',
        desc: 'Bản vẽ tay quý giá giúp tránh các chốt tuần tra của Đội Cận vệ.',
        pos: [4.6, 1.6, -3.2],
        color: '#f97316',
      },
    ],
  },
  {
    id: 'shadow-auction-vault',
    name: 'Phòng Đấu Giá Kín Tầng Sâu "Bóng Đêm"',
    shortName: 'Đấu Giá Tầng Sâu',
    icon: '🎭',
    archetype: 'collectors-vault',
    categoryLabel: 'Giao Dịch Ngầm Cấp Cao',
    tagline: 'Đeo mặt nạ bắt buộc · Lõi cơ giáp cấp S · Thông tin tuyệt mật',
    desc: 'Căn phòng biệt lập dành cho khách đeo mặt nạ từ cả tầng trên lẫn Vệ tinh Vô Pháp. Nơi đấu giá những lõi năng lượng hiếm, công thức dược phẩm cấm và tin tức có thể xoay chuyển cục diện chính trường.',
    accent: '#a855f7',
    secondaryAccent: '#f5c542',
    openHours: '22:00 – 04:00',
    priceTier: '10.000+ Tín dụng',
    highlightsTitle: 'Phiên ngầm kín đêm nay',
    menuHighlights: [
      'Lõi năng lượng hợp kim hiếm chưa đăng ký Bộ Quân vụ',
      'Công thức ổn định Tinh thần lực thử nghiệm',
      'Mặt nạ bóp méo giọng nói chống quét sinh trắc',
      'Ghế hộp kín có lối thoát hiểm riêng xuống ga ngầm',
    ],
    pos: { x: 12.4, z: 9.4 },
    size: { w: 8.4, d: 6.2, h: 7.2 },
    facing: 'north',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-bm-vault2',
        shortLabel: 'Lồng Kính Lõi Cấm',
        title: '💎 Lồng Kính Bảo Vệ Lõi Năng Lượng Cấp S',
        desc: 'Vật phẩm đấu giá tâm điểm được bảo vệ bởi cảm biến áp suất và khóa từ.',
        pos: [0, 1.9, -2.5],
        color: '#a855f7',
      },
      {
        id: 'hs-bm-podium2',
        shortLabel: 'Bục Người Chủ Trì',
        title: '🎭 Bục Điều Khiển Người Đeo Mặt Nạ',
        desc: 'Người dẫn phiên nói qua bộ lọc âm điện tử để giữ kín hoàn toàn thân phận.',
        pos: [-3.0, 1.45, -3.5],
        color: '#f5c542',
      },
      {
        id: 'hs-bm-seats2',
        shortLabel: 'Hàng Ghế Ẩn Danh',
        title: '🕶️ Khu Ngồi Đấu Giá Kín Có Rèm Ngăn',
        desc: 'Mỗi vị khách ngồi sau rèm bán trong suốt để đặt giá bằng nút bấm im lặng.',
        pos: [0.4, 1.25, 2.2],
        color: '#38bdf8',
      },
    ],
  },
];

// =============================================================================
// 3. BOUTIQUE HƯƠNG LIỆU & PHỤ KIỆN TUYẾN THỂ (6 TÒA NHÀ QUÝ TỘC · 40m x 28m)
// =============================================================================
const BOUTIQUE_GALLERY_VENUES: TechVenueDef[] = [
  {
    id: 'silver-collar-atelier',
    name: 'Nhà Chế Tác Vòng Cổ Tuyến Thể "Argenté"',
    shortName: 'Vòng Cổ Hợp Kim Bạc',
    icon: '💍',
    archetype: 'luxury-atelier',
    categoryLabel: 'Trang Sức Bảo Vệ Tuyến Thể',
    tagline: 'Hợp kim bạc chống cắn · Khóa sinh trắc · Thiết kế tinh xảo',
    desc: 'Boutique đá cẩm thạch trắng nổi tiếng với những chiếc vòng cổ bảo vệ tuyến thể mỏng nhẹ như dải lụa nhưng chịu được lực cắn cực mạnh của Alpha cấp S, đính đá pha lê cắt thủ công.',
    accent: '#f472b6',
    secondaryAccent: '#f5c542',
    openHours: '09:30 – 22:00',
    priceTier: '650 – 18.000 Tín dụng',
    highlightsTitle: 'Bộ sưu tập nổi bật',
    menuHighlights: [
      'Vòng cổ hợp kim bạc chạm khắc hoa diên vĩ (khóa vân tay)',
      'Dây choker lụa sinh học lót sợi chống xuyên thấu',
      'Khuy cổ áo tích hợp cảm biến cảnh báo nhịp tim & nhiệt độ',
      'Dịch vụ đo ni cổ riêng trong phòng thử kín đáo',
    ],
    pos: { x: -12.4, z: -9.4 },
    size: { w: 8.6, d: 6.2, h: 7.2 },
    facing: 'south',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-btq-collar',
        shortLabel: 'Tủ Kính Vòng Cổ Bạc',
        title: '💍 Bộ Sưu Tập Vòng Cổ Hợp Kim Bạc Chống Cắn',
        desc: 'Từng mẫu thiết kế đều cân bằng giữa vẻ thanh lịch quý tộc và độ bền quân chuẩn.',
        pos: [0, 1.5, -3.5],
        color: '#f472b6',
      },
      {
        id: 'hs-btq-fit',
        shortLabel: 'Bàn Đo Ni & Khắc Tên',
        title: '✨ Quầy Đo Ni Tuyến Thể & Khắc Gia Huy',
        desc: 'Nghệ nhân trực tiếp chỉnh khóa từ tính để vòng cổ ôm êm suốt cả ngày học.',
        pos: [-3.8, 1.35, 0.8],
        color: '#f5c542',
      },
      {
        id: 'hs-btq-vip',
        shortLabel: 'Phòng Thử Kín VIP',
        title: '🚪 Buồng Thử Phụ Kiện Cách Ly Mùi Hương',
        desc: 'Trang bị hệ thống lọc không khí áp suất âm riêng tư tuyệt đối cho Omega.',
        pos: [4.0, 1.4, 1.2],
        color: '#38bdf8',
      },
    ],
  },
  {
    id: 'neutral-scent-salon',
    name: 'Salon Nước Hoa Trung Hòa Mùi "Éther"',
    shortName: 'Salon Nước Hoa',
    icon: '🌺',
    archetype: 'luxury-atelier',
    categoryLabel: 'Hương Liệu Sinh Học & Trung Hòa',
    tagline: 'Chiết xuất hoa thật Trái Đất cổ · Xịt dịu Pheromone · Điều chế riêng',
    desc: 'Không gian ngập tràn hương tuyết tùng, trà trắng và hoa diên vĩ tự nhiên. Các chuyên gia hương liệu Rousseau điều chế công thức nước hoa trung hòa mùi riêng theo từng cấu trúc tuyến thể.',
    accent: '#c084fc',
    secondaryAccent: '#f472b6',
    openHours: '10:00 – 22:00',
    priceTier: '320 – 6.500 Tín dụng',
    highlightsTitle: 'Hương liệu & Tinh chất',
    menuHighlights: [
      'Nước hoa trung hòa mùi hương Trà Trắng & Tuyết Tùng',
      'Xịt làm dịu căng thẳng cho Alpha sau giờ huấn luyện',
      'Tinh dầu khuếch tán phòng Ký túc xá hương Mưa Rừng',
      'Gói điều chế lọ hương độc bản lưu mã tại salon',
    ],
    pos: { x: 0, z: -9.4 },
    size: { w: 8.6, d: 6.2, h: 7.4 },
    facing: 'south',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-scent-organ',
        shortLabel: 'Đàn Hương Liệu 100 Lọ',
        title: '🌺 Bàn Điều Chế Hương Liệu Sinh Học',
        desc: 'Hàng trăm lọ tinh dầu chiết xuất từ thực vật vườn sinh quyển phát ánh sáng ấm dịu.',
        pos: [0, 1.5, -3.5],
        color: '#c084fc',
      },
      {
        id: 'hs-scent-test',
        shortLabel: 'Quầy Thử Hương Không Khí',
        title: '💨 Phễu Thủy Tinh Thử Mùi Không Chạm Da',
        desc: 'Cho phép ngửi thử độ hòa quyện của tinh chất trước khi pha chế.',
        pos: [-3.8, 1.35, 0.8],
        color: '#f472b6',
      },
      {
        id: 'hs-scent-gift',
        shortLabel: 'Góc Đóng Hộp Quà',
        title: '🎀 Quầy Khắc Chai Pha Lê & Đóng Hộp Lụa',
        desc: 'Điểm chọn quà sinh nhật và kỷ niệm cực kỳ được yêu thích ở Đế Đô.',
        pos: [4.0, 1.4, 1.2],
        color: '#fbbf24',
      },
    ],
  },
  {
    id: 'rousseau-patch-clinic',
    name: 'Phòng Chăm Sóc & Miếng Dán Tuyến Thể Rousseau',
    shortName: 'Tiệm Dược Thảo',
    icon: '🌿',
    archetype: 'optical-flagship',
    categoryLabel: 'Miếng Dán Cao Cấp & Kiểm Tra Sức Khỏe',
    tagline: 'Miếng dán siêu thoáng · Thuốc ức chế êm dịu · Tư vấn sinh học',
    desc: 'Cửa hàng chăm sóc chính hãng của Gia tộc Rousseau với thiết kế sáng trong sạch sẽ, cung cấp miếng dán tuyến thể tệp màu da, vòng đo chỉ số hormone và trà thảo mộc ổn định thể chất.',
    accent: '#34d399',
    secondaryAccent: '#38bdf8',
    openHours: '08:30 – 22:30',
    priceTier: '90 – 2.800 Tín dụng',
    highlightsTitle: 'Sản phẩm chăm sóc chuẩn y tế',
    menuHighlights: [
      'Hộp 30 miếng dán cổ siêu mỏng tệp tông da tự nhiên',
      'Vòng tay quang học cảnh báo sớm biến động chu kỳ',
      'Thuốc ức chế thế hệ mới không gây mệt mỏi',
      'Máy quét sức khỏe tuyến thể không xâm lấn (5 phút)',
    ],
    pos: { x: 12.4, z: -9.4 },
    size: { w: 8.4, d: 6.2, h: 6.8 },
    facing: 'south',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-rous-core',
        shortLabel: 'Trụ Quét Sinh Học',
        title: '🌿 Trụ Kiểm Tra Chỉ Số Tuyến Thể Tự Động',
        desc: 'Gợi ý chính xác loại miếng dán và liều lượng dưỡng chất phù hợp nhất.',
        pos: [0, 1.8, -0.4],
        color: '#34d399',
      },
      {
        id: 'hs-rous-bar',
        shortLabel: 'Quầy Miếng Dán Cao Cấp',
        title: '🩹 Kệ Miếng Dán Chống Thấm & Kháng Mùi',
        desc: 'Đủ kích cỡ cho sinh viên quân sự vận động cường độ cao.',
        pos: [-3.8, 1.35, -3.2],
        color: '#38bdf8',
      },
      {
        id: 'hs-rous-room',
        shortLabel: 'Buồng Tư Vấn Riêng',
        title: '🩺 Buồng Tư Vấn Bảo Mật 1-1',
        desc: 'Dược sĩ chuyên khoa giải đáp kín đáo mọi vấn đề phân hóa tuổi 18.',
        pos: [4.2, 1.5, -2.8],
        color: '#f5c542',
      },
    ],
  },
  {
    id: 'lavigne-tailor-house',
    name: 'Nhà May Lễ Phục & Quân Phục Quý Tộc "Maison Valois"',
    shortName: 'Nhà May Lễ Phục',
    icon: '🧥',
    archetype: 'collectors-vault',
    categoryLabel: 'Thời Trang Học Viện & Dạ Tiệc',
    tagline: 'May đo quân phục lễ · Vải kháng mùi · Phù hiệu thêu tay',
    desc: 'Xưởng may đo lâu đời chuyên chế tác lễ phục dạ tiệc Hoàng Cung và áo khoác học viện phiên bản cao cấp bằng chất liệu sợi dệt nano giữ dáng và chống bám mùi pheromone.',
    accent: '#f5c542',
    secondaryAccent: '#38bdf8',
    openHours: '10:00 – 21:30',
    priceTier: '900 – 25.000 Tín dụng',
    highlightsTitle: 'Dịch vụ may đo & Trang phục',
    menuHighlights: [
      'Áo choàng lễ phục dạ tiệc cuối năm dệt sợi ánh sao',
      'Chỉnh sửa quân phục Học viện Prenn chuẩn dáng đo 3D',
      'Khăn choàng cổ lụa dệt sợi bạc bảo vệ gáy',
      'Bộ khuy măng sét & ghim cài gia huy đặt làm riêng',
    ],
    pos: { x: -12.4, z: 9.4 },
    size: { w: 8.6, d: 6.2, h: 7.4 },
    facing: 'north',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-tailor-main',
        shortLabel: 'Bục Trưng Bày Lễ Phục',
        title: '👑 Lễ Phục Dạ Tiệc Hoàng Gia Độc Bản',
        desc: 'Trưng bày bộ lễ phục thêu chỉ vàng kim tinh tế trong tủ kính trung tâm.',
        pos: [0, 1.9, -2.5],
        color: '#f5c542',
      },
      {
        id: 'hs-tailor-scan',
        shortLabel: 'Gương Quét Số Đo 3D',
        title: '📏 Trạm Lấy Số Đo Quang Học Không Chạm',
        desc: 'Ghi nhận 120 thông số cơ thể chỉ trong một lần xoay người.',
        pos: [-3.0, 1.45, -3.5],
        color: '#38bdf8',
      },
      {
        id: 'hs-tailor-lounge',
        shortLabel: 'Sofa Chờ Chọn Vải',
        title: '🛋️ Khu Chọn Chất Liệu Lụa & Nhung Cao Cấp',
        desc: 'Khách thưởng trà hoa trong lúc chọn bảng mẫu vải và chỉ thêu.',
        pos: [0.4, 1.25, 2.2],
        color: '#f472b6',
      },
    ],
  },
  {
    id: 'botanical-tea-boudoir',
    name: 'Phòng Trà Hoa & Sách Cổ "Camélia"',
    shortName: 'Phòng Trà Hoa',
    icon: '🫖',
    archetype: 'tech-book-lounge',
    categoryLabel: 'Trà Chiều & Thư Giãn Sau Mua Sắm',
    tagline: 'Trà hoa trà ướp lạnh · Bánh macaron hoa hồng · Nhạc đàn hạc',
    desc: 'Điểm dừng chân thanh lịch giữa phố boutique để nghỉ chân thưởng trà hoa cúc La Mã, đọc tạp chí thời trang Đế Đô và trò chuyện thân mật cùng bạn bè.',
    accent: '#fb7185',
    secondaryAccent: '#fbbf24',
    openHours: '09:00 – 22:30',
    priceTier: '95 – 420 Tín dụng',
    highlightsTitle: 'Trà & Bánh chiều nổi bật',
    menuHighlights: [
      'Ấm trà hoa trà bạch cúc làm dịu tinh thần lực',
      'Tháp bánh ngọt 3 tầng kiểu Đế Đô cổ điển',
      'Trà đào mật ong rừng ướp cánh hoa hồng tươi',
      'Góc đọc tạp chí nghệ thuật & sổ tay cổ điển',
    ],
    pos: { x: 0, z: 9.4 },
    size: { w: 8.6, d: 6.2, h: 6.6 },
    facing: 'north',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-cam-shelf',
        shortLabel: 'Tủ Tạp Chí & Trà Khô',
        title: '📖 Bộ Sưu Tập Trà Hoa & Sách Hương Liệu',
        desc: 'Hơn 40 loại trà hoa sấy lạnh từ hành tinh nông nghiệp.',
        pos: [-3.6, 1.8, -4.3],
        color: '#fb7185',
      },
      {
        id: 'hs-cam-table',
        shortLabel: 'Bàn Trà Chiều Thư Giãn',
        title: '🫖 Góc Bàn Trà Chiều Ấm Áp',
        desc: 'Không gian tinh tế lý tưởng cho những buổi hẹn nhẹ nhàng cuối tuần.',
        pos: [0.4, 1.25, 0.8],
        color: '#fbbf24',
      },
      {
        id: 'hs-cam-bar',
        shortLabel: 'Quầy Pha Trà Thủ Công',
        title: '🍵 Quầy Pha Trà Sứ Trắng & Bánh Nướng',
        desc: 'Nghệ nhân pha trà bằng nước suối tinh khiết đun trong ấm thủy tinh.',
        pos: [4.6, 1.35, -3.2],
        color: '#34d399',
      },
    ],
  },
  {
    id: 'velvet-perfume-bar',
    name: 'Lounge Hương Liệu & Champagne "Lune Rose"',
    shortName: 'Lounge Lune Rose',
    icon: '🥂',
    archetype: 'skybar-lounge',
    categoryLabel: 'Lounge Thử Hương & Tiệc Nhẹ',
    tagline: 'Mocktail hương hoa · Ánh đèn pha lê · Góc hẹn hò riêng tư',
    desc: 'Quán lounge tinh tế kết hợp thưởng thức mocktail ướp hương hoa tự nhiên cùng âm nhạc cổ điển dịu nhẹ ngay cuối khu phố Boutique.',
    accent: '#e879f9',
    secondaryAccent: '#fbbf24',
    openHours: '15:00 – 00:30',
    priceTier: '150 – 1.800 Tín dụng',
    highlightsTitle: 'Thức uống & Không gian',
    menuHighlights: [
      'Mocktail Ánh Trăng Hồng không cồn ướp cánh tử đinh hương',
      'Champagne táo hữu cơ ủ lạnh 3 năm',
      'Đĩa phô mai & nho tươi từ vườn sinh quyển',
      'Khu ghế nhung vòm kính ngắm đại lộ về đêm',
    ],
    pos: { x: 12.4, z: 9.4 },
    size: { w: 8.4, d: 6.2, h: 6.8 },
    facing: 'north',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-lune-bar',
        shortLabel: 'Quầy Bar Pha Lê',
        title: '🥂 Quầy Pha Chế Mocktail Hương Hoa',
        desc: 'Hàng chục chai syrup thảo mộc phát ánh sáng ấm dịu trên kệ kính.',
        pos: [0, 1.45, -3.5],
        color: '#e879f9',
      },
      {
        id: 'hs-lune-piano',
        shortLabel: 'Đàn Piano Trắng',
        title: '🎹 Sân Khấu Nhạc Cổ Điển Buổi Tối',
        desc: 'Tiếng dương cầm du dương vang nhẹ khắp không gian pha lê.',
        pos: [-4.4, 1.4, 0.8],
        color: '#fbbf24',
      },
      {
        id: 'hs-lune-view',
        shortLabel: 'Góc Ngắm Đại Lộ',
        title: '✨ Dãy Ghế Nhung Nhìn Ra Quảng Trường Hương Liệu',
        desc: 'Vị trí đẹp nhất để ngắm dòng người và phi hành khí lướt qua.',
        pos: [3.8, 1.35, 1.6],
        color: '#38bdf8',
      },
    ],
  },
];

// =============================================================================
// 4. SKYBAR MÁI KÍNH & PHÒNG TRÀ ĐÊM (6 PAVILION TẦNG MÂY · 40m x 28m)
// =============================================================================
const STARLIGHT_SKYBAR_VENUES: TechVenueDef[] = [
  {
    id: 'crystal-skybar-main',
    name: 'Skybar Pha Lê Trung Tâm "Étoile"',
    shortName: 'Skybar Étoile',
    icon: '🍸',
    archetype: 'skybar-lounge',
    categoryLabel: 'Skybar Toàn Cảnh Đế Tinh',
    tagline: 'Mái kính nhìn thẳng đường bay · Cocktail ánh sao · Nhạc Jazz sống',
    desc: 'Biểu tượng giải trí về đêm trên tầng thượng Đại lộ Hologram. Quầy bar đá mã não phát sáng nhẹ, ban nhạc Jazz biểu diễn mỗi tối và tầm nhìn 360 độ ngắm hàng nghìn phi hành khí vẽ vệt sáng trên bầu trời Đế Tinh.',
    accent: '#38bdf8',
    secondaryAccent: '#f5c542',
    openHours: '17:00 – 03:00',
    priceTier: '180 – 3.500 Tín dụng',
    highlightsTitle: 'Thức uống & Đặc sắc đêm',
    menuHighlights: [
      'Cocktail "Tinh Vân Đế Đô" đổi màu theo ánh sao',
      'Mocktail "Bình Minh Azurea" không cồn thanh mát',
      'Đĩa thịt nguội & trái cây tươi thượng hạng',
      'Đêm nhạc Jazz & Saxophone trực tiếp từ 20:30',
    ],
    pos: { x: -12.4, z: -9.4 },
    size: { w: 8.8, d: 6.4, h: 7.4 },
    facing: 'south',
    interiorSize: { w: 15, d: 12 },
    hotspots: [
      {
        id: 'hs-sky-bar',
        shortLabel: 'Quầy Bar Đá Mã Não',
        title: '🍸 Quầy Bar Trung Tâm Pha Chế Thủ Công',
        desc: 'Bartender trình diễn pha chế cocktail ánh sao với đá pha lê khắc tay.',
        pos: [0, 1.45, -3.6],
        color: '#38bdf8',
      },
      {
        id: 'hs-sky-piano',
        shortLabel: 'Sân Khấu Jazz',
        title: '🎷 Sân Khấu Đàn Dương Cầm & Jazz Đêm',
        desc: 'Âm thanh ấm áp kết hợp ánh sáng dịu nhẹ giúp thư giãn sau tuần học căng thẳng.',
        pos: [-4.5, 1.45, 0.8],
        color: '#f5c542',
      },
      {
        id: 'hs-sky-sofa',
        shortLabel: 'Bàn Kính Ngắm Sao',
        title: '🌌 Khu Sofa Kính Nhìn Ra Đường Bay Phi Hành Khí',
        desc: 'Nơi lý tưởng cho những cuộc trò chuyện thâu đêm dưới bầu trời Đế Tinh.',
        pos: [4.2, 1.35, 1.5],
        color: '#c084fc',
      },
    ],
  },
  {
    id: 'midnight-tea-pavilion',
    name: 'Phòng Trà Đêm Không Cồn "Nguyệt Ảnh"',
    shortName: 'Phòng Trà Đêm',
    icon: '🍵',
    archetype: 'tech-book-lounge',
    categoryLabel: 'Trà Khuya & Đọc Sách Yên Tĩnh',
    tagline: 'Mở tới 2 giờ sáng · Không cồn · Góc học bài & trò chuyện khuya',
    desc: 'Pavilion gỗ trầm và kính ấm dành cho những vị khách thích sự yên tĩnh giữa tầng mây. Phục vụ trà ô long rang củi, bánh ngọt ít đường và không gian tách biệt khỏi tiếng nhạc sôi động.',
    accent: '#2dd4bf',
    secondaryAccent: '#fbbf24',
    openHours: '16:00 – 02:00',
    priceTier: '85 – 380 Tín dụng',
    highlightsTitle: 'Trà đêm & Bánh nhẹ',
    menuHighlights: [
      'Trà Ô Long rang củi ấm bụng đêm khuya',
      'Sữa ấm mật ong hoa oải hương giúp ngủ sâu',
      'Bánh tart trà xanh & hạt dẻ nướng',
      'Góc đọc sách và cửa sổ ngắm bầu trời yên bình',
    ],
    pos: { x: 0, z: -9.4 },
    size: { w: 8.4, d: 6.2, h: 6.6 },
    facing: 'south',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-mtea-shelf',
        shortLabel: 'Kệ Trà & Sách Đêm',
        title: '🍵 Kệ Sách Nghệ Thuật & Hũ Trà Cổ',
        desc: 'Sưu tầm nhiều tiểu thuyết cổ điển và trà quý ướp hương sen.',
        pos: [-3.6, 1.8, -4.3],
        color: '#2dd4bf',
      },
      {
        id: 'hs-mtea-table',
        shortLabel: 'Bàn Trò Chuyện Khuya',
        title: '🕯️ Bàn Gỗ Ấm Đèn Bàn Vàng Dịu',
        desc: 'Ánh sáng ấm áp tạo cảm giác an toàn và gần gũi.',
        pos: [0.4, 1.25, 0.8],
        color: '#fbbf24',
      },
      {
        id: 'hs-mtea-counter',
        shortLabel: 'Quầy Ấm Trà Thủ Công',
        title: '🫖 Quầy Đun Nước & Pha Trà Từng Ấm',
        desc: 'Hương trà thơm dịu lan tỏa khắp gian phòng kính.',
        pos: [4.6, 1.35, -3.2],
        color: '#38bdf8',
      },
    ],
  },
  {
    id: 'ancient-wine-cellar',
    name: 'Hầm Rượu Vang Cổ Đại "Château Sol"',
    shortName: 'Hầm Rượu Cổ Đại',
    icon: '🍷',
    archetype: 'collectors-vault',
    categoryLabel: 'Rượu Vang Nho Thật & Phòng VIP',
    tagline: 'Nho trồng đất thật · Phòng thử rượu kín · Tiếp khách thượng lưu',
    desc: 'Hầm kính điều hòa nhiệt độ lưu giữ hàng trăm chai rượu vang nho thật ủ trong thùng gỗ sồi, điểm hẹn quen thuộc của giới thương nhân và quý tộc trẻ.',
    accent: '#f43f5e',
    secondaryAccent: '#f5c542',
    openHours: '18:00 – 02:30',
    priceTier: '450 – 32.000 Tín dụng',
    highlightsTitle: 'Bộ sưu tập vang quý',
    menuHighlights: [
      'Rượu vang đỏ Château Đế Tinh niên vụ cổ',
      'Nước ép nho đỏ nguyên chất không cồn (bản quý tộc)',
      'Khay phô mai ủ lâu năm & quả sung tươi',
      'Phòng thưởng rượu cách âm hoàn toàn cho nhóm 6 người',
    ],
    pos: { x: 12.4, z: -9.4 },
    size: { w: 8.6, d: 6.2, h: 7.2 },
    facing: 'south',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-wine-vault',
        shortLabel: 'Tủ Kính Vang Cổ',
        title: '🍷 Tủ Trưng Bày Chai Vang Niên Vụ Hiếm',
        desc: 'Kiểm soát độ ẩm tự động bảo quản những chai vang trăm năm tuổi.',
        pos: [0, 1.9, -2.5],
        color: '#f43f5e',
      },
      {
        id: 'hs-wine-bar',
        shortLabel: 'Bục Thử Rượu',
        title: '🥂 Quầy Sommelier Tư Vấn Hương Vị',
        desc: 'Chuyên gia giới thiệu cách kết hợp rượu với món ăn nhẹ.',
        pos: [-3.0, 1.45, -3.5],
        color: '#f5c542',
      },
      {
        id: 'hs-wine-lounge',
        shortLabel: 'Ghế Nhung Trò Chuyện',
        title: '🛋️ Góc Ngồi Nhung Đỏ Riêng Tư',
        desc: 'Không gian trầm ấm phù hợp cho những cuộc đàm phán kín đáo.',
        pos: [0.4, 1.25, 2.2],
        color: '#c084fc',
      },
    ],
  },
  {
    id: 'observatory-sky-deck',
    name: 'Đài Ngắm Đường Bay & Kính Thiên Văn "Orion"',
    shortName: 'Đài Ngắm Đường Bay',
    icon: '🔭',
    archetype: 'optical-flagship',
    categoryLabel: 'Quan Sát Bầu Trời & Phi Hành Khí',
    tagline: 'Kính thiên văn quang học · Bản đồ chòm sao 3D · Hẹn hò tầng mây',
    desc: 'Vòm kính bán trong suốt hướng thẳng ra quỹ đạo thấp Đế Tinh. Khách có thể ngắm các tinh hạm viễn chinh lướt qua khiên hành tinh hoặc chiếu bản đồ sao thực tế lên trần vòm.',
    accent: '#60a5fa',
    secondaryAccent: '#a78bfa',
    openHours: '18:00 – 03:00',
    priceTier: '120 – 900 Tín dụng',
    highlightsTitle: 'Trải nghiệm ngắm sao',
    menuHighlights: [
      'Kính thiên văn quang học phóng đại 400× ngắm Tinh hạm',
      'Chiếu bản đồ sao theo ngày sinh lên vòm kính riêng',
      'Cacao nóng hạt nguyên chất & bánh quy bơ',
      'Ghế đôi ngả lưng hướng ra đường chân trời Đế Đô',
    ],
    pos: { x: -12.4, z: 9.4 },
    size: { w: 8.6, d: 6.2, h: 7.4 },
    facing: 'north',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-obs-core',
        shortLabel: 'Cầu Tinh Đồ 3D',
        title: '🌌 Trụ Chiếu Bản Đồ Tinh Hệ Đế Quốc',
        desc: 'Hiển thị vị trí thực của Đế Tinh, hành tinh Azurea và tuyến đường bay hạm đội.',
        pos: [0, 1.8, -0.4],
        color: '#60a5fa',
      },
      {
        id: 'hs-obs-scope',
        shortLabel: 'Kính Thiên Văn Đồng',
        title: '🔭 Dãy Kính Quan Sát Quỹ Đạo Thấp',
        desc: 'Nhìn rõ ánh đèn của Cảng Tinh Hạm Trung Tâm từ khoảng cách hàng chục kilômét.',
        pos: [-3.8, 1.35, -3.2],
        color: '#fbbf24',
      },
      {
        id: 'hs-obs-pod',
        shortLabel: 'Khoang Ngắm Sao Đôi',
        title: '✨ Góc Ghế Ngả Lưng Riêng Tư',
        desc: 'Điểm hẹn hò lãng mạn bậc nhất Đô thị Tầng trên.',
        pos: [4.2, 1.5, -2.8],
        color: '#a78bfa',
      },
    ],
  },
  {
    id: 'acoustic-jazz-club',
    name: 'Câu Lạc Bộ Acoustic & Đĩa Than Cổ "Velours"',
    shortName: 'Club Acoustic Đêm',
    icon: '🎷',
    archetype: 'skybar-lounge',
    categoryLabel: 'Âm Nhạc Trực Tiếp & Đĩa Than',
    tagline: 'Ban nhạc sống mỗi đêm · Đĩa than Trái Đất cổ · Không gian ấm cúng',
    desc: 'Phòng nhạc nhỏ ốp gỗ tiêu âm với sân khấu thấp gần gũi, nơi các nghệ sĩ trẻ biểu diễn jazz, ballad và sưu tầm đĩa than cổ đại.',
    accent: '#fb923c',
    secondaryAccent: '#f472b6',
    openHours: '19:00 – 02:00',
    priceTier: '150 – 1.200 Tín dụng',
    highlightsTitle: 'Chương trình & Đồ uống',
    menuHighlights: [
      'Đêm nhạc Acoustic & Violin biểu diễn 2 suất/tối',
      'Góc nghe đĩa than cổ đại bằng tai nghe đồng thau',
      'Cocktail Cam Quế ấm & Soda Gừng thủ công',
      'Đăng ký hát giao lưu mở mic vào tối Chủ Nhật',
    ],
    pos: { x: 0, z: 9.4 },
    size: { w: 8.6, d: 6.2, h: 6.8 },
    facing: 'north',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-ac-bar',
        shortLabel: 'Quầy Nhạc & Đồ Uống',
        title: '🍸 Quầy Pha Chế & Kệ Đĩa Than Cổ',
        desc: 'Lưu giữ hàng trăm đĩa nhạc cổ đại cực kỳ quý hiếm.',
        pos: [0, 1.45, -3.5],
        color: '#fb923c',
      },
      {
        id: 'hs-ac-stage',
        shortLabel: 'Sân Khấu Đàn Piano',
        title: '🎸 Sân Khấu Acoustic & Dương Cầm',
        desc: 'Nơi ca sĩ và nhạc công biểu diễn cách khán giả chỉ vài bước chân.',
        pos: [-4.4, 1.4, 0.8],
        color: '#f472b6',
      },
      {
        id: 'hs-ac-seat',
        shortLabel: 'Bàn Nến Nghe Nhạc',
        title: '🕯️ Dãy Bàn Tròn Thưởng Nhạc Đêm',
        desc: 'Đặt nến quang học ấm dịu tạo bầu không khí thân mật.',
        pos: [3.8, 1.35, 1.6],
        color: '#fbbf24',
      },
    ],
  },
  {
    id: 'cloud-vip-terrace',
    name: 'Lounge VIP Tầng Mây "Aether Suite"',
    shortName: 'VIP Tầng Mây',
    icon: '✨',
    archetype: 'luxury-atelier',
    categoryLabel: 'Phòng Bao Kính & Tiệc Riêng',
    tagline: 'Phòng bao cách âm · Lối đáp phi hành khí riêng · Phục vụ 24/7',
    desc: 'Khu lounge biệt lập dành cho các bữa tiệc sinh nhật, họp nhóm kín của giới quý tộc trẻ hoặc nghỉ chân trước khi lên phi hành khí trở về Học viện.',
    accent: '#a855f7',
    secondaryAccent: '#38bdf8',
    openHours: '16:00 – 04:00',
    priceTier: '2.500 – 20.000 Tín dụng / phòng',
    highlightsTitle: 'Đặc quyền phòng VIP',
    menuHighlights: [
      'Phòng bao kính cách âm toàn phần nhìn ra Hoàng Cung',
      'Lối đi riêng kết nối thẳng bãi đáp phi hành khí tầng thượng',
      'Thực đơn trà bánh & cocktail thiết kế theo yêu cầu',
      'Hệ thống lọc không khí giữ không gian dễ chịu cho mọi phân loại',
    ],
    pos: { x: 12.4, z: 9.4 },
    size: { w: 8.6, d: 6.2, h: 7.2 },
    facing: 'north',
    interiorSize: { w: 14, d: 11 },
    hotspots: [
      {
        id: 'hs-vip-bar',
        shortLabel: 'Quầy Pha Chế Riêng',
        title: '✨ Quầy Trà & Rượu Phục Vụ Riêng Phòng Bao',
        desc: 'Đầy đủ đồ uống cao cấp và trà thảo mộc pha theo yêu cầu.',
        pos: [0, 1.5, -3.5],
        color: '#a855f7',
      },
      {
        id: 'hs-vip-table',
        shortLabel: 'Bàn Tiệc Kính',
        title: '🥂 Bàn Tiệc Pha Lê Cho Nhóm Thân Thiết',
        desc: 'Điểm tụ tập lý tưởng sau các kỳ thi thực địa căng thẳng.',
        pos: [-3.8, 1.35, 0.8],
        color: '#38bdf8',
      },
      {
        id: 'hs-vip-pad',
        shortLabel: 'Cổng Ra Bãi Đáp',
        title: '🛸 Lối Ra Sân Đáp Phi Hành Khí Riêng',
        desc: 'Đảm bảo di chuyển nhanh chóng và kín đáo mọi khung giờ.',
        pos: [4.0, 1.4, 1.2],
        color: '#fbbf24',
      },
    ],
  },
];

export function getTechDistrictSpec(loc: MapLocation): TechDistrictSpec {
  const id = loc.id.toLowerCase();
  const text = `${loc.name} ${loc.zoneLabel}`.toLowerCase();

  if (id === 'cho-den-tang-duoi' || id === 'cho-du-lieu-ngam' || text.includes('chợ đen')) {
    return {
      locationId: loc.id,
      title: loc.name,
      subtitle: 'Tầng 5 Toàn cảnh Chợ Đen (6 tòa nhà) · Bấm từng tòa để bước vào Tầng 6 (1:1m)',
      style: 'black-market-tech-alley',
      streetLength: 40,
      streetWidth: 28,
      districtNoun: 'Chợ Đen Linh Kiện',
      gateTitle: '⚡ CHỢ ĐEN LINH KIỆN & CƠ GIÁP',
      gateSubtitle: 'HẺM SÂU TẦNG DƯỚI · GIAO DỊCH KHÔNG DẤU VẾT',
      venues: BLACK_MARKET_TECH_VENUES,
    };
  }

  if (id === 'tiem-huong-pheromone' || text.includes('boutique hương liệu')) {
    return {
      locationId: loc.id,
      title: loc.name,
      subtitle: 'Tầng 5 Toàn cảnh Phố Boutique (6 tòa nhà) · Bấm từng tòa để bước vào Tầng 6 (1:1m)',
      style: 'boutique-gallery-avenue',
      streetLength: 40,
      streetWidth: 28,
      districtNoun: 'Phố Boutique Hương Liệu',
      gateTitle: '🌺 ĐẠI LỘ BOUTIQUE & HƯƠNG LIỆU',
      gateSubtitle: 'PHỤ KIỆN TUYẾN THỂ · CHẾ TÁC HỢP KIM BẠC CAO CẤP',
      venues: BOUTIQUE_GALLERY_VENUES,
    };
  }

  // Default flagship: Trung tâm Quang Não & Mô hình Cơ giáp (8 distinct Tech & Mecha buildings!)
  return {
    locationId: loc.id,
    title: loc.name,
    subtitle: 'Tầng 5 Toàn cảnh Trung tâm Công nghệ (8 tòa nhà) · Bấm từng tòa để bước vào Tầng 6 (1:1m)',
    style: 'imperial-tech-plaza',
    streetLength: 48,
    streetWidth: 32,
    districtNoun: 'Trung tâm Quang Não & Cơ Giáp',
    gateTitle: '⌚ TRUNG TÂM QUANG NÃO & CƠ GIÁP',
    gateSubtitle: 'ĐẠI LỘ CÔNG NGHỆ AUCLAIR · MÔ HÌNH HẠNG S & VR 4D',
    venues: IMPERIAL_TECH_MECHA_VENUES,
  };
}

export function getTechVenueById(spec: TechDistrictSpec, venueId: string): TechVenueDef | null {
  return spec.venues.find((v) => v.id === venueId) || null;
}

export function buildTechDistrictCharacterTokens(
  spec: TechDistrictSpec,
  locations: MapLocation[],
  characters: Character[],
  gmMode: boolean,
  savedCoords: SavedCharCoordsMap
): RealScaleCharacterToken[] {
  const direct = getCharsDirectAtNode(characters, spec.locationId);
  const sub = direct.length > 0 ? direct : getCharsInNodeAndSub(locations, characters, spec.locationId);
  const list = sub.length > 0 ? sub : characters.slice(0, Math.min(4, characters.length));

  const sceneKey = `street:${spec.locationId}`;
  const saved = savedCoords[sceneKey] || {};
  const maxHalfX = spec.streetLength * 0.5 - 3.5;
  const walkwayZ = [-2.5, 2.5, -1.8, 1.8, -3.0, 3.0];

  return list.map((ch, idx) => {
    const caste = getVisibleCaste(ch, gmMode);
    const heightM = parseCharacterHeightMeters(ch);
    const savedPos = saved[ch.id];
    const spreadX = -10 + (idx % 6) * 4.2;
    const defaultPos: [number, number] = [
      Math.max(-maxHalfX, Math.min(maxHalfX, spreadX)),
      walkwayZ[idx % walkwayZ.length],
    ];
    return {
      character: ch,
      heightM,
      color: getCasteRingColor(caste),
      casteLabel: caste,
      initialPos: savedPos
        ? [
            Math.max(-maxHalfX, Math.min(maxHalfX, savedPos[0])),
            Math.max(-4.0, Math.min(4.0, savedPos[1])),
          ]
        : defaultPos,
    };
  });
}

export function buildTechVenueCharacterTokens(
  spec: TechDistrictSpec,
  venue: TechVenueDef,
  locations: MapLocation[],
  characters: Character[],
  gmMode: boolean,
  savedCoords: SavedCharCoordsMap
): RealScaleCharacterToken[] {
  const direct = getCharsDirectAtNode(characters, spec.locationId);
  const pool = direct.length > 0 ? direct : getCharsInNodeAndSub(locations, characters, spec.locationId);
  const list = pool.length > 0 ? pool.slice(0, 4) : characters.slice(0, Math.min(3, characters.length));

  const sceneKey = `venue:${spec.locationId}:${venue.id}`;
  const saved = savedCoords[sceneKey] || {};
  const halfW = venue.interiorSize.w * 0.5 - 1.4;
  const halfD = venue.interiorSize.d * 0.5 - 1.4;
  const spawnSlots: [number, number][] = [
    [-2.0, 2.4],
    [1.8, 2.6],
    [-3.2, 0.8],
    [2.8, 0.6],
  ];

  return list.map((ch, idx) => {
    const caste = getVisibleCaste(ch, gmMode);
    const heightM = parseCharacterHeightMeters(ch);
    const savedPos = saved[ch.id];
    const slot = spawnSlots[idx % spawnSlots.length];
    return {
      character: ch,
      heightM,
      color: getCasteRingColor(caste),
      casteLabel: caste,
      initialPos: savedPos
        ? [
            Math.max(-halfW, Math.min(halfW, savedPos[0])),
            Math.max(-halfD, Math.min(halfD, savedPos[1])),
          ]
        : [
            Math.max(-halfW, Math.min(halfW, slot[0])),
            Math.max(-halfD, Math.min(halfD, slot[1])),
          ],
    };
  });
}
