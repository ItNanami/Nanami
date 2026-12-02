import type { Character, Faction, MapLocation } from '../types/world';
import { getCharsInNodeAndSub, getFactionById, getLocById } from './worldLogic';

export type Map3DBiomeId =
  | 'galactic-sector'
  | 'imperial-city'
  | 'academy-campus'
  | 'noble-estate'
  | 'undercity'
  | 'jungle-m09'
  | 'ocean-azurea'
  | 'asteroid-k47'
  | 'outer-rim'
  | 'red-zone';

export type Map3DLandmarkArchetype =
  // Layer 1: 6 Unique Galactic Sector World Dioramas
  | 'imperial-capital-world'
  | 'jungle-planet-world'
  | 'ocean-planet-world'
  | 'asteroid-station-world'
  | 'mining-rim-world'
  | 'redzone-rift-world'
  // Layer 2–4: 16 Distinct Architectural Landmarks (Zero sibling duplicates in any region!)
  | 'imperial-palace'
  | 'noble-chateau'
  | 'grand-academy'
  | 'tech-institute'
  | 'military-citadel'
  | 'skyline-metropolis'
  | 'broadcast-spire'
  | 'finance-citadel'
  | 'hologram-boulevard'
  | 'maglev-hub'
  | 'pharma-lab'
  | 'crystal-opera'
  | 'residential-terrace'
  | 'medical-complex'
  | 'colosseum-arena'
  | 'orbital-starport'
  | 'biosphere-garden'
  | 'mecha-foundry'
  | 'cyber-undercity'
  | 'frontline-bastion'
  | 'zerg-hive'
  | 'island-resort';

export type Map3DAtmosphereId = 'night-cyber' | 'sunset-imperial' | 'day-tactical';

export type Map3DCameraPresetId = 'overview' | 'street' | 'topdown';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface Map3DAtmosphereConfig {
  id: Map3DAtmosphereId;
  label: string;
  skyHex: string;
  fogHex: string;
  fogDensity: number;
  keyColor: string;
  keyIntensity: number;
  keyPosition: Vec3Tuple;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  windowEmissiveScale: number;
}

export interface Map3DNode {
  location: MapLocation;
  x: number;
  y: number;
  z: number;
  archetype: Map3DLandmarkArchetype;
  factionColor: string;
  factionName: string;
  childCount: number;
  characterCount: number;
  buildingHeight: number;
  footprintRadius: number;
}

export interface Map3DRoute {
  id: string;
  fromId: string;
  toId: string;
  from: Vec3Tuple;
  to: Vec3Tuple;
  danger: MapLocation['danger'];
}

export interface Map3DCameraPreset {
  id: Map3DCameraPresetId;
  label: string;
  position: Vec3Tuple;
  target: Vec3Tuple;
}

// Expansive wide-scale 3D topographical map footprint (nearly 3x area for generous vistas)
export const MAP3D_TERRAIN_WIDTH = 38;
export const MAP3D_TERRAIN_DEPTH = 26;

export const MAP3D_ATMOSPHERES: Record<Map3DAtmosphereId, Map3DAtmosphereConfig> = {
  'night-cyber': {
    id: 'night-cyber',
    label: 'Đêm Quang Não',
    skyHex: '#070c18',
    fogHex: '#070c18',
    fogDensity: 0.0135,
    keyColor: '#dbeafe',
    keyIntensity: 1.9,
    keyPosition: { x: 16, y: 24, z: 15 },
    hemiSky: '#60a5fa',
    hemiGround: '#0a1222',
    hemiIntensity: 0.88,
    rimColor: '#38bdf8',
    rimIntensity: 1.35,
    windowEmissiveScale: 1.45,
  },
  'sunset-imperial': {
    id: 'sunset-imperial',
    label: 'Hoàng Hôn Đế Đô',
    skyHex: '#1a1122',
    fogHex: '#1d1324',
    fogDensity: 0.013,
    keyColor: '#ffba73',
    keyIntensity: 2.35,
    keyPosition: { x: -20, y: 13, z: 14 },
    hemiSky: '#fda4af',
    hemiGround: '#1e162e',
    hemiIntensity: 0.92,
    rimColor: '#f59e0b',
    rimIntensity: 1.25,
    windowEmissiveScale: 1.05,
  },
  'day-tactical': {
    id: 'day-tactical',
    label: 'Ban Ngày',
    skyHex: '#10223a',
    fogHex: '#132742',
    fogDensity: 0.0105,
    keyColor: '#fff7e8',
    keyIntensity: 2.45,
    keyPosition: { x: 14, y: 28, z: 16 },
    hemiSky: '#bae6fd',
    hemiGround: '#1e293b',
    hemiIntensity: 1.12,
    rimColor: '#7dd3fc',
    rimIntensity: 0.8,
    windowEmissiveScale: 0.55,
  },
};

export const MAP3D_CAMERA_PRESETS: Map3DCameraPreset[] = [
  {
    id: 'overview',
    label: 'Toàn cảnh 3D',
    position: { x: 0, y: 18.2, z: 23.4 },
    target: { x: 0, y: 0.6, z: 0.5 },
  },
  {
    id: 'street',
    label: 'Góc tầm mắt',
    position: { x: -15.5, y: 5.6, z: 14.8 },
    target: { x: 0.5, y: 1.4, z: -0.5 },
  },
  {
    id: 'topdown',
    label: 'Chiến thuật 90°',
    position: { x: 0, y: 31.5, z: 5.2 },
    target: { x: 0, y: 0.2, z: 0 },
  },
];

export function getMap3DCameraPreset(id: Map3DCameraPresetId): Map3DCameraPreset {
  return MAP3D_CAMERA_PRESETS.find((p) => p.id === id) || MAP3D_CAMERA_PRESETS[0];
}

/**
 * Resolves the 3D terrain biome for the currently viewed parent location (or null for Layer 1 Galaxy).
 */
export function resolveLayerBiome(
  parentId: string | null,
  locations: MapLocation[]
): Map3DBiomeId {
  if (!parentId) return 'galactic-sector';

  const chain: MapLocation[] = [];
  let cursor = getLocById(locations, parentId);
  let guard = 0;
  while (cursor && guard < 8) {
    chain.push(cursor);
    cursor = cursor.parentId ? getLocById(locations, cursor.parentId) : null;
    guard++;
  }

  const ids = new Set(chain.map((l) => l.id));
  if (ids.has('khu-tang-duoi')) return 'undercity';
  if (ids.has('hoc-vien-prenn') || ids.has('hoc-vien-lierre') || ids.has('hoc-vien-bouclier')) {
    return 'academy-campus';
  }
  if (ids.has('hoang-cung') || ids.has('khu-tu-dai')) return 'noble-estate';
  if (ids.has('hanh-tinh-thuc-tap')) return 'jungle-m09';
  if (ids.has('hanh-tinh-nghi-duong')) return 'ocean-azurea';
  if (ids.has('ve-tinh-vo-phap')) return 'asteroid-k47';
  if (ids.has('vanh-dai-ngoai')) return 'outer-rim';
  if (ids.has('tien-tuyen')) return 'red-zone';
  return 'imperial-city';
}

/**
 * Explicit per-location 3D architectural landmark table guaranteeing ZERO visually duplicated
 * silhouettes among siblings in ANY of the 17 regions across all 73 Star Empire locations.
 */
const EXPLICIT_LOCATION_ARCHETYPES: Record<string, Map3DLandmarkArchetype> = {
  // === LAYER 1: THIÊN HÀ (6 unique orbital world dioramas) ===
  'de-tinh': 'imperial-capital-world',
  'hanh-tinh-thuc-tap': 'jungle-planet-world',
  'hanh-tinh-nghi-duong': 'ocean-planet-world',
  've-tinh-vo-phap': 'asteroid-station-world',
  'vanh-dai-ngoai': 'mining-rim-world',
  'tien-tuyen': 'redzone-rift-world',

  // === LAYER 2: ĐẾ TINH (8 distinct landmarks) ===
  'hoang-cung': 'imperial-palace',
  'khu-tu-dai': 'noble-chateau',
  'hoc-vien-prenn': 'grand-academy',
  'hoc-vien-lierre': 'tech-institute',
  'hoc-vien-bouclier': 'military-citadel',
  'do-thi-tang-tren': 'skyline-metropolis',
  'cang-vu-tru-trung-tam': 'orbital-starport',
  'khu-tang-duoi': 'cyber-undercity',

  // === LAYER 3: HOÀNG CUNG (3 distinct landmarks) ===
  'dai-sanh-hoang-gia': 'imperial-palace',
  'cuc-tham-dinh-gen': 'pharma-lab',
  'doanh-trai-can-ve': 'military-citadel',

  // === LAYER 3: KHU TỨ ĐẠI GIA TỘC (4 distinct noble estates) ===
  'phu-lavigne': 'noble-chateau',
  'phu-bernard': 'military-citadel',
  'phu-rousseau': 'biosphere-garden',
  'phu-auclair': 'tech-institute',

  // === LAYER 3: HỌC VIỆN PRENN (6 distinct campus structures) ===
  'prenn-chi-huy': 'tech-institute',
  'prenn-co-giap': 'colosseum-arena',
  'prenn-che-tao': 'mecha-foundry',
  'prenn-ho-tro': 'medical-complex',
  'prenn-van-hoa': 'crystal-opera',
  'prenn-ky-tuc-xa': 'residential-terrace',

  // === LAYER 4: QUẦN THỂ KTX PRENN (6 distinct dorm blocks) ===
  'ktx-prenn-alpha': 'military-citadel',
  'ktx-prenn-beta': 'mecha-foundry',
  'ktx-prenn-omega': 'biosphere-garden',
  'ktx-prenn-chua-phan-hoa': 'grand-academy',
  'ktx-prenn-quy-toc': 'noble-chateau',
  'ktx-prenn-cang-tin': 'hologram-boulevard',

  // === LAYER 3: HỌC VIỆN LIERRE (3 distinct campus structures) ===
  'lierre-nghien-cuu': 'tech-institute',
  'lierre-chien-luoc': 'finance-citadel',
  'lierre-ktx-beta': 'residential-terrace',

  // === LAYER 3: HỌC VIỆN BOUCLIER (3 distinct military structures) ===
  'bouclier-trong-luc': 'colosseum-arena',
  'bouclier-thuc-chien': 'frontline-bastion',
  'bouclier-ktx-quan-su': 'military-citadel',

  // === LAYER 3: ĐÔ THỊ TẦNG TRÊN (10 completely distinct urban landmarks!) ===
  'thap-quang-nao': 'broadcast-spire',
  'san-van-dong-esports': 'colosseum-arena',
  'trung-tam-tai-chinh': 'finance-citadel',
  'vuon-treo-thien-ha': 'biosphere-garden',
  'pho-thuong-mai': 'hologram-boulevard',
  'ga-tau-dem-tu-truong': 'maglev-hub',
  'tap-doan-duoc': 'pharma-lab',
  'nha-hat-pha-le': 'crystal-opera',
  'khu-dan-cu-cao-cap': 'residential-terrace',
  'benh-vien-de-do': 'medical-complex',

  // === LAYER 4: ĐẠI LỘ HOLOGRAM (4 distinct street venues) ===
  'pho-am-thuc-sinh-hoc': 'hologram-boulevard',
  'tiem-huong-pheromone': 'crystal-opera',
  'cho-cong-nghe-quang-nao': 'tech-institute',
  'skybar-anh-sao': 'broadcast-spire',

  // === LAYER 4: GA TÀU ĐỆM TỪ TRƯỜNG & BÃI ĐÁP PHI HÀNH KHÍ ===
  'ga-tau-dien-tu-truong': 'maglev-hub',
  'bai-dap-phi-hanh-khi': 'orbital-starport',

  // === LAYER 4: NHÀ HÁT PHA LÊ & BẢO TÀNG DI VẬT CỔ ===
  'thinh-phong-nha-hat-pha-le': 'crystal-opera',
  'bao-tang-di-vat-co': 'imperial-palace',

  // === LAYER 4: THÁP TRUYỀN THÔNG & SÂN KHẤU IDOL ===
  'trung-tam-truyen-thong-quang-nao': 'broadcast-spire',
  'san-khau-idol-360': 'colosseum-arena',

  // === LAYER 4: KHU CĂN HỘ DÂN CƯ & CHUNG CƯ TẦNG TRÊN ===
  'sanh-chung-cu-tien-loi': 'residential-terrace',
  'can-ho-ap-mai-penthouse': 'noble-chateau',

  // === LAYER 3: KHU TẦNG DƯỚI (4 distinct undercity landmarks) ===
  'san-dau-sinh-tu': 'colosseum-arena',
  'phong-vip-dau-truong': 'noble-chateau',
  'cho-den-tang-duoi': 'cyber-undercity',
  'pho-neon-lau': 'hologram-boulevard',

  // === LAYER 2: TIỀN TUYẾN VÙNG ĐỎ (3 distinct frontline landmarks) ===
  'ky-ham-de-quoc': 'orbital-starport',
  'tien-don-alpha': 'frontline-bastion',
  'vuc-tham-trung-sao': 'zerg-hive',

  // === LAYER 3: KỲ HẠM BỘ TƯ LỆNH (3 distinct flagship decks) ===
  'ky-ham-cau-chi-huy': 'broadcast-spire',
  'ky-ham-khoang-giap': 'mecha-foundry',
  'ky-ham-benh-xa': 'medical-complex',

  // === LAYER 2: HÀNH TINH THỰC ĐỊA M-09 (3 distinct jungle landmarks) ===
  'tau-giam-sat': 'orbital-starport',
  'khu-rung-mo-phong': 'biosphere-garden',
  'vung-nhieu-song': 'zerg-hive',

  // === LAYER 2: HÀNH TINH ĐẠI DƯƠNG AZUREA (2 distinct ocean landmarks) ===
  'dao-tu-nhan': 'island-resort',
  'cang-du-thuyen': 'maglev-hub',

  // === LAYER 2: VỆ TINH VÔ PHÁP K-47 (3 distinct outlaw landmarks) ===
  'cang-buon-lau': 'orbital-starport',
  'dau-truong-ve-tinh': 'colosseum-arena',
  'cho-du-lieu-ngam': 'cyber-undercity',

  // === LAYER 2: VÀNH ĐAI NGOÀI (2 distinct outer-rim landmarks) ===
  'mo-hop-kim': 'mecha-foundry',
  'khu-dan-cu-vanh-dai': 'cyber-undercity',
};

/**
 * Maps any Star Empire location (including user-added custom locations) to a distinct 3D archetype.
 */
export function resolveLandmarkArchetype(loc: MapLocation): Map3DLandmarkArchetype {
  const mapped = EXPLICIT_LOCATION_ARCHETYPES[loc.id];
  if (mapped) return mapped;

  if (loc.layer === 1) return 'imperial-capital-world';

  const id = loc.id.toLowerCase();
  const text = `${loc.name} ${loc.subtitle} ${loc.zoneLabel}`.toLowerCase();

  if (id.includes('hoang-cung') || id.includes('dai-sanh')) return 'imperial-palace';
  if (id.includes('phu-') || id.includes('quy-toc')) return 'noble-chateau';
  if (id.includes('nha-hat') || text.includes('bảo tàng')) return 'crystal-opera';
  if (id.includes('dau-truong') || id.includes('esports')) return 'colosseum-arena';
  if (id.includes('duoc') || text.includes('gen')) return 'pharma-lab';
  if (id.includes('benh-vien') || id.includes('y-te')) return 'medical-complex';
  if (id.includes('vuon') || id.includes('rung')) return 'biosphere-garden';
  if (id.includes('dao-')) return 'island-resort';
  if (id.includes('ga-tau') || id.includes('du-thuyen')) return 'maglev-hub';
  if (id.includes('cang-') || id.includes('ky-ham') || id.includes('tau-')) return 'orbital-starport';
  if (id.includes('che-tao') || id.includes('khoang-giap') || id.includes('mo-')) return 'mecha-foundry';
  if (id.includes('trung-sao') || loc.factionId === 'trung-toc') return 'zerg-hive';
  if (loc.danger === 'red' || id.includes('tien-don')) return 'frontline-bastion';
  if (loc.danger === 'lawless' || id.includes('cho-den') || id.includes('tang-duoi')) return 'cyber-undercity';
  if (id.includes('hoc-vien')) return 'grand-academy';
  if (id.includes('tai-chinh') || text.includes('ngân hàng')) return 'finance-citadel';
  if (id.includes('dan-cu') || id.includes('ktx-')) return 'residential-terrace';
  return 'skyline-metropolis';
}

/**
 * Deterministic continuous heightfield shared by the expansive 38x26 terrain mesh and all landmarks.
 */
export function sampleTerrainElevation(x: number, z: number, biome: Map3DBiomeId): number {
  const nx = x / (MAP3D_TERRAIN_WIDTH * 0.5);
  const nz = z / (MAP3D_TERRAIN_DEPTH * 0.5);
  const distNorm = Math.hypot(nx, nz);
  const edgeTaper = Math.max(0, 1 - Math.max(0, distNorm - 0.78) * 2.4);

  switch (biome) {
    case 'galactic-sector': {
      const waves = Math.sin(x * 0.22) * Math.cos(z * 0.28) * 0.16;
      const corePlateau = Math.exp(-(x * x + z * z) / 80) * 0.42;
      return Math.round((corePlateau + waves) * edgeTaper * 1000) / 1000;
    }
    case 'imperial-city': {
      // Grand Imperial Palace ridge in north, wide central metropolis terrace, sunken Undercity canyon in south
      const palaceHill = Math.exp(-((x * x) / 96 + ((z + 7.5) * (z + 7.5)) / 26)) * 1.15;
      const centralTerrace = Math.exp(-((x * x) / 140 + (z * z) / 56)) * 0.48;
      const undercityBasin = -Math.exp(-((x * x) / 42 + ((z - 7.4) * (z - 7.4)) / 18)) * 0.72;
      const micro = Math.sin(x * 0.34) * Math.cos(z * 0.34) * 0.08;
      return Math.round((palaceHill + centralTerrace + undercityBasin + micro) * edgeTaper * 1000) / 1000;
    }
    case 'noble-estate':
    case 'academy-campus': {
      const hill = Math.exp(-((x * x) / 150 + ((z + 2.5) * (z + 2.5)) / 80)) * 0.62;
      const terrace = Math.sin(x * 0.22) * Math.cos(z * 0.26) * 0.18;
      return Math.round((hill + terrace) * edgeTaper * 1000) / 1000;
    }
    case 'undercity': {
      const rim = Math.min(1.15, Math.max(0, distNorm - 0.48) * 1.65);
      const rough = Math.sin(x * 0.45) * Math.cos(z * 0.42) * 0.14;
      return Math.round((rim + rough) * 1000) / 1000;
    }
    case 'jungle-m09': {
      const ridge1 = Math.sin(x * 0.28 + 0.6) * Math.cos(z * 0.26) * 0.78;
      const ridge2 = Math.cos(x * 0.15 - z * 0.32) * 0.48;
      return Math.round((0.42 + ridge1 + ridge2) * edgeTaper * 1000) / 1000;
    }
    case 'ocean-azurea': {
      // Twin sculpted tropical archipelagos rising out of crystal turquoise water
      const island1 = Math.exp(-(((x + 4.4) ** 2) / 36 + ((z + 1.4) ** 2) / 28)) * 1.05;
      const island2 = Math.exp(-(((x - 5.0) ** 2) / 30 + ((z - 1.6) ** 2) / 26)) * 0.78;
      const reef = Math.sin(x * 0.28) * Math.cos(z * 0.28) * 0.1;
      return Math.round((-0.26 + island1 + island2 + reef) * 1000) / 1000;
    }
    case 'asteroid-k47':
    case 'outer-rim': {
      const crater = -Math.exp(-((x * x + z * z) / 34)) * 0.52;
      const craterRim = Math.exp(-Math.pow(Math.hypot(x, z) - 7.8, 2) / 9.5) * 0.72;
      const crag = Math.sin(x * 0.42) * Math.sin(z * 0.38) * 0.32;
      return Math.round((0.24 + crater + craterRim + crag) * edgeTaper * 1000) / 1000;
    }
    case 'red-zone': {
      const hivePeak = Math.exp(-(((x - 8.6) ** 2) / 48 + (z * z) / 46)) * 1.35;
      const trench = -Math.exp(-(((x + 0.6) ** 2) / 18 + (z * z) / 72)) * 0.58;
      const crag = Math.sin(x * 0.48) * Math.cos(z * 0.42) * 0.32;
      return Math.round((0.22 + hivePeak + trench + crag) * edgeTaper * 1000) / 1000;
    }
    default:
      return 0;
  }
}

function getArchetypeMetrics(
  archetype: Map3DLandmarkArchetype,
  childCount: number,
  isCapital: boolean
): { height: number; radius: number } {
  const scaleBonus = Math.min(0.55, childCount * 0.05) + (isCapital ? 0.42 : 0);
  switch (archetype) {
    case 'imperial-capital-world':
    case 'jungle-planet-world':
    case 'ocean-planet-world':
    case 'asteroid-station-world':
    case 'mining-rim-world':
    case 'redzone-rift-world':
      return { height: 2.35 + scaleBonus * 0.7, radius: 1.5 };
    case 'skyline-metropolis':
    case 'broadcast-spire':
    case 'finance-citadel':
      return { height: 2.85 + scaleBonus, radius: 1.38 };
    case 'imperial-palace':
    case 'noble-chateau':
      return { height: 2.35 + scaleBonus, radius: 1.52 };
    case 'grand-academy':
    case 'tech-institute':
    case 'military-citadel':
      return { height: 2.05 + scaleBonus, radius: 1.42 };
    case 'colosseum-arena':
    case 'orbital-starport':
    case 'maglev-hub':
    case 'hologram-boulevard':
      return { height: 1.75 + scaleBonus * 0.6, radius: 1.5 };
    case 'medical-complex':
    case 'pharma-lab':
    case 'mecha-foundry':
      return { height: 2.15 + scaleBonus * 0.6, radius: 1.35 };
    case 'crystal-opera':
    case 'biosphere-garden':
    case 'residential-terrace':
    case 'island-resort':
      return { height: 1.85 + scaleBonus * 0.5, radius: 1.44 };
    case 'cyber-undercity':
    case 'frontline-bastion':
    case 'zerg-hive':
    default:
      return { height: 2.25 + scaleBonus * 0.6, radius: 1.4 };
  }
}

/**
 * Projects all locations on a given map layer into wide, grounded 3D map coordinates and unique landmarks.
 */
export function buildMap3DNodes(
  parentId: string | null,
  locations: MapLocation[],
  characters: Character[],
  factions: Faction[]
): { biome: Map3DBiomeId; nodes: Map3DNode[]; routes: Map3DRoute[] } {
  const biome = resolveLayerBiome(parentId, locations);
  const layerLocs = locations.filter((l) => (l.parentId ?? null) === (parentId ?? null));

  // Project 1600x1000 2D map coordinates into wide [-14.6, +14.6] x [-9.4, +9.4] 3D world footprint
  const nodes: Map3DNode[] = layerLocs.map((loc) => {
    const x = Math.round(((loc.x - 800) / 800) * 14.6 * 100) / 100;
    const z = Math.round(((loc.y - 500) / 500) * 9.4 * 100) / 100;
    const rawElev = sampleTerrainElevation(x, z, biome);
    const y = biome === 'ocean-azurea' ? Math.max(0.1, rawElev) : rawElev;

    const archetype = resolveLandmarkArchetype(loc);
    const faction = getFactionById(factions, loc.factionId);
    const childCount = locations.filter((l) => l.parentId === loc.id).length;
    const characterCount = getCharsInNodeAndSub(locations, characters, loc.id).length;
    const metrics = getArchetypeMetrics(
      archetype,
      childCount,
      loc.id === 'de-tinh' || loc.id === 'hoang-cung'
    );

    return {
      location: loc,
      x,
      y,
      z,
      archetype,
      factionColor: faction.color,
      factionName: faction.name,
      childCount,
      characterCount,
      buildingHeight: Math.round(metrics.height * 100) / 100,
      footprintRadius: metrics.radius,
    };
  });

  const nodeById = new Map(nodes.map((n) => [n.location.id, n]));
  const seenPairs = new Set<string>();
  const routes: Map3DRoute[] = [];

  for (const node of nodes) {
    for (const targetId of node.location.routesTo) {
      const target = nodeById.get(targetId);
      if (!target) continue;
      const pairKey = [node.location.id, targetId].sort().join('::');
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);

      const danger =
        node.location.danger === 'red' || target.location.danger === 'red'
          ? 'red'
          : node.location.danger === 'lawless' || target.location.danger === 'lawless'
          ? 'lawless'
          : node.location.danger === 'semi' || target.location.danger === 'semi'
          ? 'semi'
          : 'safe';

      routes.push({
        id: pairKey,
        fromId: node.location.id,
        toId: target.location.id,
        from: { x: node.x, y: node.y, z: node.z },
        to: { x: target.x, y: target.y, z: target.z },
        danger,
      });
    }
  }

  return { biome, nodes, routes };
}

/**
 * Computes a close-up 3D architectural focus pose framing a selected landmark cleanly on the wide map.
 */
export function computeLandmarkFocusCamera(node: Map3DNode): {
  position: Vec3Tuple;
  target: Vec3Tuple;
} {
  const focusY = node.y + node.buildingHeight * 0.44;
  const dist = Math.max(6.2, node.buildingHeight * 2.55 + 2.6);
  const sideDir = node.x >= 0 ? -0.56 : 0.56;
  return {
    position: {
      x: Math.round((node.x + dist * sideDir) * 100) / 100,
      y: Math.round((focusY + dist * 0.58) * 100) / 100,
      z: Math.round((node.z + dist * 0.84) * 100) / 100,
    },
    target: {
      x: node.x,
      y: Math.round(focusY * 100) / 100,
      z: node.z,
    },
  };
}
