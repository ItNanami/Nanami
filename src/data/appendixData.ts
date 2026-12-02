export type AppendixCategoryId =
  | 'eabo'
  | 'mecha'
  | 'geography'
  | 'society'
  | 'psychology'
  | 'chronos'
  | 'bedroom'
  | 'ui-guide';

export interface AppendixCategory {
  id: AppendixCategoryId;
  order: string;
  title: string;
  shortTitle: string;
  subtitle: string;
}

export interface AppendixEntry {
  id: string;
  categoryId: AppendixCategoryId;
  term: string;
  enTerm?: string;
  symbol?: string;
  summary: string;
  details: string[];
  example?: string;
  gmNote?: string;
  keywords?: string[];
  relatedIds?: string[];
}

export interface AbbreviationItem {
  code: string;
  full: string;
  meaning: string;
}

export interface LegendSwatchItem {
  label: string;
  code?: string;
  color: string;
  desc: string;
}

export const APPENDIX_CATEGORIES: AppendixCategory[] = [
  {
    id: 'eabo',
    order: '01',
    title: 'Hệ Sinh Thái EABO & Sinh Lý',
    shortTitle: 'EABO & Sinh lý',
    subtitle: 'Giới tính thứ cấp, tuyến thể, pheromone, kỳ phát tình, đánh dấu, thuốc ức chế và ngụy trang.',
  },
  {
    id: 'mecha',
    order: '02',
    title: 'Tinh Thần Lực & Cơ Giáp',
    shortTitle: 'Tinh thần & Cơ giáp',
    subtitle: 'Thang cấp F–SSS, hội chứng bạo động tinh thần, công nghệ áp súc không gian và nút thắt cộng hưởng.',
  },
  {
    id: 'geography',
    order: '03',
    title: 'Bản Đồ 4 Tầng & Địa Lý Vũ Trụ',
    shortTitle: 'Bản đồ & Địa lý',
    subtitle: 'Cấu trúc 4 tầng bản đồ, đường siêu không gian, 4 mức độ nguy hiểm và chú giải mặt bằng 2D.',
  },
  {
    id: 'society',
    order: '04',
    title: 'Đế Quốc, Học Viện & Trùng Tộc',
    shortTitle: 'Đế Quốc & Học viện',
    subtitle: 'Quang Não, Hoàng thất, Tứ Đại Gia Tộc, 3 Học viện, 5 khu ký túc xá và phân cấp Trùng Tộc.',
  },
  {
    id: 'psychology',
    order: '05',
    title: 'Tâm Lý, Nguyên Mẫu & Quan Hệ',
    shortTitle: 'Tâm lý & Quan hệ',
    subtitle: 'Thang tình cảm 5 giai đoạn, màu đường nối quan hệ, hạt nhân tối và 12 nguyên mẫu tính cách.',
  },
  {
    id: 'chronos',
    order: '06',
    title: 'Chronos, Mùa Vũ Trụ & Khí Vận 1D10',
    shortTitle: 'Thời gian & 1D10',
    subtitle: 'Chu kỳ 28 ngày/mùa, 4 khung giờ trong ngày và bảng giải mã toàn bộ 10 bậc khí vận 1D10.',
  },
  {
    id: 'bedroom',
    order: '07',
    title: 'Phòng Ngủ Riêng & Tiện Ích EABO',
    shortTitle: 'Phòng ngủ & Nội thất',
    subtitle: '6 mô hình phòng ở, thiết bị sinh học chuyên dụng (ổ làm tổ, máy lọc mùi, két thuốc) và phím tắt.',
  },
  {
    id: 'ui-guide',
    order: '08',
    title: 'Chú Thích Giao Diện, Ký Hiệu & Viết Tắt',
    shortTitle: 'Ký hiệu & Viết tắt',
    subtitle: 'Quy ước màu sắc trong ứng dụng, chế độ Công khai vs GM Toàn tri, bảng viết tắt và sao lưu JSON.',
  },
];

export const APPENDIX_ENTRIES: AppendixEntry[] = [
  // ===================== 01. EABO & SINH LÝ =====================
  {
    id: 'eabo-system',
    categoryId: 'eabo',
    term: 'Hệ thống EABO (Giới tính Thứ cấp)',
    enTerm: 'Enigma · Alpha · Beta · Omega',
    symbol: 'E / A / B / O',
    summary:
      'Hệ thống phân loại sinh học thứ cấp tồn tại song song với giới tính hình thể (Nam, Nữ, Phi nhị nguyên), quyết định khả năng tiết pheromone, sức chịu tải tinh thần lực và vị thế xã hội tại Đế Quốc Tinh Tế.',
    details: [
      'Enigma (E): Cấp bậc huyền thoại cực hiếm. Sở hữu uy áp tuyệt đối, có thể nghiền nát tuyến thể của Alpha và cưỡng ép chuyển hóa Alpha thành Omega riêng của mình.',
      'Alpha (A): Chiếm khoảng 15–20% dân số. Thể chất và tinh thần lực vượt trội, dễ giữ vai trò chỉ huy hoặc phi công tiền phong nhưng chịu rủi ro kỳ Mẫn cảm (Rut) và bạo động tinh thần cao.',
      'Beta (B): Chiếm đa số (~65–70%). Không có tuyến thể pheromone hoặc tuyến thể thoái hóa, miễn nhiễm với áp chế tin tức tố. Xương sống của kỹ thuật chế tạo, quản trị và kinh tế Đế Quốc.',
      'Omega (O): Chiếm khoảng 10–15%. Sở hữu pheromone có khả năng xoa dịu tinh thần lực bạo động của Alpha/Enigma, tỷ lệ tương thích sinh học cao nhưng dễ bị tổn thương trong kỳ Phát tình (Heat).',
    ],
    example:
      'Một nhân vật có thể có giới tính hình thể là Nam nhưng giới tính thứ cấp là Omega, hoặc Nữ là Alpha/Enigma.',
    keywords: ['gioi tinh thu cap', 'secondary gender', 'phan loai', 'enigma', 'alpha', 'beta', 'omega'],
    relatedIds: ['differentiation', 'pheromone-gland', 'marking-system', 'caste-ring-legend'],
  },
  {
    id: 'differentiation',
    categoryId: 'eabo',
    term: 'Quá trình Phân hóa & Phân hóa Muộn',
    enTerm: 'Differentiation / Late Awakening',
    symbol: '18t / 20–25t',
    summary:
      'Giai đoạn tuyến thể sau gáy thức tỉnh để xác định giới tính thứ cấp chính thức của một công dân Đế Quốc.',
    details: [
      'Dưới 18 tuổi (Chưa phân hóa): Mọi thiếu niên sống hoàn toàn như Beta, tuyến thể chưa phát triển và được xếp vào KTX Khu N.',
      'Tuổi 18 (Thức tỉnh tiêu chuẩn): Diễn ra cơn sốt sinh học kéo dài 1–3 ngày, sau đó định hình cố định thành Alpha, Beta hoặc Omega.',
      'Phân hóa muộn (20–25 tuổi): Hiện tượng hiếm và cực kỳ nguy hiểm. Do cấu trúc thần kinh đã trưởng thành cứng nhắc, quá trình thức tỉnh muộn dễ gây sốc tuyến thể, xuất huyết nội hoặc tạo ra biến dị cấp S–SSS.',
    ],
    gmNote:
      'Một số nhân vật che giấu tình trạng phân hóa muộn hoặc tự tiêm thuốc ức chế liều cao để tiếp tục sống dưới danh nghĩa Beta.',
    keywords: ['thuc tinh', 'chua phan hoa', 'phan hoa muon', '18 tuoi'],
    relatedIds: ['eabo-system', 'dorm-zones', 'disguise-gm'],
  },
  {
    id: 'pheromone-gland',
    categoryId: 'eabo',
    term: 'Tuyến thể, Pheromone & Áp chế Tin tức tố',
    enTerm: 'Scent Gland · Pheromone Suppression',
    symbol: 'Tin tức tố',
    summary:
      'Cơ quan sinh học nằm ở sau gáy của Enigma, Alpha và Omega, tiết ra hợp chất hóa học mang mùi hương đặc trưng duy nhất cho từng cá thể.',
    details: [
      'Mùi hương độc nhất (Unique Scent): Mỗi cá thể có một mùi riêng không trùng lặp (gỗ tuyết tùng, trà đen đắng, sữa dâu tây, ozone sấm sét, đất ẩm sau mưa...). Ứng dụng có bộ kiểm tra trùng mùi tự động khi tạo nhân vật.',
      'Áp chế Pheromone: Alpha/Enigma cấp cao có thể phóng thích mật độ tin tức tố đậm đặc để gây choáng, khuất phục hoặc làm tê liệt đối thủ cấp thấp hơn.',
      'Tương thích Sinh học (DNA/Scent Compatibility): Mức độ hòa hợp giữa hai mùi hương; độ tương thích càng cao càng giúp xoa dịu Bạo động Tinh thần hiệu quả nhưng cũng dễ kích hoạt hấp dẫn bản năng.',
    ],
    example: 'Hương "Trà Đen Đắng" lạnh lùng của Élodie Lavigne hay "Gỗ Tuyết Tùng Đông Cứng" áp đảo chiến trường.',
    keywords: ['mui huong', 'tuyen the', 'tin tuc to', 'ap che', 'scent', 'sau gay'],
    relatedIds: ['heat-rut', 'suppressant-collar', 'marking-system', 'gene-bureau'],
  },
  {
    id: 'heat-rut',
    categoryId: 'eabo',
    term: 'Kỳ Phát tình (Heat) & Kỳ Mẫn cảm (Rut)',
    enTerm: 'Estrous Cycle / Rut Cycle',
    symbol: 'Chu kỳ sinh học',
    summary:
      'Chu kỳ bùng phát hormone định kỳ khiến tuyến thể quá tải, lý trí suy giảm và nhu cầu tiếp xúc pheromone tăng vọt.',
    details: [
      'Kỳ Phát tình (Heat — Omega): Thân nhiệt tăng cao, tin tức tố lan tỏa mạnh thu hút Alpha xung quanh, xuất hiện bản năng "Làm tổ" (gom quần áo/đồ có mùi an toàn quanh giường).',
      'Kỳ Mẫn cảm / Dịch cảm (Rut — Alpha/Enigma): Trạng thái hiếu chiến, chiếm hữu cực đoan, dễ bị kích động bởi mùi lạ và gia tăng nguy cơ Bạo động Tinh thần nếu không có thuốc ức chế hoặc bạn đời xoa dịu.',
      'Beta không trải qua cả hai chu kỳ này nên thường đảm nhiệm vai trò bác sĩ trực cấp cứu và điều phối an ninh tại ký túc xá.',
    ],
    keywords: ['phat tinh', 'man cam', 'dich cam', 'heat', 'rut', 'lam to'],
    relatedIds: ['suppressant-collar', 'marking-system', 'eabo-furniture'],
  },
  {
    id: 'marking-system',
    categoryId: 'eabo',
    term: 'Đánh dấu Tạm thời, Vĩnh viễn & Sụp đổ Tuyến thể',
    enTerm: 'Temporary Mark · Bond · Gland Collapse',
    symbol: 'Khế ước tuyến thể',
    summary:
      'Hành động tiêm trực tiếp pheromone vào tuyến thể sau gáy để tạo liên kết sinh học giữa hai cá thể.',
    details: [
      'Đánh dấu Tạm thời: Cắn nhẹ vào tuyến thể để cắt cơn phát tình/mẫn cảm khẩn cấp. Hiệu lực kéo dài 3–7 ngày, mùi của hai người hòa trộn nhẹ rồi tự tan.',
      'Đánh dấu Vĩnh viễn: Cắn sâu phá vỡ màng tuyến thể, thiết lập khế ước sinh học trọn đời. Nếu một người tử vong hoặc cưỡng ép xóa dấu, người còn lại có thể rơi vào trạng thái Sụp đổ Tuyến thể.',
      'Sụp đổ Tuyến thể: Tổn thương không thể phục hồi khiến nạn nhân mất khả năng kiểm soát pheromone, suy kiệt thể chất hoặc lệ thuộc vĩnh viễn vào thuốc ổn định thần kinh.',
    ],
    keywords: ['danh dau', 'tam thoi', 'vinh vien', 'sup do tuyen the', 'khe uoc'],
    relatedIds: ['pheromone-gland', 'heat-rut', 'relationship-legend'],
  },
  {
    id: 'suppressant-collar',
    categoryId: 'eabo',
    term: 'Thuốc Ức chế & Vòng cổ Chống cắn',
    enTerm: 'Inhibitors & Bite-Proof Collar',
    symbol: 'Bảo hộ tuyến thể',
    summary:
      'Trang bị sinh học thiết yếu giúp kiểm soát tin tức tố và bảo vệ tuyến thể trong môi trường học viện, đô thị hoặc tiền tuyến.',
    details: [
      'Thuốc ức chế hợp pháp (Gia tộc Rousseau): Độ tinh khiết cao, ít tác dụng phụ, được cấp phát theo định mức nhưng đắt đỏ ở dòng nồng độ cao cho cấp S trở lên.',
      'Thuốc ức chế Chợ đen (Khu Tầng dưới / Vệ tinh K-47): Giá rẻ hoặc liều cực mạnh để giấu thân phận hoàn toàn, nhưng sử dụng lâu dài gây run tay, rối loạn thần kinh và suy giảm tuổi thọ tuyến thể.',
      'Miếng dán cách mùi & Vòng cổ chống cắn: Chặn rò rỉ pheromone ở nơi công cộng và ngăn hành vi cưỡng ép đánh dấu.',
    ],
    keywords: ['thuoc uc che', 'cho den', 'rousseau', 'vong co', 'mieng dan'],
    relatedIds: ['four-families', 'eabo-furniture', 'disguise-gm'],
  },
  {
    id: 'morphology-paradox',
    categoryId: 'eabo',
    term: 'Nghịch lý Sinh học (Hình thể vs Giới tính)',
    enTerm: 'Morphology Paradox',
    symbol: 'Tương phản hình thể',
    summary:
      'Quy chuẩn xây dựng nhân vật phá vỡ khuôn mẫu rập khuôn: ngoại hình không hề bị trói buộc bởi giới tính thứ cấp.',
    details: [
      'Omega vai u thịt bắp: Cao gần 2m, đầy sẹo chiến trường, sức chiến đấu cận chiến khủng khiếp nhưng mang mùi hương ngọt dịu (sữa dâu, đào chín).',
      'Alpha/Enigma mảnh mai ốm yếu: Ngoại hình thư sinh, dễ ho hoặc phải ngồi xe lăn, nhưng uy áp tinh thần lực có thể nghiền nát cả một tiểu đội cơ giáp.',
      'Hoàn mỹ không tì vết (Hiệu ứng Thung lũng Kỳ lạ): Vẻ đẹp tinh chỉnh gen quá mức của giới đại quý tộc khiến người đối diện vừa ngưỡng mộ vừa bất an bản năng.',
    ],
    keywords: ['nghich ly', 'hinh the', 'omega cao to', 'alpha om yeu', 'uncanny valley'],
    relatedIds: ['eabo-system', 'archetypes-12'],
  },
  {
    id: 'disguise-gm',
    categoryId: 'eabo',
    term: 'Ngụy trang Thân phận (Công khai vs Thật)',
    enTerm: 'Identity Disguise & Secret Caste',
    symbol: 'Ẩn danh',
    summary:
      'Cơ chế cho phép nhân vật che giấu giới tính thứ cấp và mùi hương thật trước xã hội (VD: Omega giả làm Beta để thi Khoa Cơ Giáp, hoặc Trùng Tộc giả người).',
    details: [
      'Ở Chế độ Công khai: Bản đồ, Hồ sơ và Mạng lưới Quan hệ chỉ hiển thị Giới tính công khai và Mùi công khai của nhân vật.',
      'Ở Chế độ GM (Toàn tri): Hệ thống lập tức bóc lớp ngụy trang, hiển thị Giới tính thật, Mùi thật, cảnh báo Trùng Tộc và mục Hạt Nhân Tối.',
    ],
    keywords: ['nguy trang', 'an danh', 'cong khai', 'gm', 'toan tri', 'gia beta'],
    relatedIds: ['public-vs-gm', 'zerg-hierarchy', 'dark-core'],
  },

  // ===================== 02. TINH THẦN LỰC & CƠ GIÁP =====================
  {
    id: 'mental-power',
    categoryId: 'mecha',
    term: 'Tinh Thần Lực & Phân cấp F → SSS',
    enTerm: 'Mental Force Grades',
    symbol: 'F → SSS',
    summary:
      'Sức mạnh thần kinh đặc thù của nhân loại Thời đại Tinh tế, dùng để đồng bộ hóa với lõi cơ giáp, phân tích chiến trường 3D và chống chịu áp lực vũ trụ.',
    details: [
      'Cấp F – D: Dân thường phổ thông, đủ điều khiển phi hành khí dân dụng và Quang Não hàng ngày.',
      'Cấp C – B: Tiêu chuẩn kỹ thuật viên, sĩ quan hậu cần và phi công cơ giáp đại trà.',
      'Cấp A: Tầng lớp tinh nhuệ học viện quân sự, đủ sức vận hành cơ giáp hạng A và chỉ huy chiến thuật.',
      'Cấp S – SS – SSS: Thiên tài cực hiếm nắm giữ vận mệnh hạm đội. Cấp SSS là cực hạn nhân loại nhưng luôn đi kèm nguy cơ quá tải thần kinh và Bạo động Tinh thần nghiêm trọng.',
    ],
    keywords: ['tinh than luc', 'mental grade', 'cap s', 'cap sss', 'thang cap'],
    relatedIds: ['mental-rampage', 'mecha-tiers', 'synergy-bottleneck'],
  },
  {
    id: 'mental-rampage',
    categoryId: 'mecha',
    term: 'Hội chứng Bạo động Tinh thần',
    enTerm: 'Mental Rampage / Psychic Storm',
    symbol: 'Cảnh báo thần kinh',
    summary:
      'Tình trạng suy sụp thần kinh xảy ra khi sử dụng Tinh thần lực vượt quá ngưỡng an toàn, chiến đấu liên tục ở Vùng Đỏ hoặc ép kết nối cơ giáp sai cấp độ.',
    details: [
      '4 mức trạng thái trong Hồ sơ: Ổn định → Căng thẳng / Mệt mỏi → Tiền Bạo động Tinh thần → Đang Bạo động Tinh thần.',
      'Triệu chứng: Đau đầu dữ dội, ảo giác chiến trường, chảy máu mũi/mắt, mất phân biệt địch-ta và có thể làm nứt vỡ thiết bị điện tử lân cận.',
      'Biện pháp xử lý: Đưa vào Khoang Ngủ Phục hồi Tinh thần, tiêm thuốc an thần thần kinh, hoặc nhờ Omega/bác sĩ Khoa Hỗ Trợ có độ tương thích cao thực hiện dẫn lưu xoa dịu.',
    ],
    keywords: ['bao dong tinh than', 'qua tai', 'than kinh', 'xoa diu', 'hoi chung'],
    relatedIds: ['mental-power', 'synergy-bottleneck', 'eabo-furniture'],
  },
  {
    id: 'mecha-tiers',
    categoryId: 'mecha',
    term: 'Phân hạng Cơ Giáp (C → SS/SSS Thần Cấp)',
    enTerm: 'Mecha Classification',
    symbol: 'C / B / A / S / SS',
    summary:
      'Hệ thống phân loại sức mạnh, hợp kim khung giáp và độ phức tạp lõi điều khiển của Cơ giáp chiến đấu.',
    details: [
      'Hạng C & B (Đại trà): Trang bị phổ biến cho tân binh, lực lượng tuần tra đô thị và sàn đấu ngầm giá rẻ.',
      'Hạng A (Tinh nhuệ): Dành cho sĩ quan tiền tuyến và học viên xuất sắc; độ phản hồi cao, vũ khí năng lượng chuyên biệt.',
      'Hạng S (Đỉnh cao Đế Quốc): Tích hợp công nghệ Áp súc Không gian, chế tác riêng theo sóng não của từng chủ nhân (thường do Tứ Đại Gia Tộc hoặc Bộ Tư lệnh cấp).',
      'Thần Cấp SS / SSS: Cổ vật hoặc nguyên mẫu thất truyền mang năng lực xoay chuyển cả một chiến dịch liên sao.',
    ],
    keywords: ['co giap', 'mecha', 'hang s', 'than cap', 'dai tra'],
    relatedIds: ['spatial-compression', 'synergy-bottleneck', 'mental-power'],
  },
  {
    id: 'spatial-compression',
    categoryId: 'mecha',
    term: 'Công nghệ Áp súc Không gian',
    enTerm: 'Spatial Compression Tech',
    symbol: 'Nút không gian',
    summary:
      'Kỹ thuật mật do Gia tộc Auclair và Viện Kỹ thuật Đế Quốc nắm giữ, cho phép nén toàn bộ một cỗ Cơ giáp khổng lồ vào một vật phẩm nhỏ đeo trên người.',
    details: [
      'Vật chứa thường thấy: Nhẫn ấn gia tộc, mặt dây chuyền, chìa khóa cổ, đồng hồ Quang Não hoặc khuyên tai.',
      'Chỉ triển khai được với Cơ giáp từ hạng S trở lên (hoặc phiên bản thử nghiệm đặc biệt); người dùng kích hoạt bằng sóng Tinh thần lực riêng.',
      'Khi hộp không gian bị nhiễu sóng nặng (VD: Khe Nứt Nhiễu Tín Hiệu tại M-09), cơ giáp có thể không thể giải nén.',
    ],
    keywords: ['ap suc khong gian', 'nut khong gian', 'nhan', 'thu nho', 'auclair'],
    relatedIds: ['mecha-tiers', 'four-families'],
  },
  {
    id: 'synergy-bottleneck',
    categoryId: 'mecha',
    term: 'Nút thắt Cộng hưởng & Tỷ lệ Đồng bộ (Sync %)',
    enTerm: 'Mecha-Mental Resonance Bottleneck',
    symbol: 'Sync %',
    summary:
      'Quy tắc bắt buộc về sự tương xứng giữa cấp Tinh thần lực của phi công và hạng Cơ giáp. Hệ thống tự động kiểm tra và phát cảnh báo ngay trong Hồ sơ Nhân vật.',
    details: [
      'Tối ưu: Cấp Tinh thần lực khớp với hạng Cơ giáp, tỷ lệ đồng bộ đạt 75%–100%, vận hành mượt mà như tay chân thật.',
      'Cảnh báo Quá tải Mạch (Overflow): Phi công S/SS/SSS lái cơ giáp quá yếu (hạng C hoặc B) sẽ khiến dòng năng lượng dư thừa làm cháy nổ mạch điều khiển giữa trận.',
      'Nguy hiểm Tử vong (Hemorrhage): Người có Tinh thần lực thấp (F–B) cố cưỡng ép kết nối cơ giáp hạng S hoặc SS/SSS sẽ chịu phản chấn não bộ dẫn đến xuất huyết não tử vong.',
    ],
    keywords: ['nut that cong huong', 'dong bo', 'sync', 'no mach', 'xuat huyet nao'],
    relatedIds: ['mental-power', 'mecha-tiers', 'mental-rampage'],
  },

  // ===================== 03. BẢN ĐỒ 4 TẦNG & ĐỊA LÝ =====================
  {
    id: 'map-4-layers',
    categoryId: 'geography',
    term: 'Cấu trúc Bản đồ 4 Tầng & Bản vẽ Mặt bằng 2D',
    enTerm: '4-Layer Atlas & 2D Floorplan',
    symbol: 'Tầng 1 → 4 + 2D',
    summary:
      'Hệ thống bản đồ đa tầng cho phép thu phóng từ toàn thiên hà xuống tận từng dãy ký túc xá, khu phố và sơ đồ phòng ốc 2D bên trong.',
    details: [
      'Tầng 1 — Tinh Đồ Thiên Hà: 6 thiên thể & khu vực chiến lược (Đế Tinh, Hành tinh M-09, Azurea, Vệ tinh K-47, Vành đai Ngoài, Tiền tuyến Vùng Đỏ).',
      'Tầng 2 — Khu vực Hành tinh: Các đại khu chức năng bên trong hành tinh (VD: 8 khu lớn trên Đế Tinh).',
      'Tầng 3 — Phân khu & Cơ sở: Từng khoa học viện, dinh thự Tứ Đại Gia Tộc, 10 phân khu Đô thị Tầng trên, Quần thể KTX...',
      'Tầng 4 & Bản vẽ 2D: Các khu chi tiết (5 tòa KTX Prenn theo giới tính, 4 tuyến phố Đại lộ Hologram) kèm chế độ mở Bản vẽ Mặt bằng 2D riêng biệt cho từng địa danh, hỗ trợ kéo thả nhân vật vào từng phòng.',
    ],
    keywords: ['ban do', '4 tang', 'mat bang 2d', 'floorplan', 'tinh do'],
    relatedIds: ['danger-levels', 'hyperlanes', 'floorplan-rooms'],
  },
  {
    id: 'danger-levels',
    categoryId: 'geography',
    term: '4 Mức độ Nguy hiểm Địa danh',
    enTerm: 'Territorial Threat Levels',
    symbol: '● ▲ ◆ ✖',
    summary:
      'Hệ thống phân loại rủi ro an ninh được đồng bộ bằng cả màu sắc lẫn hình khối trên Bản đồ Đa tầng để tránh nhầm lẫn.',
    details: [
      '● An toàn Tuyệt đối (Xanh ngọc): Vùng lõi Đế Tinh & Azurea được Khiên Hành tinh và Hạm đội Hoàng gia bảo vệ.',
      '▲ Bán An toàn (Vàng hổ phách): Bãi thực tập M-09 và Vành đai Ngoài — có giám sát nhưng vẫn tiềm ẩn sự cố, vết nứt tín hiệu hoặc đụng độ lẻ tẻ.',
      '◆ Vô pháp / Khu Ngầm (Cam): Khu Tầng dưới Đế Tinh và Vệ tinh K-47 — nơi luật pháp Đế Quốc bị làm ngơ, tràn lan chợ đen và trường đấu sinh tử.',
      '✖ Vùng Đỏ Trùng Tộc (Đỏ thẫm): Tiền tuyến Vùng Đỏ và Vực Thẳm Trùng Sào — chiến sự khốc liệt, tỷ lệ thương vong cực cao.',
    ],
    keywords: ['nguy hiem', 'an toan', 'vung do', 'vo phap', 'chu giai ban do'],
    relatedIds: ['map-4-layers', 'hyperlanes'],
  },
  {
    id: 'hyperlanes',
    categoryId: 'geography',
    term: 'Đường Siêu Không Gian & Cổng Bước Nhảy',
    enTerm: 'Hyperlanes & Jump Gates',
    symbol: '- - -',
    summary:
      'Các tuyến nối nét đứt chuyển động trên bản đồ biểu thị hành lang di chuyển giữa các hành tinh hoặc tuyến giao thông nội đô.',
    details: [
      'Nét đứt Xanh lam: Tuyến lưu thông thương mại, học viện hoặc hành lang quỹ đạo ổn định.',
      'Nét đứt Đỏ thẫm: Tuyến tiếp vận quân sự hướng về Vùng Đỏ hoặc hành lang giáp ranh khu vực nguy hiểm/vô pháp.',
      'Cảng Tinh Hạm Trung tâm tại Đế Tinh là cửa ngõ bước nhảy không gian chính nối thủ đô với các hành tinh xa.',
    ],
    keywords: ['hyperlane', 'buoc nhay', 'duong noi', 'net dut', 'cang tinh ham'],
    relatedIds: ['map-4-layers', 'danger-levels'],
  },
  {
    id: 'floorplan-rooms',
    categoryId: 'geography',
    term: 'Chú giải 7 Nhóm Phòng trên Bản vẽ 2D',
    enTerm: '2D Architectural Room Kinds',
    symbol: '7 Loại phòng',
    summary:
      'Mỗi địa danh có một bản vẽ mặt bằng 2D riêng gồm nhiều phòng chức năng được mã hóa màu sắc và quy tắc ra vào riêng.',
    details: [
      'Ký túc xá / Lưu trú (dorm): Phòng nghỉ học viên, phòng nội trú hoặc căn hộ dân cư.',
      'An ninh / Khóa sinh trắc (security): Trạm gác, chốt kiểm tra thẻ DNA, khoang cách ly khóa từ.',
      'Y tế / Trị liệu (medical): Phòng y tế, buồng phục hồi tinh thần, kho thuốc ức chế.',
      'Sinh hoạt chung (common): Căng tin, sảnh chờ, quảng trường, phố ẩm thực.',
      'Chiến thuật / Kỹ thuật (tactical): Sa bàn chỉ huy, xưởng bảo dưỡng cơ giáp, phòng máy chủ Quang Não.',
      'Khu VIP / Đặc quyền (vip): Căn hộ quý tộc, khán đài VIP, phòng khánh tiết Hoàng gia.',
      'Hành lang / Kết nối (corridor): Trục di chuyển, thang máy từ trường và cầu nối các phân khu.',
    ],
    keywords: ['mat bang 2d', 'loai phong', 'ky hieu phong', 'an ninh', 'y te', 'vip'],
    relatedIds: ['map-4-layers', 'bedroom-templates'],
  },

  // ===================== 04. ĐẾ QUỐC, HỌC VIỆN & TRÙNG TỘC =====================
  {
    id: 'optical-brain',
    categoryId: 'society',
    term: 'Quang Não (Thiết bị Đầu cuối Cá nhân)',
    enTerm: 'Optical Brain / Quantum Terminal',
    symbol: 'Quang Não',
    summary:
      'Thiết bị đeo cổ tay chiếu màn hình 3D hologram gắn liền với sinh trắc học mỗi công dân — đóng vai trò căn cước, tài khoản tín dụng, mạng liên lạc và giao diện điều khiển.',
    details: [
      'Hạ tầng Mạng lưới Quang Não toàn Đế Quốc do Gia tộc Auclair kiểm soát.',
      'Tích hợp theo dõi nhịp tim, nồng độ pheromone cảnh báo sớm, truyền tin lượng tử và phát sóng livestream giải trí.',
      'Tiêu đề ứng dụng "Đế Tinh Quang Não" mô phỏng chính giao diện tra cứu chiến lược và hồ sơ của thiết bị này.',
    ],
    keywords: ['quang nao', 'optical brain', 'hologram', 'auclair', 'thiet bi'],
    relatedIds: ['four-families', 'spatial-compression'],
  },
  {
    id: 'gene-bureau',
    categoryId: 'society',
    term: 'Hoàng Thất Valois & Cục Thẩm định Tương thích Gen',
    enTerm: 'Imperial House & Gene Compatibility Bureau',
    symbol: 'DNA Match',
    summary:
      'Trung tâm quyền lực tối thượng tại Đế Tinh, lưu trữ kho dữ liệu DNA của toàn bộ công dân nhằm ghép cặp tương thích cao và duy trì huyết thống tinh hoa.',
    details: [
      'Cục Thẩm định Tương thích Gen có quyền gửi "Lệnh Đề xuất Kết hợp" cho những cặp đôi đạt độ tương thích sinh học vượt ngưỡng (thường >85%), gây ra nhiều cuộc hôn nhân chính trị.',
      'Trụ sở đặt ngay trong khuôn viên Hoàng Cung Đế Quốc, được bảo vệ bởi Đội Cận vệ Hoàng gia.',
    ],
    keywords: ['hoang that', 'valois', 'cuc tham dinh gen', 'dna', 'hon uoc', 'lien hon'],
    relatedIds: ['four-families', 'pheromone-gland', 'relationship-legend'],
  },
  {
    id: 'four-families',
    categoryId: 'society',
    term: 'Tứ Đại Gia Tộc Đế Quốc',
    enTerm: 'The Four Great Houses',
    symbol: '4 Gia tộc',
    summary:
      'Bốn gia tộc quý tộc cổ xưa cùng Hoàng thất chi phối quân sự, dược phẩm, công nghệ và chính trị Đế Tinh.',
    details: [
      'Gia tộc Lavigne (⚜️): Bậc thầy chiến lược, tình báo quân vụ và dòng máu sở hữu Tinh thần lực cấp cao.',
      'Gia tộc Bernard (🛡️): Dòng dõi võ tướng tiền tuyến, nổi danh với các phi công Cơ giáp hạng nặng.',
      'Gia tộc Rousseau (🌿): Độc quyền ngành Dược phẩm Sinh học, thuốc ức chế EABO hợp pháp và hệ thống bệnh viện quân y.',
      'Gia tộc Auclair (💠): Nắm giữ Mạng lưới Quang Não, công nghệ Áp súc Không gian và sàn tài chính Đế Đô.',
    ],
    keywords: ['tu dai gia toc', 'lavigne', 'bernard', 'rousseau', 'auclair', 'quy toc'],
    relatedIds: ['gene-bureau', 'optical-brain', 'suppressant-collar'],
  },
  {
    id: 'academies-departments',
    categoryId: 'society',
    term: '3 Đại Học Viện & 4 Khoa Quân Sự',
    enTerm: 'Imperial Academies & 4 Military Faculties',
    symbol: 'Prenn · Lierre · Bouclier',
    summary:
      'Hệ thống đào tạo tinh hoa của Đế Tinh trước khi học viên bước vào quân ngũ hoặc bộ máy điều hành Đế Quốc.',
    details: [
      'Học viện Prenn (🏛️): Đệ nhất Học viện danh giá nhất, gồm cả Khối Quân sự lẫn Khối Văn hóa với đời sống thanh xuân sôi động.',
      'Học viện Lierre (🔬): Thành trì của giới Beta ưu tú, dẫn đầu về kỹ thuật, kinh tế và quản trị tinh tế.',
      'Học viện Quân sự Bouclier (⚔️): Lò luyện thực chiến khắc nghiệt bậc nhất với thao trường trọng lực cao.',
      '4 Khoa Quân sự cốt lõi: (1) Khoa Chỉ Huy — điều phối sa bàn; (2) Khoa Cơ Giáp — xung kích tiền phong; (3) Khoa Chế Tạo — thiết kế & bảo dưỡng cơ giáp (thế mạnh Beta); (4) Khoa Hỗ Trợ & Y tế — trị liệu tinh thần và cứu thương chiến trường.',
    ],
    keywords: ['hoc vien', 'prenn', 'lierre', 'bouclier', '4 khoa', 'chi huy', 'co giap', 'che tao', 'ho tro'],
    relatedIds: ['dorm-zones', 'chronos-seasons'],
  },
  {
    id: 'dorm-zones',
    categoryId: 'society',
    term: 'Hệ thống 5 Khu Ký Túc Xá Phân Loại (Prenn)',
    enTerm: 'Segregated Academy Dormitories',
    symbol: 'Khu A / B / O / N / V',
    summary:
      'Nhằm phòng tránh xung đột pheromone và sự cố phát tình/mẫn cảm, quần thể nội trú Học viện Prenn được tách biệt nghiêm ngặt thành 5 khu độc lập.',
    details: [
      'KTX Khu A (Alpha): Trang bị tường cách âm - lọc mùi công suất lớn và phòng xả áp thể lực.',
      'KTX Khu B (Beta): Khu đông dân nhất, có xưởng đồ án chung và không khí sinh hoạt thoải mái.',
      'KTX Khu O (Omega): Kiểm soát sinh trắc 2 lớp, cảm biến rò rỉ tin tức tố và trạm y tế trực 24/7.',
      'KTX Khu N (Chưa phân hóa): Dành cho học viên dưới 18 tuổi, theo dõi chỉ số sinh học định kỳ chờ ngày thức tỉnh.',
      'KTX Khu V (VIP Quý tộc & Cấp S+): Căn hộ suite rộng rãi dành cho con em gia tộc hoặc học viên tinh thần lực đỉnh cao.',
    ],
    keywords: ['ky tuc xa', 'ktx', 'khu a', 'khu b', 'khu o', 'khu n', 'khu v', 'noi tru'],
    relatedIds: ['academies-departments', 'differentiation', 'bedroom-templates'],
  },
  {
    id: 'nutrient-vs-real-food',
    categoryId: 'society',
    term: 'Dịch Dinh Dưỡng vs Thực phẩm Sinh học Thật',
    enTerm: 'Nutrient Tubes vs Organic Food',
    symbol: 'Ẩm thực Đế Tinh',
    summary:
      'Biểu tượng rõ nét nhất của khoảng cách kinh tế và đời sống thường nhật giữa Đô thị Tầng trên, Học viện và Vành đai Ngoài.',
    details: [
      'Dịch Dinh Dưỡng: Dạng ống tổng hợp cung cấp đủ calo cho cả ngày, rẻ và tiện dụng cho binh sĩ/sinh viên nghèo nhưng hương vị nhạt nhẽo hoặc khó nuốt.',
      'Thực phẩm Sinh học Thật: Rau củ, thịt tự nhiên, trà sữa thật và lẩu tổng hợp tại Đại lộ Hologram hoặc Phố Đèn Neon — món xa xỉ được trân trọng trong đời sống tinh tế.',
    ],
    keywords: ['dich dinh duong', 'am thuc', 'thuc pham', 'tra sua', 'lau tong hop'],
    relatedIds: ['chronos-fortune', 'map-4-layers'],
  },
  {
    id: 'zerg-hierarchy',
    categoryId: 'society',
    term: 'Trùng Tộc & Phân cấp Tiến hóa (Zerg Swarm)',
    enTerm: 'Zerg Swarm Hierarchy',
    symbol: 'Trùng Tộc',
    summary:
      'Mối đe dọa sinh học ngoại lai đến từ Vực Thẳm Trùng Sào ngoài Tiền tuyến Vùng Đỏ, sở hữu tốc độ tiến hóa và thích nghi đáng sợ.',
    details: [
      'Trùng Thấp cấp & Trung cấp: Chiến đấu theo bầy đàn biển trùng, thường xuất hiện tại Tiền tuyến Vùng Đỏ hoặc lẻn vào Vành đai Ngoài.',
      'Trùng Tộc Cao Cấp & Trùng Vương: Đỉnh cao tiến hóa ngụy trang. Có ngoại hình, dòng máu đỏ, thân nhiệt ấm và thậm chí cả pheromone y hệt con người — máy quét thông thường không thể phân biệt.',
    ],
    gmNote:
      'Trong ứng dụng, nhân vật mang thân phận thật là "Trùng Tộc Cao Cấp" hoặc "Trùng Vương" sẽ chỉ lộ vòng avatar màu tím và cảnh báo đặc biệt khi bật Chế độ GM.',
    keywords: ['trung toc', 'zerg', 'trung vuong', 'vung do', 'tra tron'],
    relatedIds: ['disguise-gm', 'danger-levels', 'public-vs-gm'],
  },

  // ===================== 05. TÂM LÝ, NGUYÊN MẪU & QUAN HỆ =====================
  {
    id: 'emotional-5-stages',
    categoryId: 'psychology',
    term: 'Thang Tình Cảm 5 Giai Đoạn',
    enTerm: '5-Stage Emotional Bond Scale',
    symbol: 'GĐ 1 → GĐ 5',
    summary:
      'Thước đo phát triển chiều sâu tình cảm được gắn cho từng mối liên kết trong Mạng lưới Quan hệ, đề cao tiến trình tâm lý tự nhiên thay vì yêu từ cái nhìn đầu tiên.',
    details: [
      'GĐ 1 — Sự Lịch thiệp Xa cách: Giữ kẽ, xã giao chuẩn mực, tôn trọng ranh giới hoặc còn đề phòng nhau.',
      'GĐ 2 — Dò xét & Thử thách: Bắt đầu quan sát điểm yếu, thử phản ứng và va chạm quan điểm để kiểm chứng đối phương.',
      'GĐ 3 — Giằng xé & Kéo đẩy: Cảm xúc mạnh mẽ đối lập với lý trí, nghĩa vụ gia tộc hoặc nỗi sợ tổn thương.',
      'GĐ 4 — Thói quen & Đồng minh: Trở thành chỗ dựa mặc định của nhau trong cuộc sống và chiến trường, giao phó lưng cho nhau.',
      'GĐ 5 — Tri kỷ Trăm năm: Sự thấu hiểu sâu sắc nhất, gắn bó trọn đời nhưng vẫn tôn trọng tuyệt đối tự do và bản ngã của đối phương.',
    ],
    keywords: ['thang tinh cam', '5 giai doan', 'gd 1', 'gd 5', 'tri ky', 'quan he'],
    relatedIds: ['relationship-legend', 'marking-system'],
  },
  {
    id: 'relationship-legend',
    categoryId: 'psychology',
    term: 'Chú giải 8 Loại Quan hệ & Màu Đường nối',
    enTerm: 'Relationship Web Edge Colors',
    symbol: 'Sơ đồ Quan hệ',
    summary:
      'Hệ thống mã hóa màu đường nối trên Mạng lưới Quan hệ giúp đọc nhanh bản chất liên kết giữa các nhân vật.',
    details: [
      'Vàng kim (#f5c542): Hôn ước / Liên hôn Chính trị.',
      'Hồng phấn (#f472b6): Tình cảm / Tri kỷ, Đánh dấu Tạm thời, Đánh dấu Vĩnh viễn.',
      'Xanh lam (#38bdf8): Đồng đội / Đồng minh / Cấp trên – cấp dưới.',
      'Đỏ thẫm (#ff3358): Đối thủ / Thù địch / Bài xích sinh học.',
      'Tím huyền (#b84dff): Bí mật / Thao túng / Giám sát ngầm / Liên hệ Trùng tộc.',
      'Xám bạc (#94a3b8): Đã có chủ / Miễn nhiễm (không phát sinh hấp dẫn lãng mạn).',
    ],
    keywords: ['duong noi', 'mang luoi quan he', 'mau sac', 'hon uoc', 'dong minh', 'thu dich'],
    relatedIds: ['emotional-5-stages', 'marking-system', 'gene-bureau'],
  },
  {
    id: 'dark-core',
    categoryId: 'psychology',
    term: 'Hạt Nhân Tối (Dark Core) & Thói quen (Quirk)',
    enTerm: 'Hidden Motivation & Behavioral Quirk',
    symbol: 'Hồ sơ Tâm lý',
    summary:
      'Hai lớp chiều sâu tính cách trong Hồ sơ Nhân vật: bề nổi dễ nhận biết qua hành động thường ngày và góc khuất bị chôn giấu sâu nhất.',
    details: [
      'Thói quen / Chi tiết đời thường (Quirk): Những cử chỉ nhỏ tạo sức sống nhân vật (VD: luôn xoay nhẫn cơ giáp khi suy nghĩ, sưu tầm trà đen cổ, ghét vị dịch dinh dưỡng).',
      'Hạt Nhân Tối (Dark Core): Tổn thương quá khứ, bí mật phản quốc, ám ảnh kiểm soát hoặc nỗi sợ thầm kín — chỉ hiển thị trong Hồ sơ khi bật Chế độ GM (Toàn tri).',
    ],
    keywords: ['hat nhan toi', 'dark core', 'quirk', 'thoi quen', 'bi mat', 'tam ly'],
    relatedIds: ['archetypes-12', 'public-vs-gm'],
  },
  {
    id: 'archetypes-12',
    categoryId: 'psychology',
    term: '12 Nguyên Mẫu Nhân Vật & Đối chiếu MBTI',
    enTerm: '12 Character Archetypes',
    symbol: 'MBTI / Archetype',
    summary:
      'Bộ 12 khung hình tượng tâm lý có sẵn trong Trình tạo Nhân vật giúp định hình nhanh giọng điệu và cách ứng xử của từng người.',
    details: [
      'Nhóm Kỷ luật & Gánh vác: Trụ cột Kiệt sức (ISTJ/ESTJ), Sĩ quan Đa nghi (INTJ), Người Mệt mỏi Lịch thiệp (ISFJ), Át chủ bài Đổ vỡ (Broken Ace).',
      'Nhóm Tự do & Đột phá: Công chức Chán đời (INTP), Kẻ Phá đám Thiên tài (ENTP), Cún Vàng Tiên phong (ESFP), Ký sinh Vô tư (ISFP).',
      'Nhóm Cảm xúc & Ảnh hưởng: Bạch Liên Hoa Tuyệt đối (INFJ), Dịu dàng Phổ quát (ENFJ), Thiên thần Ngây thơ (ESFJ/ENFP), Quý tộc Tôn thờ / Thâm tình.',
    ],
    keywords: ['nguyen mau', 'archetype', 'mbti', 'broken ace', 'bach lien hoa', 'tinh cach'],
    relatedIds: ['dark-core', 'morphology-paradox'],
  },

  // ===================== 06. CHRONOS & KHÍ VẬN 1D10 =====================
  {
    id: 'chronos-seasons',
    categoryId: 'chronos',
    term: 'Hệ thống Thời gian Chronos & 4 Mùa Vũ Trụ',
    enTerm: 'Chronos Calendar & 28-Day Seasons',
    symbol: '28 Ngày / Mùa',
    summary:
      'Bộ lịch vận hành thế giới trên thanh công cụ, tự động luân chuyển qua 4 khung giờ trong ngày và sang mùa mới sau mỗi chu kỳ 28 ngày.',
    details: [
      '4 Khung giờ: Sáng (06:00–11:59) → Chiều (12:00–17:59) → Tối (18:00–23:59) → Đêm khuya (00:00–05:59).',
      'Xuân: Lễ hội Tinh tú tại Đế Tinh, đồng thời là mùa Trùng tộc sinh sản mạnh ở Tiền tuyến.',
      'Hè: Mùa bão bức xạ và kỳ Thực tập Thực địa Năm 3 tại Hành tinh M-09; giới quý tộc nghỉ mát ở Azurea.',
      'Thu: Giải đấu Liên Học viện (Prenn · Lierre · Bouclier) và Lễ Tưởng niệm Chiến sĩ Tiền tuyến.',
      'Đông: Bão tuyết đóng băng, Lễ hội Neon Băng ở Đô thị Tầng trên và những nồi lẩu tổng hợp tại Khu Tầng dưới.',
    ],
    keywords: ['chronos', 'thoi gian', '4 mua', 'xuan he thu dong', '28 ngay', 'khung gio'],
    relatedIds: ['chronos-fortune', 'academies-departments'],
  },
  {
    id: 'chronos-fortune',
    categoryId: 'chronos',
    term: 'Xúc xắc Khí Vận 1D10 (Đại Hung → Đại Cát)',
    enTerm: '1D10 Daily Fortune Roll',
    symbol: '1D10 (1–10)',
    summary:
      'Cơ chế gieo xúc xắc 10 mặt (1 đến 10) mỗi ngày nhằm tạo biến cố bất ngờ và sắc thái vận khí cho bối cảnh nhập vai hoặc sáng tác.',
    details: [
      '10 (Đại Cát) & 9 (Trung Cát): Đồng bộ cơ giáp thăng hoa, thời tiết hoàn hảo, gặp cơ duyên hiếm.',
      '8 – 7 (Tiểu Cát): Ngày học tập, huấn luyện và giao tiếp thuận lợi.',
      '6 – 5 (Bình): Một ngày yên bình đúng nhịp sinh hoạt thường nhật Đế Quốc.',
      '4 – 2 (Tiểu Hung): Trục trặc nhỏ như Quang Não chập chờn, kiểm tra đột xuất, kẹt phi hành khí hoặc va chạm lời nói.',
      '1 (Đại Hung): Biến cố nghiêm trọng — thời tiết cực đoan, hỏng hóc cơ giáp, Trùng tộc tập kích hoặc bị phe đối địch gài bẫy.',
    ],
    keywords: ['1d10', 'khi van', 'xuc xac', 'dai cat', 'dai hung', 'tieu hung', 'binh'],
    relatedIds: ['chronos-seasons', 'nutrient-vs-real-food'],
  },

  // ===================== 07. PHÒNG NGỦ RIÊNG & NỘI THẤT =====================
  {
    id: 'bedroom-templates',
    categoryId: 'bedroom',
    term: '6 Loại hình Phòng Ngủ Riêng của Nhân vật',
    enTerm: 'Private Bedroom Archetypes',
    symbol: '28m² → 85m²',
    summary:
      'Hệ thống không gian cá nhân trong tab Phòng Ngủ Riêng cho phép tạo và tùy biến nơi ở khớp với thân phận, cấp bậc và địa điểm sống của từng nhân vật.',
    details: [
      'Ký túc xá Học viện (10×8 · 28m²): Gọn gàng chuẩn nội trú Prenn / Lierre / Bouclier.',
      'KTX VIP Quý tộc (12×9 · 48m²): Phòng suite rộng có góc tiếp khách và cửa kính toàn cảnh.',
      'Căn hộ Riêng Đô thị Tầng trên (14×10 · 72m²): Căn hộ cao tầng đầy đủ không gian sống và giải trí.',
      'Phòng Ngủ Dinh thự Gia tộc (14×10 · 85m²): Tẩm cung xa hoa thuộc Hoàng cung hoặc Tứ Đại Gia Tộc.',
      'Căn hộ Gác mái Khu Tầng dưới (12×8 · 42m²): Nơi ẩn náu kín đáo cửa thép gia cố, ánh đèn neon trầm.',
      'Khoang Sĩ quan Kỳ hạm (11×8 · 36m²): Khoang bọc giáp hợp kim trên Thiết giáp hạm Tiền tuyến nhìn ra tinh vân Vùng Đỏ.',
    ],
    keywords: ['phong ngu', 'ky tuc xa', 'can ho rieng', 'dinh thu', 'gac mai', 'khoang sy quan'],
    relatedIds: ['eabo-furniture', 'bedroom-controls', 'dorm-zones'],
  },
  {
    id: 'eabo-furniture',
    categoryId: 'bedroom',
    term: 'Chú thích Thiết bị & Nội thất Đặc thù EABO',
    enTerm: 'EABO Specialized Room Gear',
    symbol: 'Tiện ích EABO',
    summary:
      'Ngoài giường, bàn học và đồ trang trí thông thường, Phòng Ngủ Riêng tích hợp các thiết bị sinh học - chiến thuật đặc trưng của thế giới Đế Tinh.',
    details: [
      'Ổ Gối Mềm & Thú bông (Nesting Corner): Góc làm tổ bản năng giúp Omega cảm thấy an toàn trong kỳ Phát tình; tự động thêm gợi ý cho phòng Omega mới tạo.',
      'Máy Lọc Pheromone: Thiết bị trung hòa tin tức tố trong không khí, ngăn rò rỉ mùi ra hành lang hoặc khử mùi người lạ.',
      'Két Thuốc Ức chế: Tủ lạnh sinh học có khóa mã bảo quản ống thuốc ức chế và vật tư y tế khẩn cấp.',
      'Khoang Ngủ Phục hồi Tinh thần: Buồng trị liệu vi sóng giúp hạ nhiệt sóng não sau khi chiến đấu cơ giáp hoặc Tiền Bạo động Tinh thần.',
      'Cửa Sinh Trắc (Biometric Door): Khóa nhận diện vân tay, mống mắt và mẫu pheromone chủ phòng.',
    ],
    keywords: ['o lam to', 'may loc pheromone', 'ket thuoc uc che', 'khoang ngu phuc hoi', 'cua sinh trac'],
    relatedIds: ['bedroom-templates', 'heat-rut', 'mental-rampage', 'suppressant-collar'],
  },
  {
    id: 'bedroom-controls',
    categoryId: 'bedroom',
    term: 'Quy tắc Bày trí & Phím tắt Studio Phòng ngủ',
    enTerm: 'Studio Controls & Shortcuts',
    symbol: 'R · D · Del · ↑↓←→',
    summary:
      'Hướng dẫn thao tác nhanh khi trang trí sàn phòng 2D và cách hệ thống xử lý va chạm giữa thảm và đồ nội thất.',
    details: [
      'Phân lớp Thảm vs Đồ đứng: Các loại thảm (lớp sàn) luôn nằm dưới đồ nội thất nên bạn có thể đặt giường, bàn trà hoặc sofa chồng lên thảm; đồ đứng không được đè lên nhau (viền đỏ báo va chạm).',
      'Nhấp chọn món đồ: Mở thanh tùy chỉnh dưới đáy để đổi bảng màu, gắn ghi chú riêng (VD: "Gối mùi Tuyết Tùng"), xoay 90°, nhân bản hoặc xóa.',
      'Phím tắt bàn phím: R (Xoay 90°), D (Nhân bản), Delete/Backspace (Xóa), Phím Mũi tên (dịch chuyển chính xác từng ô), Esc (bỏ chọn).',
      'Token Nhân vật: Có thể kéo thả biểu tượng nhân vật đi khắp phòng hoặc bật/tắt hiển thị trên thanh công cụ.',
    ],
    keywords: ['phim tat', 'xoay', 'keo tha', 'tham', 'va cham', 'studio'],
    relatedIds: ['bedroom-templates', 'eabo-furniture'],
  },

  // ===================== 08. CHÚ THÍCH GIAO DIỆN & VIẾT TẮT =====================
  {
    id: 'public-vs-gm',
    categoryId: 'ui-guide',
    term: 'Chế độ Công khai vs Chế độ GM (Toàn tri)',
    enTerm: 'Public View vs Game Master Mode',
    symbol: 'Công khai / GM',
    summary:
      'Nút chuyển đổi trên thanh tiện ích giúp tách biệt thông tin công dân bình thường thấy được với sự thật toàn tri dành cho người viết truyện hoặc quản trò (GM).',
    details: [
      'Chế độ Công khai (Mặc định): Hiển thị giới tính & mùi hương công khai, giữ kín nhân vật ngụy trang (Omega giả Beta, Trùng Tộc giả người) và ẩn mục Hạt Nhân Tối.',
      'Chế độ GM — Toàn tri (Viền tím): Phơi bày toàn bộ giới tính thật, mùi thật, đánh dấu cảnh báo Trùng Tộc Cao Cấp/Trùng Vương và mở khóa phần Hạt Nhân Tối trong Hồ sơ.',
    ],
    keywords: ['gm', 'che do gm', 'cong khai', 'toan tri', 'mat', 'nguy trang'],
    relatedIds: ['disguise-gm', 'zerg-hierarchy', 'dark-core'],
  },
  {
    id: 'caste-ring-legend',
    categoryId: 'ui-guide',
    term: 'Quy ước Màu Vòng Avatar Nhân vật',
    enTerm: 'Avatar Caste Ring Color Code',
    symbol: 'Màu vòng Avatar',
    summary:
      'Màu viền bao quanh ảnh đại diện hoặc chữ viết tắt tên nhân vật trên Bản đồ, Hồ sơ, Phòng ngủ và Mạng lưới Quan hệ thể hiện giới tính thứ cấp hiện đang hiển thị.',
    details: [
      'Vàng kim (#f5c542): Enigma.',
      'Đỏ san hô (#ef4444): Alpha.',
      'Xanh ngọc (#14b8a6): Beta.',
      'Hồng phấn (#f472b6): Omega.',
      'Tím đậm (#a855f7): Trùng Tộc Cao Cấp / Trùng Vương (chỉ lộ trong Chế độ GM).',
      'Xám bạc (#94a3b8): Chưa phân hóa (<18 tuổi).',
    ],
    keywords: ['mau vong', 'avatar', 'ky hieu mau', 'chu thich mau'],
    relatedIds: ['eabo-system', 'public-vs-gm'],
  },
  {
    id: 'data-backup-json',
    categoryId: 'ui-guide',
    term: 'Lưu trữ Tự động & Sao lưu Dữ liệu (JSON)',
    enTerm: 'Local Persistence & JSON Export/Import',
    symbol: 'JSON Backup',
    summary:
      'Mọi thay đổi về địa danh, ảnh khu vực, nhân vật, quan hệ, thế lực, lịch Chronos và phòng ngủ riêng đều tự lưu ngay vào trình duyệt và có thể sao lưu thành tệp JSON.',
    details: [
      'Xuất file JSON (Nút Dữ liệu): Tải về toàn bộ thế giới của bạn để lưu trữ lâu dài hoặc chuyển sang thiết bị khác.',
      'Nhập file JSON: Khôi phục toàn bộ dữ liệu từ bản sao lưu có sẵn (hệ thống tự kiểm tra hợp lệ và giữ an toàn dữ liệu).',
      'Xóa nhân vật mẫu: Xóa sạch nhân vật & phòng ngủ mặc định nhưng giữ nguyên toàn bộ Bản đồ 4 tầng và Thế lực để bạn tự xây dàn nhân vật mới.',
    ],
    keywords: ['du lieu', 'json', 'sao luu', 'backup', 'localstorage', 'xuat file'],
    relatedIds: ['public-vs-gm'],
  },
];

export const CASTE_LEGEND_ITEMS: LegendSwatchItem[] = [
  { label: 'Enigma', code: 'E', color: '#f5c542', desc: 'Tối thượng cực hiếm · Có thể áp chế & chuyển hóa Alpha' },
  { label: 'Alpha', code: 'A', color: '#ef4444', desc: 'Thể chất & Tinh thần lực mạnh · Có kỳ Mẫn cảm (Rut)' },
  { label: 'Beta', code: 'B', color: '#14b8a6', desc: 'Đa số xã hội · Miễn nhiễm pheromone, xương sống kỹ thuật' },
  { label: 'Omega', code: 'O', color: '#f472b6', desc: 'Xoa dịu bạo động tinh thần · Có kỳ Phát tình (Heat) & làm tổ' },
  { label: 'Chưa phân hóa', code: '<18', color: '#94a3b8', desc: 'Dưới 18 tuổi · Sống như Beta, chờ ngày thức tỉnh' },
  { label: 'Trùng Tộc / Trùng Vương', code: 'GM', color: '#a855f7', desc: 'Ngụy trang hoàn hảo như người · Chỉ lộ trong Chế độ GM' },
];

export const DANGER_LEGEND_ITEMS: LegendSwatchItem[] = [
  { label: 'An toàn Tuyệt đối', code: '●', color: '#10b981', desc: 'Vùng lõi có Khiên hành tinh & Hạm đội Hoàng gia bảo vệ' },
  { label: 'Bán An toàn', code: '▲', color: '#f59e0b', desc: 'Khu huấn luyện M-09 hoặc Vành đai Ngoài có rủi ro cục bộ' },
  { label: 'Vô pháp / Khu Ngầm', code: '◆', color: '#f97316', desc: 'Chợ đen, trường đấu sinh tử, luật Đế Quốc bị làm ngơ' },
  { label: 'Vùng Đỏ Trùng Tộc', code: '✖', color: '#ff3358', desc: 'Chiến tuyến sinh tử, biển Trùng tộc và mưa axit' },
];

export const RELATIONSHIP_EDGE_LEGEND: LegendSwatchItem[] = [
  { label: 'Hôn ước / Liên hôn', color: '#f5c542', desc: 'Cam kết gia tộc hoặc chỉ định từ Cục Thẩm định Gen' },
  { label: 'Tình cảm / Đánh dấu Sinh học', color: '#f472b6', desc: 'Tri kỷ, yêu đương, đánh dấu tạm thời hoặc vĩnh viễn' },
  { label: 'Đồng đội / Đồng minh', color: '#38bdf8', desc: 'Chiến hữu cùng khoa, đồng minh chính trị hoặc cấp trên' },
  { label: 'Đối thủ / Thù địch', color: '#ff3358', desc: 'Cạnh tranh gay gắt, ân oán gia tộc hoặc bài xích mùi' },
  { label: 'Bí mật / Thao túng', color: '#b84dff', desc: 'Theo dõi ngầm, giao dịch chợ đen hoặc liên hệ Trùng tộc' },
  { label: 'Đã có chủ / Miễn nhiễm', color: '#94a3b8', desc: 'Ranh giới sinh học rõ ràng, không phát sinh lãng mạn' },
];

export const SYNERGY_MATRIX_ROWS: {
  mental: string;
  mecha: string;
  status: 'optimal' | 'warning' | 'danger';
  result: string;
  detail: string;
}[] = [
  {
    mental: 'S / SS / SSS',
    mecha: 'Hạng S · SS/SSS',
    status: 'optimal',
    result: 'Cộng hưởng Tối ưu',
    detail: 'Khai phóng toàn bộ sức mạnh cơ giáp, kích hoạt Áp súc Không gian ổn định.',
  },
  {
    mental: 'A / B',
    mecha: 'Hạng A · B · C',
    status: 'optimal',
    result: 'Vận hành Ổn định',
    detail: 'Độ đồng bộ tốt, phù hợp huấn luyện học viện và tác chiến tiêu chuẩn.',
  },
  {
    mental: 'S / SS / SSS',
    mecha: 'Hạng C · B',
    status: 'warning',
    result: 'Cảnh báo Quá tải Mạch',
    detail: 'Dòng Tinh thần lực quá mạnh có thể làm cháy bảng mạch hoặc nổ lõi cơ giáp cấp thấp.',
  },
  {
    mental: 'F / E / D / C / B',
    mecha: 'Hạng S · SS/SSS',
    status: 'danger',
    result: 'Nguy hiểm Xuất huyết Não',
    detail: 'Phản chấn thần kinh cực mạnh từ lõi cơ giáp cao cấp gây hôn mê hoặc tử vong tức thì.',
  },
];

export const ABBREVIATIONS_LIST: AbbreviationItem[] = [
  { code: 'EABO', full: 'Enigma – Alpha – Beta – Omega', meaning: 'Hệ thống 4 giới tính sinh học thứ cấp cốt lõi của vũ trụ.' },
  { code: 'GM', full: 'Game Master (Chế độ Toàn tri)', meaning: 'Chế độ quản trò/tác giả soi thân phận ngụy trang, Trùng tộc và Hạt nhân tối.' },
  { code: 'KTX', full: 'Ký Túc Xá Nội trú', meaning: '5 tòa nội trú phân loại (Khu A, B, O, N, V) tại Học viện Prenn.' },
  { code: 'NV', full: 'Nhân vật', meaning: 'Hồ sơ cá thể được lưu trong hệ thống Quang Não.' },
  { code: 'S / SS / SSS', full: 'Phân cấp Đỉnh cao', meaning: 'Các bậc hiếm nhất của Tinh thần lực và Cơ giáp Thần cấp.' },
  { code: 'Sync %', full: 'Tỷ lệ Đồng bộ Cơ giáp', meaning: 'Mức độ ăn khớp sóng não giữa phi công và lõi cơ giáp (0–100%).' },
  { code: '1D10', full: 'Xúc xắc 10 mặt (1–10)', meaning: 'Cơ chế gieo Khí Vận hằng ngày từ 1 (Đại Hung) đến 10 (Đại Cát).' },
  { code: 'GĐ 1–5', full: '5 Giai đoạn Tình cảm', meaning: 'Thang phát triển quan hệ từ Lịch thiệp Xa cách đến Tri kỷ Trăm năm.' },
  { code: 'Heat / Rut', full: 'Kỳ Phát tình / Kỳ Mẫn cảm', meaning: 'Chu kỳ bùng phát pheromone của Omega (Heat) và Alpha/Enigma (Rut).' },
  { code: 'HQ', full: 'Headquarters (Đại bản doanh)', meaning: 'Trụ sở chính của một Thế lực được liên kết trực tiếp trên Bản đồ.' },
  { code: 'Red Zone', full: 'Tiền tuyến Vùng Đỏ', meaning: 'Vùng chiến sự ác liệt ngoài biên giới nơi Quân đội ngăn chặn Trùng Tộc.' },
  { code: 'Outer Rim', full: 'Vành đai Ngoài', meaning: 'Vành đai thuộc địa khai khoáng bị cắt tiếp tế, âm ỉ phong trào bất mãn.' },
  { code: 'MBTI', full: '16 Nhóm Tính cách', meaning: 'Chỉ số tâm lý đi kèm 12 Nguyên mẫu Nhân vật (ISTJ, INTP, ENTP, INFJ...).' },
  { code: 'JSON', full: 'Tệp Sao lưu Dữ liệu', meaning: 'Định dạng xuất/nhập toàn bộ dữ liệu thế giới, nhân vật và phòng ngủ.' },
];
