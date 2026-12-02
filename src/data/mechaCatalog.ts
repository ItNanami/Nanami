import type {
  MechaBackpackId,
  MechaCoreId,
  MechaFrameId,
  MechaHeadId,
  MechaOffhandId,
  MechaWeaponId,
} from '../types/world';

export interface MechaStatDelta {
  armor: number;
  firepower: number;
  mobility: number;
  sync: number;
  thermal: number;
  output: number;
  heightDelta?: number;
  massDelta?: number;
}

export interface MechaPartOption<T extends string> {
  id: T;
  name: string;
  tag: string;
  desc: string;
  stats: MechaStatDelta;
}

export interface MechaPaintPreset {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  energy: string;
}

export const MECHA_BUILD_TIERS: {
  id: string;
  shortLabel: string;
  minMental: string;
  statBonus: number;
  supportsSpatial: boolean;
  desc: string;
}[] = [
  {
    id: 'C',
    shortLabel: 'Hạng C',
    minMental: 'D',
    statBonus: 0,
    supportsSpatial: false,
    desc: 'Khung đại trà dùng cho huấn luyện sơ cấp và tuần tra đô thị.',
  },
  {
    id: 'B',
    shortLabel: 'Hạng B',
    minMental: 'C',
    statBonus: 8,
    supportsSpatial: false,
    desc: 'Khung tiêu chuẩn Học viện Quân sự & Trường đấu hạng trung.',
  },
  {
    id: 'A',
    shortLabel: 'Hạng A',
    minMental: 'A',
    statBonus: 16,
    supportsSpatial: false,
    desc: 'Khung tinh nhuệ dành cho đội trưởng khoa và sĩ quan hạm đội.',
  },
  {
    id: 'S',
    shortLabel: 'Hạng S',
    minMental: 'S',
    statBonus: 24,
    supportsSpatial: true,
    desc: 'Chế tác theo sóng não riêng, tích hợp công nghệ Áp súc Không gian.',
  },
  {
    id: 'SS/SSS (Thần Cấp)',
    shortLabel: 'Thần Cấp',
    minMental: 'SS',
    statBonus: 32,
    supportsSpatial: true,
    desc: 'Nguyên mẫu huyền thoại thất truyền, sức công phá cấp chiến dịch.',
  },
];

export const MECHA_FRAMES: (MechaPartOption<MechaFrameId> & {
  baseHeightM: number;
  baseMassT: number;
})[] = [
  {
    id: 'vanguard',
    name: 'Khung Xung kích Tiên phong',
    tag: 'Cân bằng · Tiền tuyến',
    desc: 'Kết cấu linh hoạt, giáp vai vát góc tối ưu cho cận chiến tốc độ cao.',
    baseHeightM: 16.8,
    baseMassT: 48.5,
    stats: { armor: 46, firepower: 48, mobility: 52, sync: 48, thermal: 46, output: 48 },
  },
  {
    id: 'paladin',
    name: 'Khung Thiết giáp Hạng nặng',
    tag: 'Phòng thủ · Pháo đài',
    desc: 'Giáp kép hợp kim lõi chịu được mưa axit và hỏa lực trực diện từ biển Trùng.',
    baseHeightM: 19.4,
    baseMassT: 78.2,
    stats: { armor: 68, firepower: 54, mobility: 30, sync: 42, thermal: 56, output: 54 },
  },
  {
    id: 'phantom',
    name: 'Khung Ám sát Tàng hình',
    tag: 'Siêu cơ động · Ẩn thân',
    desc: 'Khung mảnh siêu nhẹ phủ lớp hấp thụ radar, chuyên đột kích điểm yếu tuyến thể.',
    baseHeightM: 15.2,
    baseMassT: 33.4,
    stats: { armor: 30, firepower: 46, mobility: 70, sync: 56, thermal: 50, output: 44 },
  },
  {
    id: 'command',
    name: 'Khung Chỉ huy Sa bàn',
    tag: 'Điều phối · Cảm biến',
    desc: 'Tích hợp ăng-ten khuếch đại sóng Tinh thần lực kết nối toàn bộ tiểu đội.',
    baseHeightM: 17.5,
    baseMassT: 51.0,
    stats: { armor: 48, firepower: 44, mobility: 48, sync: 64, thermal: 52, output: 54 },
  },
  {
    id: 'sniper',
    name: 'Khung Pháo kích Viễn chinh',
    tag: 'Tầm xa · Chính xác',
    desc: 'Giáp vai bất đối xứng và khớp chân khóa neo chống giật cho vũ khí từ trường.',
    baseHeightM: 17.9,
    baseMassT: 54.8,
    stats: { armor: 40, firepower: 64, mobility: 42, sync: 52, thermal: 58, output: 56 },
  },
  {
    id: 'seraph',
    name: 'Khung Thần cấp Quang cánh',
    tag: 'Tinh hoa · Cực hạn',
    desc: 'Khung cấu trúc tinh thể cộng hưởng trực tiếp với Tinh thần lực cấp S–SSS.',
    baseHeightM: 18.6,
    baseMassT: 44.0,
    stats: { armor: 52, firepower: 58, mobility: 62, sync: 66, thermal: 54, output: 64 },
  },
];

export const MECHA_HEADS: MechaPartOption<MechaHeadId>[] = [
  {
    id: 'visor-tactical',
    name: 'Kính ngắm Chiến thuật',
    tag: 'Đa năng',
    desc: 'Kính toàn cảnh hiển thị quỹ đạo đạn và dự đoán phản ứng mục tiêu.',
    stats: { armor: 4, firepower: 4, mobility: 2, sync: 6, thermal: 4, output: 2 },
  },
  {
    id: 'crown-imperial',
    name: 'Vương miện Hoàng gia',
    tag: 'Chỉ huy',
    desc: 'Cảm biến vương miện mạ hợp kim vàng khuếch đại tầm phủ sóng chỉ huy.',
    stats: { armor: 6, firepower: 2, mobility: 0, sync: 12, thermal: 4, output: 6 },
  },
  {
    id: 'stealth-mono',
    name: 'Mắt đơn Quang học Tàng hình',
    tag: 'Trinh sát',
    desc: 'Ống kính đơn độ nhạy nhiệt cực cao, phát hiện Trùng tộc ẩn mình trong sương.',
    stats: { armor: 2, firepower: 6, mobility: 6, sync: 8, thermal: 6, output: 0 },
  },
  {
    id: 'horn-valkyrie',
    name: 'Sừng Chiến thần Valkyrie',
    tag: 'Xung kích',
    desc: 'Bộ ổn định cộng hưởng thần kinh giảm 18% nguy cơ sốc sóng não khi cận chiến.',
    stats: { armor: 6, firepower: 6, mobility: 4, sync: 10, thermal: 2, output: 6 },
  },
  {
    id: 'dome-recon',
    name: 'Vòm Quét Radar Điện từ',
    tag: 'Tác chiến điện tử',
    desc: 'Phá nhiễu tín hiệu Khe Nứt và khóa tọa độ pháo kích ở khoảng cách 40km.',
    stats: { armor: 4, firepower: 8, mobility: -2, sync: 10, thermal: 8, output: 4 },
  },
];

export const MECHA_BACKPACKS: MechaPartOption<MechaBackpackId>[] = [
  {
    id: 'twin-ion',
    name: 'Động cơ Phản lực Ion Kép',
    tag: 'Cơ động chuẩn',
    desc: 'Hai ống đẩy vector giúp đổi hướng tức thời trong không gian không trọng lực.',
    stats: { armor: 2, firepower: 0, mobility: 12, sync: 2, thermal: 8, output: 6, massDelta: 3.2 },
  },
  {
    id: 'seraph-wings',
    name: 'Cánh Quang Năng 6 Dải',
    tag: 'Cộng hưởng S+',
    desc: 'Phát tán cánh năng lượng tinh thể vừa đẩy siêu thanh vừa xả nhiệt lõi tức thì.',
    stats: { armor: 4, firepower: 6, mobility: 18, sync: 10, thermal: 12, output: 14, massDelta: 2.8 },
  },
  {
    id: 'heavy-reactor',
    name: 'Lò Phản ứng Giáp Nặng',
    tag: 'Công suất cực đại',
    desc: 'Tăng mạnh nguồn cấp cho pháo nặng và khiên năng lượng nhưng giảm độ linh hoạt.',
    stats: { armor: 14, firepower: 8, mobility: -6, sync: 0, thermal: 14, output: 18, massDelta: 11.5 },
  },
  {
    id: 'stealth-fins',
    name: 'Vây Tàng hình Tán xạ Nhiệt',
    tag: 'Ẩn tín hiệu',
    desc: 'Giảm 90% dấu vết hồng ngoại và tiếng ồn động cơ khi đột nhập.',
    stats: { armor: 0, firepower: 2, mobility: 14, sync: 6, thermal: 16, output: 4, massDelta: 1.9 },
  },
  {
    id: 'rail-pods',
    name: 'Khoang Tên lửa & Tiếp vận Vai',
    tag: 'Hỏa lực áp đảo',
    desc: 'Mang theo 24 tên lửa dẫn đường vi mô chuyên quét sạch bầy Trùng cấp thấp.',
    stats: { armor: 6, firepower: 16, mobility: -2, sync: 2, thermal: 4, output: 8, massDelta: 8.4 },
  },
];

export const MECHA_WEAPONS: MechaPartOption<MechaWeaponId>[] = [
  {
    id: 'plasma-blade',
    name: 'Trường kiếm Plasma Siêu nhiệt',
    tag: 'Cận chiến sắc bén',
    desc: 'Lưỡi kiếm năng lượng cắt ngọt giáp kitin của Trùng tộc Trung – Cao cấp.',
    stats: { armor: 2, firepower: 14, mobility: 6, sync: 6, thermal: 2, output: 4, massDelta: 2.4 },
  },
  {
    id: 'kinetic-lance',
    name: 'Thương Xung kích Động năng',
    tag: 'Đột phá giáp',
    desc: 'Mũi thương rung tần số cao chuyên xuyên thủng phòng tuyến và cơ giáp hạng nặng.',
    stats: { armor: 4, firepower: 16, mobility: 2, sync: 4, thermal: 4, output: 4, massDelta: 4.1 },
  },
  {
    id: 'rail-rifle',
    name: 'Súng trường Từ trường Railgun',
    tag: 'Bắn tỉa tầm xa',
    desc: 'Gia tốc đạn hợp kim lõi ở vận tốc Mach 12 với độ giật chuẩn xác.',
    stats: { armor: 0, firepower: 18, mobility: 0, sync: 6, thermal: -2, output: 8, massDelta: 5.2 },
  },
  {
    id: 'twin-fangs',
    name: 'Móng vuốt Hợp kim Trường Đấu',
    tag: 'Cận chiến hoang dã',
    desc: 'Vũ khí tháo lắp nhanh nổi tiếng ở Đấu trường Ngầm, xé giáp ở cự ly gần.',
    stats: { armor: 2, firepower: 13, mobility: 10, sync: 4, thermal: 6, output: 0, massDelta: 1.8 },
  },
  {
    id: 'heavy-cannon',
    name: 'Pháo Hạt Năng lượng Nặng',
    tag: 'Hủy diệt diện rộng',
    desc: 'Xả chùm hạt ion quét sạch cả một hành lang chiến tuyến nhưng sinh nhiệt lớn.',
    stats: { armor: 4, firepower: 22, mobility: -6, sync: 2, thermal: -6, output: 12, massDelta: 9.6 },
  },
  {
    id: 'scepter-link',
    name: 'Trượng Dẫn truyền Sa bàn',
    tag: 'Khuếch đại Tinh thần',
    desc: 'Vừa phát xung năng lượng tự vệ vừa chiếu bản đồ chiến thuật 3D cho đồng minh.',
    stats: { armor: 2, firepower: 10, mobility: 4, sync: 14, thermal: 8, output: 8, massDelta: 2.1 },
  },
];

export const MECHA_OFFHANDS: MechaPartOption<MechaOffhandId>[] = [
  {
    id: 'aegis-shield',
    name: 'Khiên Năng lượng Aegis',
    tag: 'Phòng thủ tuyệt đối',
    desc: 'Tạo trường lực lục giác chắn đạn pháo và dịch ăn mòn của Trùng tộc.',
    stats: { armor: 16, firepower: 0, mobility: -2, sync: 4, thermal: 4, output: 6, massDelta: 4.5 },
  },
  {
    id: 'buckler-claw',
    name: 'Khiên Móc Phá giáp',
    tag: 'Công thủ linh hoạt',
    desc: 'Khiên cỡ trung gắn lưỡi ngàm để gạt vũ khí đối thủ và phản công chớp nhoáng.',
    stats: { armor: 10, firepower: 8, mobility: 4, sync: 2, thermal: 4, output: 2, massDelta: 2.9 },
  },
  {
    id: 'beam-dagger',
    name: 'Đoản kiếm Quang năng Phụ',
    tag: 'Song kiếm tốc độ',
    desc: 'Tối ưu cho phong cách ám sát hai tay, gần như không tăng khối lượng khung.',
    stats: { armor: 2, firepower: 10, mobility: 10, sync: 6, thermal: 4, output: 2, massDelta: 0.9 },
  },
  {
    id: 'drone-bay',
    name: 'Khoang Flycam Trinh sát',
    tag: 'Hỗ trợ & Quét',
    desc: 'Thả 4 drone quang học mở rộng tầm nhìn và phát tín hiệu gây nhiễu.',
    stats: { armor: 4, firepower: 6, mobility: 4, sync: 12, thermal: 6, output: 4, massDelta: 2.2 },
  },
  {
    id: 'stabilizer-pod',
    name: 'Bộ Ổn định Pháo kích',
    tag: 'Tăng chính xác',
    desc: 'Tản nhiệt cho vũ khí chính và giảm độ lệch khi khai hỏa liên tục.',
    stats: { armor: 6, firepower: 8, mobility: -2, sync: 6, thermal: 12, output: 4, massDelta: 3.4 },
  },
  {
    id: 'gauntlet-amp',
    name: 'Găng tay Cộng hưởng Tinh thần',
    tag: 'Tối ưu Nơ-ron',
    desc: 'Cầu nối thần kinh tinh vi giúp tăng tốc độ phản hồi sóng não lên mili-giây.',
    stats: { armor: 4, firepower: 6, mobility: 6, sync: 14, thermal: 6, output: 8, massDelta: 1.5 },
  },
];

export const MECHA_CORES: MechaPartOption<MechaCoreId>[] = [
  {
    id: 'standard-alloy',
    name: 'Lõi Hợp kim Phổ thông',
    tag: 'Dễ bảo trì · C/B',
    desc: 'Bền bỉ, chi phí thấp, dễ thay linh kiện ở cả Khoa Chế Tạo lẫn Chợ Đen.',
    stats: { armor: 4, firepower: 2, mobility: 2, sync: 2, thermal: 8, output: 4 },
  },
  {
    id: 'quantum-sync',
    name: 'Lõi Đồng bộ Lượng tử',
    tag: 'Chuẩn Tinh nhuệ · A',
    desc: 'Giảm độ trễ thần kinh xuống dưới 3ms, ổn định cho các trận kéo dài.',
    stats: { armor: 4, firepower: 6, mobility: 6, sync: 12, thermal: 10, output: 10 },
  },
  {
    id: 'spatial-singularity',
    name: 'Lõi Áp súc Không gian Auclair',
    tag: 'Công nghệ Mật · S',
    desc: 'Cho phép thu nhỏ toàn bộ cơ giáp thành vật phẩm cá nhân và giải nén trong 0.8 giây.',
    stats: { armor: 6, firepower: 8, mobility: 10, sync: 14, thermal: 10, output: 14 },
  },
  {
    id: 'crimson-overdrive',
    name: 'Lõi Quá tải Tiền tuyến Vùng Đỏ',
    tag: 'Bộc phát Cực hạn · S',
    desc: 'Đẩy hỏa lực và công suất lên giới hạn đỏ, đòi hỏi phi công kiểm soát thần kinh sắt.',
    stats: { armor: 4, firepower: 16, mobility: 8, sync: 6, thermal: -4, output: 18 },
  },
  {
    id: 'astral-relic',
    name: 'Lõi Di vật Thần Cấp',
    tag: 'Thất truyền · SS/SSS',
    desc: 'Tinh thể năng lượng cổ đại tự tái tạo giáp vi mô và đồng bộ tuyệt đối với cấp SS–SSS.',
    stats: { armor: 12, firepower: 14, mobility: 12, sync: 18, thermal: 14, output: 20 },
  },
];

export const MECHA_PAINT_PRESETS: MechaPaintPreset[] = [
  { id: 'imperial-gold', name: 'Bạch Kim Hoàng Gia', primary: '#e2e8f0', secondary: '#ca8a04', energy: '#38bdf8' },
  { id: 'valkyrie-steel', name: 'Bạc Chiến Thần', primary: '#cbd5e1', secondary: '#334155', energy: '#22d3ee' },
  { id: 'lavigne-navy', name: 'Xanh Đêm Lavigne', primary: '#1e3a5f', secondary: '#60a5fa', energy: '#38bdf8' },
  { id: 'nyx-obsidian', name: 'Hắc Diện Ám Ảnh', primary: '#18181b', secondary: '#4c1d95', energy: '#c084fc' },
  { id: 'arena-rust', name: 'Thép Rỉ Trường Đấu', primary: '#78350f', secondary: '#475569', energy: '#fb923c' },
  { id: 'redzone-crimson', name: 'Đỏ Thẫm Vùng Đỏ', primary: '#7f1d1d', secondary: '#1f2937', energy: '#fb7185' },
  { id: 'rousseau-emerald', name: 'Ngọc Lục Bảo Y Quân', primary: '#064e3b', secondary: '#d1fae5', energy: '#34d399' },
  { id: 'enigma-sovereign', name: 'Hoàng Kim Enigma', primary: '#27272a', secondary: '#eab308', energy: '#fde047' },
];

export const PRIMARY_SWATCHES = [
  '#e2e8f0',
  '#cbd5e1',
  '#1e3a5f',
  '#18181b',
  '#7f1d1d',
  '#78350f',
  '#064e3b',
  '#312e81',
];

export const SECONDARY_SWATCHES = [
  '#ca8a04',
  '#334155',
  '#60a5fa',
  '#4c1d95',
  '#475569',
  '#ef4444',
  '#10b981',
  '#f472b6',
];

export const ENERGY_SWATCHES = [
  '#38bdf8',
  '#22d3ee',
  '#fde047',
  '#c084fc',
  '#fb7185',
  '#34d399',
  '#fb923c',
  '#f8fafc',
];

export const FRAME_BY_ID = Object.fromEntries(MECHA_FRAMES.map((x) => [x.id, x])) as Record<
  MechaFrameId,
  (typeof MECHA_FRAMES)[number]
>;
export const HEAD_BY_ID = Object.fromEntries(MECHA_HEADS.map((x) => [x.id, x])) as Record<
  MechaHeadId,
  (typeof MECHA_HEADS)[number]
>;
export const BACKPACK_BY_ID = Object.fromEntries(MECHA_BACKPACKS.map((x) => [x.id, x])) as Record<
  MechaBackpackId,
  (typeof MECHA_BACKPACKS)[number]
>;
export const WEAPON_BY_ID = Object.fromEntries(MECHA_WEAPONS.map((x) => [x.id, x])) as Record<
  MechaWeaponId,
  (typeof MECHA_WEAPONS)[number]
>;
export const OFFHAND_BY_ID = Object.fromEntries(MECHA_OFFHANDS.map((x) => [x.id, x])) as Record<
  MechaOffhandId,
  (typeof MECHA_OFFHANDS)[number]
>;
export const CORE_BY_ID = Object.fromEntries(MECHA_CORES.map((x) => [x.id, x])) as Record<
  MechaCoreId,
  (typeof MECHA_CORES)[number]
>;
export const TIER_BY_ID = Object.fromEntries(MECHA_BUILD_TIERS.map((x) => [x.id, x]));
