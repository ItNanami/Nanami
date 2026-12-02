import type { Character, MapLocation } from '../types/world';
import {
  parseCharacterHeightMeters,
  type RealScaleCharacterToken,
  type RoomHotspotDef,
  type SavedCharCoordsMap,
} from './map3dRealScaleLogic';
import {
  getCasteRingColor,
  getCharsDirectAtNode,
  getCharsInNodeAndSub,
  getVisibleCaste,
} from './worldLogic';

export interface GrandHospitalConfig {
  width: number;
  depth: number;
  domeHeight: number;
  mezzanineY: number;
  defaultCamPos: [number, number, number];
  defaultCamTarget: [number, number, number];
  topCamPos: [number, number, number];
  topCamTarget: [number, number, number];
  streetCamPos: [number, number, number];
  streetCamTarget: [number, number, number];
}

export type HospitalWardCategory =
  | 'general-ward'
  | 'omega-isolation'
  | 'rehab-ward'
  | 'mental-containment'
  | 'surgery'
  | 'differentiation'
  | 'pharmacy-lab'
  | 'healing-garden'
  | 'medevac'
  | 'vip-suite';

export interface HospitalRoomDef {
  id: string;
  code: string;
  name: string;
  level: 1 | 2;
  category: HospitalWardCategory;
  accentHex: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  doorSide: 'north' | 'south' | 'east' | 'west';
}

export const GRAND_HOSPITAL_CONFIG: GrandHospitalConfig = {
  width: 84,
  depth: 68,
  domeHeight: 25,
  mezzanineY: 5.4,
  // Wide elevated isometric framing capturing ALL 14 rooms (P.101–P.106, Mental Pods, OR-01, DNA Atrium, Diff 18+, Lab-Rx, Zen Garden, Medevac Shuttle & L2 VIP Suites)
  defaultCamPos: [0, 56, 68],
  defaultCamTarget: [0, 1.0, 2.5],
  // Crisp tactical top-down overview showing every partitioned hospital room cleanly inside frame
  topCamPos: [0, 84, 5.5],
  topCamTarget: [0, 0, 0],
  // Immersive atrium & corridor walkthrough angle looking toward the DNA Helix & L2 VIP Gallery
  streetCamPos: [-4, 4.6, 26],
  streetCamTarget: [0, 3.2, -14],
};

export function isGrandHospitalLocation(
  loc: Pick<MapLocation, 'id' | 'name'> | null | undefined
): boolean {
  if (!loc) return false;
  if (loc.id === 'benh-vien-de-do') return true;
  const norm = `${loc.id} ${loc.name}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  return (
    (norm.includes('benh vien') && norm.includes('de do')) ||
    (norm.includes('benh vien') && norm.includes('sinh hoc'))
  );
}

/**
 * 14 clearly partitioned individual hospital rooms & medical zones across Level 1 & Level 2.
 * Same-level rooms are strictly non-overlapping so every patient room and specialty bay
 * reads unambiguously from both isometric and top-down tactical views.
 */
export const GRAND_HOSPITAL_ROOMS: HospitalRoomDef[] = [
  // === WEST WING · NORTH ROW: GENERAL RECOVERY & REHAB WARDS ===
  {
    id: 'ward-p101',
    code: 'P.101',
    name: 'Phòng Bệnh Hồi Sức Đa Khoa A',
    level: 1,
    category: 'general-ward',
    accentHex: '#34d399',
    minX: -39.5,
    maxX: -31.5,
    minZ: -5.5,
    maxZ: 6.5,
    doorSide: 'south',
  },
  {
    id: 'ward-p102',
    code: 'P.102',
    name: 'Phòng Bệnh Hồi Sức Đa Khoa B',
    level: 1,
    category: 'general-ward',
    accentHex: '#34d399',
    minX: -31.0,
    maxX: -23.0,
    minZ: -5.5,
    maxZ: 6.5,
    doorSide: 'south',
  },
  {
    id: 'ward-p103',
    code: 'P.103',
    name: 'Phòng Hồi Phục Sĩ Quan & Cơ Giáp',
    level: 1,
    category: 'rehab-ward',
    accentHex: '#22d3ee',
    minX: -22.5,
    maxX: -14.5,
    minZ: -5.5,
    maxZ: 6.5,
    doorSide: 'south',
  },

  // === WEST WING · SOUTH ROW: OMEGA ISOLATION & POST-OP RECOVERY WARDS ===
  {
    id: 'ward-p104',
    code: 'P.104',
    name: 'Phòng Cách Ly Tuyến Thể Omega A',
    level: 1,
    category: 'omega-isolation',
    accentHex: '#f472b6',
    minX: -39.5,
    maxX: -31.5,
    minZ: 14.5,
    maxZ: 26.5,
    doorSide: 'north',
  },
  {
    id: 'ward-p105',
    code: 'P.105',
    name: 'Phòng Cách Ly Tuyến Thể Omega B',
    level: 1,
    category: 'omega-isolation',
    accentHex: '#f472b6',
    minX: -31.0,
    maxX: -23.0,
    minZ: 14.5,
    maxZ: 26.5,
    doorSide: 'north',
  },
  {
    id: 'ward-p106',
    code: 'P.106',
    name: 'Phòng Hậu Phẫu & Dinh Dưỡng Sinh Học',
    level: 1,
    category: 'general-ward',
    accentHex: '#38bdf8',
    minX: -22.5,
    maxX: -14.5,
    minZ: 14.5,
    maxZ: 26.5,
    doorSide: 'north',
  },

  // === NORTH-WEST WING: S-CLASS MENTAL STORM CONTAINMENT & BIO-SURGERY ===
  {
    id: 'suite-mental-s',
    code: 'TRỊ LIỆU-S',
    name: 'Buồng Cách Ly Bạo Động Tinh Thần (S-01 ~ S-04)',
    level: 1,
    category: 'mental-containment',
    accentHex: '#c084fc',
    minX: -39.5,
    maxX: -24.5,
    minZ: -31.0,
    maxZ: -11.0,
    doorSide: 'south',
  },
  {
    id: 'suite-surgery-or01',
    code: 'OR-01',
    name: 'Phòng Phẫu Thuật Sinh Học Robot',
    level: 1,
    category: 'surgery',
    accentHex: '#2dd4bf',
    minX: -23.5,
    maxX: -14.0,
    minZ: -31.0,
    maxZ: -11.0,
    doorSide: 'south',
  },

  // === NORTH-EAST WING: 18+ EABO DIFFERENTIATION & ROUSSEAU BIO-LAB ===
  {
    id: 'suite-diff-18',
    code: 'DIFF-18',
    name: 'Trung Tâm Kiểm Định Phân Hóa 18+',
    level: 1,
    category: 'differentiation',
    accentHex: '#38bdf8',
    minX: 14.5,
    maxX: 39.5,
    minZ: -31.0,
    maxZ: -14.0,
    doorSide: 'west',
  },
  {
    id: 'suite-lab-rx',
    code: 'LAB-RX',
    name: 'Kho Dược Ức Chế & Ngân Hàng Mẫu Gen Rousseau',
    level: 1,
    category: 'pharmacy-lab',
    accentHex: '#34d399',
    minX: 14.5,
    maxX: 39.5,
    minZ: -12.5,
    maxZ: 3.5,
    doorSide: 'west',
  },

  // === SOUTH-EAST WING: HEALING HYDRO-GARDEN & MEDEVAC BAY ===
  {
    id: 'zone-healing-garden',
    code: 'VƯỜN TRỊ LIỆU',
    name: 'Vườn Sinh Học Ánh Sao & Hồ Phục Hồi',
    level: 1,
    category: 'healing-garden',
    accentHex: '#10b981',
    minX: 14.5,
    maxX: 26.5,
    minZ: 8.0,
    maxZ: 29.5,
    doorSide: 'west',
  },
  {
    id: 'zone-medevac-pad',
    code: 'MEDEVAC-H',
    name: 'Đệm Đáp Phi Hành Khí Cấp Cứu Y Tế',
    level: 1,
    category: 'medevac',
    accentHex: '#fb7185',
    minX: 27.5,
    maxX: 40.5,
    minZ: 8.0,
    maxZ: 30.5,
    doorSide: 'west',
  },

  // === LEVEL 2 MEZZANINE (y = 5.4m): NOBLE VIP PRIVATE SUITES ===
  {
    id: 'suite-vip-01',
    code: 'VIP-01',
    name: 'Phòng Bệnh VIP Hoàng Gia (Tầng 2)',
    level: 2,
    category: 'vip-suite',
    accentHex: '#fbbf24',
    minX: -13.0,
    maxX: -0.8,
    minZ: -30.8,
    maxZ: -19.0,
    doorSide: 'south',
  },
  {
    id: 'suite-vip-02',
    code: 'VIP-02',
    name: 'Phòng Bệnh VIP Tứ Đại Gia Tộc (Tầng 2)',
    level: 2,
    category: 'vip-suite',
    accentHex: '#fbbf24',
    minX: 0.8,
    maxX: 13.0,
    minZ: -30.8,
    maxZ: -19.0,
    doorSide: 'south',
  },
];

export const GRAND_HOSPITAL_HOTSPOTS: RoomHotspotDef[] = [
  {
    id: 'hp-dna-atrium',
    shortLabel: 'Đại Sảnh DNA & Phân Luồng',
    title: '🧬 Đại Sảnh Lõi Xoắn Kép DNA & Quầy Tiếp Nhận 24/7',
    desc: 'Trục trung tâm mái vòm cao vút với cột xoắn kép DNA hologram xoay ổn định trường tinh thần và quầy tiếp nhận phân luồng 24/7.',
    pos: [0, 1.8, 3.0],
    color: '#34d399',
  },
  {
    id: 'hp-ward-101-102',
    shortLabel: 'Phòng Bệnh P.101–P.102',
    title: '🛏️ Phòng Bệnh P.101 & P.102 · Hồi Sức Đa Khoa',
    desc: 'Hai phòng bệnh nội trú tiêu chuẩn với giường cảm biến sinh hiệu, màn hình ECG nổi, cột truyền dịch sinh học và vách kính quan sát sạch.',
    pos: [-31.2, 1.8, 0.5],
    color: '#34d399',
  },
  {
    id: 'hp-ward-103',
    shortLabel: 'Phòng P.103 · Cơ Giáp',
    title: '🦾 Phòng Bệnh P.103 · Hồi Phục Sĩ Quan & Phi Công Cơ Giáp',
    desc: 'Phòng điều trị chuyên sâu cho phi công cơ giáp và sĩ quan bị quá tải thần kinh, trang bị giàn quét sinh học toàn thân gắn trên giường.',
    pos: [-18.5, 1.8, 0.5],
    color: '#22d3ee',
  },
  {
    id: 'hp-nurse-station',
    shortLabel: 'Trạm Điều Dưỡng Trực Đêm',
    title: '🩺 Trạm Điều Dưỡng Trực Đêm & Theo Dõi 6 Phòng Bệnh',
    desc: 'Quầy y tá cong đặt giữa 6 phòng bệnh, theo dõi trực tiếp nhịp tim, chỉ số pheromone và sóng tinh thần của từng bệnh nhân theo thời gian thực.',
    pos: [-17.5, 1.8, 10.5],
    color: '#5eead4',
  },
  {
    id: 'hp-ward-omega',
    shortLabel: 'Phòng P.104–P.105 · Omega',
    title: '🌺 Phòng Bệnh P.104 & P.105 · Cách Ly Tuyến Thể Omega',
    desc: 'Hai buồng áp suất âm chuyên biệt với tháp phun sương trung hòa pheromone, cửa đệm khí khóa sinh học và tủ cấp thuốc ức chế khẩn cấp.',
    pos: [-31.2, 1.8, 20.5],
    color: '#f472b6',
  },
  {
    id: 'hp-ward-106',
    shortLabel: 'Phòng P.106 · Hậu Phẫu',
    title: '💧 Phòng Bệnh P.106 · Hậu Phẫu & Dinh Dưỡng Sinh Học',
    desc: 'Phòng hồi phục hậu phẫu yên tĩnh có lồng kính ngủ sinh học, cụm truyền dịch dinh dưỡng cao cấp và khu ghế thăm bệnh cho thân nhân.',
    pos: [-18.5, 1.8, 20.5],
    color: '#38bdf8',
  },
  {
    id: 'hp-mental-pods',
    shortLabel: 'Buồng Tinh Thần S-01~S-04',
    title: '⚡ Khoa Cấp Cứu Bạo Động Tinh Thần Cấp S (Buồng S-01~S-04)',
    desc: 'Bốn khoang kính trụ cách sóng tinh thần cấp S kèm vòng cộng hưởng hạ áp thần kinh và bàn kiểm soát EEG của bác sĩ trị liệu.',
    pos: [-32.0, 2.2, -21.0],
    color: '#c084fc',
  },
  {
    id: 'hp-surgery-or',
    shortLabel: 'Phòng Mổ Robot OR-01',
    title: '🔬 Phòng Phẫu Thuật Sinh Học Robot (OR-01)',
    desc: 'Phòng mổ vô trùng trang bị bàn nâng thủy lực, giàn 4 cánh tay robot vi phẫu treo trần với đèn vòng không bóng và màn hình giải phẫu hologram.',
    pos: [-18.8, 2.0, -21.0],
    color: '#2dd4bf',
  },
  {
    id: 'hp-diff-18',
    shortLabel: 'Kiểm Định Phân Hóa 18+',
    title: '🧬 Trung Tâm Kiểm Định Phân Hóa 18+ (DIFF-18)',
    desc: 'Đài quét tuyến thể sau gáy phát sáng hai vòng xoay để xác nhận chính thức giới tính thứ hai Alpha/Beta/Omega và cập nhật Quang não.',
    pos: [27.0, 2.0, -22.5],
    color: '#38bdf8',
  },
  {
    id: 'hp-pharmacy-lab',
    shortLabel: 'Kho Dược & Gen Rousseau',
    title: '💊 Kho Dược Ức Chế & Ngân Hàng Mẫu Gen Đông Lạnh Rousseau',
    desc: 'Kệ lọ tinh chất sinh học phát sáng, bàn pha chế thuốc ức chế chuẩn Đế Quốc và dãy buồng bảo quản đông lạnh mẫu gen bảo mật cao.',
    pos: [27.0, 1.9, -4.5],
    color: '#34d399',
  },
  {
    id: 'hp-healing-garden',
    shortLabel: 'Vườn Trị Liệu Ánh Sao',
    title: '🌿 Vườn Trị Liệu Sinh Học Ánh Sao & Hồ Phục Hồi',
    desc: 'Không gian xanh phục hồi tâm lý với hồ nước phản chiếu êm dịu, cầu đá bước chân và hàng cây hoa phát sáng sinh học dịu mắt.',
    pos: [20.5, 1.8, 19.0],
    color: '#10b981',
  },
  {
    id: 'hp-medevac-bay',
    shortLabel: 'Bãi Đáp Cấp Cứu MEDEVAC',
    title: '🚑 Bãi Đáp Phi Hành Khí Cấp Cứu Y Tế (MEDEVAC-H)',
    desc: 'Đệm đáp khẩn cấp nối thẳng cửa cấp cứu với tàu cứu thương không gian đang mở khoang sau và cáng đệm từ sẵn sàng tiếp nhận bệnh nhân.',
    pos: [34.0, 2.2, 19.5],
    color: '#fb7185',
  },
  {
    id: 'hp-vip-level2',
    shortLabel: 'Phòng VIP Quý Tộc (T2)',
    title: '👑 Tầng 2 · Khu Bệnh Phòng VIP Hoàng Gia & Tứ Đại Gia Tộc',
    desc: 'Hai phòng bệnh kín đáo ốp gỗ óc chó – đồng vàng trên tầng lửng dành riêng cho Hoàng thất và Tứ Đại Gia Tộc, nhìn xuống Đại Sảnh DNA.',
    pos: [0, 7.2, -23.0],
    color: '#fbbf24',
  },
];

export function buildGrandHospitalCharacterTokens(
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
        ? getCharsInNodeAndSub(locations, characters, loc.parentId).slice(0, 8)
        : [];

  const sceneKey = `int:${locationId}`;
  const sceneSaved = savedCoords[sceneKey] || {};

  const halfW = GRAND_HOSPITAL_CONFIG.width / 2 - 2.5;
  const halfD = GRAND_HOSPITAL_CONFIG.depth / 2 - 2.5;

  const scenicSpots: [number, number][] = [
    [0, 6.2],       // Central DNA Atrium
    [-17.5, 11.2],  // Central Nursing Corridor
    [-35.5, 2.0],   // Inside Ward P.101
    [-35.5, 19.0],  // Inside Omega Ward P.104
    [-25.5, -13.0], // Mental Storm Corridor
    [22.0, -18.5],  // Differentiation Center
    [20.5, 16.5],   // Healing Hydro-Garden
    [29.5, 14.5],   // Medevac Reception
  ];

  return pool.map((ch, i) => {
    const caste = getVisibleCaste(ch, gmMode);
    const saved = sceneSaved[ch.id];
    const fallback = scenicSpots[i % scenicSpots.length];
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
