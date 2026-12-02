import type { SmallPropCategory } from '../types/world';

export interface SmallPropCatalogItem {
  id: string;
  name: string;
  category: SmallPropCategory;
  accentColor: string;
  desc: string;
  actionLabel: string;
  resetLabel: string;
  activeFeedback: string;
  resetFeedback: string;
}

export interface FurnitureStorageSpec {
  label: string;
  capacity: number;
  mode: 'drawer' | 'cabinet' | 'surface';
}

export const SMALL_PROP_CATEGORIES: { id: SmallPropCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'medical', label: 'Y tế & EABO' },
  { id: 'food', label: 'Bánh & Trà' },
  { id: 'tech', label: 'Công nghệ' },
  { id: 'personal', label: 'Cá nhân' },
];

export const SMALL_PROP_CATALOG: SmallPropCatalogItem[] = [
  // === MEDICAL & EABO ===
  {
    id: 'prop-suppressant-syringe',
    name: 'Ống tiêm Thuốc ức chế',
    category: 'medical',
    accentColor: '#38bdf8',
    desc: 'Ống tiêm tự động chứa dung dịch ức chế pheromone cấp tốc nồng độ cao.',
    actionLabel: 'Tiêm thuốc',
    resetLabel: 'Nạp lại ống mới',
    activeFeedback: 'Đã tiêm 1 liều thuốc ức chế — nhịp sinh học và pheromone dịu lại ngay.',
    resetFeedback: 'Đã thay ống tiêm thuốc ức chế mới đầy dung dịch.',
  },
  {
    id: 'prop-pheromone-vial',
    name: 'Lọ Tinh chất Pheromone',
    category: 'medical',
    accentColor: '#f472b6',
    desc: 'Lọ pha lê nhỏ lưu giữ mẫu hương trấn an hoặc thuốc xịt che mùi cá nhân.',
    actionLabel: 'Mở nắp ngửi',
    resetLabel: 'Đậy kín nắp',
    activeFeedback: 'Đã mở nắp lọ tinh chất — làn hương dịu nhẹ lan tỏa trong không khí.',
    resetFeedback: 'Đã đậy kín nắp lọ tinh chất để giữ mùi.',
  },
  {
    id: 'prop-blocker-collar',
    name: 'Vòng cổ Chống cắn',
    category: 'medical',
    accentColor: '#f5c542',
    desc: 'Vòng cổ hợp kim sinh trắc bảo vệ tuyến thể sau gáy có đèn báo khóa.',
    actionLabel: 'Kích hoạt khóa',
    resetLabel: 'Mở chốt vòng cổ',
    activeFeedback: 'Đèn sinh trắc vòng cổ bật xanh — chốt bảo vệ tuyến thể đã sẵn sàng.',
    resetFeedback: 'Đã tháo chốt vòng cổ đặt lại ngay ngắn.',
  },

  // === FOOD & TEA ===
  {
    id: 'prop-macaron-box',
    name: 'Đĩa Bánh Macaron Hoàng gia',
    category: 'food',
    accentColor: '#f472b6',
    desc: 'Đĩa sứ viền vàng xếp bánh macaron vị dâu tây, matcha và vani thơm ngọt.',
    actionLabel: 'Ăn bánh ngọt',
    resetLabel: 'Bày thêm bánh mới',
    activeFeedback: 'Vị dâu tây và kem bơ tan nhẹ — thưởng thức bánh ngọt thật thư giãn!',
    resetFeedback: 'Đã bày thêm đĩa bánh macaron mới đầy đặn.',
  },
  {
    id: 'prop-strawberry-cake',
    name: 'Bánh Kem Dâu Tây',
    category: 'food',
    accentColor: '#fb7185',
    desc: 'Miếng bánh gato kem tươi mềm mịn điểm trái dâu đỏ mọng trên đỉnh.',
    actionLabel: 'Thưởng thức bánh',
    resetLabel: 'Lấy phần bánh mới',
    activeFeedback: 'Đã thưởng thức miếng bánh kem dâu tây ngọt thanh mát lạnh!',
    resetFeedback: 'Đã chuẩn bị phần bánh kem dâu tây mới tinh.',
  },
  {
    id: 'prop-hot-tea',
    name: 'Tách Trà Đen Bá tước',
    category: 'food',
    accentColor: '#d97706',
    desc: 'Tách trà sứ trắng còn ấm nóng phảng phất mùi cam bergamot dịu nhẹ.',
    actionLabel: 'Nhấp ngụm trà',
    resetLabel: 'Rót thêm trà nóng',
    activeFeedback: 'Hơi trà ấm áp thoang thoảng mùi trà đen làm tinh thần thư thái.',
    resetFeedback: 'Đã rót thêm tách trà nóng mới bốc khói nhẹ.',
  },

  // === TECH ===
  {
    id: 'prop-quantum-pad',
    name: 'Máy tính bảng Quang Não',
    category: 'tech',
    accentColor: '#22d3ee',
    desc: 'Thiết bị cầm tay hiển thị tin nhắn Tinh Võng, lịch học và sơ đồ chiến thuật.',
    actionLabel: 'Bật màn hình',
    resetLabel: 'Tắt màn hình',
    activeFeedback: 'Màn hình Quang Não sáng lên: hiển thị 3 tin nhắn mới từ Tinh Võng.',
    resetFeedback: 'Đã tắt màn hình máy tính bảng Quang Não sang chế độ nghỉ.',
  },
  {
    id: 'prop-holo-chip',
    name: 'Chip Dữ liệu Mã hóa',
    category: 'tech',
    accentColor: '#34d399',
    desc: 'Tinh thể lưu trữ dữ liệu bảo mật cấp S phát ánh sáng lục lam khi giải mã.',
    actionLabel: 'Giải mã chip',
    resetLabel: 'Khóa dữ liệu',
    activeFeedback: 'Chip dữ liệu sáng rực — đã giải mã bản đồ tọa độ và hồ sơ mật.',
    resetFeedback: 'Đã khóa mã hóa lại chip dữ liệu an toàn.',
  },
  {
    id: 'prop-mini-drone',
    name: 'Drone Trinh sát Mini',
    category: 'tech',
    accentColor: '#fbbf24',
    desc: 'Thiết bị bay 4 cánh mini dùng để trinh sát hành lang hoặc giao tin nhắn.',
    actionLabel: 'Cho bay lơ lửng',
    resetLabel: 'Hạ cánh tắt máy',
    activeFeedback: 'Cánh quạt mini khởi động — drone bay lơ lửng quét cảm biến quanh phòng!',
    resetFeedback: 'Drone trinh sát đã hạ cánh gọn gàng về vị trí cũ.',
  },
  {
    id: 'prop-vr-visor',
    name: 'Kính Mô phỏng Cơ giáp',
    category: 'tech',
    accentColor: '#818cf8',
    desc: 'Kính thực tế ảo đồng bộ tinh thần lực để luyện lái Cơ giáp ngay tại phòng.',
    actionLabel: 'Bật mô phỏng VR',
    resetLabel: 'Tắt kính VR',
    activeFeedback: 'Mắt kính sáng xanh — giao diện buồng lái Cơ giáp đang sẵn sàng!',
    resetFeedback: 'Đã ngắt kết nối kính mô phỏng Cơ giáp.',
  },
  {
    id: 'prop-headphones',
    name: 'Tai nghe Không dây',
    category: 'tech',
    accentColor: '#a855f7',
    desc: 'Tai nghe chụp tai chống ồn cao cấp phát nhạc giao hưởng và âm thanh trắng.',
    actionLabel: 'Phát nhạc đêm',
    resetLabel: 'Tạm dừng nhạc',
    activeFeedback: 'Đèn viền tai nghe sáng dịu — giai điệu giao hưởng tinh hà vang lên.',
    resetFeedback: 'Đã tạm dừng phát nhạc trên tai nghe.',
  },

  // === PERSONAL ===
  {
    id: 'prop-diary',
    name: 'Sổ Nhật ký Khóa tay',
    category: 'personal',
    accentColor: '#e11d48',
    desc: 'Cuốn sổ bìa da viền vàng ghi lại những bí mật và dòng tâm sự hằng ngày.',
    actionLabel: 'Mở sổ đọc',
    resetLabel: 'Gấp sổ lại',
    activeFeedback: 'Đã mở trang nhật ký viết tay với dòng ghi chú mới nhất.',
    resetFeedback: 'Đã gấp cuốn sổ nhật ký và gài khóa cẩn thận.',
  },
  {
    id: 'prop-perfume',
    name: 'Lọ Nước hoa Tinh thể',
    category: 'personal',
    accentColor: '#c084fc',
    desc: 'Chai nước hoa pha lê cắt giác sang trọng với vòi xịt mạ vàng.',
    actionLabel: 'Xịt nước hoa',
    resetLabel: 'Cất lọ gọn gàng',
    activeFeedback: 'Làn sương nước hoa hương tuyết tùng và hoa trắng tỏa ra thoang thoảng.',
    resetFeedback: 'Đã đóng nắp lọ nước hoa tinh thể.',
  },
  {
    id: 'prop-star-medal',
    name: 'Huân chương Đế Tinh',
    category: 'personal',
    accentColor: '#f5c542',
    desc: 'Hộp nhung đỏ đựng huân chương ngôi sao vàng vinh danh thành tích xuất sắc.',
    actionLabel: 'Mở hộp ngắm',
    resetLabel: 'Đóng hộp nhung',
    activeFeedback: 'Hộp nhung mở ra — ánh vàng huân chương Đế Tinh lấp lánh rực rỡ.',
    resetFeedback: 'Đã khép lại hộp nhung bảo quản huân chương.',
  },
  {
    id: 'prop-love-letter',
    name: 'Phong thư Niêm phong Sáp',
    category: 'personal',
    accentColor: '#f43f5e',
    desc: 'Bức thư giấy kem đóng dấu sáp đỏ gửi riêng từ một người đặc biệt.',
    actionLabel: 'Mở thư đọc',
    resetLabel: 'Cất vào phong bì',
    activeFeedback: 'Đã mở bức thư viết tay thơm nhẹ mùi mực cổ điển để đọc lại.',
    resetFeedback: 'Đã gấp gọn lá thư cất lại vào phong bì sáp đỏ.',
  },
  {
    id: 'prop-plush-bunny',
    name: 'Gấu bông Thỏ Mini',
    category: 'personal',
    accentColor: '#f9a8d4',
    desc: 'Chú thỏ bông tai dài mềm mại buộc nơ lụa đặt cạnh gối hoặc trong ngăn tủ.',
    actionLabel: 'Nựng gấu bông',
    resetLabel: 'Đặt lại ngay ngắn',
    activeFeedback: 'Mềm mại và ấm áp — cảm giác căng thẳng dịu đi thấy rõ!',
    resetFeedback: 'Đã chỉnh lại nơ cho chú thỏ bông mini.',
  },
];

export const SMALL_PROP_BY_ID: Record<string, SmallPropCatalogItem> = Object.fromEntries(
  SMALL_PROP_CATALOG.map((p) => [p.id, p])
);

export const FURNITURE_PROP_STORAGE: Record<string, FurnitureStorageSpec> = {
  nightstand: { label: 'Ngăn kéo tủ đầu giường', capacity: 3, mode: 'drawer' },
  'dresser-chest': { label: 'Ngăn kéo tủ 4 tầng', capacity: 4, mode: 'drawer' },
  'desk-study': { label: 'Ngăn kéo bàn học', capacity: 4, mode: 'drawer' },
  'desk-holo': { label: 'Khay & mặt bàn Quang Não', capacity: 4, mode: 'drawer' },
  'vanity-mirror': { label: 'Ngăn kéo bàn trang điểm', capacity: 4, mode: 'drawer' },
  bookshelf: { label: 'Hộc tài liệu đáy kệ', capacity: 4, mode: 'drawer' },
  'tea-cart': { label: 'Khay xe đẩy trà bánh', capacity: 4, mode: 'drawer' },
  'bed-single': { label: 'Hộc kéo gầm giường', capacity: 4, mode: 'drawer' },
  'bed-bunk': { label: 'Hộc kéo gầm giường tầng', capacity: 4, mode: 'drawer' },
  'wardrobe-glass': { label: 'Ngăn tủ quần áo kính', capacity: 4, mode: 'cabinet' },
  'display-safe': { label: 'Ngăn bên trong két sắt', capacity: 3, mode: 'cabinet' },
  'med-suppressor': { label: 'Khay lạnh tủ thuốc', capacity: 4, mode: 'cabinet' },
  'mini-bar': { label: 'Ngăn tủ lạnh mini', capacity: 4, mode: 'cabinet' },
  'mecha-rack': { label: 'Bệ trưng bày tủ kính', capacity: 3, mode: 'cabinet' },
  'shoe-coat-rack': { label: 'Hộc tủ giày & kệ trên', capacity: 3, mode: 'cabinet' },
  'weapon-rack': { label: 'Hộc phụ kiện dưới giá', capacity: 3, mode: 'drawer' },
  'coffee-table': { label: 'Mặt bàn trà pha lê', capacity: 4, mode: 'surface' },
  'desk-kotatsu': { label: 'Mặt bàn sưởi Kotatsu', capacity: 4, mode: 'surface' },
  'bed-king': { label: 'Khay điểm tâm trên giường', capacity: 3, mode: 'surface' },
  'bed-loft-desk': { label: 'Ngăn bàn học gầm gác xép', capacity: 4, mode: 'drawer' },
  'easel-art': { label: 'Khay họa cụ giá vẽ', capacity: 2, mode: 'surface' },
  'workbench-mecha': { label: 'Hộc dụng cụ bàn chế tạo', capacity: 4, mode: 'drawer' },
  'cabinet-curio': { label: 'Ngăn trưng bày tủ kính cổ vật', capacity: 4, mode: 'cabinet' },
  'coffee-bar-espresso': { label: 'Ngăn tủ bánh & quầy cà phê', capacity: 4, mode: 'cabinet' },
  'aroma-fountain': { label: 'Khay tinh dầu đài phun hương', capacity: 2, mode: 'surface' },
};

export function getFurnitureStorageSpec(catalogId: string): FurnitureStorageSpec | null {
  return FURNITURE_PROP_STORAGE[catalogId] || null;
}
