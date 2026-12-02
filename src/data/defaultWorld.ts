import type { Season, WorldData } from '../types/world';

export const STORAGE_KEY = 'star_empire_eabo_world_v1';

export const SCENT_POOL: string[] = [
  // Trái cây
  'Cam Bergamot Lạnh',
  'Đào Chín Mọng',
  'Táo Xanh Tươi',
  'Việt Quất Rừng',
  'Chanh Dây Chua Thanh',
  // Đồ uống & Thực phẩm
  'Sữa Dâu Tây',
  'Cacao Sữa Ấm',
  'Rượu Rum Ủ Lâu Năm',
  'Whiskey Khói Than',
  'Trà Đen Đắng',
  'Đường Kéo Ngọt Ngào',
  'Rượu Vodka Băng Giá',
  'Cà Phê Rang Cháy',
  // Gỗ
  'Gỗ Tuyết Tùng Đông Cứng',
  'Trầm Hương Ngạt Thở',
  'Gỗ Đàn Hương Cổ Thụ',
  'Gỗ Thông Tuyết Phủ',
  'Gỗ Gụ Đỏ Thẫm',
  // Thảo mộc
  'Bạc Hà Nghiền Nát',
  'Lá Hương Thảo Khô',
  'Bạch Đàn Lạnh',
  'Lá Xô Thơm Đắng',
  // Hoa
  'Hoa Hồng Gai Dại',
  'Hoa Nhài Đêm',
  'Hoa Sen Tuyết',
  'Hoa Lan Huyết',
  'Hoa Diên Vĩ Tím',
  // Nguyên tố & Trừu tượng
  'Gió Biển Mặn Mòi',
  'Đất Ẩm Sau Mưa (Petrichor)',
  'Tro Tàn Cháy Xém',
  'Dầu Gió Bạc Hà',
  'Mùi Ozone Sấm Sét',
  'Muối Biển Khô',
];

export const FORTUNE_TABLE: Record<number, { label: string; desc: string }> = {
  10: {
    label: '10 - Đại Cát',
    desc: 'Thời tiết hoàn hảo, đồng bộ cơ giáp bùng nổ, nhặt được vật liệu hiếm, trưởng quan bất ngờ dễ tính.',
  },
  9: {
    label: '9 - Trung Cát',
    desc: 'Mọi việc trôi chảy, trùng hợp may mắn nhỏ, cảm nhận tinh thần lực mượt mà.',
  },
  8: {
    label: '8 - Tiểu Cát',
    desc: 'Một ngày học tập và huấn luyện năng suất, thuận lợi.',
  },
  7: {
    label: '7 - Tiểu Cát',
    desc: 'Khí hậu ôn hòa, giao tiếp ổn định, không có trở ngại đáng kể.',
  },
  6: {
    label: '6 - Bình',
    desc: 'Một ngày bình thường đúng nghĩa tại Đế Quốc Tinh Tế.',
  },
  5: {
    label: '5 - Bình',
    desc: 'Không có biến cố đặc biệt, mọi lịch trình diễn ra đúng giờ.',
  },
  4: {
    label: '4 - Tiểu Hung',
    desc: 'Rắc rối nhỏ: Quang não chập chờn, kiểm tra đột xuất, hoặc dịch dinh dưỡng khó nuốt.',
  },
  3: {
    label: '3 - Tiểu Hung',
    desc: 'Thiết bị giới hạn an toàn trong buồng tập giật nhẹ, lịch trình bị trễ.',
  },
  2: {
    label: '2 - Tiểu Hung',
    desc: 'Va chạm lời nói khó chịu với kẻ đối nghịch hoặc kẹt xe phi hành khí.',
  },
  1: {
    label: '1 - Đại Hung',
    desc: 'Thảm họa tiềm tàng: Bất thường thời tiết cực đoan, cơ giáp hỏng hóc, Trùng tộc tập kích hoặc bị phe đối địch gài bẫy!',
  },
};

export const SEASONS_ORDER: Season[] = ['Xuân', 'Hè', 'Thu', 'Đông'];

export const SEASON_DETAILS: Record<Season, string> = {
  Xuân: 'Xuân (Lễ hội Tinh tú / Trùng tộc sinh sản)',
  Hè: 'Hè (Bão bức xạ / Thực tập Năm 3)',
  Thu: 'Thu (Giải đấu Liên Học viện / Lễ Tưởng niệm)',
  Đông: 'Đông (Bão tuyết đóng băng / Lễ hội Neon Băng)',
};

export const TIME_PHASES: string[] = [
  'Sáng (06:00 - 11:59)',
  'Chiều (12:00 - 17:59)',
  'Tối (18:00 - 23:59)',
  'Đêm khuya (00:00 - 05:59)',
];

export const STAGE_LABELS: string[] = [
  'Không áp dụng',
  'GĐ 1: Sự Lịch thiệp Xa cách',
  'GĐ 2: Dò xét & Thử thách',
  'GĐ 3: Giằng xé & Kéo đẩy',
  'GĐ 4: Thói quen & Đồng minh',
  'GĐ 5: Tri kỷ Trăm năm',
];

export const RELATIONSHIP_TYPES: string[] = [
  'Đồng đội / Đồng minh',
  'Hôn ước / Liên hôn',
  'Tình cảm / Tri kỷ',
  'Đánh dấu Tạm thời',
  'Đánh dấu Vĩnh viễn',
  'Đối thủ / Thù địch',
  'Đã có chủ / Miễn nhiễm',
  'Bí mật / Thao túng',
];

export const DEPARTMENTS: string[] = [
  'Không thuộc Học viện',
  'Khoa Chỉ Huy',
  'Khoa Cơ Giáp',
  'Khoa Chế Tạo',
  'Khoa Hỗ Trợ & Y Tế',
  'Khối Văn Hóa',
  'Quân đội Tiền tuyến',
  'Hoàng thất & Chính trị',
  'Chợ Đen & Trường Đấu',
  'Dân sự / Giải trí / Streamer',
];

export const TRUE_CASTES: string[] = [
  'Alpha',
  'Beta',
  'Omega',
  'Enigma',
  'Chưa phân hóa',
  'Trùng Tộc Cao Cấp',
  'Trùng Vương',
];

export const DIFF_STATUSES: string[] = [
  'Đã phân hóa (18 tuổi)',
  'Chưa phân hóa (<18 tuổi)',
  'Phân hóa muộn (20-25 tuổi)',
  'Bất thường / Bí mật',
];

export const MORPHOLOGIES: string[] = [
  'Tương xứng tiêu chuẩn',
  'Omega vai u thịt bắp (2m, sẹo, mùi ngọt)',
  'Alpha/Enigma ốm yếu mảnh mai (áp lực cực mạnh)',
  'Hoàn mỹ không tì vết (Quý tộc / Hiệu ứng thung lũng kỳ lạ)',
  'Khác',
];

export const MARK_STATUSES: string[] = [
  'Chưa đánh dấu',
  'Đánh dấu tạm thời',
  'Đánh dấu vĩnh viễn',
  'Sụp đổ tuyến thể',
  'Không có tuyến thể (Beta)',
];

export const MENTAL_GRADES: string[] = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];

export const MENTAL_STATES: string[] = [
  'Ổn định',
  'Căng thẳng / Mệt mỏi',
  'Tiền Bạo động Tinh thần',
  'Đang Bạo động Tinh thần',
];

export const MECHA_TIERS: string[] = [
  'Không có',
  'C',
  'B',
  'A',
  'S',
  'SS/SSS (Thần Cấp)',
];

export const ARCHETYPES: string[] = [
  'Trụ cột Kiệt sức (ISTJ/ESTJ)',
  'Công chức Chán đời (INTP)',
  'Kẻ Phá đám Thiên tài (ENTP)',
  'Cún Vàng Tiên phong (ESFP)',
  'Sĩ quan Đa nghi (INTJ)',
  'Người Mệt mỏi Lịch thiệp (ISFJ)',
  'Ký sinh Vô tư (ISFP)',
  'Bạch Liên Hoa Tuyệt đối (INFJ)',
  'Dịu dàng Phổ quát (ENFJ)',
  'Thiên thần Ngây thơ (ESFJ/ENFP)',
  'Át chủ bài Đổ vỡ (Broken Ace)',
  'Quý tộc Tôn thờ / Thâm tình',
];

export function getDefaultWorld(): WorldData {
  return {
    chronos: { day: 1, season: 'Xuân', phase: 'Sáng (06:00 - 11:59)', fortune: 6 },
    factions: [
      { id: 'hoang-that', name: 'Hoàng Thất Đế Quốc', icon: '👑', color: '#f5c542', hq: 'hoang-cung', desc: 'Đỉnh cao quyền lực tối thượng tại Đế Tinh. Nắm giữ Hạm đội Cận vệ và Cục Thẩm định Tương thích Gen nhằm bảo tồn huyết thống đỉnh cao.' },
      { id: 'lavigne', name: 'Gia tộc Lavigne', icon: '⚜️', color: '#3b82f6', hq: 'phu-lavigne', desc: 'Một trong Tứ Đại Gia Tộc cổ xưa. Nổi tiếng với các chỉ huy chiến lược có Tinh thần lực cấp cao và mạng lưới chính trị khép kín.' },
      { id: 'bernard', name: 'Gia tộc Bernard', icon: '🛡️', color: '#ef4444', hq: 'phu-bernard', desc: 'Gia tộc võ tướng trong Tứ Đại Gia Tộc, sản sinh ra nhiều phi công Cơ giáp hạng nặng và tướng lĩnh Tiền tuyến.' },
      { id: 'rousseau', name: 'Gia tộc Rousseau', icon: '🌿', color: '#10b981', hq: 'phu-rousseau', desc: 'Nắm giữ độc quyền ngành Dược phẩm Sinh học, sản xuất thuốc ức chế EABO hợp pháp và bệnh viện quân y.' },
      { id: 'auclair', name: 'Gia tộc Auclair', icon: '💠', color: '#a855f7', hq: 'phu-auclair', desc: 'Gia tộc nắm giữ hạ tầng Mạng lưới Quang Não, công nghệ Áp súc Không gian và thông tin tình báo Đế Quốc.' },
      { id: 'quan-doi', name: 'Quân đội & Hạm đội Đế Quốc', icon: '🚀', color: '#06b6d4', hq: 'ky-ham-de-quoc', desc: 'Lực lượng nòng cốt chiến đấu tại Tiền tuyến Vùng Đỏ, bảo vệ khiên phòng thủ Đế Tinh và trấn áp Vành đai ngoài.' },
      { id: 'prenn', name: 'Học viện Prenn', icon: '🏛️', color: '#38bdf8', hq: 'hoc-vien-prenn', desc: 'Học viện danh giá bậc nhất Đế Tinh, chia làm Khối Quân sự (4 khoa) và Khối Văn hóa. Nơi ươm mầm thiên tài và những mối tình thanh xuân.' },
      { id: 'lierre', name: 'Học viện Lierre', icon: '🔬', color: '#14b8a6', hq: 'hoc-vien-lierre', desc: 'Học viện tinh hoa dành riêng cho các Beta xuất sắc, chứng minh trí tuệ và quyền lực hệ thống không thua kém Alpha.' },
      { id: 'bouclier', name: 'Học viện Quân sự Bouclier', icon: '⚔️', color: '#f97316', hq: 'hoc-vien-bouclier', desc: 'Học viện quân sự thuần túy hà khắc nhất, tập trung vào phòng thủ chiến thuật và huấn luyện thể chất tàn khốc.' },
      { id: 'ngam', name: 'Thế lực Ngầm & Trường Đấu', icon: '🎭', color: '#e11d48', hq: 'san-dau-sinh-tu', desc: 'Hoạt động tại Tầng dưới Đế Tinh và Vệ tinh Vô Pháp. Nơi giới quý tộc cá cược sinh mạng học viên nghèo và buôn thuốc ức chế chợ đen.' },
      { id: 'dan-thuong', name: 'Dân sự / Tập đoàn / Giải trí', icon: '📡', color: '#94a3b8', hq: 'do-thi-tang-tren', desc: '60% xã hội vận hành bằng công việc 9-5, livestream Quang Não, Idol ảo/thật, E-sports cơ giáp và ẩm thực đường phố.' },
      { id: 'vanh-dai', name: 'Phe Bất mãn Vành đai Ngoài', icon: '🔥', color: '#d97706', hq: 'khu-dan-cu-vanh-dai', desc: 'Các thuộc địa bị Đế Tinh cắt nguồn cung từ 5 năm trước, âm ỉ phong trào phản kháng và buôn lậu lõi cơ giáp.' },
      { id: 'trung-toc', name: 'Trùng Tộc (Zerg Swarm)', icon: '🕷️', color: '#9333ea', hq: 'vuc-tham-trung-sao', desc: 'Thảm họa vũ trụ tiến hóa không ngừng. Trùng tộc Cao cấp và Trùng Vương có ngoại hình, máu đỏ, nhiệt độ và pheromone giống hệt con người.' },
    ],
    locations: [
      // === LAYER 1: GALACTIC ===
      { id: 'de-tinh', parentId: null, layer: 1, name: 'Đế Tinh (Imperial Capital)', subtitle: 'Trung tâm Quyền lực & Khiên Bất Khả Xâm Phạm', icon: '🌍', factionId: 'hoang-that', danger: 'safe', x: 740, y: 490, zoneLabel: 'Vùng Lõi An Toàn', routesTo: ['hanh-tinh-thuc-tap', 'hanh-tinh-nghi-duong', 've-tinh-vo-phap', 'vanh-dai-ngoai'], desc: 'Đỉnh cao của Thời đại Tinh tế. Bầu trời đầy phi hành khí hào nhoáng, các tòa tháp kính và quảng cáo hologram. Được bảo vệ tuyệt đối bởi Hạm đội Hoàng gia và Khiên hành tinh.' },
      { id: 'hanh-tinh-thuc-tap', parentId: null, layer: 1, name: 'Hành tinh Thực địa M-09', subtitle: 'Bãi Thực tập Năm 3 (Bán An Toàn)', icon: '🪐', factionId: 'prenn', danger: 'semi', x: 420, y: 240, zoneLabel: 'Vùng Huấn Luyện', routesTo: ['de-tinh'], desc: 'Hành tinh rừng rậm dùng cho kỳ Thực tập Thực địa Năm 3 của các Học viện. Thả đầy robot Trùng tộc giả lập, dưới sự giám sát của tàu giáo viên — nhưng đôi khi xuất hiện vết nứt bất thường.' },
      { id: 'hanh-tinh-nghi-duong', parentId: null, layer: 1, name: 'Hành tinh Đại dương Azurea', subtitle: 'Thiên đường Nghỉ dưỡng Quý tộc', icon: '🌊', factionId: 'hoang-that', danger: 'safe', x: 370, y: 740, zoneLabel: 'Vùng Lõi An Toàn', routesTo: ['de-tinh'], desc: 'Hành tinh biển xanh nguyên sơ, nơi Tứ Đại Gia Tộc và giới thượng lưu đổ về tránh nóng mỗi mùa Hè trên những chiếc phi hành khí siêu sang.' },
      { id: 've-tinh-vo-phap', parentId: null, layer: 1, name: 'Vệ tinh Vô Pháp K-47', subtitle: 'Chợ Đen & Trường Đấu Ngoài Luật', icon: '🌑', factionId: 'ngam', danger: 'lawless', x: 1050, y: 230, zoneLabel: 'Vùng Xám Ngoài Luật', routesTo: ['de-tinh', 'tien-tuyen'], desc: 'Trạm vệ tinh không chịu sự kiểm soát trực tiếp của luật Đế quốc. Thiên đường của kẻ buôn lậu lõi cơ giáp, tin tặc Quang não và sàn đấu sinh tử.' },
      { id: 'vanh-dai-ngoai', parentId: null, layer: 1, name: 'Vành đai Ngoài (Outer Rim)', subtitle: 'Thuộc địa Khai khoáng & Nổi dậy Ngầm', icon: '☄️', factionId: 'vanh-dai', danger: 'semi', x: 1090, y: 730, zoneLabel: 'Biên Giới Khắc Nghiệt', routesTo: ['de-tinh', 'tien-tuyen'], desc: 'Vùng biên bị Đế Tinh cắt giảm đường tiếp tế dinh dưỡng nhiều năm trước. Thường xuyên xảy ra đụng độ lẻ tẻ với Trùng tộc Trung cấp và các nhóm phản kháng.' },
      { id: 'tien-tuyen', parentId: null, layer: 1, name: 'Tiền tuyến Vùng Đỏ (Red Zone)', subtitle: 'Cối Xay Thịt Vũ Trụ', icon: '💥', factionId: 'quan-doi', danger: 'red', x: 1380, y: 470, zoneLabel: 'Vùng Chiến Sự Tuyệt Đối', routesTo: ['ve-tinh-vo-phap', 'vanh-dai-ngoai'], desc: 'Không có hào quang nhân vật chính ở đây. Biển Trùng tộc vô tận, mưa axit và những trận chiến cơ giáp tàn khốc cướp đi sinh mạng hàng vạn binh sĩ mỗi mùa.' },

      // === LAYER 2: ĐẾ TINH ===
      { id: 'hoang-cung', parentId: 'de-tinh', layer: 2, name: 'Hoàng Cung Đế Quốc', subtitle: 'Trung tâm Tối cao & Cục Xét nghiệm Gen', icon: '👑', factionId: 'hoang-that', danger: 'safe', x: 800, y: 190, zoneLabel: 'Khu Hoàng Gia', routesTo: ['khu-tu-dai', 'hoc-vien-prenn', 'do-thi-tang-tren'], desc: 'Cung điện tráng lệ được bảo vệ bởi Đội Cận vệ Hoàng gia. Nơi định đoạt vận mệnh chính trị và những cuộc liên hôn ép buộc dựa trên xét nghiệm tương thích Gen.' },
      { id: 'khu-tu-dai', parentId: 'de-tinh', layer: 2, name: 'Khu Tứ Đại Gia Tộc', subtitle: 'Lavigne · Bernard · Rousseau · Auclair', icon: '🏰', factionId: 'lavigne', danger: 'safe', x: 460, y: 290, zoneLabel: 'Khu Quý Tộc Cổ Xưa', routesTo: ['hoang-cung', 'do-thi-tang-tren', 'hoc-vien-bouclier'], desc: 'Quần thể dinh thự biệt lập với công nghệ an ninh tối tân. Đằng sau vẻ xa hoa là những toan tính thừa kế, sự cô độc và các khuyết tật di truyền giấu kín.' },
      { id: 'hoc-vien-prenn', parentId: 'de-tinh', layer: 2, name: 'Học viện Prenn', subtitle: 'Đệ nhất Học viện (Quân sự & Văn hóa)', icon: '🏛️', factionId: 'prenn', danger: 'safe', x: 1130, y: 300, zoneLabel: 'Khu Giáo Dục Tinh Hoa', routesTo: ['hoang-cung', 'do-thi-tang-tren', 'hoc-vien-lierre'], desc: 'Học viện lớn và danh giá nhất Đế Tinh. Sinh viên học tập, ăn căng tin, trêu chọc nhau trong không khí thanh xuân vườn trường yên bình trước khi ra chiến trường.' },
      { id: 'hoc-vien-lierre', parentId: 'de-tinh', layer: 2, name: 'Học viện Lierre', subtitle: 'Thành trì Tinh hoa của Giới Beta', icon: '🔬', factionId: 'lierre', danger: 'safe', x: 1210, y: 590, zoneLabel: 'Khu Học Thuật Beta', routesTo: ['hoc-vien-prenn', 'do-thi-tang-tren'], desc: 'Học viện chuyên đào tạo các Beta kiệt xuất về kỹ thuật, kinh tế và quản trị, khẳng định vị thế không thể thay thế trong bộ máy Đế quốc.' },
      { id: 'hoc-vien-bouclier', parentId: 'de-tinh', layer: 2, name: 'Học viện Quân sự Bouclier', subtitle: 'Lò Luyện Thiết Giáp & Thực chiến', icon: '⚔️', factionId: 'bouclier', danger: 'safe', x: 420, y: 580, zoneLabel: 'Khu Quân Sự Khắc Nghiệt', routesTo: ['khu-tu-dai', 'do-thi-tang-tren', 'cang-vu-tru-trung-tam'], desc: 'Học viện quân sự thuần túy nổi tiếng với kỷ luật thép, bài tập trọng lực cao và thái độ cạnh tranh nảy lửa trong Giải đấu Liên Học viện.' },
      { id: 'do-thi-tang-tren', parentId: 'de-tinh', layer: 2, name: 'Đô thị Tầng trên', subtitle: '10 Phân khu Đô thị · Giải trí · Tài chính · Y tế · Vườn Treo & Phố Ẩm thực', icon: '🏙️', factionId: 'dan-thuong', danger: 'safe', x: 800, y: 490, zoneLabel: 'Đại Đô Thị Đế Đô (10 Khu)', routesTo: ['hoang-cung', 'khu-tu-dai', 'hoc-vien-prenn', 'hoc-vien-lierre', 'hoc-vien-bouclier', 'khu-tang-duoi'], desc: 'Đô thị phồn hoa bậc nhất Đế Tinh trải rộng qua 10 khu chức năng: từ Tháp Idol, Đấu trường E-Sports Cơ giáp, Sàn Tài chính, Bệnh viện Sinh học, Công viên Vườn Treo, Nhà hát Pha lê cho đến Đại lộ Hologram sầm uất.' },
      { id: 'cang-vu-tru-trung-tam', parentId: 'de-tinh', layer: 2, name: 'Cảng Tinh Hạm Trung tâm', subtitle: 'Cổng Bước Nhảy Không Gian', icon: '🛫', factionId: 'quan-doi', danger: 'safe', x: 190, y: 430, zoneLabel: 'Cửa Ngõ Quỹ Đạo', routesTo: ['hoc-vien-bouclier', 'khu-tu-dai'], desc: 'Nơi cập bến của các Tinh hạm viễn chinh khổng lồ thực hiện bước nhảy không gian kết nối Đế Tinh với toàn thiên hà.' },
      { id: 'khu-tang-duoi', parentId: 'de-tinh', layer: 2, name: 'Khu Tầng dưới & Đấu trường Ngầm', subtitle: 'Bí mật Công khai & Sàn Đấu Sinh Tử', icon: '🕳️', factionId: 'ngam', danger: 'lawless', x: 800, y: 800, zoneLabel: 'Vùng Ngầm Tầng Sâu', routesTo: ['do-thi-tang-tren'], desc: 'Ẩn sâu dưới ánh hào quang Đế Tinh. Nơi sinh viên nghèo bán mạng trong cơ giáp để mua thuốc ức chế, giới quý tộc giấu mặt cá cược, và người dân ăn lẩu tổng hợp sưởi ấm mùa Đông.' },

      // === LAYER 3: HOÀNG CUNG ===
      { id: 'dai-sanh-hoang-gia', parentId: 'hoang-cung', layer: 3, name: 'Đại sảnh Hoàng gia', subtitle: 'Nơi tổ chức Yến tiệc & Thiết triều', icon: '🏛️', factionId: 'hoang-that', danger: 'safe', x: 800, y: 280, zoneLabel: 'Khu Nghi Lễ', routesTo: ['cuc-tham-dinh-gen', 'doanh-trai-can-ve'], desc: 'Mái vòm pha lê nhìn thẳng lên bầu trời sao. Nơi diễn ra các buổi dạ tiệc cuối năm và tuyên bố sắc phong chính thức.' },
      { id: 'cuc-tham-dinh-gen', parentId: 'hoang-cung', layer: 3, name: 'Cục Thẩm định Tương thích Gen', subtitle: 'Kho Dữ liệu DNA Toàn Đế Quốc', icon: '🧬', factionId: 'hoang-that', danger: 'safe', x: 480, y: 580, zoneLabel: 'Cơ Quan Tuyệt Mật', routesTo: ['dai-sanh-hoang-gia'], desc: 'Nơi quét cơ sở dữ liệu DNA của cả quý tộc lẫn dân thường để tìm kiếm cặp đôi tương thích sinh học cao, có thể thay đổi số phận một người chỉ sau một đêm.' },
      { id: 'doanh-trai-can-ve', parentId: 'hoang-cung', layer: 3, name: 'Doanh trại Cận vệ Hoàng gia', subtitle: 'Lực lượng Bảo vệ Nội đô', icon: '🛡️', factionId: 'hoang-that', danger: 'safe', x: 1120, y: 580, zoneLabel: 'Khu An Ninh', routesTo: ['dai-sanh-hoang-gia'], desc: 'Đội cận vệ tinh nhuệ nhất Đế Tinh, luôn giữ kỷ luật sắt và phản ứng trong tích tắc trước mọi mối đe dọa.' },

      // === LAYER 3: KHU TỨ ĐẠI GIA TỘC ===
      { id: 'phu-lavigne', parentId: 'khu-tu-dai', layer: 3, name: 'Phủ Gia tộc Lavigne', subtitle: 'Dinh thự Chiến lược & Hồ sơ Quân vụ', icon: '⚜️', factionId: 'lavigne', danger: 'safe', x: 440, y: 310, zoneLabel: 'Đông Bắc Khu Quý Tộc', routesTo: ['phu-bernard', 'phu-rousseau'], desc: 'Kiến trúc đá trắng cổ điển, thư phòng chất đầy báo cáo ngân sách hạm đội và sa bàn chiến thuật.' },
      { id: 'phu-bernard', parentId: 'khu-tu-dai', layer: 3, name: 'Phủ Gia tộc Bernard', subtitle: 'Dinh thự Võ tướng & Kho Cơ giáp Tư nhân', icon: '🛡️', factionId: 'bernard', danger: 'safe', x: 1160, y: 310, zoneLabel: 'Tây Bắc Khu Quý Tộc', routesTo: ['phu-lavigne', 'phu-auclair'], desc: 'Có bãi tập đấu kiếm và khoang bảo dưỡng cơ giáp riêng ngay trong khuôn viên gia tộc.' },
      { id: 'phu-rousseau', parentId: 'khu-tu-dai', layer: 3, name: 'Phủ Gia tộc Rousseau', subtitle: 'Viện Dược phẩm & Nhà kính Thực vật Cổ', icon: '🌿', factionId: 'rousseau', danger: 'safe', x: 440, y: 690, zoneLabel: 'Đông Nam Khu Quý Tộc', routesTo: ['phu-lavigne', 'phu-auclair'], desc: 'Trồng các loài thảo mộc quý hiếm từ thời Trái Đất cổ đại dùng để điều chế thuốc ức chế cao cấp.' },
      { id: 'phu-auclair', parentId: 'khu-tu-dai', layer: 3, name: 'Phủ Gia tộc Auclair', subtitle: 'Trung tâm Mật mã & Máy chủ Quang não', icon: '💠', factionId: 'auclair', danger: 'safe', x: 1160, y: 690, zoneLabel: 'Tây Nam Khu Quý Tộc', routesTo: ['phu-bernard', 'phu-rousseau'], desc: 'Dinh thự yên tĩnh đến mức đáng sợ, vận hành bởi hệ thống trí tuệ nhân tạo và tường lửa dày đặc.' },

      // === LAYER 3: HỌC VIỆN PRENN ===
      { id: 'prenn-chi-huy', parentId: 'hoc-vien-prenn', layer: 3, name: 'Khoa Chỉ Huy', subtitle: 'Phòng Sa bàn Quang não & Chiến thuật', icon: '🧭', factionId: 'prenn', danger: 'safe', x: 440, y: 260, zoneLabel: 'Khối Quân Sự', routesTo: ['prenn-co-giap', 'prenn-van-hoa'], desc: 'Bộ não của hạm đội tương lai. Yêu cầu Tinh thần lực và IQ cực cao, thường xuyên diễn ra các trận tập trận sa bàn căng thẳng.' },
      { id: 'prenn-co-giap', parentId: 'hoc-vien-prenn', layer: 3, name: 'Khoa Cơ Giáp', subtitle: 'Buồng Mô phỏng VR & Đấu trường Tập luyện', icon: '🤖', factionId: 'prenn', danger: 'safe', x: 800, y: 220, zoneLabel: 'Khối Quân Sự', routesTo: ['prenn-chi-huy', 'prenn-che-tao', 'prenn-ky-tuc-xa'], desc: 'Tiên phong chiến trường. Nơi quy tụ đông đảo các Alpha kiêu ngạo, ồn ào nhưng nhiệt huyết, lúc nào cũng nồng nặc mùi pheromone kiềm chế và thép nóng.' },
      { id: 'prenn-che-tao', parentId: 'hoc-vien-prenn', layer: 3, name: 'Khoa Chế Tạo', subtitle: 'Xưởng Cơ Giáp & Luyện kim Không gian', icon: '🔧', factionId: 'prenn', danger: 'safe', x: 1160, y: 270, zoneLabel: 'Khối Quân Sự', routesTo: ['prenn-co-giap', 'prenn-ho-tro'], desc: 'Tay dính đầy dầu mỡ và bụi kim loại. Địa bàn của các thiên tài Beta đam mê Giải phẫu Cơ giáp và sửa chữa khẩn cấp.' },
      { id: 'prenn-ho-tro', parentId: 'hoc-vien-prenn', layer: 3, name: 'Khoa Hỗ Trợ & Trung tâm Y tế', subtitle: 'Trị liệu Tinh thần lực & Hậu cần', icon: '🩺', factionId: 'prenn', danger: 'safe', x: 1150, y: 640, zoneLabel: 'Khối Quân Sự / Y Tế', routesTo: ['prenn-che-tao', 'prenn-ky-tuc-xa'], desc: 'Nơi tập trung nhiều Beta và các Omega công khai (đã uống thuốc ức chế). Thường bị dân Khoa Cơ giáp trêu là "bảo mẫu" nhưng thiếu họ là cả đội gục ngã.' },
      { id: 'prenn-van-hoa', parentId: 'hoc-vien-prenn', layer: 3, name: 'Khối Văn Hóa & Giảng đường', subtitle: 'Kinh tế · Văn hóa · Sinh hoạt Đại học', icon: '📚', factionId: 'prenn', danger: 'safe', x: 440, y: 640, zoneLabel: 'Khối Văn Hóa (An toàn)', routesTo: ['prenn-chi-huy', 'prenn-ky-tuc-xa'], desc: 'Hoạt động như một trường đại học hiện đại yên bình, tách biệt hoàn toàn với khói lửa chiến tranh.' },
      { id: 'prenn-ky-tuc-xa', parentId: 'hoc-vien-prenn', layer: 3, name: 'Quần thể Ký Túc Xá & Căng Tin', subtitle: '6 Phân khu Nội trú theo Phân loại Học sinh & Căng Tin Trung Tâm', icon: '🏘️', factionId: 'prenn', danger: 'safe', x: 800, y: 770, zoneLabel: 'Quần thể Nội trú (6 Phân khu)', routesTo: ['prenn-co-giap', 'prenn-ho-tro', 'prenn-van-hoa'], desc: 'Quần thể nội trú khép kín của Học viện Prenn, chia tách nghiêm ngặt thành 5 khu ký túc xá riêng theo thể chất/phân loại học sinh (Alpha, Beta, Omega, Chưa Phân hóa <18, VIP Quý tộc) nối với Căng Tin Trung Tâm.' },

      // === LAYER 4: QUẦN THỂ KÝ TÚC XÁ HỌC VIỆN PRENN (THEO PHÂN LOẠI HỌC SINH) ===
      { id: 'ktx-prenn-alpha', parentId: 'prenn-ky-tuc-xa', layer: 4, name: 'KTX Khu A · Học viên Alpha', subtitle: 'Nội trú Alpha Quân sự · Cách âm & Lọc Pheromone Áp suất Âm', icon: '🔴', factionId: 'prenn', danger: 'safe', x: 380, y: 270, zoneLabel: 'Ký túc xá Alpha', routesTo: ['ktx-prenn-cang-tin', 'ktx-prenn-beta'], desc: 'Dành riêng cho học viên Alpha đã phân hóa thuộc các khoa Chỉ huy, Cơ giáp và Chiến thuật. Trang bị vách cách âm 95dB, phòng đối kháng giải tỏa căng thẳng và buồng cách ly khẩn cấp khi xảy ra xung đột uy áp.' },
      { id: 'ktx-prenn-beta', parentId: 'prenn-ky-tuc-xa', layer: 4, name: 'KTX Khu B · Học viên Beta', subtitle: 'Nội trú Beta & Kỹ thuật · Xưởng Chế tạo Mini & Tự học 24/7', icon: '🟢', factionId: 'prenn', danger: 'safe', x: 800, y: 230, zoneLabel: 'Ký túc xá Beta', routesTo: ['ktx-prenn-alpha', 'ktx-prenn-cang-tin', 'ktx-prenn-quy-toc'], desc: 'Khu nội trú đông đúc và yên bình nhất Prenn dành cho học viên Beta Khối Quân sự và Khối Văn hóa. Không cần thiết bị áp chế pheromone nên có không gian sinh hoạt chung thoáng đãng và góc sửa chữa linh kiện mini.' },
      { id: 'ktx-prenn-omega', parentId: 'prenn-ky-tuc-xa', layer: 4, name: 'KTX Khu O · Học viên Omega', subtitle: 'Nội trú Omega Bảo mật Cấp S · Trạm Y tế Ức chế 24/7', icon: '🌸', factionId: 'prenn', danger: 'safe', x: 1220, y: 280, zoneLabel: 'Ký túc xá Omega (An ninh Cấp S)', routesTo: ['ktx-prenn-cang-tin', 'ktx-prenn-chua-phan-hoa'], desc: 'Khu nội trú bảo mật nghiêm ngặt bậc nhất học viện, cấm tuyệt đối Alpha tự ý xâm nhập. Tích hợp màng lọc sinh học ngăn rò rỉ mùi hương, trạm cấp phát thuốc ức chế 24/7 và phòng nghỉ cách ly chu kỳ nhiệt.' },
      { id: 'ktx-prenn-chua-phan-hoa', parentId: 'prenn-ky-tuc-xa', layer: 4, name: 'KTX Khu N · Học viên Chưa Phân hóa', subtitle: 'Tân sinh Dưới 18 Tuổi · Giám hộ Giáo vụ & Theo dõi Sinh học', icon: '🌱', factionId: 'prenn', danger: 'safe', x: 1200, y: 690, zoneLabel: 'Ký túc xá Tân sinh (<18)', routesTo: ['ktx-prenn-omega', 'ktx-prenn-cang-tin'], desc: 'Khu bảo hộ dành riêng cho học viên dự bị và tân sinh chưa bước qua tuổi phân hóa 18. Có phòng trực giáo vụ giám hộ 24/7 và trạm theo dõi chỉ số tuyến thể phòng trường hợp phân hóa đột ngột trong đêm.' },
      { id: 'ktx-prenn-quy-toc', parentId: 'prenn-ky-tuc-xa', layer: 4, name: 'KTX Khu V · Căn hộ VIP Quý tộc & Cấp S+', subtitle: 'Biệt khu Tứ Đại Gia Tộc · Hoàng Thất & Tinh thần lực S–SSS', icon: '👑', factionId: 'hoang-that', danger: 'safe', x: 390, y: 690, zoneLabel: 'Khu Nội trú Đặc quyền VIP', routesTo: ['ktx-prenn-beta', 'ktx-prenn-cang-tin'], desc: 'Tháp căn hộ biệt lập tách khỏi khu đại trà dành cho người thừa kế Tứ Đại Gia Tộc, thành viên Hoàng thất và học viên sở hữu Tinh thần lực cấp S trở lên. Có sảnh trà riêng và lối đi bí mật nối thẳng tới bãi đỗ phi hành khí.' },
      { id: 'ktx-prenn-cang-tin', parentId: 'prenn-ky-tuc-xa', layer: 4, name: 'Căng Tin Trung Tâm & Quảng trường Sinh hoạt', subtitle: 'Giao lộ Chung 5 Khu KTX · Ẩm thực Sinh học & Bảng Tin Quang Não', icon: '☕', factionId: 'prenn', danger: 'safe', x: 800, y: 510, zoneLabel: 'Trung tâm Sinh hoạt Chung', routesTo: ['ktx-prenn-alpha', 'ktx-prenn-beta', 'ktx-prenn-omega', 'ktx-prenn-chua-phan-hoa', 'ktx-prenn-quy-toc'], desc: 'Trái tim đời sống thanh xuân tại Học viện Prenn, nơi học viên cả 5 khu KTX tụ họp ăn sáng, mua trà sữa thực phẩm thật, tán gẫu chuyện giải đấu liên học viện và hò hẹn dưới mái vòm ánh sao nhân tạo.' },

      // === LAYER 3: HỌC VIỆN LIERRE & BOUCLIER ===
      { id: 'lierre-nghien-cuu', parentId: 'hoc-vien-lierre', layer: 3, name: 'Viện Công nghệ Beta', subtitle: 'Kỹ thuật Quang não & Dược phẩm', icon: '💻', factionId: 'lierre', danger: 'safe', x: 520, y: 380, zoneLabel: 'Khu Nghiên Cứu', routesTo: ['lierre-chien-luoc', 'lierre-ktx-beta'], desc: 'Không bị chi phối bởi bản năng pheromone, phòng lab của Lierre đạt hiệu suất nghiên cứu cao nhất Đế Quốc.' },
      { id: 'lierre-chien-luoc', parentId: 'hoc-vien-lierre', layer: 3, name: 'Giảng đường Quản trị Tinh tế', subtitle: 'Đào tạo Quan chức & Hậu cần Cấp cao', icon: '📊', factionId: 'lierre', danger: 'safe', x: 1080, y: 380, zoneLabel: 'Khu Hành Chính', routesTo: ['lierre-nghien-cuu', 'lierre-ktx-beta'], desc: 'Lò đào tạo các thư ký, cố vấn và nhà quản lý đứng sau vận hành nền kinh tế Star Empire.' },
      { id: 'lierre-ktx-beta', parentId: 'hoc-vien-lierre', layer: 3, name: 'Ký Túc Xá Tinh Hoa Beta Lierre', subtitle: 'Khu Nội trú Chuẩn hóa Thông minh · Thư viện Đêm & Lab Cá nhân', icon: '🏢', factionId: 'lierre', danger: 'safe', x: 800, y: 720, zoneLabel: 'Ký túc xá Học viện Lierre', routesTo: ['lierre-nghien-cuu', 'lierre-chien-luoc'], desc: 'Ký túc xá tối giản và hiệu suất cao dành riêng cho học viên Beta Học viện Lierre. Mọi phòng đơn đều kết nối trực tiếp với mạng nội bộ viện nghiên cứu và phòng đọc 24/7.' },
      { id: 'bouclier-trong-luc', parentId: 'hoc-vien-bouclier', layer: 3, name: 'Thao trường Trọng lực Cao', subtitle: 'Rèn luyện Thể chất Cực hạn', icon: '🏋️', factionId: 'bouclier', danger: 'safe', x: 520, y: 380, zoneLabel: 'Khu Huấn Luyện', routesTo: ['bouclier-thuc-chien', 'bouclier-ktx-quan-su'], desc: 'Điều chỉnh trọng lực gấp 3-5 lần bình thường để tôi luyện phản xạ phi công.' },
      { id: 'bouclier-thuc-chien', parentId: 'hoc-vien-bouclier', layer: 3, name: 'Khoang Phòng thủ Chiến thuật', subtitle: 'Mô phỏng Trận tuyến Thực tế', icon: '🛡️', factionId: 'bouclier', danger: 'safe', x: 1080, y: 380, zoneLabel: 'Khu Chiến Thuật', routesTo: ['bouclier-trong-luc', 'bouclier-ktx-quan-su'], desc: 'Sân tập hợp luyện đội hình 5v5 chuẩn bị cho Giải đấu Liên Học viện mùa Thu.' },
      { id: 'bouclier-ktx-quan-su', parentId: 'hoc-vien-bouclier', layer: 3, name: 'Doanh trại Nội trú Quân sự Bouclier', subtitle: 'Ký túc xá Kỷ luật Thiết giáp · Phân tách Đội Alpha & Hậu cần Beta', icon: '🪖', factionId: 'bouclier', danger: 'safe', x: 800, y: 720, zoneLabel: 'Doanh trại Nội trú Bouclier', routesTo: ['bouclier-trong-luc', 'bouclier-thuc-chien'], desc: 'Không phải ký túc xá đại học êm đềm mà là doanh trại quân sự thực thụ với giờ giới nghiêm nghiêm ngặt, phòng hồi phục cơ bắp áp suất cao và kho bảo dưỡng giáp cá nhân.' },

      // === LAYER 3: ĐÔ THỊ TẦNG TRÊN (MỞ RỘNG 10 PHÂN KHU ĐA DẠNG) ===
      { id: 'thap-quang-nao', parentId: 'do-thi-tang-tren', layer: 3, name: 'Tháp Truyền thông & Sân khấu Idol', subtitle: '2 Phân khu Map Rộng: Tháp Truyền Thông Đế Đô · Sân Khấu Idol 360°', icon: '🎤', factionId: 'dan-thuong', danger: 'safe', x: 310, y: 185, zoneLabel: 'Khu Truyền Thông & Idol (2 Khu)', routesTo: ['san-van-dong-esports', 'pho-thuong-mai', 'vuon-treo-thien-ha'], desc: 'Trung tâm truyền thông và giải trí rực rỡ nhất Đế Tinh, gồm hai đại không gian mở mái vòm công nghệ tách biệt: Tháp Truyền Thông & Đài Phát Sóng Đế Đô và Đấu Trường Sân Khấu Idol 360°.' },
      { id: 'san-van-dong-esports', parentId: 'do-thi-tang-tren', layer: 3, name: 'Đấu trường E-Sports Cơ giáp Đế Đô', subtitle: 'Sân vận động 80.000 Chỗ · Giải Cơ giáp Ảo & Liên Học viện', icon: '🎮', factionId: 'dan-thuong', danger: 'safe', x: 800, y: 165, zoneLabel: 'Khu Thể Thao Điện Tử', routesTo: ['thap-quang-nao', 'trung-tam-tai-chinh', 'pho-thuong-mai', 'ga-tau-dem-tu-truong'], desc: 'Nhà thi đấu mái vòm khổng lồ tổ chức các giải cơ giáp ảo chuyên nghiệp và vòng chung kết Giải Liên Học viện công khai.' },
      { id: 'trung-tam-tai-chinh', parentId: 'do-thi-tang-tren', layer: 3, name: 'Tháp Tài chính & Sàn Quang Não Auclair', subtitle: 'Chứng khoán Liên Tinh hệ · Văn phòng 9-5 & Ngân hàng Tín dụng', icon: '🏦', factionId: 'auclair', danger: 'safe', x: 1290, y: 185, zoneLabel: 'Khu Tài Chính & Tập Đoàn', routesTo: ['san-van-dong-esports', 'ga-tau-dem-tu-truong', 'tap-doan-duoc'], desc: 'Tòa tháp kính chọc trời nơi vận hành sàn giao dịch tín dụng, hợp đồng hạm đội và nhịp sống công sở 9-5 của hàng triệu dân thường.' },
      { id: 'vuon-treo-thien-ha', parentId: 'do-thi-tang-tren', layer: 3, name: 'Công viên Vườn Treo & Mái vòm Sinh quyển', subtitle: 'Kết Cấu 2 Tầng Vòng Cung · Tầng 2 Vườn Treo Rỗng Giữa · Hồ Ánh Sao', icon: '🌳', factionId: 'dan-thuong', danger: 'safe', x: 220, y: 495, zoneLabel: 'Khu Sinh Thái & Hẹn Hò', routesTo: ['thap-quang-nao', 'pho-thuong-mai', 'nha-hat-pha-le'], desc: 'Đại công viên mái vòm kính sinh quyển kết cấu hai tầng vòng cung: Tầng 1 ôm trọn Hồ Ánh Sao, cầu vòm và Đại Thụ Anh Đào cổ; Tầng 2 là vòng cung Vườn Treo rỗng giữa với thác bạc, dây leo phát sáng và cầu kính nhô vào lõi rỗng để nhìn thẳng xuống mặt hồ.' },
      { id: 'pho-thuong-mai', parentId: 'do-thi-tang-tren', layer: 3, name: 'Đại lộ Hologram & Phố Ẩm thực', subtitle: '4 Tiểu khu: Ẩm thực Thật · Hương liệu EABO · Quang Não · Skybar Đêm', icon: '🥂', factionId: 'dan-thuong', danger: 'safe', x: 605, y: 485, zoneLabel: 'Trung Tâm Thương Mại (4 Tiểu khu)', routesTo: ['thap-quang-nao', 'san-van-dong-esports', 'vuon-treo-thien-ha', 'ga-tau-dem-tu-truong', 'khu-dan-cu-cao-cap'], desc: 'Trái tim phồn hoa rực rỡ nhất Đô thị Tầng trên, chia làm 4 tiểu khu mua sắm, trà sữa thực phẩm thật, boutique phụ kiện tuyến thể và skybar ngắm sao.' },
      { id: 'ga-tau-dem-tu-truong', parentId: 'do-thi-tang-tren', layer: 3, name: 'Ga Tàu đệm Từ trường & Bãi đỗ Phi hành khí', subtitle: '2 Phân khu: Ga Tàu Điện Từ Trường · Bãi Đáp Phi Hành Khí Rộng Rãi', icon: '🚄', factionId: 'quan-doi', danger: 'safe', x: 995, y: 485, zoneLabel: 'Đầu Mối Giao Thông Đế Đô (2 Khu)', routesTo: ['san-van-dong-esports', 'trung-tam-tai-chinh', 'tap-doan-duoc', 'benh-vien-de-do', 'khu-dan-cu-cao-cap', 'pho-thuong-mai'], desc: 'Đầu mối trung chuyển lớn nhất Đế Tinh, chia làm 2 khu độc lập gồm Ga Tàu Điện Đệm Từ Trường siêu tốc và Bãi Đáp Phi Hành Khí tầng mây.' },
      { id: 'tap-doan-duoc', parentId: 'do-thi-tang-tren', layer: 3, name: 'Tổng bộ Dược phẩm Ức chế Rousseau', subtitle: 'Cung ứng Thuốc Ức Chế Hợp pháp · Lab Điều chế & Kho Mẫu Gen', icon: '💊', factionId: 'rousseau', danger: 'safe', x: 1375, y: 495, zoneLabel: 'Khu Dược Phẩm Y Tế', routesTo: ['trung-tam-tai-chinh', 'ga-tau-dem-tu-truong', 'benh-vien-de-do'], desc: 'Phân phối thuốc ức chế hợp pháp toàn Đế Quốc, đồng thời vướng vào nhiều tin đồn thu thập mẫu gen ngầm trong kho lạnh.' },
      { id: 'nha-hat-pha-le', parentId: 'do-thi-tang-tren', layer: 3, name: 'Nhà hát Pha lê & Bảo tàng Di vật Cổ', subtitle: '2 Phân khu Map Rộng: Nhà Hát Pha Lê Đế Đô · Bảo Tàng Di Vật Trái Đất Cổ', icon: '🎻', factionId: 'hoang-that', danger: 'safe', x: 310, y: 815, zoneLabel: 'Khu Văn Hóa & Di Sản (2 Khu)', routesTo: ['vuon-treo-thien-ha', 'khu-dan-cu-cao-cap'], desc: 'Quần thể nghệ thuật & di sản lộng lẫy bậc nhất Đế Tinh, gồm hai đại không gian mở mái vòm pha lê tách biệt: Nhà hát Pha lê Đế Đô và Bảo tàng Di vật Trái Đất Cổ.' },
      { id: 'khu-dan-cu-cao-cap', parentId: 'do-thi-tang-tren', layer: 3, name: 'Khu Căn hộ Dân cư & Chung cư Tầng trên', subtitle: '2 Phân khu Map Rộng: Đại Sảnh Chung Cư 24/7 · Căn Hộ Áp Mái Penthouse', icon: '🌇', factionId: 'dan-thuong', danger: 'safe', x: 800, y: 825, zoneLabel: 'Khu Căn Hộ Đô Thị (2 Khu)', routesTo: ['nha-hat-pha-le', 'pho-thuong-mai', 'ga-tau-dem-tu-truong', 'benh-vien-de-do'], desc: 'Quần thể căn hộ ánh sáng đêm ấm áp bậc nhất Đế Tinh, gồm hai đại không gian mở tách biệt: Đại Sảnh Chung Cư & Phố Tiện Lợi 24/7 và Căn Hộ Áp Mái Penthouse & Loft Bí Mật.' },
      { id: 'benh-vien-de-do', parentId: 'do-thi-tang-tren', layer: 3, name: 'Bệnh viện Sinh học & Trị liệu Tinh thần Đế Đô', subtitle: '6 Phòng Bệnh P.101–P.106 · Buồng Tinh Thần Cấp S · Phân Hóa 18+ · Phòng VIP T2', icon: '🏥', factionId: 'rousseau', danger: 'safe', x: 1290, y: 815, zoneLabel: 'Đại Trung Tâm Y Tế Hàng Đầu', routesTo: ['tap-doan-duoc', 'ga-tau-dem-tu-truong', 'khu-dan-cu-cao-cap'], desc: 'Quần thể bệnh viện sinh học quy mô lớn nhất Đế Tinh với vách kính tách phòng rõ nét: 6 phòng bệnh nội trú (Hồi sức P.101–P.102, Phục hồi Cơ giáp P.103, Cách ly Tuyến thể Omega P.104–P.105, Hậu phẫu P.106), Trạm Y tá, 4 buồng trị liệu Bạo động Tinh thần cấp S, Phòng mổ Robot OR-01, Trung tâm Kiểm định Phân hóa 18+, Kho dược Rousseau, Vườn trị liệu, Bãi đáp Medevac và 2 Phòng VIP Hoàng gia – Gia tộc trên tầng 2.' },

      // === LAYER 4: 4 TIỂU KHU TRONG ĐẠI LỘ HOLOGRAM & PHỐ ẨM THỰC ===
      { id: 'pho-am-thuc-sinh-hoc', parentId: 'pho-thuong-mai', layer: 4, name: 'Phố Ẩm thực Sinh học & Trà sữa Thật', subtitle: 'Thực phẩm Tự nhiên 100% · Quán Trà sữa & Xiên nướng Đêm', icon: '🍜', factionId: 'dan-thuong', danger: 'safe', x: 420, y: 290, zoneLabel: 'Tiểu khu Ẩm Thực', routesTo: ['tiem-huong-pheromone', 'cho-cong-nghe-quang-nao'], desc: 'Con phố thơm lừng mùi đồ ăn thật và trà sữa lá trà hữu cơ — điểm tụ tập cuối tuần yêu thích nhất của sinh viên.' },
      { id: 'tiem-huong-pheromone', parentId: 'pho-thuong-mai', layer: 4, name: 'Boutique Hương liệu & Phụ kiện Tuyến thể', subtitle: 'Vòng cổ Chống cắn · Miếng dán Cổ & Xịt Ngụy trang Cao cấp', icon: '🌺', factionId: 'rousseau', danger: 'safe', x: 1180, y: 290, zoneLabel: 'Tiểu khu Thời Trang EABO', routesTo: ['pho-am-thuc-sinh-hoc', 'skybar-anh-sao'], desc: 'Cửa hàng chế tác vòng cổ bảo vệ tuyến thể bằng hợp kim bạc, nước hoa trung hòa mùi và phòng thử kín đáo.' },
      { id: 'cho-cong-nghe-quang-nao', parentId: 'pho-thuong-mai', layer: 4, name: 'Trung tâm Quang Não & Mô hình Cơ giáp', subtitle: 'Nâng cấp Quang Não · Mô hình Hạng S & Linh kiện Học thuật', icon: '⌚', factionId: 'auclair', danger: 'safe', x: 420, y: 700, zoneLabel: 'Tiểu khu Công Nghệ', routesTo: ['pho-am-thuc-sinh-hoc', 'skybar-anh-sao'], desc: 'Thiên đường của dân Khoa Chế Tạo và fan cơ giáp với các đời Quang não mới nhất và tượng cơ giáp bản giới hạn.' },
      { id: 'skybar-anh-sao', parentId: 'pho-thuong-mai', layer: 4, name: 'Skybar Mái Kính & Phòng Trà Đêm', subtitle: 'Sân thượng Nhìn Ra Đường Bay · Nhạc Jazz & Góc Trà Khuya', icon: '🍸', factionId: 'dan-thuong', danger: 'safe', x: 1180, y: 700, zoneLabel: 'Tiểu khu Giải Trí Đêm', routesTo: ['tiem-huong-pheromone', 'cho-cong-nghe-quang-nao'], desc: 'Không gian tầng thượng lộng gió ngắm toàn cảnh Đế Tinh về đêm, có cả khu cocktail và phòng trà không cồn yên tĩnh.' },

      // === LAYER 4: 2 PHÂN KHU TRONG GA TÀU ĐỆM TỪ TRƯỜNG & BÃI ĐỖ PHI HÀNH KHÍ ===
      { id: 'ga-tau-dien-tu-truong', parentId: 'ga-tau-dem-tu-truong', layer: 4, name: 'Ga Tàu Điện Đệm Từ Trường', subtitle: 'Nhà Ga Vòm Kính Mở · Đường Ray Từ Trường Đôi · Tàu Cao Tốc Lướt Êm', icon: '🚄', factionId: 'quan-doi', danger: 'safe', x: 480, y: 490, zoneLabel: 'Phân khu Đường Sắt Siêu Tốc', routesTo: ['bai-dap-phi-hanh-khi'], desc: 'Nhà ga tàu điện đệm từ tương lai thiết kế không gian mở hoàn toàn dưới mái vòm kính titan (không có tòa nhà bên trong), với đường ray từ trường phát sáng đôi, cửa chắn kính sân ga, cầu vượt bảng giờ tàu hologram và tàu cao tốc nối 3 Học viện.' },
      { id: 'bai-dap-phi-hanh-khi', parentId: 'ga-tau-dem-tu-truong', layer: 4, name: 'Bãi Đáp Phi Hành Khí & Bến Taxi Bay', subtitle: 'Sân Đáp Tầng Mây Rộng Rãi · 4 Bãi Đáp Lớn · Tháp Không Lưu & 6 Phân khu', icon: '🛸', factionId: 'quan-doi', danger: 'safe', x: 1120, y: 490, zoneLabel: 'Phân khu Sân Bay Tầng Mây', routesTo: ['ga-tau-dien-tu-truong'], desc: 'Bãi đáp phi hành khí tầng cao cực rộng với 4 bến đáp từ trường phát sáng cho phi thuyền tuần tra, du thuyền quý tộc, đội taxi không gian và 6 phân khu điều phối – bảo dưỡng.' },

      // === LAYER 4: 2 PHÂN KHU TRONG NHÀ HÁT PHA LÊ & BẢO TÀNG DI VẬT CỔ (MAP RỘNG KHÔNG CÓ TÒA) ===
      { id: 'thinh-phong-nha-hat-pha-le', parentId: 'nha-hat-pha-le', layer: 4, name: 'Nhà hát Pha lê Đế Đô', subtitle: 'Đại Thính Phòng Mái Vòm Pha Lê · Sân Khấu 120 Nhạc Công · Gác Lửng Vòng Cung', icon: '🎻', factionId: 'hoang-that', danger: 'safe', x: 480, y: 490, zoneLabel: 'Phân khu Giao Hưởng Pha Lê', routesTo: ['bao-tang-di-vat-co'], desc: 'Đại thính phòng giao hưởng rộng thênh thang (không có tòa nhà bên trong) dưới mái vòm pha lê gân vàng kim, với sân khấu dàn nhạc 120 người, đèn chùm tinh thể xoay lơ lửng, dãy ghế nhung đỏ vòng cung, tầng ban công lửng, lô Hoàng gia và cầu thang xoắn pha lê.' },
      { id: 'bao-tang-di-vat-co', parentId: 'nha-hat-pha-le', layer: 4, name: 'Bảo tàng Di vật Trái Đất Cổ', subtitle: 'Đại Sảnh Mái Vòm Mở · Tinh Cầu Trái Đất Cổ · Khung Cơ Giáp Đời Đầu & Hóa Thạch', icon: '🏺', factionId: 'hoang-that', danger: 'safe', x: 1120, y: 490, zoneLabel: 'Phân khu Bảo Tàng Cổ Vật', routesTo: ['thinh-phong-nha-hat-pha-le'], desc: 'Đại sảnh triển lãm mở liên hoàn không chia tòa nhà dưới vòm kính pha lê cao vút, quy tụ Tinh cầu Trái Đất cổ bằng đồng xoay giữa trung tâm, đàn dương cầm gỗ & tranh sơn dầu cổ, khung cơ giáp thế hệ I, bộ xương hóa thạch Cá Voi khổng lồ treo giữa không trung và lồng laser bảo vệ Vương miện Cổ.' },

      // === LAYER 4: 2 PHÂN KHU TRONG THÁP TRUYỀN THÔNG & SÂN KHẤU IDOL (MAP RỘNG KHÔNG CÓ TÒA) ===
      { id: 'trung-tam-truyen-thong-quang-nao', parentId: 'thap-quang-nao', layer: 4, name: 'Tháp Truyền Thông & Đài Phát Sóng Đế Đô', subtitle: 'Đại Sảnh Phát Sóng Vòm Kính · Bàn Thời Sự 360° · Tầng Lửng Đạo Diễn', icon: '📡', factionId: 'dan-thuong', danger: 'safe', x: 480, y: 490, zoneLabel: 'Phân khu Truyền Thông Quang Não', routesTo: ['san-khau-idol-360'], desc: 'Đại sảnh phát sóng không gian mở hoàn toàn (không có tòa nhà bên trong) dưới vòm ăng-ten kính titan, gồm bàn dẫn thời sự 360°, quả cầu tin tức hologram Đế Tinh, tường màn hình cong khổng lồ, cầu đạo diễn tầng lửng, góc talkshow mở và lõi phát vệ tinh quang não.' },
      { id: 'san-khau-idol-360', parentId: 'thap-quang-nao', layer: 4, name: 'Đấu Trường Sân Khấu Idol 360°', subtitle: 'Sân Khấu Chữ Thập 360° · Biển Lightstick Fandom · Bảng Donate Hologram Treo', icon: '🎤', factionId: 'dan-thuong', danger: 'safe', x: 1120, y: 490, zoneLabel: 'Phân khu Biểu Diễn Idol 360°', routesTo: ['trung-tam-truyen-thong-quang-nao'], desc: 'Đại đấu trường concert mái vòm mở rộng không chia tòa nhà với sân khấu nâng 360° hình chữ thập phát sáng, vòng chiếu Idol Ảo trung tâm, bảng xếp hạng Donate tín dụng treo lơ lửng, biển gậy lightstick cổ vũ quanh 4 khán đài và ban công VIP tầng lửng.' },

      // === LAYER 4: 2 PHÂN KHU TRONG KHU CĂN HỘ DÂN CƯ & CHUNG CƯ TẦNG TRÊN (MAP RỘNG KHÔNG CÓ TÒA) ===
      { id: 'sanh-chung-cu-tien-loi', parentId: 'khu-dan-cu-cao-cap', layer: 4, name: 'Đại Sảnh Chung Cư & Phố Tiện Lợi 24/7', subtitle: 'Giếng Trời Hồ Phản Chiếu · Quầy Tiện Lợi 24/7 · Hành Lang Ban Công Tầng 2', icon: '🏬', factionId: 'dan-thuong', danger: 'safe', x: 480, y: 490, zoneLabel: 'Phân khu Chung Cư & Tiện Lợi 24/7', routesTo: ['can-ho-ap-mai-penthouse'], desc: 'Đại sảnh chung cư tầng mây thiết kế không gian mở 2 tầng (không có tòa nhà bên trong) ôm quanh giếng trời hồ phản chiếu đêm, gồm quầy tiện lợi & mì nóng 24/7, tủ nhận hàng drone, quán cà phê cư dân và hành lang ban công căn hộ tầng lửng nhìn thẳng xuống sân vườn.' },
      { id: 'can-ho-ap-mai-penthouse', parentId: 'khu-dan-cu-cao-cap', layer: 4, name: 'Căn Hộ Áp Mái Penthouse & Loft Bí Mật', subtitle: 'Phòng Khách Âm Sàn · Ban Công Bể Ngâm Chân Trời · Gác Lửng Master & Thư Phòng', icon: '🌇', factionId: 'dan-thuong', danger: 'safe', x: 1120, y: 490, zoneLabel: 'Phân khu Áp Mái Penthouse', routesTo: ['sanh-chung-cu-tien-loi'], desc: 'Căn hộ áp mái thông tầng siêu rộng mở toàn cảnh trời đêm Đế Đô (không chia tòa nhà bên trong), gồm phòng khách âm sàn với lò sưởi hologram, đảo bếp thực phẩm thật & tủ rượu, ban công kính có bể ngâm chân trời và gác lửng tầng 2 đặt phòng ngủ Master cùng thư phòng quang não bí mật.' },

      { id: 'san-dau-sinh-tu', parentId: 'khu-tang-duoi', layer: 3, name: 'Đấu trường Cơ giáp Sinh tử', subtitle: 'Khế ước Miễn trừ · Bảo mật Danh tính Tuyệt đối', icon: '🔥', factionId: 'ngam', danger: 'lawless', x: 780, y: 310, zoneLabel: 'Sàn Đấu Bất Hợp Pháp', routesTo: ['phong-vip-dau-truong', 'cho-den-tang-duoi'], desc: 'Không trọng tài, không giới hạn an toàn. Các đấu sĩ đeo mặt nạ, bóp méo giọng nói và giấu cơ giáp thật để đánh đổi sinh mạng lấy tín dụng.' },
      { id: 'phong-vip-dau-truong', parentId: 'khu-tang-duoi', layer: 3, name: 'Khán đài VIP Quý tộc', subtitle: 'Cá cược Nghìn tỷ Tín dụng', icon: '🍷', factionId: 'ngam', danger: 'lawless', x: 1180, y: 320, zoneLabel: 'Khu Thượng Lưu Ngầm', routesTo: ['san-dau-sinh-tu'], desc: 'Phía sau lớp kính chống đạn, các quý tộc nhâm nhi rượu vang cổ đại và đặt cược vào những "con chó săn" bên dưới.' },
      { id: 'cho-den-tang-duoi', parentId: 'khu-tang-duoi', layer: 3, name: 'Chợ Đen Thuốc Ức chế & Linh kiện', subtitle: 'Giao dịch Không dấu vết', icon: '🧪', factionId: 'ngam', danger: 'lawless', x: 420, y: 640, zoneLabel: 'Hẻm Tối Tầng Sâu', routesTo: ['san-dau-sinh-tu', 'pho-neon-lau'], desc: 'Bán thuốc ức chế nồng độ cực mạnh, xịt ngụy trang cao cấp và linh kiện cơ giáp tháo dỡ.' },
      { id: 'pho-neon-lau', parentId: 'khu-tang-duoi', layer: 3, name: 'Phố Đèn Neon & Quán Lẩu Tổng Hợp', subtitle: 'Góc Ấm áp của Dân Bình dân', icon: '🍲', factionId: 'dan-thuong', danger: 'semi', x: 1060, y: 690, zoneLabel: 'Khu Dân Cư Tầng Dưới', routesTo: ['cho-den-tang-duoi'], desc: 'Mỗi mùa Đông giá rét, dân thường tầng dưới lại tụ tập quanh những quán nướng và lẩu tổng hợp nghi ngút khói.' },

      // === LAYER 2 & 3: TIỀN TUYẾN ===
      { id: 'ky-ham-de-quoc', parentId: 'tien-tuyen', layer: 2, name: 'Kỳ Hạm Bộ Tư Lệnh Tiền Tuyến', subtitle: 'Trạm Chỉ Huy Hạm Đội Chủ Lực', icon: '🚀', factionId: 'quan-doi', danger: 'semi', x: 390, y: 490, zoneLabel: 'Hạm Đội Đế Quốc', routesTo: ['tien-don-alpha'], desc: 'Pháo đài bay khổng lồ chỉ huy chiến tuyến Vùng Đỏ, trang bị khoang bảo dưỡng cơ giáp cấp S và khu điều trị bạo động tinh thần.' },
      { id: 'tien-don-alpha', parentId: 'tien-tuyen', layer: 2, name: 'Tiền Đồn Biên Giới Alpha', subtitle: 'Tuyến Phòng Thủ Đầu Tiên', icon: '🗼', factionId: 'quan-doi', danger: 'red', x: 830, y: 330, zoneLabel: 'Vùng Giao Tranh', routesTo: ['ky-ham-de-quoc', 'vuc-tham-trung-sao'], desc: 'Liên tục hứng chịu các đợt tấn công biển người của Trùng tộc cấp thấp và cấp trung.' },
      { id: 'vuc-tham-trung-sao', parentId: 'tien-tuyen', layer: 2, name: 'Vực Thẳm Trùng Sào', subtitle: 'Vết Nứt Không Gian & Sào Huyệt Trùng Vương', icon: '🕷️', factionId: 'trung-toc', danger: 'red', x: 1260, y: 560, zoneLabel: 'Tâm Bão Trùng Tộc', routesTo: ['tien-don-alpha'], desc: 'Nơi chưa một đội trinh sát nào tiến vào sâu mà còn sống sót trở về. Bầu không khí đặc quánh dịch axit và khí tức tiến hóa rợn người.' },

      { id: 'ky-ham-cau-chi-huy', parentId: 'ky-ham-de-quoc', layer: 3, name: 'Cầu Chỉ Huy Sa Bàn', subtitle: 'Giám sát Chiến trường Toàn Vành đai', icon: '📡', factionId: 'quan-doi', danger: 'semi', x: 500, y: 350, zoneLabel: 'Đầu Não Kỳ Hạm', routesTo: ['ky-ham-khoang-giap', 'ky-ham-benh-xa'], desc: 'Màn hình hologram 360 độ hiển thị từng cụm quân Trùng tộc và tổn thất cơ giáp theo thời gian thực.' },
      { id: 'ky-ham-khoang-giap', parentId: 'ky-ham-de-quoc', layer: 3, name: 'Khoang Cơ Giáp Hạng S', subtitle: 'Bảo trì Đồng bộ Nơ-ron & Hợp kim Hiếm', icon: '⚙️', factionId: 'quan-doi', danger: 'semi', x: 1100, y: 350, zoneLabel: 'Khoang Vũ Khí', routesTo: ['ky-ham-cau-chi-huy'], desc: 'Nơi sửa chữa các cỗ máy chiến tranh bị ăn mòn bởi dịch axit Trùng tộc.' },
      { id: 'ky-ham-benh-xa', parentId: 'ky-ham-de-quoc', layer: 3, name: 'Khu Cách Ly & Ổn Định Tinh Thần', subtitle: 'Phòng An Thần & Xử Lý Bạo Động', icon: '💉', factionId: 'quan-doi', danger: 'semi', x: 800, y: 700, zoneLabel: 'Khu Y Tế Tiền Tuyến', routesTo: ['ky-ham-cau-chi-huy'], desc: 'Trang bị lồng kính áp chế pheromone và máy tiêm thuốc an thần khẩn cấp vào tĩnh mạch cổ cho các Alpha kiệt sức.' },

      // === LAYER 2: OTHER PLANETS ===
      { id: 'tau-giam-sat', parentId: 'hanh-tinh-thuc-tap', layer: 2, name: 'Chiến Hạm Quan Sát Giáo Viên', subtitle: 'Chấm điểm & Cấp cứu Khẩn cấp', icon: '🛸', factionId: 'prenn', danger: 'safe', x: 420, y: 320, zoneLabel: 'Quỹ Đạo Thấp', routesTo: ['khu-rung-mo-phong'], desc: 'Các giảng viên theo dõi đội hình 4-5 học viên thông qua mạng lưới camera quang học.' },
      { id: 'khu-rung-mo-phong', parentId: 'hanh-tinh-thuc-tap', layer: 2, name: 'Khu Rừng Mô Phỏng Trùng Tộc', subtitle: 'Săn Robot Giả Lập & Tính Điểm Hợp Tác', icon: '🌲', factionId: 'prenn', danger: 'semi', x: 860, y: 490, zoneLabel: 'Khu Khảo Hạch Năm 3', routesTo: ['tau-giam-sat', 'vung-nhieu-song'], desc: 'Địa hình phức tạp dùng để kiểm tra khả năng phối hợp giữa Chỉ Huy, Cơ Giáp, Chế Tạo và Hỗ Trợ.' },
      { id: 'vung-nhieu-song', parentId: 'hanh-tinh-thuc-tap', layer: 2, name: 'Khe Nứt Nhiễu Tín Hiệu', subtitle: 'Điểm Mù Giám Sát Quang Não', icon: '⚡', factionId: 'trung-toc', danger: 'red', x: 1240, y: 690, zoneLabel: 'Khu Vực Cảnh Báo', routesTo: ['khu-rung-mo-phong'], desc: 'Tín hiệu quang não bị gián đoạn bất thường, tiềm ẩn nguy cơ rò rỉ Trùng tộc thật hoặc kẻ giả dạng trà trộn.' },

      { id: 'dao-tu-nhan', parentId: 'hanh-tinh-nghi-duong', layer: 2, name: 'Quần Đảo Tư Nhân Quý Tộc', subtitle: 'Biệt thự Biển & Tiệc Nghỉ Hè', icon: '🏝️', factionId: 'hoang-that', danger: 'safe', x: 560, y: 420, zoneLabel: 'Khu Nghỉ Dưỡng', routesTo: ['cang-du-thuyen'], desc: 'Nước biển trong vắt phản chiếu bầu trời sao. Nơi tuyệt vời cho những chuyến đi chơi hè tránh xa khói bụi quân trường.' },
      { id: 'cang-du-thuyen', parentId: 'hanh-tinh-nghi-duong', layer: 2, name: 'Cảng Phi Hành Khí Biển', subtitle: 'Bến Đỗ Du Thuyền Không Gian', icon: '⛵', factionId: 'dan-thuong', danger: 'safe', x: 1060, y: 580, zoneLabel: 'Bến Cảng Du Lịch', routesTo: ['dao-tu-nhan'], desc: 'Đón tiếp các phi hành khí sang trọng từ Đế Tinh.' },

      { id: 'cang-buon-lau', parentId: 've-tinh-vo-phap', layer: 2, name: 'Cảng Không Gian Vô Pháp', subtitle: 'Bến Đỗ Tàu Không Số Hiệu', icon: '🏴‍☠️', factionId: 'ngam', danger: 'lawless', x: 460, y: 400, zoneLabel: 'Vùng Tự Do', routesTo: ['dau-truong-ve-tinh', 'cho-du-lieu-ngam'], desc: 'Mọi tàu buôn lậu và kẻ trốn truy nã đều cập bến tại đây.' },
      { id: 'dau-truong-ve-tinh', parentId: 've-tinh-vo-phap', layer: 2, name: 'Đấu Trường Sinh Tử Vệ Tinh', subtitle: 'Giải Đấu Ngầm Liên Hành Tinh', icon: '💀', factionId: 'ngam', danger: 'lawless', x: 1080, y: 360, zoneLabel: 'Sàn Đấu Tàn Khốc', routesTo: ['cang-buon-lau'], desc: 'Nơi xác phi công thua cuộc bị thiêu cùng sắt vụn cơ giáp không một dấu vết pháp lý.' },
      { id: 'cho-du-lieu-ngam', parentId: 've-tinh-vo-phap', layer: 2, name: 'Chợ Đen Dữ Liệu Quang Não', subtitle: 'Hồ Sơ Mật & Mã Độc', icon: '💾', factionId: 'ngam', danger: 'lawless', x: 770, y: 690, zoneLabel: 'Khu Mạng Ngầm', routesTo: ['cang-buon-lau'], desc: 'Mua bán thông tin tình báo quý tộc, công thức thuốc ức chế cấm và dữ liệu gen.' },

      { id: 'mo-hop-kim', parentId: 'vanh-dai-ngoai', layer: 2, name: 'Khu Khai Thác Hợp Kim Lõi', subtitle: 'Nguyên liệu Rèn Cơ Giáp Cấp Cao', icon: '⛏️', factionId: 'quan-doi', danger: 'semi', x: 500, y: 420, zoneLabel: 'Khu Công Nghiệp Nặng', routesTo: ['khu-dan-cu-vanh-dai'], desc: 'Cung cấp kim loại hiếm cho Đế Tinh nhưng điều kiện lao động vô cùng khắc nghiệt.' },
      { id: 'khu-dan-cu-vanh-dai', parentId: 'vanh-dai-ngoai', layer: 2, name: 'Khu Dân Cư & Căn Cứ Phản Kháng', subtitle: 'Nỗi Oán Hận 5 Năm Cắt Tiếp Tế', icon: '🏚️', factionId: 'vanh-dai', danger: 'lawless', x: 1060, y: 560, zoneLabel: 'Khu Tự Trị Ngầm', routesTo: ['mo-hop-kim'], desc: 'Nơi hình thành lực lượng nổi dậy chống lại sự độc tài của Hoàng thất và Tứ Đại Gia Tộc.' },
    ],
    characters: [
      {
        id: 'char-henri',
        name: 'Henri de Valois',
        alias: 'Thái tử Đế Quốc',
        age: 23,
        bodySex: 'Nam',
        factionId: 'hoang-that',
        rank: 'Hoàng Thái Tử / Thiếu tướng Cận vệ',
        dept: 'Hoàng thất & Chính trị',
        locationId: 'dai-sanh-hoang-gia',
        avatar: '',
        diffStatus: 'Đã phân hóa (18 tuổi)',
        trueCaste: 'Alpha',
        isDisguised: false,
        publicCaste: 'Alpha',
        publicScent: '',
        scent: 'Gỗ Tuyết Tùng Đông Cứng',
        morphology: 'Hoàn mỹ không tì vết (Quý tộc / Hiệu ứng thung lũng kỳ lạ)',
        markStatus: 'Chưa đánh dấu',
        suppressant: 'Thuốc ức chế Hoàng gia đặc chế',
        mentalGrade: 'SS',
        mentalState: 'Căng thẳng / Mệt mỏi',
        mechaName: 'Aurelia',
        mechaTier: 'S',
        mechaSync: 94,
        spatialItem: 'Khuy măng sét Bạch kim',
        archetype: 'Trụ cột Kiệt sức (ISTJ/ESTJ)',
        quirk: 'Mê sưu tầm đồng hồ bỏ túi cơ học cổ đại và hay xoa mi tâm khi nhìn ngân sách hạm đội.',
        bio: 'Người thừa kế chính thống của Hoàng thất Đế Quốc. Luôn xuất hiện với phong thái uy nghiêm, lịch thiệp và nụ cười chuẩn mực không chê vào đâu được trước truyền thông.',
        darkCore: 'Chán ghét luật liên hôn xét nghiệm Gen nhưng không thể chối bỏ trách nhiệm. Phía sau cánh cửa đóng kín, ngài đang phải dùng thuốc ức chế nồng độ cao để kìm nén cơn đau đầu do áp lực tinh thần lực.',
        relationships: [
          { targetId: 'char-elodie', type: 'Hôn ước / Liên hôn', stage: 1, bioReaction: 'Bình thản xã giao, không có dao động sinh học', note: 'Ứng viên liên hôn do Cục Thẩm định Gen đề xuất nhằm cân bằng quyền lực với Gia tộc Lavigne.' },
          { targetId: 'char-xavier', type: 'Đồng đội / Đồng minh', stage: 4, bioReaction: 'Áp chế quân đội chuẩn mực', note: 'Tin tưởng tuyệt đối vào năng lực chiến đấu của Xavier ở Tiền tuyến.' },
        ],
      },
      {
        id: 'char-elodie',
        name: 'Élodie Lavigne',
        alias: 'Tiểu thư Lavigne',
        age: 21,
        bodySex: 'Nữ',
        factionId: 'lavigne',
        rank: 'Học viên Năm 3 / Đội trưởng Sa bàn',
        dept: 'Khoa Chỉ Huy',
        locationId: 'prenn-chi-huy',
        avatar: '',
        diffStatus: 'Đã phân hóa (18 tuổi)',
        trueCaste: 'Alpha',
        isDisguised: false,
        publicCaste: 'Alpha',
        publicScent: '',
        scent: 'Trà Đen Đắng',
        morphology: 'Tương xứng tiêu chuẩn',
        markStatus: 'Chưa đánh dấu',
        suppressant: 'Thuốc ức chế liều cao hợp pháp',
        mentalGrade: 'S',
        mentalState: 'Ổn định',
        mechaName: 'Solstice',
        mechaTier: 'A',
        mechaSync: 88,
        spatialItem: '',
        archetype: 'Trụ cột Kiệt sức (ISTJ/ESTJ)',
        quirk: 'Lén giấu serum dưỡng tóc và đồ ăn vặt ngọt trong ngăn kéo bàn làm việc chỉ huy.',
        bio: 'Ái nữ ưu tú nhất của Gia tộc Lavigne, học viên đứng đầu Khoa Chỉ Huy tại Học viện Prenn. Nổi tiếng lạnh lùng, tính toán sắc bén và giữ khoảng cách lịch thiệp tuyệt đối.',
        darkCore: 'Kiệt sức kinh niên vì kỳ vọng của gia tộc. Bề ngoài nghiêm khắc nhưng thực chất cực kỳ bao che cho đồng đội cấp dưới nếu họ làm đúng năng lực.',
        relationships: [
          { targetId: 'char-henri', type: 'Hôn ước / Liên hôn', stage: 1, bioReaction: 'Giữ khoảng cách lịch sự', note: 'Ứng viên liên hôn chính trị, cả hai đều xem đây là giao dịch thuần túy.' },
          { targetId: 'char-cecile', type: 'Đồng đội / Đồng minh', stage: 3, bioReaction: 'Không mùi (Beta)', note: 'Thường xuyên nhờ Cécile tinh chỉnh thông số cơ giáp cho tổ đội của mình.' },
        ],
      },
      {
        id: 'char-theo',
        name: 'Théo Garnier',
        alias: 'Iron Hound (Đấu trường Ngầm)',
        age: 21,
        bodySex: 'Nam',
        factionId: 'prenn',
        rank: 'Học viên Năm 3 / Võ sĩ Ngầm',
        dept: 'Khoa Cơ Giáp',
        locationId: 'prenn-co-giap',
        avatar: '',
        diffStatus: 'Đã phân hóa (18 tuổi)',
        trueCaste: 'Omega',
        isDisguised: true,
        publicCaste: 'Beta',
        publicScent: 'Không mùi (Xịt ngụy trang)',
        scent: 'Sữa Dâu Tây',
        morphology: 'Omega vai u thịt bắp (2m, sẹo, mùi ngọt)',
        markStatus: 'Chưa đánh dấu',
        suppressant: 'Thuốc ức chế chợ đen & Xịt ngụy trang cường độ cao',
        mentalGrade: 'A',
        mentalState: 'Ổn định',
        mechaName: 'Rusty Fang',
        mechaTier: 'B',
        mechaSync: 91,
        spatialItem: '',
        archetype: 'Cún Vàng Tiên phong (ESFP)',
        quirk: 'Cao 2m02 mặt đầy sẹo nhưng cười lên rất ngố, cực thích sửa đồ lặt vặt tặng bạn bè.',
        bio: 'Học viên nổi bật ở Khoa Cơ Giáp nhờ thể hình khổng lồ và lối đánh cận chiến hoang dã. Mọi người đều tin chắc cậu là một Beta đột biến thể chất.',
        darkCore: 'Nghịch lý tàn nhẫn của tạo hóa: cậu phân hóa thành Omega với mùi Sữa Dâu ngọt lịm. Để theo đuổi giấc mơ phi công và không bị ép gả, cậu phải đánh sinh tử ở Trường đấu Ngầm kiếm tiền mua thuốc ức chế chợ đen.',
        relationships: [
          { targetId: 'char-dimitri', type: 'Bí mật / Thao túng', stage: 2, bioReaction: 'Bị áp bức nhẹ khi đứng gần', note: 'Phải mua thuốc ức chế chợ đen chất lượng cao từ đầu mối của Dimitri.' },
          { targetId: 'char-cecile', type: 'Đồng đội / Đồng minh', stage: 4, bioReaction: 'An tâm tuyệt đối (Beta không mùi)', note: 'Bạn thân cùng sửa cơ giáp; hay sang Khoa Chế Tạo tìm Cécile mỗi khi làm gãy cờ lê.' },
        ],
      },
      {
        id: 'char-cecile',
        name: 'Cécile Poirot',
        alias: 'Thợ máy Bất cần',
        age: 22,
        bodySex: 'Nữ',
        factionId: 'lierre',
        rank: 'Học viên Trao đổi / Kỹ sư Cơ giáp',
        dept: 'Khoa Chế Tạo',
        locationId: 'prenn-che-tao',
        avatar: '',
        diffStatus: 'Đã phân hóa (18 tuổi)',
        trueCaste: 'Beta',
        isDisguised: false,
        publicCaste: 'Beta',
        publicScent: '',
        scent: 'Không mùi',
        morphology: 'Tương xứng tiêu chuẩn',
        markStatus: 'Không có tuyến thể (Beta)',
        suppressant: 'Không cần sử dụng',
        mentalGrade: 'C',
        mentalState: 'Ổn định',
        mechaName: 'Không có',
        mechaTier: 'Không có',
        mechaSync: 45,
        spatialItem: '',
        archetype: 'Công chức Chán đời (INTP)',
        quirk: 'Luôn ngậm kẹo hoặc tuýp dinh dưỡng vị caramel, ngủ gật được ở mọi góc xưởng.',
        bio: 'Kỹ sư cơ khí xuất thân từ Học viện Lierre sang Prenn trao đổi nghiên cứu. Bất kể đám Alpha có gầm gừ phóng pheromone thế nào, cô vẫn ngáp dài vì không ngửi thấy gì.',
        darkCore: 'Từng mất anh trai trên Tiền tuyến vì lỗi quá tải lõi cơ giáp cấp thấp. Cô thề sẽ không bao giờ để bất kỳ người bạn nào chết vì hỏng hóc kỹ thuật.',
        relationships: [
          { targetId: 'char-theo', type: 'Đồng đội / Đồng minh', stage: 4, bioReaction: 'Không mùi', note: 'Thường xuyên cằn nhằn khi Théo phá hỏng cỗ cơ giáp mới bảo dưỡng, nhưng luôn sửa miễn phí cho cậu.' },
          { targetId: 'char-elodie', type: 'Đồng đội / Đồng minh', stage: 3, bioReaction: 'Không mùi (Beta)', note: 'Tinh chỉnh thông số cơ giáp cho tổ đội của Élodie.' },
        ],
      },
      {
        id: 'char-xavier',
        name: 'Xavier Thibaut',
        alias: 'Chiến thần Vành đai Đỏ',
        age: 27,
        bodySex: 'Nam',
        factionId: 'quan-doi',
        rank: 'Thượng tướng Tiên phong',
        dept: 'Quân đội Tiền tuyến',
        locationId: 'ky-ham-cau-chi-huy',
        avatar: '',
        diffStatus: 'Đã phân hóa (18 tuổi)',
        trueCaste: 'Alpha',
        isDisguised: false,
        publicCaste: 'Alpha',
        publicScent: '',
        scent: 'Rượu Rum Ủ Lâu Năm',
        morphology: 'Tương xứng tiêu chuẩn',
        markStatus: 'Chưa đánh dấu',
        suppressant: 'Thuốc tiêm trực tiếp tĩnh mạch cổ (Khẩn cấp)',
        mentalGrade: 'SSS',
        mentalState: 'Tiền Bạo động Tinh thần',
        mechaName: 'Valkyrie Zero',
        mechaTier: 'S',
        mechaSync: 99,
        spatialItem: 'Nhẫn Bạc Khắc Số La Mã',
        archetype: 'Át chủ bài Đổ vỡ (Broken Ace)',
        quirk: 'Luôn lau sạch nhẫn áp súc sau mỗi trận đánh và giữ im lặng tuyệt đối khi uống trà.',
        bio: 'Anh hùng chiến trường giữ vững tuyến phòng thủ Vùng Đỏ suốt 6 năm qua. Kỷ luật sắt, ít nói và cực kỳ tôn trọng không gian tự do của người khác.',
        darkCore: 'Do lạm dụng đồng bộ nơ-ron quá mức với cơ giáp cấp S, hệ thần kinh của anh đang dần rạn nứt. Anh sợ làm liên lụy người khác nên từ chối mọi đề nghị kết đôi.',
        relationships: [
          { targetId: 'char-henri', type: 'Đồng đội / Đồng minh', stage: 4, bioReaction: 'Tôn trọng lẫn nhau', note: 'Cấp dưới tin cậy của Thái tử tại chiến trường.' },
        ],
      },
      {
        id: 'char-freya',
        name: 'Freya Lemaitre',
        alias: 'Hoa khôi Khoa Y',
        age: 20,
        bodySex: 'Nữ',
        factionId: 'prenn',
        rank: 'Học viên Y tế Năm 2',
        dept: 'Khoa Hỗ Trợ & Y Tế',
        locationId: 'prenn-ho-tro',
        avatar: '',
        diffStatus: 'Đã phân hóa (18 tuổi)',
        trueCaste: 'Trùng Tộc Cao Cấp',
        isDisguised: true,
        publicCaste: 'Omega',
        publicScent: 'Hoa Nhài Đêm',
        scent: 'Hoa Nhài Đêm',
        morphology: 'Hoàn mỹ không tì vết (Quý tộc / Hiệu ứng thung lũng kỳ lạ)',
        markStatus: 'Chưa đánh dấu',
        suppressant: 'Giả lập uống thuốc ức chế định kỳ',
        mentalGrade: 'S',
        mentalState: 'Ổn định',
        mechaName: 'Không có',
        mechaTier: 'Không có',
        mechaSync: 0,
        spatialItem: '',
        archetype: 'Dịu dàng Phổ quát (ENFJ)',
        quirk: 'Tần suất chớp mắt chuẩn xác đến từng mili-giây và luôn mỉm cười dịu dàng khi băng bó.',
        bio: 'Nữ sinh Omega dịu dàng, chăm chỉ của Khoa Hỗ Trợ. Mọi kết quả xét nghiệm máu, nhiệt độ cơ thể và máy quét quang học đều xác nhận cô là con người 100%.',
        darkCore: '[CẢNH BÁO GM] Trùng tộc Cao cấp xâm nhập hoàn hảo. Không hiểu cảm xúc bi thương của con người — cô từng nhìn chằm chằm một tân binh đang khóc mất người thân với nhịp tim 60 nhịp/phút bình thản tuyệt đối.',
        relationships: [],
      },
      {
        id: 'char-dimitri',
        name: 'Dimitri Vieux',
        alias: 'Bóng Ma Chợ Đen',
        age: 26,
        bodySex: 'Nam',
        factionId: 'ngam',
        rank: 'Ông trùm Môi giới Ngầm',
        dept: 'Chợ Đen & Trường Đấu',
        locationId: 'cho-den-tang-duoi',
        avatar: '',
        diffStatus: 'Phân hóa muộn (20-25 tuổi)',
        trueCaste: 'Enigma',
        isDisguised: true,
        publicCaste: 'Beta',
        publicScent: 'Không mùi (Khóa tuyến thể tuyệt đối)',
        scent: 'Trầm Hương Ngạt Thở',
        morphology: 'Alpha/Enigma ốm yếu mảnh mai (áp lực cực mạnh)',
        markStatus: 'Chưa đánh dấu',
        suppressant: 'Tự điều chế riêng',
        mentalGrade: 'SSS',
        mentalState: 'Ổn định',
        mechaName: 'Nyx',
        mechaTier: 'S',
        mechaSync: 92,
        spatialItem: 'Mặt dây chuyền Đá Obsidian',
        archetype: 'Sĩ quan Đa nghi (INTJ)',
        quirk: 'Gầy gò xanh xao, lúc nào cũng khoác áo choàng dày như sắp cảm lạnh.',
        bio: 'Kẻ cung cấp tin tức và thuốc ức chế chợ đen kín tiếng nhất khu Tầng dưới. Bề ngoài trông yếu ớt đến mức một cơn gió cũng thổi bay.',
        darkCore: 'Ca Phân hóa muộn hiếm hoi biến anh từ một Beta bình thường thành Enigma huyền thoại. Chỉ cần tháo bỏ áp chế, pheromone của anh có thể buộc cả những Alpha kiêu ngạo nhất phải quỳ xuống.',
        relationships: [
          { targetId: 'char-theo', type: 'Bí mật / Thao túng', stage: 2, bioReaction: 'Áp chế tự nhiên khiến Théo luôn cảnh giác', note: 'Bán thuốc ức chế cao cấp cho Théo và biết một phần bí mật của cậu.' },
        ],
      },
    ],
  };
}
