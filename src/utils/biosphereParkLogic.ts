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

/**
 * Architectural dimensions (1 unit = 1 meter) for the Grand 2-Tier Curved
 * Biosphere Dome & Hollow-Center Hanging Gardens Park (`vuon-treo-thien-ha`).
 */
export const BIOSPHERE_PARK_CONFIG = {
  /** Level 1 ground sanctuary radius (56m full diameter) */
  outerRadius: 28.0,
  /** Central Starlight Bioluminescent Lake radius on Level 1 */
  lakeRadius: 12.2,
  /** Central island radius holding the Ancient Sakura Tree rising through the hollow core */
  islandRadius: 3.4,
  /** Elevation of Level 2 Hanging Gardens curved ring deck */
  tier2Y: 7.0,
  /** Hollow center cutout radius on Level 2 (29m open atrium looking straight down to Level 1!) */
  tier2InnerRadius: 14.5,
  /** Outer radius of Level 2 Hanging Gardens curved ring */
  tier2OuterRadius: 26.8,
  /** Translucent geodesic Biosphere Dome radius & apex height */
  domeRadius: 29.0,
  domeHeight: 25.0,
} as const;

/**
 * Detects whether a location opens the Grand 2-Tier Curved Biosphere Dome &
 * Hollow-Center Hanging Gardens Park (Layer 5).
 */
export function isGrandBiosphereParkLocation(loc: MapLocation | null | undefined): boolean {
  if (!loc) return false;
  const id = loc.id.toLowerCase();
  if (id === 'vuon-treo-thien-ha') return true;
  const text = `${loc.name} ${loc.zoneLabel}`.toLowerCase();
  return (
    text.includes('vườn treo') ||
    text.includes('mái vòm sinh quyển') ||
    (text.includes('công viên') && text.includes('sinh quyển'))
  );
}

/**
 * 7 interactive 3D hotspots distributed across BOTH tiers:
 * - 4 hotspots on Level 1 (Central Sakura Island, Starlight Lake & Bridge, Waterfall, Tea Pavilion)
 * - 3 hotspots on Level 2 Hollow Hanging Gardens Ring (Cantilevered Glass Overlook, Hanging Sakura Grove, Sky Pergola)
 */
export const BIOSPHERE_PARK_HOTSPOTS: RoomHotspotDef[] = [
  {
    id: 'hs-bio-sakura-core',
    shortLabel: 'Đại Thụ Anh Đào Trung Tâm',
    title: '🌸 Đại Thụ Anh Đào Trái Đất Cổ Xuyên Lõi Rỗng',
    desc: 'Cây anh đào thật hơn 300 năm tuổi vươn thẳng từ đảo trung tâm Tầng 1 xuyên qua khoảng rỗng giữa Tầng 2 lên cao 13m, tỏa tán hoa trắng hồng dưới mái vòm sinh quyển.',
    pos: [0, 3.6, 0],
    color: '#f472b6',
  },
  {
    id: 'hs-bio-star-lake',
    shortLabel: 'Hồ Ánh Sao & Cầu Vòm (T1)',
    title: '✨ Hồ Sinh Quyển Phát Quang & Cầu Gỗ Vòng Cung',
    desc: 'Mặt hồ phản chiếu ánh sao nhân tạo với đàn cá phát quang sinh học bơi lượn quanh cây cầu vòm gỗ kính dẫn ra đảo hoa giữa hồ.',
    pos: [-8.2, 1.9, 6.2],
    color: '#22d3ee',
  },
  {
    id: 'hs-bio-waterfall',
    shortLabel: 'Thác Bạc Vườn Treo (T1→T2)',
    title: '💧 Thác Bạc Đổ Từ Vành Vườn Treo Tầng 2',
    desc: 'Bốn dòng thác nước sạch trong vắt đổ từ mép trong vòng cung Tầng 2 xuống Hồ Ánh Sao, tạo làn sương mát dịu và độ ẩm tự nhiên cho toàn mái vòm.',
    pos: [10.4, 2.8, -9.8],
    color: '#38bdf8',
  },
  {
    id: 'hs-bio-tea-climate',
    shortLabel: 'Lầu Trà Kính & Trạm Khí Hậu (T1)',
    title: '🍵 Lầu Trà Hoa Tĩnh Lặng & Trạm Điều Chỉnh Mùa',
    desc: 'Góc thưởng trà hoa thật hái ngay trong vườn kèm bảng điều khiển khí hậu sinh quyển giúp duy trì tiết trời mùa Xuân dịu mát quanh năm.',
    pos: [19.5, 2.0, 7.2],
    color: '#34d399',
  },
  {
    id: 'hs-bio-glass-overlook',
    shortLabel: 'Cầu Kính Hẹn Hò Nhìn Xuống (T2)',
    title: '🔭 Đài Cầu Kính Nhô Vào Lõi Rỗng Tầng 2',
    desc: 'Sàn kính chịu lực trong suốt vươn thẳng vào khoảng rỗng trung tâm ở độ cao 7m, đứng đây có thể nhìn xuyên xuống Hồ Ánh Sao, thác bạc và ngắm tán đại thụ ngang tầm mắt.',
    pos: [0, 8.9, -13.4],
    color: '#7dd3fc',
  },
  {
    id: 'hs-bio-hanging-grove',
    shortLabel: 'Vườn Treo Anh Đào Tầng 2',
    title: '🌺 Vườn Treo Vòng Cung Tây & Ghế Xích Đu Trên Cao',
    desc: 'Hành lang vòng cung Tầng 2 trồng dày đặc hoa anh đào, dây leo phát sáng rủ xuống mặt hồ và những chiếc xích đu gỗ nổi tiếng nhất cho các buổi hẹn hò.',
    pos: [-19.8, 8.85, -3.5],
    color: '#f9a8d4',
  },
  {
    id: 'hs-bio-sky-pergola',
    shortLabel: 'Giàn Hoa & Lối Dạo Vòng Cung (T2)',
    title: '🌿 Vườn Thảo Mộc & Hành Lang Vòm Hoa Tầng 2',
    desc: 'Lối dạo vòng cung phía Đông uốn lượn dưới các giàn hoa dây leo rủ ánh đèn vàng ấm, mở tầm nhìn 360° ôm trọn lòng hồ sinh quyển bên dưới.',
    pos: [19.8, 8.85, -3.5],
    color: '#fbbf24',
  },
];

/**
 * Character placement for the 2-tier Biosphere Park.
 * Note: savedCoords stores [x, z]; default spots place characters safely on the Level 1
 * lakeside promenade (away from water) and can also be walked onto Level 2 via floor click!
 */
export function buildBiosphereParkCharacterTokens(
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

  // Safe ground promenade spots around the outer lakeside ring (r ~ 15..19m)
  const spots: [number, number][] = [
    [-14.5, 8.5],
    [14.5, 8.5],
    [-16.2, -5.5],
    [16.2, -5.5],
    [0, 16.5],
    [0, -16.8],
  ];

  const maxR = BIOSPHERE_PARK_CONFIG.outerRadius - 2.2;

  return pool.map((ch, i) => {
    const caste = getVisibleCaste(ch, gmMode);
    const saved = sceneSaved[ch.id];
    const fallback = spots[i % spots.length];
    const rawPos: [number, number] = saved ? [saved[0], saved[1]] : fallback;
    const dist = Math.hypot(rawPos[0], rawPos[1]);
    const clampedPos: [number, number] =
      dist > maxR && dist > 0.001
        ? [(rawPos[0] / dist) * maxR, (rawPos[1] / dist) * maxR]
        : rawPos;
    return {
      character: ch,
      heightM: parseCharacterHeightMeters(ch),
      color: getCasteRingColor(caste),
      casteLabel: caste,
      initialPos: clampedPos,
    };
  });
}
