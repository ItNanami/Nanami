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

export type MediaIdolVenueKind = 'broadcast' | 'idol';

/**
 * Architectural dimensions (1 unit = 1 meter) for the Grand Broadcast Tower & Newsroom
 * (`trung-tam-truyen-thong-quang-nao`) — wide open hall with zero standalone buildings inside.
 */
export const BROADCAST_TOWER_CONFIG = {
  width: 58,
  depth: 46,
  domeHeight: 22.0,
  mezzanineY: 5.8,
} as const;

/**
 * Architectural dimensions (1 unit = 1 meter) for the Grand 360° Idol Concert Arena
 * (`san-khau-idol-360`) — wide open concert dome with zero standalone buildings inside.
 */
export const IDOL_STAGE_CONFIG = {
  width: 60,
  depth: 52,
  domeHeight: 24.0,
  stageY: 1.2,
  vipBalconyY: 6.4,
} as const;

/**
 * Detects whether a location opens the Grand Broadcast Tower wide map.
 */
export function isGrandBroadcastTowerLocation(loc: MapLocation | null | undefined): boolean {
  if (!loc) return false;
  const id = loc.id.toLowerCase();
  if (id === 'trung-tam-truyen-thong-quang-nao' || id === 'thap-quang-nao') return true;
  const text = `${loc.name} ${loc.zoneLabel}`.toLowerCase();
  return (
    (text.includes('tháp truyền thông') || text.includes('đài phát sóng')) &&
    !text.includes('sân khấu idol')
  );
}

/**
 * Detects whether a location opens the Grand 360° Idol Stage Concert Arena wide map.
 */
export function isGrandIdolStageLocation(loc: MapLocation | null | undefined): boolean {
  if (!loc) return false;
  const id = loc.id.toLowerCase();
  if (id === 'san-khau-idol-360') return true;
  const text = `${loc.name} ${loc.zoneLabel}`.toLowerCase();
  return (
    text.includes('sân khấu idol') ||
    text.includes('biểu diễn idol') ||
    (text.includes('idol') && text.includes('360'))
  );
}

/**
 * Convenience helper matching either Broadcast Tower or 360° Idol Stage.
 */
export function isGrandMediaIdolLocation(loc: MapLocation | null | undefined): boolean {
  return isGrandBroadcastTowerLocation(loc) || isGrandIdolStageLocation(loc);
}

/**
 * 6 interactive 3D hotspots across the Grand Broadcast Tower (Level 1 + Director Mezzanine Level 2).
 */
export const BROADCAST_TOWER_HOTSPOTS: RoomHotspotDef[] = [
  {
    id: 'hs-bt-anchor-desk',
    shortLabel: 'Bàn Thời Sự 360° & Quả Cầu Tin',
    title: '📡 Bàn Dẫn Thời Sự 360° & Quả Cầu Hologram Đế Tinh',
    desc: 'Tâm điểm phát sóng tin tức toàn Đế Tinh với bàn dẫn pha lê đen cong, máy nhắc chữ trong suốt, 4 cần cẩu camera tự hành và quả cầu dữ liệu quay liên tục.',
    pos: [0, 3.6, -1.2],
    color: '#22d3ee',
  },
  {
    id: 'hs-bt-led-wall',
    shortLabel: 'Tường Màn Hình Cong 28m',
    title: '🖥️ Tường LED Cong Phát Sóng & Chỉ Số Rating Quang Não',
    desc: 'Màn hình cong khổng lồ phía Bắc giám sát trực tiếp hàng tỷ kết nối Quang Não, thanh Breaking News thời gian thực và bảng xếp hạng xu hướng Đế Đô.',
    pos: [0, 5.2, -16.8],
    color: '#38bdf8',
  },
  {
    id: 'hs-bt-talkshow',
    shortLabel: 'Đảo Talkshow & Livestream Mở',
    title: '🎙️ Góc Phỏng Vấn Trực Tiếp & Studio Podcast Quang Não',
    desc: 'Cụm ghế sofa bán nguyệt xoay 180° dưới vòng đèn studio ánh ấm, được bao quanh bởi vách kính tiêu âm trong suốt để ghi hình talkshow nóng hổi.',
    pos: [-16.8, 2.5, -2.5],
    color: '#f472b6',
  },
  {
    id: 'hs-bt-uplink',
    shortLabel: 'Lõi Vệ Tinh & Cột Xếp Hạng',
    title: '🛰️ Lõi Truyền Dẫn Vệ Tinh Quỹ Đạo & Bảng Xếp Hạng Kênh',
    desc: 'Trụ phát quang học siêu tốc đẩy tín hiệu hình ảnh 8K tới các hành tinh ngoại vi, bên cạnh ba cột hologram cập nhật lượng donate và độ nổi tiếng từng giây.',
    pos: [16.8, 3.2, -2.5],
    color: '#a855f7',
  },
  {
    id: 'hs-bt-director-bridge',
    shortLabel: 'Cầu Đạo Diễn Tầng Lửng (T2)',
    title: '🎛️ Cầu Chỉ Huy Đạo Diễn 64 Luồng & Nút Cắt Sóng Khẩn',
    desc: 'Hành lang chỉ huy cao 5.8m ôm vòng phía Nam với hàng loạt bàn trộn hình, kiểm duyệt tín hiệu Hoàng gia và tầm nhìn bao quát toàn đại sảnh phát sóng.',
    pos: [0, 7.6, 15.8],
    color: '#fbbf24',
  },
  {
    id: 'hs-bt-press-podium',
    shortLabel: 'Bục Họp Báo & Thảm Truyền Thông',
    title: '📸 Khu Họp Báo Đế Đô & Phông Nền Phỏng Vấn Nhanh',
    desc: 'Góc họp báo mở nơi các nhân vật công chúng, phi công cơ giáp nổi tiếng và quản lý idol phát biểu trước rừng máy quay không dây.',
    pos: [-13.5, 2.4, 12.8],
    color: '#34d399',
  },
];

/**
 * 6 interactive 3D hotspots across the Grand 360° Idol Concert Arena (Level 1 + Stage + VIP Level 2).
 */
export const IDOL_STAGE_HOTSPOTS: RoomHotspotDef[] = [
  {
    id: 'hs-idol-center-stage',
    shortLabel: 'Sân Khấu 360° & Idol Ảo',
    title: '🎤 Sân Khấu Nâng 360° & Lăng Kính Chiếu Idol Ảo',
    desc: 'Sàn nâng LED cảm ứng nhịp nhạc ở tâm đấu trường với vòng 64 máy chiếu hologram tạo màn trình diễn 360° mãn nhãn dưới luồng ánh sáng concert.',
    pos: [0, 4.2, 0],
    color: '#f472b6',
  },
  {
    id: 'hs-idol-donate-ring',
    shortLabel: 'Vòng Bảng Donate Tín Dụng',
    title: '💎 Vòng Bảng Xếp Hạng Donate & Quảng Cáo Hologram Treo',
    desc: 'Vòng màn hình 360° khổng lồ xoay phía trên sân khấu hiển thị thác tín dụng donate triệu xu từ các fanclub và danh sách top người ủng hộ trực tiếp.',
    pos: [0, 10.4, 0],
    color: '#fbbf24',
  },
  {
    id: 'hs-idol-catwalk',
    shortLabel: 'Đường Catwalk Chữ Thập',
    title: '✨ 4 Đường Catwalk Phát Sáng Tiến Sát Biển Fandom',
    desc: 'Bốn nhánh sàn diễn hình chữ thập vươn thẳng vào giữa 4 khán đài, trang bị vòi pháo sáng lạnh giúp thần tượng giao lưu cận cảnh với người hâm mộ.',
    pos: [0, 2.5, 11.2],
    color: '#22d3ee',
  },
  {
    id: 'hs-idol-lightstick-sea',
    shortLabel: 'Biển Lightstick 4 Khán Đài',
    title: '🌟 Biển Gậy Cổ Vũ Đồng Bộ Nhịp Bass Toàn Đấu Trường',
    desc: 'Hàng trăm ghế khán đài bậc thang rực sáng sắc hồng – lam – vàng đồng bộ không dây qua mạng Quang Não theo từng cao trào ca khúc.',
    pos: [-13.5, 3.4, -10.5],
    color: '#c084fc',
  },
  {
    id: 'hs-idol-vip-balcony',
    shortLabel: 'Ban Công VIP Nhà Tài Trợ (T2)',
    title: '🥂 Ban Công VIP Tầng Lửng Cho Top Donate & Quý Tộc',
    desc: 'Tầng ban công cao 6.4m với ghế lounge champagne và lan can neon trong suốt, nơi các nhà tài trợ lớn và quý tộc thưởng thức trọn vẹn đêm diễn 360°.',
    pos: [18.5, 8.2, 9.5],
    color: '#fb7185',
  },
  {
    id: 'hs-idol-foh-desk',
    shortLabel: 'Bàn Mix Laser & Góc Ký Tặng',
    title: '🎛️ Bàn Điều Khiển Laser FOH & Khu Giao Lưu Hi-Touch',
    desc: 'Trung tâm phối ánh sáng laser – âm thanh vòm phía Nam cùng góc chụp ảnh hologram và quầy đồng bộ gậy lightstick chính hãng.',
    pos: [14.5, 2.4, 16.5],
    color: '#38bdf8',
  },
];

/**
 * Character placement for both expansive Media Broadcast Tower and 360° Idol Stage maps.
 */
export function buildMediaIdolCharacterTokens(
  kind: MediaIdolVenueKind,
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
    kind === 'broadcast'
      ? [
          [0, 8.2],
          [-7.5, 9.5],
          [7.5, 9.5],
          [-11.5, 2.0],
          [11.5, 2.0],
          [0, -9.8],
        ]
      : [
          [0, 17.5],
          [-5.2, 18.2],
          [5.2, 18.2],
          [-18.5, 0],
          [18.5, 0],
          [0, -17.5],
        ];

  const halfW = (kind === 'broadcast' ? BROADCAST_TOWER_CONFIG.width : IDOL_STAGE_CONFIG.width) / 2 - 2.4;
  const halfD = (kind === 'broadcast' ? BROADCAST_TOWER_CONFIG.depth : IDOL_STAGE_CONFIG.depth) / 2 - 2.4;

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
