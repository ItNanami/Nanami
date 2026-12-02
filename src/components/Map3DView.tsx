import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  ArrowLeft,
  ArrowUp,
  Camera,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Compass,
  DoorOpen,
  Eye,
  EyeOff,
  FileText,
  Layers,
  Map as MapIcon,
  RotateCw,
  Route,
  SlidersHorizontal,
  Sparkles,
  Store,
  Sun,
  User,
  Utensils,
  X,
} from 'lucide-react';
import type { Character, Faction, MapLocation } from '../types/world';
import {
  getCasteTextClass,
  getCharsDirectAtNode,
  getCharsInNodeAndSub,
  getDangerMeta,
  getFactionById,
  getLocById,
  getLocChain,
  getVisibleCaste,
} from '../utils/worldLogic';
import {
  buildMap3DNodes,
  computeLandmarkFocusCamera,
  getMap3DCameraPreset,
  MAP3D_ATMOSPHERES,
  MAP3D_CAMERA_PRESETS,
  type Map3DAtmosphereId,
  type Map3DCameraPresetId,
  type Map3DNode,
} from '../utils/map3dLogic';
import { buildMap3DRig, type Map3DRig } from '../three/buildMap3D';
import { createContactShadowTexture } from '../three/proceduralTextures';
import {
  buildInteriorCharacterTokens,
  buildInteriorSceneSpec,
  getShortLocationName,
  INTERIOR_ARCHETYPE_LABELS,
  isGrandSkybarLocation,
  loadSavedCharCoords,
  resolveInteriorArchetype,
  saveCharCoordToStorage,
  type InteriorSceneSpec,
  type RealScaleCharacterToken,
  type RoomHotspotDef,
} from '../utils/map3dRealScaleLogic';
import {
  buildInteriorRoom3D,
  getThemeLightingConfig,
  type RealScaleSceneRig,
} from '../three/buildRealScaleMap3D';
import {
  buildGrandSkybar3D,
  getGrandSkybarLightingConfig,
} from '../three/buildGrandSkybar3D';
import {
  buildFoodStreetCharacterTokens,
  buildFoodVenueCharacterTokens,
  FOOD_VENUE_ARCHETYPE_LABELS,
  getFoodStreetSpec,
  getFoodVenueById,
  isFoodStreetLocation,
  type FoodStreetSpec,
  type FoodVenueDef,
} from '../utils/foodStreetLogic';
import {
  buildFoodStreetExterior3D,
  buildFoodVenueInterior3D,
  getFoodStreetLightingConfig,
} from '../three/buildFoodStreet3D';
import {
  buildTechDistrictCharacterTokens,
  buildTechVenueCharacterTokens,
  getTechDistrictSpec,
  getTechVenueById,
  isTechDistrictLocation,
  TECH_VENUE_ARCHETYPE_LABELS,
  type TechDistrictSpec,
  type TechVenueDef,
} from '../utils/techMechaPlazaLogic';
import {
  buildTechDistrictExterior3D,
  buildTechVenueInterior3D,
  getTechDistrictLightingConfig,
} from '../three/buildTechMechaPlaza3D';
import {
  buildGrandMaglevCharacterTokens,
  buildTransitDistrictCharacterTokens,
  buildTransitVenueCharacterTokens,
  getTransitDistrictSpec,
  getTransitVenueById,
  isGrandMaglevStationLocation,
  isTransitDistrictLocation,
  TRANSIT_VENUE_ARCHETYPE_LABELS,
  type TransitDistrictSpec,
  type TransitVenueDef,
} from '../utils/transitSkyportLogic';
import {
  buildGrandMaglevStation3D,
  buildTransitDistrictExterior3D,
  buildTransitVenueInterior3D,
  getTransitDistrictLightingConfig,
} from '../three/buildTransitSkyport3D';
import {
  buildBiosphereParkCharacterTokens,
  isGrandBiosphereParkLocation,
} from '../utils/biosphereParkLogic';
import {
  buildGrandBiospherePark3D,
  getGrandBiosphereParkLightingConfig,
} from '../three/buildGrandBiospherePark3D';
import {
  buildCrystalArtsCharacterTokens,
  isGrandCrystalArtsLocation,
  isGrandCrystalOperaLocation,
  isGrandRelicMuseumLocation,
} from '../utils/crystalArtsLogic';
import {
  buildGrandCrystalOpera3D,
  buildGrandRelicMuseum3D,
  getGrandCrystalArtsLightingConfig,
} from '../three/buildGrandCrystalArts3D';
import {
  buildMediaIdolCharacterTokens,
  isGrandBroadcastTowerLocation,
  isGrandIdolStageLocation,
  isGrandMediaIdolLocation,
} from '../utils/mediaIdolLogic';
import {
  buildGrandBroadcastTower3D,
  buildGrandIdolStage3D,
  getGrandMediaIdolLightingConfig,
} from '../three/buildGrandMediaIdol3D';
import {
  buildApartmentCharacterTokens,
  isGrandApartmentAtriumLocation,
  isGrandApartmentLocation,
  isGrandPenthouseLoftLocation,
} from '../utils/apartmentComplexLogic';
import {
  buildGrandApartmentAtrium3D,
  buildGrandPenthouseLoft3D,
  getGrandApartmentLightingConfig,
} from '../three/buildGrandApartment3D';
import {
  buildGrandHospitalCharacterTokens,
  isGrandHospitalLocation,
} from '../utils/grandHospitalLogic';
import {
  buildGrandHospital3D,
  getGrandHospitalLightingConfig,
} from '../three/buildGrandHospital3D';
import { AvatarBadge } from './AvatarBadge';

interface Map3DViewProps {
  locations: MapLocation[];
  characters: Character[];
  factions: Faction[];
  gmMode: boolean;
  initialTargetLocId?: string | null;
  onConsumeInitialTarget?: () => void;
  onJumpToLocation: (locId: string) => void;
  onOpenDossier: (charId: string) => void;
}

type Unified3DMode =
  | { kind: 'outer'; parentId: string | null }
  | { kind: 'layer5-room'; locationId: string }
  | { kind: 'layer5-street'; locationId: string }
  | { kind: 'layer6-venue'; locationId: string; venueId: string };

type ActiveDistrictSpec =
  | { family: 'food'; spec: FoodStreetSpec }
  | { family: 'tech'; spec: TechDistrictSpec }
  | { family: 'transit'; spec: TransitDistrictSpec };

type ActiveDistrictVenue =
  | { family: 'food'; venue: FoodVenueDef }
  | { family: 'tech'; venue: TechVenueDef }
  | { family: 'transit'; venue: TransitVenueDef };

type DetailCameraPreset = 'iso' | 'top' | 'street';

function isMultiBuildingDistrict(loc: MapLocation | null | undefined): boolean {
  return (
    isFoodStreetLocation(loc) ||
    isTechDistrictLocation(loc) ||
    isTransitDistrictLocation(loc)
  );
}

// Module-scope pre-allocated scratch math objects (zero GC pressure inside rAF)
const _projVec = new THREE.Vector3();
const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

const BIOME_LABELS: Record<string, string> = {
  'galactic-sector': 'Tinh Hệ Đế Quốc',
  'imperial-city': 'Đế Đô Quang Não',
  'academy-campus': 'Quần Thể Học Viện',
  'noble-estate': 'Khu Quý Tộc & Hoàng Cung',
  undercity: 'Khu Tầng Dưới',
  'jungle-m09': 'Rừng Thực Địa M-09',
  'ocean-azurea': 'Đại Dương Azurea',
  'asteroid-k47': 'Vệ Tinh Vô Pháp K-47',
  'outer-rim': 'Vành Đai Ngoài',
  'red-zone': 'Chiến Tuyến Vùng Đỏ',
};

const QUICK_REGION_OPTIONS: { value: string; label: string; kind: 'outer' | 'street' | 'room' }[] = [
  { value: '__root__', label: '🌌 Toàn Thiên Hà (Tầng 1)', kind: 'outer' },
  { value: 'de-tinh', label: '🏛️ Đế Tinh (Tầng 2)', kind: 'outer' },
  { value: 'hoang-cung', label: '👑 Hoàng Cung Đế Quốc', kind: 'outer' },
  { value: 'khu-tu-dai', label: '⚜️ Khu Tứ Đại Gia Tộc', kind: 'outer' },
  { value: 'do-thi-tang-tren', label: '🏙️ Đô Thị Tầng Trên', kind: 'outer' },
  { value: 'pho-thuong-mai', label: '🎡 Đại lộ Hologram (Tầng 4)', kind: 'outer' },
  { value: 'street:cho-cong-nghe-quang-nao', label: '⌚ Trung tâm Quang Não & Cơ Giáp (T5 · 8 tòa)', kind: 'street' },
  { value: 'street:pho-am-thuc-sinh-hoc', label: '🍜 Phố Ẩm Thực Sinh Học (T5 · 8 tòa)', kind: 'street' },
  { value: 'street:tiem-huong-pheromone', label: '🌺 Boutique Hương Liệu Tuyến Thể (T5 · 6 tòa)', kind: 'street' },
  { value: 'room:skybar-anh-sao', label: '🍸 Skybar Mái Kính & Trà Đêm (T5 · Khu Mở)', kind: 'room' },
  { value: 'ga-tau-dem-tu-truong', label: '🚄 Đầu mối Ga Tàu & Bãi Đáp Bay (Tầng 4)', kind: 'outer' },
  { value: 'room:ga-tau-dien-tu-truong', label: '🚄 Ga Tàu Điện Đệm Từ Trường (T5 · Sân Ga Mở)', kind: 'room' },
  { value: 'street:bai-dap-phi-hanh-khi', label: '🛸 Bãi Đáp Phi Hành Khí Rộng Rãi (T5 · 6 khu)', kind: 'street' },
  { value: 'room:vuon-treo-thien-ha', label: '🌳 Công viên Vườn Treo & Mái vòm Sinh quyển (T5 · 2 Tầng Vòng Cung)', kind: 'room' },
  { value: 'nha-hat-pha-le', label: '🎻 Nhà hát Pha lê & Bảo tàng Di vật Cổ (Tầng 4)', kind: 'outer' },
  { value: 'room:thinh-phong-nha-hat-pha-le', label: '🎻 Nhà hát Pha lê Đế Đô (Lớp 6 · Map Rộng Không Tòa)', kind: 'room' },
  { value: 'room:bao-tang-di-vat-co', label: '🏺 Bảo tàng Di vật Trái Đất Cổ (Lớp 6 · Map Rộng Không Tòa)', kind: 'room' },
  { value: 'thap-quang-nao', label: '📡 Tháp Truyền thông & Sân khấu Idol (Tầng 4)', kind: 'outer' },
  { value: 'room:trung-tam-truyen-thong-quang-nao', label: '📡 Tháp Truyền Thông Đế Đô (Lớp 6 · Map Rộng Không Tòa)', kind: 'room' },
  { value: 'room:san-khau-idol-360', label: '🎤 Đấu Trường Sân Khấu Idol 360° (Lớp 6 · Map Rộng Không Tòa)', kind: 'room' },
  { value: 'khu-dan-cu-cao-cap', label: '🌇 Khu Căn hộ Dân cư & Chung cư (Tầng 4)', kind: 'outer' },
  { value: 'room:sanh-chung-cu-tien-loi', label: '🏬 Đại Sảnh Chung Cư & Tiện Lợi 24/7 (Lớp 6 · Map Rộng Không Tòa)', kind: 'room' },
  { value: 'room:can-ho-ap-mai-penthouse', label: '🌇 Căn Hộ Áp Mái Penthouse & Loft (Lớp 6 · Map Rộng Không Tòa)', kind: 'room' },
  { value: 'room:benh-vien-de-do', label: '🏥 Bệnh viện Sinh học & Trị liệu Tinh thần Đế Đô (Map Lớn Nhất · 14 Phòng Rõ Nét)', kind: 'room' },
  { value: 'hoc-vien-prenn', label: '🎓 Học viện Prenn', kind: 'outer' },
  { value: 'prenn-ky-tuc-xa', label: '🏠 Quần thể KTX Prenn', kind: 'outer' },
  { value: 'hoc-vien-lierre', label: '🏥 Học viện Lierre', kind: 'outer' },
  { value: 'hoc-vien-bouclier', label: '🛡️ Học viện Bouclier', kind: 'outer' },
  { value: 'khu-tang-duoi', label: '⚡ Khu Tầng Dưới', kind: 'outer' },
  { value: 'street:pho-neon-lau', label: '🍲 Phố Đèn Neon & Lẩu (T5 · 6 tòa)', kind: 'street' },
  { value: 'street:cho-den-tang-duoi', label: '🔧 Chợ Đen Linh Kiện & Cơ Giáp (T5 · 6 tòa)', kind: 'street' },
  { value: 'hanh-tinh-thuc-tap', label: '🌿 Thực địa M-09', kind: 'outer' },
  { value: 'hanh-tinh-nghi-duong', label: '🌊 Biển Azurea', kind: 'outer' },
  { value: 've-tinh-vo-phap', label: '🏴‍☠️ Vệ tinh K-47', kind: 'outer' },
  { value: 'vanh-dai-ngoai', label: '🛰️ Vành Đai Ngoài', kind: 'outer' },
  { value: 'tien-tuyen', label: '🔥 Tiền tuyến Vùng Đỏ', kind: 'outer' },
  { value: 'ky-ham-de-quoc', label: '🚀 Kỳ Hạm Tiền Tuyến', kind: 'outer' },
];

function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

function getInitialUnifiedMode(
  locations: MapLocation[],
  initialTargetLocId?: string | null
): Unified3DMode {
  if (initialTargetLocId) {
    const loc = getLocById(locations, initialTargetLocId);
    if (loc) {
      const hasChildren = locations.some((l) => l.parentId === loc.id);
      if (hasChildren) {
        return { kind: 'outer', parentId: loc.id };
      }
      if (isMultiBuildingDistrict(loc)) {
        return { kind: 'layer5-street', locationId: loc.id };
      }
      return { kind: 'layer5-room', locationId: loc.id };
    }
  }
  return { kind: 'outer', parentId: null };
}

export const Map3DView: React.FC<Map3DViewProps> = ({
  locations,
  characters,
  factions,
  gmMode,
  initialTargetLocId,
  onConsumeInitialTarget,
  onJumpToLocation,
  onOpenDossier,
}) => {
  const [sceneMode, setSceneMode] = useState<Unified3DMode>(() =>
    getInitialUnifiedMode(locations, initialTargetLocId)
  );
  const [selectedLocId, setSelectedLocId] = useState<string | null>(null);
  const [selectedVenueId, setSelectedVenueId] = useState<string | null>(null);
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [selectedHotspot, setSelectedHotspot] = useState<RoomHotspotDef | null>(null);

  // Outer 3D diorama controls (exact legacy controls)
  const [atmosphereId, setAtmosphereId] = useState<Map3DAtmosphereId>('night-cyber');
  const [showRoutes, setShowRoutes] = useState(true);

  // Layer 5 & 6 concrete controls (default to crisp subtle bloom!)
  const [bloomLevel, setBloomLevel] = useState<'subtle' | 'soft' | 'off'>('subtle');

  // Shared controls
  const [showLabels, setShowLabels] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [dockOpen, setDockOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [fadeVisible, setFadeVisible] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [statusHint, setStatusHint] = useState<{ title: string; desc: string }>({
    title: 'Bản đồ 3D Đế Tinh Quang Não',
    desc: 'Bấm vào địa danh để xem chi tiết · Đi sâu các tầng bên ngoài · Bước vào Tầng 5 (và Tầng 6 với Phố Ẩm Thực) để khám phá cụ thể.',
  });

  // Consume one-shot deep-link target from 2D map if provided
  useEffect(() => {
    if (!initialTargetLocId) return;
    const nextMode = getInitialUnifiedMode(locations, initialTargetLocId);
    setSceneMode(nextMode);
    setSelectedLocId(null);
    setSelectedVenueId(null);
    setSelectedHotspot(null);
    setSelectedCharId(null);
    onConsumeInitialTarget?.();
  }, [initialTargetLocId, locations, onConsumeInitialTarget]);

  // 1) Outer Map 3D Data (Legacy Diorama Layers 1–4)
  const outerData = useMemo(() => {
    if (sceneMode.kind !== 'outer') return null;
    return buildMap3DNodes(sceneMode.parentId, locations, characters, factions);
  }, [sceneMode, locations, characters, factions]);

  // 2) Layer 5 Regular Single-Room Spec
  const layer5RoomSpec = useMemo<InteriorSceneSpec | null>(() => {
    if (sceneMode.kind !== 'layer5-room') return null;
    const loc = getLocById(locations, sceneMode.locationId);
    if (!loc) return null;
    return buildInteriorSceneSpec(loc, locations, factions);
  }, [sceneMode, locations, factions]);

  // 3) Layer 5 Multi-Building District (Food Streets + Tech/Mecha Hubs + Maglev Station & Aircraft Skyport) & Layer 6 Venues
  const activeDistrict = useMemo<ActiveDistrictSpec | null>(() => {
    if (sceneMode.kind !== 'layer5-street' && sceneMode.kind !== 'layer6-venue') return null;
    const loc = getLocById(locations, sceneMode.locationId);
    if (!loc) return null;
    if (isTransitDistrictLocation(loc)) {
      return { family: 'transit', spec: getTransitDistrictSpec(loc) };
    }
    if (isTechDistrictLocation(loc)) {
      return { family: 'tech', spec: getTechDistrictSpec(loc) };
    }
    return { family: 'food', spec: getFoodStreetSpec(loc) };
  }, [sceneMode, locations]);

  const activeLayer6Venue = useMemo<ActiveDistrictVenue | null>(() => {
    if (sceneMode.kind !== 'layer6-venue' || !activeDistrict) return null;
    if (activeDistrict.family === 'transit') {
      const v = getTransitVenueById(activeDistrict.spec, sceneMode.venueId);
      return v ? { family: 'transit', venue: v } : null;
    }
    if (activeDistrict.family === 'tech') {
      const v = getTechVenueById(activeDistrict.spec, sceneMode.venueId);
      return v ? { family: 'tech', venue: v } : null;
    }
    const v = getFoodVenueById(activeDistrict.spec, sceneMode.venueId);
    return v ? { family: 'food', venue: v } : null;
  }, [sceneMode, activeDistrict]);

  const selectedStreetVenue = useMemo<ActiveDistrictVenue | null>(() => {
    if (sceneMode.kind !== 'layer5-street' || !activeDistrict || !selectedVenueId) return null;
    if (activeDistrict.family === 'transit') {
      const v = getTransitVenueById(activeDistrict.spec, selectedVenueId);
      return v ? { family: 'transit', venue: v } : null;
    }
    if (activeDistrict.family === 'tech') {
      const v = getTechVenueById(activeDistrict.spec, selectedVenueId);
      return v ? { family: 'tech', venue: v } : null;
    }
    const v = getFoodVenueById(activeDistrict.spec, selectedVenueId);
    return v ? { family: 'food', venue: v } : null;
  }, [sceneMode.kind, activeDistrict, selectedVenueId]);

  const detailSceneKey = useMemo(() => {
    if (sceneMode.kind === 'layer5-room') return `int:${sceneMode.locationId}`;
    if (sceneMode.kind === 'layer5-street') return `street:${sceneMode.locationId}`;
    if (sceneMode.kind === 'layer6-venue') return `venue:${sceneMode.locationId}:${sceneMode.venueId}`;
    return '';
  }, [sceneMode]);

  const detailCharTokens = useMemo<RealScaleCharacterToken[]>(() => {
    const saved = loadSavedCharCoords();
    if (sceneMode.kind === 'layer5-room' && layer5RoomSpec) {
      if (isGrandHospitalLocation(layer5RoomSpec.location)) {
        return buildGrandHospitalCharacterTokens(
          layer5RoomSpec.location.id,
          locations,
          characters,
          gmMode,
          saved
        );
      }
      if (isGrandPenthouseLoftLocation(layer5RoomSpec.location)) {
        return buildApartmentCharacterTokens(
          'penthouse',
          layer5RoomSpec.location.id,
          locations,
          characters,
          gmMode,
          saved
        );
      }
      if (isGrandApartmentAtriumLocation(layer5RoomSpec.location)) {
        return buildApartmentCharacterTokens(
          'atrium',
          layer5RoomSpec.location.id,
          locations,
          characters,
          gmMode,
          saved
        );
      }
      if (isGrandIdolStageLocation(layer5RoomSpec.location)) {
        return buildMediaIdolCharacterTokens(
          'idol',
          layer5RoomSpec.location.id,
          locations,
          characters,
          gmMode,
          saved
        );
      }
      if (isGrandBroadcastTowerLocation(layer5RoomSpec.location)) {
        return buildMediaIdolCharacterTokens(
          'broadcast',
          layer5RoomSpec.location.id,
          locations,
          characters,
          gmMode,
          saved
        );
      }
      if (isGrandRelicMuseumLocation(layer5RoomSpec.location)) {
        return buildCrystalArtsCharacterTokens(
          'museum',
          layer5RoomSpec.location.id,
          locations,
          characters,
          gmMode,
          saved
        );
      }
      if (isGrandCrystalOperaLocation(layer5RoomSpec.location)) {
        return buildCrystalArtsCharacterTokens(
          'opera',
          layer5RoomSpec.location.id,
          locations,
          characters,
          gmMode,
          saved
        );
      }
      if (isGrandBiosphereParkLocation(layer5RoomSpec.location)) {
        return buildBiosphereParkCharacterTokens(
          layer5RoomSpec.location.id,
          locations,
          characters,
          gmMode,
          saved
        );
      }
      if (isGrandMaglevStationLocation(layer5RoomSpec.location)) {
        return buildGrandMaglevCharacterTokens(
          layer5RoomSpec.location.id,
          locations,
          characters,
          gmMode,
          saved
        );
      }
      return buildInteriorCharacterTokens(layer5RoomSpec, locations, characters, gmMode, saved);
    }
    if (sceneMode.kind === 'layer5-street' && activeDistrict) {
      if (activeDistrict.family === 'transit') {
        return buildTransitDistrictCharacterTokens(activeDistrict.spec, locations, characters, gmMode, saved);
      }
      if (activeDistrict.family === 'tech') {
        return buildTechDistrictCharacterTokens(activeDistrict.spec, locations, characters, gmMode, saved);
      }
      return buildFoodStreetCharacterTokens(activeDistrict.spec, locations, characters, gmMode, saved);
    }
    if (sceneMode.kind === 'layer6-venue' && activeDistrict && activeLayer6Venue) {
      if (activeDistrict.family === 'transit' && activeLayer6Venue.family === 'transit') {
        return buildTransitVenueCharacterTokens(
          activeDistrict.spec,
          activeLayer6Venue.venue,
          locations,
          characters,
          gmMode,
          saved
        );
      }
      if (activeDistrict.family === 'tech' && activeLayer6Venue.family === 'tech') {
        return buildTechVenueCharacterTokens(
          activeDistrict.spec,
          activeLayer6Venue.venue,
          locations,
          characters,
          gmMode,
          saved
        );
      }
      if (activeDistrict.family === 'food' && activeLayer6Venue.family === 'food') {
        return buildFoodVenueCharacterTokens(
          activeDistrict.spec,
          activeLayer6Venue.venue,
          locations,
          characters,
          gmMode,
          saved
        );
      }
    }
    return [];
  }, [sceneMode, layer5RoomSpec, activeDistrict, activeLayer6Venue, locations, characters, gmMode]);

  // Breadcrumb chain
  const breadcrumbChain = useMemo<MapLocation[]>(() => {
    if (sceneMode.kind === 'outer') {
      return sceneMode.parentId ? getLocChain(locations, sceneMode.parentId) : [];
    }
    return getLocChain(locations, sceneMode.locationId);
  }, [sceneMode, locations]);

  // Selected outer node & real characters
  const selectedOuterNode = useMemo<Map3DNode | null>(() => {
    if (sceneMode.kind !== 'outer' || !selectedLocId || !outerData) return null;
    return outerData.nodes.find((n) => n.location.id === selectedLocId) || null;
  }, [sceneMode.kind, selectedLocId, outerData]);

  const selectedOuterChars = useMemo<Character[]>(() => {
    if (!selectedOuterNode) return [];
    const direct = getCharsDirectAtNode(characters, selectedOuterNode.location.id);
    if (direct.length > 0) return direct;
    return getCharsInNodeAndSub(locations, characters, selectedOuterNode.location.id);
  }, [selectedOuterNode, locations, characters]);

  const selectedCharacter = useMemo<Character | null>(() => {
    if (!selectedCharId) return null;
    return characters.find((c) => c.id === selectedCharId) || null;
  }, [selectedCharId, characters]);

  const quickRegions = useMemo(() => {
    return QUICK_REGION_OPTIONS.filter((opt) => {
      if (opt.value === '__root__') return true;
      if (opt.kind === 'street' || opt.kind === 'room') {
        const rawId = opt.value.replace(/^(street|room):/, '');
        return Boolean(getLocById(locations, rawId));
      }
      const loc = getLocById(locations, opt.value);
      if (!loc) return false;
      return locations.some((child) => child.parentId === loc.id);
    });
  }, [locations]);

  // Engine Refs
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const labelLayerRef = useRef<HTMLDivElement | null>(null);
  const labelDomMapRef = useRef<Map<string, HTMLButtonElement>>(new Map());

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const composerRef = useRef<EffectComposer | null>(null);
  const bloomPassRef = useRef<UnrealBloomPass | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const contactShadowTexRef = useRef<THREE.CanvasTexture | null>(null);

  const outerRigRef = useRef<Map3DRig | null>(null);
  const detailRigRef = useRef<RealScaleSceneRig | null>(null);
  const isSoftwareGlRef = useRef(false);
  const maxAnisoRef = useRef(4);

  // Mutable interaction refs
  const sceneModeRef = useRef(sceneMode);
  sceneModeRef.current = sceneMode;
  const outerDataRef = useRef(outerData);
  outerDataRef.current = outerData;
  const activeDistrictRef = useRef(activeDistrict);
  activeDistrictRef.current = activeDistrict;
  const detailSceneKeyRef = useRef(detailSceneKey);
  detailSceneKeyRef.current = detailSceneKey;
  const selectedVenueIdRef = useRef(selectedVenueId);
  selectedVenueIdRef.current = selectedVenueId;
  const hoveredVenueIdRef = useRef<string | null>(null);
  const selectedCharIdRef = useRef(selectedCharId);
  selectedCharIdRef.current = selectedCharId;
  const bloomLevelRef = useRef(bloomLevel);
  bloomLevelRef.current = bloomLevel;
  const baseBloomStrengthRef = useRef(0.2);
  const showLabelsRef = useRef(showLabels);
  showLabelsRef.current = showLabels;
  const atmosphereIdRef = useRef(atmosphereId);
  atmosphereIdRef.current = atmosphereId;
  const showRoutesRef = useRef(showRoutes);
  showRoutesRef.current = showRoutes;

  const camTransitionRef = useRef(false);
  const fadeTimersRef = useRef<number[]>([]);

  const clearFadeTimers = useCallback(() => {
    for (const id of fadeTimersRef.current) {
      window.clearTimeout(id);
    }
    fadeTimersRef.current = [];
  }, []);

  const transitionToMode = useCallback(
    (nextMode: Unified3DMode, useCurtain: boolean) => {
      clearFadeTimers();
      if (!useCurtain) {
        setSceneMode(nextMode);
        setSelectedLocId(null);
        setSelectedVenueId(null);
        setSelectedHotspot(null);
        setSelectedCharId(null);
        return;
      }
      setFadeVisible(true);
      const t1 = window.setTimeout(() => {
        setSceneMode(nextMode);
        setSelectedLocId(null);
        setSelectedVenueId(null);
        setSelectedHotspot(null);
        setSelectedCharId(null);
        const t2 = window.setTimeout(() => {
          setFadeVisible(false);
        }, 120);
        fadeTimersRef.current.push(t2);
      }, 170);
      fadeTimersRef.current.push(t1);
    },
    [clearFadeTimers]
  );

  const handleNavigateOuterLayer = useCallback(
    (parentId: string | null) => {
      const crossingFromDetail = sceneModeRef.current.kind !== 'outer';
      transitionToMode({ kind: 'outer', parentId }, crossingFromDetail);
    },
    [transitionToMode]
  );

  const handleEnterLayer5 = useCallback(
    (locationId: string) => {
      const loc = getLocById(locations, locationId);
      if (!loc) return;
      if (isMultiBuildingDistrict(loc)) {
        transitionToMode({ kind: 'layer5-street', locationId: loc.id }, true);
      } else {
        transitionToMode({ kind: 'layer5-room', locationId: loc.id }, true);
      }
    },
    [locations, transitionToMode]
  );

  const handleEnterLayer6Venue = useCallback(
    (locationId: string, venueId: string) => {
      transitionToMode({ kind: 'layer6-venue', locationId, venueId }, true);
    },
    [transitionToMode]
  );

  const handleExitUp = useCallback(() => {
    if (sceneMode.kind === 'layer6-venue') {
      transitionToMode({ kind: 'layer5-street', locationId: sceneMode.locationId }, true);
      return;
    }
    if (sceneMode.kind === 'layer5-street' || sceneMode.kind === 'layer5-room') {
      const loc = getLocById(locations, sceneMode.locationId);
      transitionToMode({ kind: 'outer', parentId: loc?.parentId ?? null }, true);
      return;
    }
    if (sceneMode.parentId) {
      const parentLoc = getLocById(locations, sceneMode.parentId);
      transitionToMode({ kind: 'outer', parentId: parentLoc?.parentId ?? null }, false);
    }
  }, [sceneMode, locations, transitionToMode]);

  const animateCameraTo = useCallback(
    (pos: [number, number, number], target: [number, number, number]) => {
      _desiredPos.set(pos[0], pos[1], pos[2]);
      _desiredTarget.set(target[0], target[1], target[2]);
      camTransitionRef.current = true;
    },
    []
  );

  const applyOuterCameraPreset = useCallback(
    (presetId: Map3DCameraPresetId) => {
      const preset = getMap3DCameraPreset(presetId);
      animateCameraTo(
        [preset.position.x, preset.position.y, preset.position.z],
        [preset.target.x, preset.target.y, preset.target.z]
      );
    },
    [animateCameraTo]
  );

  const applyDetailCameraPreset = useCallback(
    (preset: DetailCameraPreset) => {
      const rig = detailRigRef.current;
      if (!rig) return;
      if (preset === 'iso') {
        animateCameraTo(rig.defaultCamPos, rig.defaultCamTarget);
      } else if (preset === 'top') {
        animateCameraTo(rig.topDownCamPos, [0, 0, 0]);
      } else {
        const selId = selectedCharIdRef.current;
        const cRig = selId
          ? rig.characterRigs.find((c) => c.characterId === selId)
          : rig.characterRigs[0];
        if (cRig) {
          const p = cRig.group.position;
          const isStreet = sceneModeRef.current.kind === 'layer5-street';
          animateCameraTo(
            [p.x + (isStreet ? 5.5 : 3.2), isStreet ? 3.2 : 2.35, p.z + (isStreet ? 6.5 : 3.8)],
            [p.x, cRig.height3D * 0.65, p.z]
          );
        } else {
          animateCameraTo(rig.streetCamPos, rig.streetCamTarget);
        }
      }
    },
    [animateCameraTo]
  );

  const focusOuterLandmark = useCallback(
    (locationId: string) => {
      const data = outerDataRef.current;
      if (!data) return;
      const node = data.nodes.find((n) => n.location.id === locationId);
      if (!node) return;
      setSelectedLocId(locationId);
      outerRigRef.current?.highlightLandmark(locationId);
      const pose = computeLandmarkFocusCamera(node);
      animateCameraTo(
        [pose.position.x, pose.position.y, pose.position.z],
        [pose.target.x, pose.target.y, pose.target.z]
      );
      const isFood = isFoodStreetLocation(node.location);
      const isTech = isTechDistrictLocation(node.location);
      const isTransit = isTransitDistrictLocation(node.location);
      const isMaglev = isGrandMaglevStationLocation(node.location);
      const isBiosphere = isGrandBiosphereParkLocation(node.location);
      const isRelicMuseum = isGrandRelicMuseumLocation(node.location);
      const isCrystalOpera = isGrandCrystalOperaLocation(node.location) && node.childCount === 0;
      const isIdolStage = isGrandIdolStageLocation(node.location);
      const isBroadcastTower = isGrandBroadcastTowerLocation(node.location) && node.childCount === 0;
      const isPenthouseLoft = isGrandPenthouseLoftLocation(node.location);
      const isApartmentAtrium = isGrandApartmentAtriumLocation(node.location) && node.childCount === 0;
      const isGrandHospital = isGrandHospitalLocation(node.location);
      setStatusHint({
        title: `${node.location.icon} ${node.location.name}`,
        desc: isGrandHospital
          ? 'Đại Bệnh Viện Sinh Học & Trị Liệu Tinh Thần (Map lớn nhất 84×68m · 2 tầng): 6 phòng bệnh nội trú rõ nét (P.101–P.106), Trạm Y tá, 4 buồng Trị liệu Tinh thần cấp S, Phòng mổ Robot OR-01, Trung tâm Phân hóa 18+, Kho dược Rousseau, Vườn trị liệu, Bãi đáp Medevac & 2 phòng VIP Tầng 2!'
          : isPenthouseLoft
          ? 'Căn Hộ Áp Mái Penthouse Lớp 6 (Map rộng 52×44m không có tòa nhà): Phòng khách âm sàn & lò sưởi hologram, đảo bếp thực phẩm thật, bể ngâm chân trời & gác lửng Master – Thư phòng T2!'
          : isApartmentAtrium
            ? 'Đại Sảnh Chung Cư & Phố Tiện Lợi 24/7 Lớp 6 (Map rộng 58×48m không có tòa nhà): Giếng trời hồ phản chiếu đêm, quầy mì nóng 24/7, tủ nhận hàng drone, quán cà phê & hành lang ban công T2!'
            : isIdolStage
              ? 'Đấu Trường Sân Khấu Idol 360° Lớp 6 (Map rộng 60×52m không có tòa nhà): Sân khấu chữ thập phát sáng, lăng kính Idol Ảo, vòng Donate treo, biển lightstick & ban công VIP!'
              : isBroadcastTower
                ? 'Tháp Truyền Thông Đế Đô Lớp 6 (Map rộng 58×46m không có tòa nhà): Bàn thời sự 360°, quả cầu tin hologram, tường LED cong 28m, cầu đạo diễn tầng lửng & lõi vệ tinh!'
            : isRelicMuseum
              ? 'Bảo Tàng Di Vật Cổ Lớp 6 (Map rộng 58×46m không có tòa nhà): Tinh cầu Trái Đất cổ xoay, hóa thạch Cá Voi treo trên vòm, Khung Cơ Giáp Thế Hệ I & Lồng Laser Vương Miện!'
              : isCrystalOpera
                ? 'Nhà Hát Pha Lê Đế Đô Lớp 6 (Map rộng 58×44m không có tòa nhà): Mái vòm pha lê, sân khấu dàn nhạc 120 người, đèn chùm xoay, ban công lửng Tầng 2 & Lô Hoàng gia!'
                : isBiosphere
                  ? 'Công viên Vườn Treo & Mái vòm Sinh quyển 2 tầng vòng cung: Tầng 2 rỗng giữa nhìn xuyên xuống Hồ Ánh Sao, Thác Bạc và Đại Thụ Anh Đào!'
                  : isMaglev
                    ? 'Nhà Ga Tàu Điện Đệm Từ Tương Lai Tầng 5 (không gian mở hoàn toàn, không có tòa nhà bên trong) với đường ray từ trường đôi và tàu cao tốc lướt êm!'
                    : isTransit
                      ? 'Bãi Đáp Phi Hành Khí Tầng Mây 2 lớp: Tầng 5 toàn cảnh 4 bến đáp rộng rãi → Tầng 6 bước vào Tháp Không Lưu, Khoang Bảo Dưỡng, Bến Taxi Bay!'
                      : isTech
                        ? 'Khu Phố Công Nghệ / Thương Mại 2 lớp: Tầng 5 mở rộng toàn khu nhiều tòa nhà → Tầng 6 bước vào nội thất từng tòa!'
                        : isFood
                          ? 'Khu Phố Ẩm Thực 2 lớp: Tầng 5 mở rộng toàn khu phố nhiều tòa nhà → Tầng 6 bước vào từng quán cụ thể!'
                          : node.childCount > 0
                            ? `Có ${node.childCount} khu vực con (bấm đúp để đi sâu Tầng ${node.location.layer + 1}) hoặc vào thẳng Tầng 5 (1:1m).`
                            : `Bấm đúp hoặc bấm "Bước vào Tầng 5" để khám phá không gian 1:1m bên trong.`,
      });
    },
    [animateCameraTo]
  );

  const focusStreetVenue = useCallback(
    (venueId: string) => {
      const district = activeDistrictRef.current;
      if (!district) return;
      const venue =
        district.family === 'transit'
          ? getTransitVenueById(district.spec, venueId)
          : district.family === 'tech'
            ? getTechVenueById(district.spec, venueId)
            : getFoodVenueById(district.spec, venueId);
      if (!venue) return;
      setSelectedVenueId(venueId);
      setSelectedHotspot(null);
      setStatusHint({
        title: `${venue.icon} ${venue.name}`,
        desc: `Bấm "Bước vào Tầng 6 · Bên trong Phân khu (1:1m)" hoặc bấm đúp để bước vào không gian nội thất riêng.`,
      });
      // Smoothly frame the selected building's storefront across the avenue / track / skyport apron
      let camX = venue.pos.x + (venue.pos.x > 0 ? -4.5 : 4.5);
      let camZ = venue.pos.z + 14;
      if (venue.facing === 'north') {
        camZ = venue.pos.z - 14.5;
      } else if (venue.facing === 'south') {
        camZ = venue.pos.z + 14.5;
      } else if (venue.facing === 'east') {
        camX = venue.pos.x + 16.5;
        camZ = venue.pos.z + (venue.pos.z > 0 ? -5.0 : 5.0);
      } else if (venue.facing === 'west') {
        camX = venue.pos.x - 16.5;
        camZ = venue.pos.z + (venue.pos.z > 0 ? -5.0 : 5.0);
      }
      animateCameraTo(
        [camX, Math.max(7.6, Math.min(13.5, venue.size.h * 0.95)), camZ],
        [venue.pos.x, Math.min(venue.size.h * 0.45, 4.2), venue.pos.z]
      );
    },
    [animateCameraTo]
  );

  const selectCharacterToken = useCallback((charId: string) => {
    setSelectedCharId(charId);
    const rig = detailRigRef.current;
    const cRig = rig?.characterRigs.find((c) => c.characterId === charId);
    if (cRig) {
      setStatusHint({
        title: `👤 ${cRig.token.character.name} (${cRig.token.heightM.toFixed(2)}m · ${cRig.token.casteLabel})`,
        desc: 'Bấm xuống bất kỳ vị trí trống nào trên sàn/mặt phố để nhân vật bước tới (tự lưu tọa độ).',
      });
    }
  }, []);

  const focusHotspot = useCallback(
    (hs: RoomHotspotDef) => {
      setSelectedHotspot(hs);
      setStatusHint({ title: hs.title, desc: hs.desc });
      const cam = cameraRef.current;
      if (cam) {
        animateCameraTo(
          [cam.position.x, cam.position.y, cam.position.z],
          [hs.pos[0], Math.max(0.9, hs.pos[1] * 0.65), hs.pos[2]]
        );
      }
    },
    [animateCameraTo]
  );

  // Stable refs for Three.js DOM callbacks
  const focusOuterLandmarkRef = useRef(focusOuterLandmark);
  focusOuterLandmarkRef.current = focusOuterLandmark;
  const focusStreetVenueRef = useRef(focusStreetVenue);
  focusStreetVenueRef.current = focusStreetVenue;
  const handleNavigateOuterLayerRef = useRef(handleNavigateOuterLayer);
  handleNavigateOuterLayerRef.current = handleNavigateOuterLayer;
  const handleEnterLayer5Ref = useRef(handleEnterLayer5);
  handleEnterLayer5Ref.current = handleEnterLayer5;
  const handleEnterLayer6VenueRef = useRef(handleEnterLayer6Venue);
  handleEnterLayer6VenueRef.current = handleEnterLayer6Venue;
  const selectCharacterTokenRef = useRef(selectCharacterToken);
  selectCharacterTokenRef.current = selectCharacterToken;
  const focusHotspotRef = useRef(focusHotspot);
  focusHotspotRef.current = focusHotspot;

  // Sync Layer 5 street building wireframe highlight boxes
  useEffect(() => {
    const rig = detailRigRef.current;
    if (!rig || sceneMode.kind !== 'layer5-street') return;
    rig.buildingHighlightBoxes.forEach((box, id) => {
      box.visible = id === selectedVenueId || id === hoveredVenueIdRef.current;
    });
  }, [selectedVenueId, sceneMode.kind]);

  // Apply outer atmosphere changes cleanly without rebuilding geometry
  useEffect(() => {
    if (sceneMode.kind !== 'outer') return;
    const scene = sceneRef.current;
    const hemiLight = hemiLightRef.current;
    const keyLight = keyLightRef.current;
    const rimLight = rimLightRef.current;
    const rig = outerRigRef.current;
    if (!scene || !hemiLight || !keyLight || !rimLight) return;

    const atmo = MAP3D_ATMOSPHERES[atmosphereId];
    scene.background = new THREE.Color(atmo.skyHex);
    scene.fog = new THREE.FogExp2(atmo.fogHex, atmo.fogDensity);
    scene.environmentIntensity = 0.45;

    hemiLight.color.set(atmo.hemiSky);
    hemiLight.groundColor.set(atmo.hemiGround);
    hemiLight.intensity = atmo.hemiIntensity;

    keyLight.color.set(atmo.keyColor);
    keyLight.intensity = atmo.keyIntensity;
    keyLight.position.set(atmo.keyPosition.x, atmo.keyPosition.y, atmo.keyPosition.z);

    rimLight.color.set(atmo.rimColor);
    rimLight.intensity = atmo.rimIntensity;
    rimLight.visible = true;

    rig?.updateAtmosphere(atmo);
  }, [atmosphereId, sceneMode.kind]);

  // Sync outer routes visibility
  useEffect(() => {
    outerRigRef.current?.setRoutesVisible(showRoutes);
  }, [showRoutes]);

  // Sync outer highlight ring
  useEffect(() => {
    if (sceneMode.kind === 'outer') {
      outerRigRef.current?.highlightLandmark(selectedLocId);
    }
  }, [selectedLocId, sceneMode.kind]);

  // Sync OrbitControls autoRotate
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  // Sync Bloom intensity live whenever user cycles Bloom level
  useEffect(() => {
    const bp = bloomPassRef.current;
    if (!bp) return;
    const mult = bloomLevel === 'off' ? 0 : bloomLevel === 'subtle' ? 0.65 : 1.0;
    bp.strength = baseBloomStrengthRef.current * mult;
  }, [bloomLevel]);

  // Sync labels visibility
  useEffect(() => {
    if (labelLayerRef.current) {
      labelLayerRef.current.style.display = showLabels ? 'block' : 'none';
    }
  }, [showLabels]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (selectedHotspot) {
          setSelectedHotspot(null);
        } else if (selectedVenueId) {
          setSelectedVenueId(null);
        } else if (selectedLocId) {
          setSelectedLocId(null);
        } else if (selectedCharId) {
          setSelectedCharId(null);
        } else if (sceneMode.kind !== 'outer') {
          handleExitUp();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedHotspot, selectedVenueId, selectedLocId, selectedCharId, sceneMode.kind, handleExitUp]);

  // 1) Mount Unified WebGL Engine ONCE, full GPU + WebGL context cleanup on unmount (Mobile iOS safe)
  useEffect(() => {
    const container = containerRef.current;
    const mount = canvasMountRef.current;
    if (!container || !mount) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError('Trình duyệt không thể khởi tạo ngữ cảnh WebGL 3D. Vui lòng thử tải lại trang hoặc đóng bớt tab.');
      return;
    }

    const isSoftwareGl = detectSoftwareWebGL(renderer);
    isSoftwareGlRef.current = isSoftwareGl;
    const isMobile = window.innerWidth < 768;
    const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

    const initW = Math.max(container.clientWidth, 320);
    const initH = Math.max(container.clientHeight, 320);

    renderer.setPixelRatio(dpr);
    renderer.setSize(initW, initH);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);
    rendererRef.current = renderer;
    maxAnisoRef.current = Math.min(renderer.capabilities.getMaxAnisotropy() || 4, 8);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070c18');
    scene.fog = new THREE.FogExp2('#070c18', 0.0135);
    sceneRef.current = scene;

    // RoomEnvironment PBR reflections (retained envRT for disposal)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const contactShadowTex = createContactShadowTexture();
    contactShadowTexRef.current = contactShadowTex;

    const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.15, 280);
    camera.position.set(0, 18.2, 23.4);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 4.5;
    controls.maxDistance = 68;
    controls.autoRotateSpeed = 0.45;
    controls.addEventListener('start', () => {
      camTransitionRef.current = false;
    });
    controlsRef.current = controls;

    // Shared 3-point studio lighting rig with crisp soft shadows
    const hemiLight = new THREE.HemisphereLight('#60a5fa', '#0a1222', 0.88);
    scene.add(hemiLight);
    hemiLightRef.current = hemiLight;

    const keyLight = new THREE.DirectionalLight('#dbeafe', 1.9);
    keyLight.position.set(16, 24, 15);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
      keyLight.shadow.camera.near = 1.5;
      keyLight.shadow.camera.far = 100;
      keyLight.shadow.camera.left = -28;
      keyLight.shadow.camera.right = 28;
      keyLight.shadow.camera.top = 28;
      keyLight.shadow.camera.bottom = -28;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.024;
      keyLight.shadow.radius = 2.5;
    }
    scene.add(keyLight);
    keyLightRef.current = keyLight;

    const rimLight = new THREE.DirectionalLight('#38bdf8', 1.25);
    rimLight.position.set(-18, 12, -16);
    scene.add(rimLight);
    rimLightRef.current = rimLight;

    // WebGL2 MSAA HalfFloat EffectComposer + Tight, Restrained UnrealBloomPass (razor-sharp edges!)
    let composer: EffectComposer | null = null;
    let composerRT: THREE.WebGLRenderTarget | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      const msaaSamples = renderer.capabilities.isWebGL2 ? (isMobile ? 2 : 4) : 0;
      composerRT = new THREE.WebGLRenderTarget(Math.round(initW * dpr), Math.round(initH * dpr), {
        type: THREE.HalfFloatType,
        samples: msaaSamples,
      });
      composer = new EffectComposer(renderer, composerRT);
      composer.setPixelRatio(dpr);
      composer.setSize(initW, initH);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(initW, initH), 0.14, 0.22, 0.91);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
      composerRef.current = composer;
      bloomPassRef.current = bloomPass;
    }

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(Math.round(entry.contentRect.width), 200);
      const h = Math.max(Math.round(entry.contentRect.height), 200);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) composer.setSize(w, h);
      if (bloomPass) bloomPass.resolution.set(w, h);
    });
    resizeObserver.observe(container);

    // Pointer interaction across Outer Map (1–4), Layer 5 Street, Layer 5 Room, and Layer 6 Venue
    let pointerDownX = 0;
    let pointerDownY = 0;
    let activePointers = 0;
    let lastHoverCheckMs = 0;
    let lastClickId: string | null = null;
    let lastClickTimeMs = 0;

    const updateNdc = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      activePointers += 1;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerCancel = () => {
      activePointers = Math.max(0, activePointers - 1);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const now = performance.now();
      if (now - lastHoverCheckMs < 40) return;
      lastHoverCheckMs = now;

      updateNdc(e);
      _raycaster.setFromCamera(_pointerNdc, camera);

      if (sceneModeRef.current.kind === 'outer') {
        const rig = outerRigRef.current;
        if (!rig) return;
        const hits = _raycaster.intersectObjects(rig.pickTargets, false);
        renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
        return;
      }

      const rig = detailRigRef.current;
      if (!rig) return;
      const hits = _raycaster.intersectObjects(rig.clickableMeshes, false);

      let nextHoverVenue: string | null = null;
      if (hits.length > 0) {
        renderer.domElement.style.cursor = 'pointer';
        const ud = hits[0].object.userData as { kind?: string; venueId?: string };
        if (ud.kind === 'venue' && ud.venueId) {
          nextHoverVenue = ud.venueId;
        }
      } else {
        renderer.domElement.style.cursor = selectedCharIdRef.current ? 'crosshair' : 'grab';
      }

      if (sceneModeRef.current.kind === 'layer5-street' && nextHoverVenue !== hoveredVenueIdRef.current) {
        hoveredVenueIdRef.current = nextHoverVenue;
        rig.buildingHighlightBoxes.forEach((box, id) => {
          box.visible = id === selectedVenueIdRef.current || id === nextHoverVenue;
        });
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasMultiTouch = activePointers > 1;
      activePointers = Math.max(0, activePointers - 1);
      if (wasMultiTouch) return;

      const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (dist > 8) return;

      updateNdc(e);
      _raycaster.setFromCamera(_pointerNdc, camera);

      // --- OUTER MAP (LEGACY 3D DIORAMA LAYERS 1–4) ---
      if (sceneModeRef.current.kind === 'outer') {
        const rig = outerRigRef.current;
        if (!rig) return;
        const hits = _raycaster.intersectObjects(rig.pickTargets, false);
        if (hits.length === 0) return;
        const locId = hits[0].object.userData?.locationId as string | undefined;
        if (!locId) return;

        const now = performance.now();
        if (lastClickId === `outer:${locId}` && now - lastClickTimeMs < 440) {
          lastClickId = null;
          const node = outerDataRef.current?.nodes.find((n) => n.location.id === locId);
          if (node && node.childCount > 0) {
            handleNavigateOuterLayerRef.current(locId);
          } else {
            handleEnterLayer5Ref.current(locId);
          }
        } else {
          lastClickId = `outer:${locId}`;
          lastClickTimeMs = now;
          focusOuterLandmarkRef.current(locId);
        }
        return;
      }

      // --- LAYER 5 (FOOD STREET / SINGLE ROOM) & LAYER 6 (VENUE INTERIOR) ---
      const rig = detailRigRef.current;
      if (!rig) return;
      const hits = _raycaster.intersectObjects(rig.clickableMeshes, false);
      if (hits.length > 0) {
        const priorityHit =
          hits.find((h) => h.object.userData?.kind === 'character') ||
          hits.find((h) => h.object.userData?.kind === 'hotspot') ||
          hits.find((h) => h.object.userData?.kind === 'venue') ||
          hits[0];
        const ud = priorityHit.object.userData as {
          kind?: string;
          characterId?: string;
          venueId?: string;
          hotspot?: RoomHotspotDef;
        };

        if (ud.kind === 'character' && ud.characterId) {
          selectCharacterTokenRef.current(ud.characterId);
          return;
        }
        if (ud.kind === 'hotspot' && ud.hotspot) {
          focusHotspotRef.current(ud.hotspot);
          return;
        }
        if (ud.kind === 'venue' && ud.venueId && sceneModeRef.current.kind === 'layer5-street') {
          const now = performance.now();
          const vKey = `venue:${ud.venueId}`;
          if (lastClickId === vKey && now - lastClickTimeMs < 440) {
            lastClickId = null;
            handleEnterLayer6VenueRef.current(sceneModeRef.current.locationId, ud.venueId);
          } else {
            lastClickId = vKey;
            lastClickTimeMs = now;
            focusStreetVenueRef.current(ud.venueId);
          }
          return;
        }
      }

      // Empty floor click -> walk selected character & save coordinates to localStorage
      // Supports multi-tier walkable floors (e.g., Level 1 & Level 2 of Biosphere Hanging Gardens!)
      const activeCharId = selectedCharIdRef.current;
      const walkTargets =
        rig.walkableFloors && rig.walkableFloors.length > 0
          ? rig.walkableFloors
          : rig.floorMesh
            ? [rig.floorMesh]
            : [];
      if (activeCharId && walkTargets.length > 0) {
        const floorHits = _raycaster.intersectObjects(walkTargets, false);
        if (floorHits.length > 0) {
          const pt = floorHits[0].point;
          const gx = Math.max(
            -rig.boundsHalfW,
            Math.min(rig.boundsHalfW, Math.round(pt.x * 4) / 4)
          );
          const gy = Math.max(0, Math.round(pt.y * 20) / 20);
          const gz = Math.max(
            -rig.boundsHalfD,
            Math.min(rig.boundsHalfD, Math.round(pt.z * 4) / 4)
          );
          const cRig = rig.characterRigs.find((c) => c.characterId === activeCharId);
          if (cRig) {
            cRig.targetPos.set(gx, gy, gz);
            rig.moveReticle.position.set(gx, gy + 0.05, gz);
            (rig.moveReticle.material as THREE.MeshBasicMaterial).color.set(cRig.color);
            rig.moveReticle.visible = true;
            (rig.moveLine.material as THREE.LineBasicMaterial).color.set(cRig.color);
            rig.moveLine.visible = true;

            saveCharCoordToStorage(detailSceneKeyRef.current, activeCharId, gx, gz);
            setStatusHint({
              title: `📍 ${cRig.token.character.name} đang di chuyển${gy > 3 ? ' (Tầng 2 Vườn Treo)' : ''}`,
              desc: `Tọa độ mới (${gx.toFixed(1)}m, ${gz.toFixed(1)}m) đã tự động lưu.`,
            });
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerCancel);

    // Pause / resume rAF on visibilitychange (iOS Safari protection)
    let rafId = 0;
    let softTimerId: number | null = null;
    let disposed = false;
    let paused = document.hidden;
    let lastFrameMs = performance.now();
    let elapsedSec = 0;

    const afterSoftwareDraw = (gl: WebGLRenderingContext | WebGL2RenderingContext, cb: () => void) => {
      if (disposed || paused) return;
      if ('fenceSync' in gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl.flush();
          const poll = () => {
            if (disposed || paused) {
              gl.deleteSync(sync);
              return;
            }
            const status = gl.clientWaitSync(sync, 0, 0);
            if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
              gl.deleteSync(sync);
              softTimerId = window.setTimeout(cb, 80);
            } else {
              softTimerId = window.setTimeout(poll, 24);
            }
          };
          softTimerId = window.setTimeout(poll, 16);
          return;
        }
      }
      softTimerId = window.setTimeout(cb, 90);
    };

    const tick = () => {
      if (disposed || paused) return;

      const now = performance.now();
      const dt = Math.min((now - lastFrameMs) / 1000, 0.05);
      lastFrameMs = now;
      elapsedSec += dt;

      if (camTransitionRef.current) {
        const alpha = 1 - Math.exp(-7.5 * dt);
        camera.position.lerp(_desiredPos, alpha);
        controls.target.lerp(_desiredTarget, alpha);
        if (
          camera.position.distanceTo(_desiredPos) < 0.08 &&
          controls.target.distanceTo(_desiredTarget) < 0.08
        ) {
          camTransitionRef.current = false;
        }
      }

      controls.update();

      const w = container.clientWidth;
      const h = container.clientHeight;
      const domMap = labelDomMapRef.current;

      if (sceneModeRef.current.kind === 'outer') {
        const rig = outerRigRef.current;
        if (rig) {
          rig.updateIdle(elapsedSec);
          if (showLabelsRef.current) {
            for (let i = 0; i < rig.labelAnchors.length; i++) {
              const anchor = rig.labelAnchors[i];
              const el = domMap.get(anchor.locationId);
              if (!el) continue;
              _projVec.copy(anchor.worldPosition).project(camera);
              if (_projVec.z >= 1 || _projVec.z < -1) {
                el.style.display = 'none';
                continue;
              }
              const sx = (_projVec.x * 0.5 + 0.5) * w;
              const sy = (-_projVec.y * 0.5 + 0.5) * h;
              if (sx < -60 || sx > w + 60 || sy < -40 || sy > h + 40) {
                el.style.display = 'none';
                continue;
              }
              el.style.display = 'inline-flex';
              el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
            }
          }
        }
        renderer.render(scene, camera);
      } else {
        const rig = detailRigRef.current;
        if (rig) {
          for (let i = 0; i < rig.animatedProps.length; i++) {
            const prop = rig.animatedProps[i];
            if (prop.kind === 'orbitCar' && prop.radius) {
              prop.angle += prop.speed * dt;
              const nx = Math.cos(prop.angle) * prop.radius;
              const nz = Math.sin(prop.angle) * (prop.radius * 0.52);
              prop.mesh.position.set(nx, prop.height ?? 9, nz);
              prop.mesh.rotation.y = -prop.angle;
            } else if (prop.kind === 'spin') {
              prop.mesh.rotation.y += prop.speed * dt;
            } else if (prop.kind === 'bob' && prop.baseY !== undefined) {
              prop.mesh.position.y = prop.baseY + Math.sin(elapsedSec * 2.1 + prop.angle) * 0.14;
            } else if (prop.kind === 'maglevTrain') {
              const span = prop.rangeX ?? 28;
              prop.mesh.position.x += prop.speed * dt;
              if (prop.mesh.position.x > span) {
                prop.mesh.position.x = -span;
              }
            }
          }

          for (let i = 0; i < rig.projectedAnchors.length; i++) {
            const anchor = rig.projectedAnchors[i];
            if (anchor.kind === 'hotspot' && anchor.orb && anchor.baseY !== undefined) {
              const nextY = anchor.baseY + Math.sin(elapsedSec * 2.8 + i * 1.4) * 0.12;
              anchor.orb.position.y = nextY;
              anchor.worldPos.y = nextY + 0.42;
            }
          }

          const activeCharId = selectedCharIdRef.current;
          for (let i = 0; i < rig.characterRigs.length; i++) {
            const cRig = rig.characterRigs[i];
            const isSelected = cRig.characterId === activeCharId;
            cRig.baseRing.rotation.z += (isSelected ? 2.4 : 0.7) * dt;
            const ringMat = cRig.baseRing.material as THREE.MeshBasicMaterial;
            ringMat.opacity = isSelected ? 0.96 : 0.55;
            const ringScale = isSelected ? 1.18 + Math.sin(elapsedSec * 5) * 0.08 : 1.0;
            cRig.baseRing.scale.set(ringScale, ringScale, 1);

            const dx = cRig.targetPos.x - cRig.group.position.x;
            const dy = cRig.targetPos.y - cRig.group.position.y;
            const dz = cRig.targetPos.z - cRig.group.position.z;
            const dist = Math.hypot(dx, dz);
            const dist3 = Math.hypot(dx, dy, dz);
            if (dist3 > 0.03) {
              const speed = sceneModeRef.current.kind === 'layer5-street' ? 3.8 : 3.2;
              const step = Math.min(dist3, speed * dt);
              cRig.group.position.x += (dx / dist3) * step;
              cRig.group.position.y += (dy / dist3) * step;
              cRig.group.position.z += (dz / dist3) * step;
              if (dist > 0.02) {
                cRig.group.rotation.y = Math.atan2(dx, dz);
              }
              const charAnchor = rig.projectedAnchors.find(
                (a) => a.kind === 'character' && a.characterId === cRig.characterId
              );
              if (charAnchor) {
                charAnchor.worldPos.set(
                  cRig.group.position.x,
                  cRig.group.position.y + cRig.height3D + 0.36,
                  cRig.group.position.z
                );
              }
            } else if (isSelected && rig.moveReticle.visible) {
              rig.moveReticle.visible = false;
              rig.moveLine.visible = false;
            }

            if (isSelected && rig.moveLine.visible) {
              const posAttr = rig.moveLine.geometry.getAttribute('position') as THREE.BufferAttribute;
              posAttr.setXYZ(0, cRig.group.position.x, cRig.group.position.y + 0.06, cRig.group.position.z);
              posAttr.setXYZ(1, cRig.targetPos.x, cRig.targetPos.y + 0.06, cRig.targetPos.z);
              posAttr.needsUpdate = true;
            }
          }

          if (showLabelsRef.current) {
            for (let i = 0; i < rig.projectedAnchors.length; i++) {
              const anchor = rig.projectedAnchors[i];
              const el = domMap.get(anchor.id);
              if (!el) continue;
              _projVec.copy(anchor.worldPos).project(camera);
              if (_projVec.z >= 1 || _projVec.z < -1) {
                el.style.display = 'none';
                continue;
              }
              const sx = (_projVec.x * 0.5 + 0.5) * w;
              const sy = (-_projVec.y * 0.5 + 0.5) * h;
              if (sx < -60 || sx > w + 60 || sy < -40 || sy > h + 40) {
                el.style.display = 'none';
                continue;
              }
              el.style.display = 'inline-flex';
              el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
            }
          }
        }

        if (composer && bloomLevelRef.current !== 'off' && !isSoftwareGl) {
          composer.render();
        } else {
          renderer.render(scene, camera);
        }
      }

      if (isSoftwareGl) {
        afterSoftwareDraw(renderer.getContext(), tick);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const scheduleNext = () => {
      if (disposed || paused) return;
      lastFrameMs = performance.now();
      if (isSoftwareGl) {
        softTimerId = window.setTimeout(tick, 16);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onVisibilityChange = () => {
      paused = document.hidden;
      if (paused) {
        window.cancelAnimationFrame(rafId);
        if (softTimerId !== null) {
          window.clearTimeout(softTimerId);
          softTimerId = null;
        }
      } else {
        scheduleNext();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    scheduleNext();

    return () => {
      disposed = true;
      paused = true;
      window.cancelAnimationFrame(rafId);
      if (softTimerId !== null) window.clearTimeout(softTimerId);
      clearFadeTimers();

      document.removeEventListener('visibilitychange', onVisibilityChange);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerCancel);

      if (outerRigRef.current) {
        scene.remove(outerRigRef.current.root);
        outerRigRef.current.dispose();
        outerRigRef.current = null;
      }
      if (detailRigRef.current) {
        scene.remove(detailRigRef.current.root);
        detailRigRef.current.dispose();
        detailRigRef.current = null;
      }
      if (contactShadowTexRef.current) {
        contactShadowTexRef.current.dispose();
        contactShadowTexRef.current = null;
      }
      if (bloomPass) bloomPass.dispose();
      if (composer) composer.dispose();
      if (composerRT) composerRT.dispose();
      envRT.dispose();
      controls.dispose();
      renderer.dispose();

      try {
        renderer.getContext()?.getExtension('WEBGL_lose_context')?.loseContext();
      } catch {
        // Ignore if already lost
      }

      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }

      sceneRef.current = null;
      cameraRef.current = null;
      rendererRef.current = null;
      composerRef.current = null;
      bloomPassRef.current = null;
      controlsRef.current = null;
      hemiLightRef.current = null;
      keyLightRef.current = null;
      rimLightRef.current = null;
    };
  }, [clearFadeTimers]);

  // 2) Rebuild Active Scene cleanly on mode change (Outer Map | Layer 5 Street | Layer 5 Room | Layer 6 Venue)
  useEffect(() => {
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const hemiLight = hemiLightRef.current;
    const keyLight = keyLightRef.current;
    const rimLight = rimLightRef.current;
    const bloomPass = bloomPassRef.current;
    const labelLayer = labelLayerRef.current;
    const contactShadowTex = contactShadowTexRef.current;
    if (!scene || !camera || !controls || !hemiLight || !keyLight || !rimLight || !contactShadowTex) {
      return;
    }

    // Dispose previous rig cleanly
    if (outerRigRef.current) {
      scene.remove(outerRigRef.current.root);
      outerRigRef.current.dispose();
      outerRigRef.current = null;
    }
    if (detailRigRef.current) {
      scene.remove(detailRigRef.current.root);
      detailRigRef.current.dispose();
      detailRigRef.current = null;
    }
    hoveredVenueIdRef.current = null;

    if (labelLayer) {
      labelLayer.innerHTML = '';
      labelDomMapRef.current.clear();
    }

    // === MODE A: LEGACY OUTER 3D DIORAMA MAP (LAYERS 1–4) ===
    if (sceneMode.kind === 'outer' && outerData) {
      const atmo = MAP3D_ATMOSPHERES[atmosphereIdRef.current];
      const rig = buildMap3DRig({
        biome: outerData.biome,
        nodes: outerData.nodes,
        routes: outerData.routes,
        atmosphere: atmo,
        contactShadowTex,
        maxAnisotropy: maxAnisoRef.current,
        isSoftwareGl: isSoftwareGlRef.current,
      });
      rig.setRoutesVisible(showRoutesRef.current);

      scene.add(rig.root);
      outerRigRef.current = rig;

      scene.background = new THREE.Color(atmo.skyHex);
      scene.fog = new THREE.FogExp2(atmo.fogHex, atmo.fogDensity);
      scene.environmentIntensity = 0.45;

      hemiLight.color.set(atmo.hemiSky);
      hemiLight.groundColor.set(atmo.hemiGround);
      hemiLight.intensity = atmo.hemiIntensity;

      keyLight.color.set(atmo.keyColor);
      keyLight.intensity = atmo.keyIntensity;
      keyLight.position.set(atmo.keyPosition.x, atmo.keyPosition.y, atmo.keyPosition.z);
      if (keyLight.castShadow) {
        keyLight.shadow.camera.left = -28;
        keyLight.shadow.camera.right = 28;
        keyLight.shadow.camera.top = 28;
        keyLight.shadow.camera.bottom = -28;
        keyLight.shadow.camera.far = 100;
        keyLight.shadow.camera.updateProjectionMatrix();
      }

      rimLight.color.set(atmo.rimColor);
      rimLight.intensity = atmo.rimIntensity;
      rimLight.position.set(-18, 12, -16);
      rimLight.visible = true;

      const overview = getMap3DCameraPreset('overview');
      controls.minDistance = 4.5;
      controls.maxDistance = 56;
      camera.position.set(overview.position.x, overview.position.y, overview.position.z);
      controls.target.set(overview.target.x, overview.target.y, overview.target.z);
      camTransitionRef.current = false;
      controls.update();

      const parentLoc = sceneMode.parentId ? getLocById(locations, sceneMode.parentId) : null;
      setStatusHint({
        title: parentLoc
          ? `${parentLoc.icon} ${parentLoc.name} (Tầng ${parentLoc.layer + 1})`
          : '🌌 Tinh Đồ Thiên Hà Đế Quốc (Tầng 1)',
        desc: `Bản đồ 3D Địa hình · ${outerData.nodes.length} địa danh · Bấm địa danh để xem chi tiết hoặc bước vào Tầng 5.`,
      });

      if (labelLayer) {
        for (const node of outerData.nodes) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.style.position = 'absolute';
          btn.style.left = '0px';
          btn.style.top = '0px';
          btn.style.display = 'none';
          btn.style.pointerEvents = 'auto';
          btn.style.willChange = 'transform';
          btn.className =
            'items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold text-slate-100 bg-[#081022]/90 border border-slate-600/80 hover:border-cyan-400 shadow-lg cursor-pointer whitespace-nowrap transition-colors';
          btn.style.borderLeft = `3px solid ${node.factionColor}`;
          const countTag = node.characterCount > 0 ? ` · 👤${node.characterCount}` : '';
          btn.textContent = `${node.location.icon} ${getShortLocationName(node.location.name)}${countTag}`;
          const locId = node.location.id;
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            focusOuterLandmarkRef.current(locId);
          });
          btn.addEventListener('dblclick', (ev) => {
            ev.stopPropagation();
            if (node.childCount > 0) {
              handleNavigateOuterLayerRef.current(locId);
            } else {
              handleEnterLayer5Ref.current(locId);
            }
          });
          labelLayer.appendChild(btn);
          labelDomMapRef.current.set(locId, btn);
        }
      }
      return;
    }

    // === MODE B / C / D: REAL-SCALE CONCRETE PBR RIGS (LAYER 5 STREET | LAYER 5 ROOM | LAYER 6 VENUE) ===
    let rig: RealScaleSceneRig | null = null;
    let lightCfg = getThemeLightingConfig('imperial-metro', true);

    if (sceneMode.kind === 'layer5-street' && activeDistrict) {
      if (activeDistrict.family === 'transit') {
        rig = buildTransitDistrictExterior3D(
          activeDistrict.spec,
          detailCharTokens,
          maxAnisoRef.current,
          isSoftwareGlRef.current
        );
        lightCfg = getTransitDistrictLightingConfig(activeDistrict.spec.style, false);
        setStatusHint({
          title: `${activeDistrict.spec.style === 'aircraft-skyport' ? '🛸' : '🚄'} Tầng 5 · ${activeDistrict.spec.title} (${activeDistrict.spec.venues.length} phân khu)`,
          desc: activeDistrict.spec.subtitle,
        });
      } else if (activeDistrict.family === 'tech') {
        rig = buildTechDistrictExterior3D(
          activeDistrict.spec,
          detailCharTokens,
          maxAnisoRef.current,
          isSoftwareGlRef.current
        );
        lightCfg = getTechDistrictLightingConfig(activeDistrict.spec.style, false);
        setStatusHint({
          title: `🏙️ Tầng 5 · ${activeDistrict.spec.title} (${activeDistrict.spec.venues.length} tòa nhà)`,
          desc: `${activeDistrict.spec.subtitle}`,
        });
      } else {
        rig = buildFoodStreetExterior3D(
          activeDistrict.spec,
          detailCharTokens,
          maxAnisoRef.current,
          isSoftwareGlRef.current
        );
        lightCfg = getFoodStreetLightingConfig(
          activeDistrict.spec.style === 'undercity-neon-alley',
          false
        );
        setStatusHint({
          title: `🏮 Tầng 5 · ${activeDistrict.spec.title} (${activeDistrict.spec.venues.length} tòa nhà)`,
          desc: 'Khu phố ẩm thực mở rộng · Bấm bất kỳ tòa nhà nào để xem thực đơn, bấm đúp để bước vào Tầng 6 bên trong từng quán!',
        });
      }
    } else if (sceneMode.kind === 'layer6-venue' && activeDistrict && activeLayer6Venue) {
      if (activeDistrict.family === 'transit' && activeLayer6Venue.family === 'transit') {
        rig = buildTransitVenueInterior3D(
          activeDistrict.spec,
          activeLayer6Venue.venue,
          detailCharTokens,
          maxAnisoRef.current,
          isSoftwareGlRef.current
        );
        lightCfg = getTransitDistrictLightingConfig(activeDistrict.spec.style, true);
        setStatusHint({
          title: `🚪 Tầng 6 · ${activeLayer6Venue.venue.icon} ${activeLayer6Venue.venue.name}`,
          desc: 'Không gian 1:1m bên trong phân khu · Bấm điểm phát sáng để xem chi tiết hoặc bấm nhân vật để di chuyển.',
        });
      } else if (activeDistrict.family === 'tech' && activeLayer6Venue.family === 'tech') {
        rig = buildTechVenueInterior3D(
          activeDistrict.spec,
          activeLayer6Venue.venue,
          detailCharTokens,
          maxAnisoRef.current,
          isSoftwareGlRef.current
        );
        lightCfg = getTechDistrictLightingConfig(activeDistrict.spec.style, true);
        setStatusHint({
          title: `🚪 Tầng 6 · ${activeLayer6Venue.venue.icon} ${activeLayer6Venue.venue.name}`,
          desc: 'Không gian 1:1m bên trong tòa nhà · Bấm điểm phát sáng để xem chi tiết hoặc bấm nhân vật để di chuyển.',
        });
      } else if (activeDistrict.family === 'food' && activeLayer6Venue.family === 'food') {
        rig = buildFoodVenueInterior3D(
          activeDistrict.spec,
          activeLayer6Venue.venue,
          detailCharTokens,
          maxAnisoRef.current,
          isSoftwareGlRef.current
        );
        lightCfg = getFoodStreetLightingConfig(
          activeDistrict.spec.style === 'undercity-neon-alley',
          true
        );
        setStatusHint({
          title: `🚪 Tầng 6 · ${activeLayer6Venue.venue.icon} ${activeLayer6Venue.venue.name}`,
          desc: 'Không gian 1:1m bên trong quán · Bấm các điểm phát sáng để xem chi tiết hoặc bấm nhân vật để di chuyển.',
        });
      }
    } else if (sceneMode.kind === 'layer5-room' && layer5RoomSpec) {
      if (isGrandHospitalLocation(layer5RoomSpec.location)) {
        rig = buildGrandHospital3D(
          layer5RoomSpec,
          detailCharTokens,
          maxAnisoRef.current,
          isSoftwareGlRef.current
        );
        lightCfg = getGrandHospitalLightingConfig();
        setStatusHint({
          title: `🏥 ${layer5RoomSpec.location.name} (Đại Bản Đồ 84×68m · 14 Phòng Rõ Nét)`,
          desc: `Tầng 1: 6 phòng bệnh P.101–P.106, Trạm Y tá, 4 buồng Tinh thần Cấp S, Phòng mổ OR-01, Phân hóa 18+, Kho dược, Vườn trị liệu & Bãi đáp Medevac · Tầng 2: 2 Phòng VIP Hoàng gia – Gia tộc · Bấm sàn/phòng/T2 để đi dạo!`,
        });
      } else if (isGrandPenthouseLoftLocation(layer5RoomSpec.location)) {
        rig = buildGrandPenthouseLoft3D(
          layer5RoomSpec,
          detailCharTokens,
          maxAnisoRef.current,
          isSoftwareGlRef.current
        );
        lightCfg = getGrandApartmentLightingConfig('penthouse');
        setStatusHint({
          title: `🌇 Lớp 6 · ${layer5RoomSpec.location.name} (Map Rộng 52×44m · Không Có Tòa)`,
          desc: `Penthouse áp mái thông tầng nhìn trọn trời đêm Đế Đô · Phòng khách âm sàn, lò sưởi hologram, đảo bếp thực phẩm thật, bể ngâm chân trời & gác lửng Master – Thư phòng T2 · Bấm sàn/ban công/T2 để đi dạo!`,
        });
      } else if (isGrandApartmentAtriumLocation(layer5RoomSpec.location)) {
        rig = buildGrandApartmentAtrium3D(
          layer5RoomSpec,
          detailCharTokens,
          maxAnisoRef.current,
          isSoftwareGlRef.current
        );
        lightCfg = getGrandApartmentLightingConfig('atrium');
        setStatusHint({
          title: `🏬 Lớp 6 · ${layer5RoomSpec.location.name} (Map Rộng 58×48m · Không Có Tòa)`,
          desc: `Đại sảnh chung cư giếng trời 2 tầng mở · Hồ phản chiếu đêm, tiệm tiện lợi & mì nóng 24/7, tủ drone, cà phê cư dân & hành lang ban công căn hộ T2 · Bấm 6 điểm sáng hoặc bấm sàn T1/T2 để đi dạo!`,
        });
      } else if (isGrandIdolStageLocation(layer5RoomSpec.location)) {
        rig = buildGrandIdolStage3D(
          layer5RoomSpec,
          detailCharTokens,
          maxAnisoRef.current,
          isSoftwareGlRef.current
        );
        lightCfg = getGrandMediaIdolLightingConfig('idol');
        setStatusHint({
          title: `🎤 Lớp 6 · ${layer5RoomSpec.location.name} (Map Rộng 60×52m · Không Có Tòa)`,
          desc: `Đấu trường concert 360° mở hoàn toàn · Sân khấu chữ thập phát sáng, lăng kính Idol Ảo, vòng bảng Donate treo, biển lightstick & ban công VIP Tầng 2 · Bấm sàn/sân khấu/T2 để đi dạo!`,
        });
      } else if (isGrandBroadcastTowerLocation(layer5RoomSpec.location)) {
        rig = buildGrandBroadcastTower3D(
          layer5RoomSpec,
          detailCharTokens,
          maxAnisoRef.current,
          isSoftwareGlRef.current
        );
        lightCfg = getGrandMediaIdolLightingConfig('broadcast');
        setStatusHint({
          title: `📡 Lớp 6 · ${layer5RoomSpec.location.name} (Map Rộng 58×46m · Không Có Tòa)`,
          desc: `Đại sảnh phát sóng vòm kính mở · Bàn thời sự 360°, tường LED cong 28m, 4 cần cẩu camera tự hành, cầu đạo diễn Tầng 2 & lõi vệ tinh · Bấm 6 điểm sáng hoặc bấm sàn T1/T2 để di chuyển!`,
        });
      } else if (isGrandRelicMuseumLocation(layer5RoomSpec.location)) {
        rig = buildGrandRelicMuseum3D(
          layer5RoomSpec,
          detailCharTokens,
          maxAnisoRef.current,
          isSoftwareGlRef.current
        );
        lightCfg = getGrandCrystalArtsLightingConfig('museum');
        setStatusHint({
          title: `🏺 Lớp 6 · ${layer5RoomSpec.location.name} (Map Rộng 58×46m · Không Có Tòa)`,
          desc: `Đại sảnh mái vòm pha lê mở hoàn toàn · Tinh cầu Trái Đất cổ xoay, hóa thạch Cá Voi trên vòm, Khung Cơ Giáp Thế Hệ I & Lồng Laser Vương Miện · Bấm 6 điểm sáng hoặc bấm sàn để dạo quanh!`,
        });
      } else if (isGrandCrystalOperaLocation(layer5RoomSpec.location)) {
        rig = buildGrandCrystalOpera3D(
          layer5RoomSpec,
          detailCharTokens,
          maxAnisoRef.current,
          isSoftwareGlRef.current
        );
        lightCfg = getGrandCrystalArtsLightingConfig('opera');
        setStatusHint({
          title: `🎻 Lớp 6 · ${layer5RoomSpec.location.name} (Map Rộng 58×44m · Không Có Tòa)`,
          desc: `Đại thính phòng mái vòm pha lê mở · Sân khấu dàn nhạc 120 người, đèn chùm xoay, khán đài nhung đỏ & ban công lửng Lô Hoàng gia Tầng 2 · Bấm 6 điểm sáng hoặc bấm sàn T1/T2 để di chuyển!`,
        });
      } else if (isGrandBiosphereParkLocation(layer5RoomSpec.location)) {
        rig = buildGrandBiospherePark3D(
          layer5RoomSpec,
          detailCharTokens,
          maxAnisoRef.current,
          isSoftwareGlRef.current
        );
        lightCfg = getGrandBiosphereParkLightingConfig();
        setStatusHint({
          title: `🌳 Tầng 5 · ${layer5RoomSpec.location.name} (2 Tầng Vòng Cung · T2 Rỗng Giữa)`,
          desc: `Tầng 1: Hồ Ánh Sao & Đại Thụ Anh Đào · Tầng 2: Vườn Treo vòng cung rỗng giữa có cầu kính nhìn xuống · Bấm 7 điểm sáng hoặc bấm sàn T1/T2 để đi dạo!`,
        });
      } else if (isGrandMaglevStationLocation(layer5RoomSpec.location)) {
        rig = buildGrandMaglevStation3D(
          layer5RoomSpec,
          detailCharTokens,
          maxAnisoRef.current,
          isSoftwareGlRef.current
        );
        lightCfg = getTransitDistrictLightingConfig('maglev-station', false);
        setStatusHint({
          title: `🚄 Tầng 5 · ${layer5RoomSpec.location.name} (Nhà Ga Mở Tương Lai 1:1m)`,
          desc: `Không gian sân ga vòm kính mở rộng (không có tòa nhà bên trong) · Đường ray đôi & tàu đệm từ lướt êm · Bấm 6 điểm sáng hoặc bấm sàn để di chuyển.`,
        });
      } else if (isGrandSkybarLocation(layer5RoomSpec.location)) {
        rig = buildGrandSkybar3D(
          layer5RoomSpec,
          detailCharTokens,
          maxAnisoRef.current,
          isSoftwareGlRef.current
        );
        lightCfg = getGrandSkybarLightingConfig();
        setStatusHint({
          title: `🍸 Tầng 5 · ${layer5RoomSpec.location.name} (Khu Mở Mái Kính 1:1m)`,
          desc: `Sân thượng mái kính toàn cảnh (không chia tòa nhà) · ${detailCharTokens.length} nhân vật · Bấm các điểm sáng hoặc bấm sàn để di chuyển.`,
        });
      } else {
        rig = buildInteriorRoom3D(
          layer5RoomSpec,
          detailCharTokens,
          maxAnisoRef.current,
          isSoftwareGlRef.current
        );
        lightCfg = getThemeLightingConfig(rig.sceneTheme, true);
        setStatusHint({
          title: `🚪 Tầng 5 · ${layer5RoomSpec.location.icon} ${layer5RoomSpec.location.name} (${INTERIOR_ARCHETYPE_LABELS[layer5RoomSpec.archetype]})`,
          desc: `Không gian cụ thể 1:1m · ${detailCharTokens.length} nhân vật tại phòng · Bấm nhân vật rồi bấm sàn để di chuyển.`,
        });
      }
    }

    if (!rig) return;

    scene.add(rig.root);
    detailRigRef.current = rig;

    scene.background = new THREE.Color(lightCfg.bgHex);
    scene.fog = new THREE.FogExp2(lightCfg.fogHex, lightCfg.fogDensity);
    scene.environmentIntensity = lightCfg.envIntensity;

    hemiLight.color.set(lightCfg.hemiSky);
    hemiLight.groundColor.set(lightCfg.hemiGround);
    hemiLight.intensity = lightCfg.hemiIntensity;

    keyLight.color.set(lightCfg.sunColor);
    keyLight.intensity = lightCfg.sunIntensity;
    keyLight.position.set(lightCfg.sunPos[0], lightCfg.sunPos[1], lightCfg.sunPos[2]);
    if (keyLight.castShadow) {
      const isGrandHospital =
        sceneMode.kind === 'layer5-room' &&
        layer5RoomSpec &&
        isGrandHospitalLocation(layer5RoomSpec.location);
      const isGrandLargeDome =
        sceneMode.kind === 'layer5-room' &&
        layer5RoomSpec &&
        (isGrandMaglevStationLocation(layer5RoomSpec.location) ||
          isGrandBiosphereParkLocation(layer5RoomSpec.location) ||
          isGrandCrystalArtsLocation(layer5RoomSpec.location) ||
          isGrandMediaIdolLocation(layer5RoomSpec.location) ||
          isGrandApartmentLocation(layer5RoomSpec.location));
      const isGrandOpenRoom =
        sceneMode.kind === 'layer5-room' &&
        layer5RoomSpec &&
        isGrandSkybarLocation(layer5RoomSpec.location);
      const isWideTransit =
        (sceneMode.kind === 'layer5-street' && activeDistrict?.family === 'transit') ||
        isGrandLargeDome;
      const bound = isGrandHospital
        ? 52
        : isWideTransit
          ? 42
          : sceneMode.kind === 'layer5-street'
            ? 29
            : isGrandOpenRoom
              ? 20
              : 13;
      keyLight.shadow.camera.left = -bound;
      keyLight.shadow.camera.right = bound;
      keyLight.shadow.camera.top = bound;
      keyLight.shadow.camera.bottom = -bound;
      keyLight.shadow.camera.far = isGrandHospital
        ? 145
        : isWideTransit
          ? 120
          : sceneMode.kind === 'layer5-street'
            ? 95
            : isGrandOpenRoom
              ? 76
              : 58;
      keyLight.shadow.camera.updateProjectionMatrix();
    }

    // Cool opposing 3-point rim light carves crisp metallic & roof highlights!
    const isCyberMode =
      rig.sceneTheme === 'cyber-undercity' ||
      (activeDistrict?.family === 'food' && activeDistrict.spec.style === 'undercity-neon-alley') ||
      (activeDistrict?.family === 'tech' && activeDistrict.spec.style === 'black-market-tech-alley');
    rimLight.color.set(isCyberMode ? '#c084fc' : '#93c5fd');
    rimLight.intensity = sceneMode.kind === 'layer5-street' ? 0.62 : 0.52;
    rimLight.position.set(-lightCfg.sunPos[0] * 0.85, lightCfg.sunPos[1] * 0.6, -lightCfg.sunPos[2] * 0.85);
    rimLight.visible = true;

    baseBloomStrengthRef.current = lightCfg.bloomStrength;
    if (bloomPass) {
      const mult = bloomLevelRef.current === 'off' ? 0 : bloomLevelRef.current === 'subtle' ? 0.65 : 1.0;
      bloomPass.strength = lightCfg.bloomStrength * mult;
      bloomPass.threshold = lightCfg.bloomThreshold;
      bloomPass.radius = 0.22;
    }

    controls.minDistance = rig.minDistance;
    controls.maxDistance = rig.maxDistance;
    camera.position.set(rig.defaultCamPos[0], rig.defaultCamPos[1], rig.defaultCamPos[2]);
    controls.target.set(rig.defaultCamTarget[0], rig.defaultCamTarget[1], rig.defaultCamTarget[2]);
    camTransitionRef.current = false;
    controls.update();

    if (labelLayer) {
      for (const anchor of rig.projectedAnchors) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.style.position = 'absolute';
        btn.style.left = '0px';
        btn.style.top = '0px';
        btn.style.display = 'none';
        btn.style.pointerEvents = 'auto';
        btn.style.willChange = 'transform';

        if (anchor.kind === 'building' && anchor.buildingId && activeDistrict && sceneMode.kind === 'layer5-street') {
          const venue =
            activeDistrict.family === 'transit'
              ? getTransitVenueById(activeDistrict.spec, anchor.buildingId)
              : activeDistrict.family === 'tech'
                ? getTechVenueById(activeDistrict.spec, anchor.buildingId)
                : getFoodVenueById(activeDistrict.spec, anchor.buildingId);
          if (!venue) continue;
          btn.className =
            'items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold text-slate-50 bg-[#090f1f]/92 border border-slate-600/80 hover:border-amber-400 shadow-lg cursor-pointer whitespace-nowrap transition-colors';
          btn.style.borderLeft = `3px solid ${venue.accent}`;
          btn.textContent = `${venue.icon} ${venue.shortName}`;
          const vid = venue.id;
          const locId = sceneMode.locationId;
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            focusStreetVenueRef.current(vid);
          });
          btn.addEventListener('dblclick', (ev) => {
            ev.stopPropagation();
            handleEnterLayer6VenueRef.current(locId, vid);
          });
        } else if (anchor.kind === 'hotspot' && anchor.hotspot) {
          const hs = anchor.hotspot;
          btn.className =
            'items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold text-slate-100 bg-[#070f20]/92 border hover:brightness-125 shadow cursor-pointer whitespace-nowrap';
          btn.style.borderColor = hs.color;
          btn.textContent = hs.shortLabel;
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            focusHotspotRef.current(hs);
          });
        } else if (anchor.kind === 'character' && anchor.characterId) {
          const cRig = rig.characterRigs.find((c) => c.characterId === anchor.characterId);
          if (!cRig) continue;
          btn.className =
            'items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold text-slate-50 bg-[#070d1b]/94 border shadow cursor-pointer whitespace-nowrap';
          btn.style.borderColor = cRig.color;
          btn.textContent = `${cRig.token.character.name.split(' ').slice(-1)[0]} · ${cRig.token.heightM.toFixed(2)}m`;
          const cid = cRig.characterId;
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            selectCharacterTokenRef.current(cid);
          });
        } else {
          continue;
        }

        labelLayer.appendChild(btn);
        labelDomMapRef.current.set(anchor.id, btn);
      }
    }
  }, [sceneMode, outerData, layer5RoomSpec, activeDistrict, activeLayer6Venue, detailCharTokens, locations]);

  return (
    <main
      ref={containerRef}
      aria-label="Bản đồ 3D Đế Tinh Quang Não"
      className="relative flex-1 min-h-0 w-full overflow-hidden bg-[#060a14] select-none"
    >
      {/* Isolated WebGL Canvas Mount */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Imperative 3D Projected Labels Overlay */}
      <div
        ref={labelLayerRef}
        className="absolute inset-0 overflow-hidden pointer-events-none z-10"
      />

      {/* Smooth Scene Transition Curtain */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 bg-[#03060f] pointer-events-none z-40 transition-opacity duration-200 ${
          fadeVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* WebGL Error Fallback */}
      {webglError && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#060a14]/95 p-6">
          <div className="max-w-md rounded-xl border border-rose-500/40 bg-[#0e1528] p-5 text-center space-y-2">
            <h2 className="text-sm font-bold text-rose-300">Không thể khởi chạy Engine 3D</h2>
            <p className="text-xs text-slate-300 leading-relaxed">{webglError}</p>
          </div>
        </div>
      )}

      {/* Top Navigation & 6-Layer Breadcrumb HUD (Solid/Semi-opaque — NO backdrop-blur) */}
      <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center flex-wrap gap-1.5 pointer-events-auto max-w-full">
          {sceneMode.kind === 'layer6-venue' ? (
            <button
              type="button"
              onClick={handleExitUp}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 shadow-lg cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>
                Ra lại{' '}
                {activeDistrict?.family === 'transit' || activeDistrict?.family === 'tech'
                  ? activeDistrict.spec.districtNoun
                  : 'Phố Ẩm Thực'}{' '}
                (Tầng 5)
              </span>
            </button>
          ) : sceneMode.kind === 'layer5-street' || sceneMode.kind === 'layer5-room' ? (
            <>
              <button
                type="button"
                onClick={handleExitUp}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 shadow-lg cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Ra ngoài Bản đồ 3D</span>
              </button>
              {sceneMode.kind === 'layer5-street' &&
                activeDistrict?.family === 'transit' &&
                activeDistrict.spec.siblingLocationId &&
                activeDistrict.spec.siblingLabel &&
                getLocById(locations, activeDistrict.spec.siblingLocationId) && (
                  <button
                    type="button"
                    onClick={() => handleEnterLayer5(activeDistrict.spec.siblingLocationId!)}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 shadow-lg cursor-pointer transition-colors"
                  >
                    <span>{activeDistrict.spec.siblingLabel}</span>
                  </button>
                )}
              {sceneMode.kind === 'layer5-room' &&
                layer5RoomSpec &&
                isGrandMaglevStationLocation(layer5RoomSpec.location) &&
                getLocById(locations, 'bai-dap-phi-hanh-khi') && (
                  <button
                    type="button"
                    onClick={() => handleEnterLayer5('bai-dap-phi-hanh-khi')}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 shadow-lg cursor-pointer transition-colors"
                  >
                    <span>🛸 Sang Bãi Đáp Phi Hành Khí (T5)</span>
                  </button>
                )}
              {sceneMode.kind === 'layer5-room' &&
                layer5RoomSpec &&
                isGrandCrystalOperaLocation(layer5RoomSpec.location) &&
                getLocById(locations, 'bao-tang-di-vat-co') && (
                  <button
                    type="button"
                    onClick={() => handleEnterLayer5('bao-tang-di-vat-co')}
                    className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 shadow-lg cursor-pointer transition-colors"
                  >
                    <span>🏺 Sang Bảo Tàng Di Vật Cổ (Lớp 6)</span>
                  </button>
                )}
              {sceneMode.kind === 'layer5-room' &&
                layer5RoomSpec &&
                isGrandRelicMuseumLocation(layer5RoomSpec.location) &&
                getLocById(locations, 'thinh-phong-nha-hat-pha-le') && (
                  <button
                    type="button"
                    onClick={() => handleEnterLayer5('thinh-phong-nha-hat-pha-le')}
                    className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 shadow-lg cursor-pointer transition-colors"
                  >
                    <span>🎻 Sang Nhà Hát Pha Lê (Lớp 6)</span>
                  </button>
                )}
              {sceneMode.kind === 'layer5-room' &&
                layer5RoomSpec &&
                isGrandBroadcastTowerLocation(layer5RoomSpec.location) &&
                getLocById(locations, 'san-khau-idol-360') && (
                  <button
                    type="button"
                    onClick={() => handleEnterLayer5('san-khau-idol-360')}
                    className="px-3 py-1.5 rounded-lg bg-pink-500 hover:bg-pink-400 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-lg cursor-pointer transition-colors"
                  >
                    <span>🎤 Sang Sân Khấu Idol 360° (Lớp 6)</span>
                  </button>
                )}
              {sceneMode.kind === 'layer5-room' &&
                layer5RoomSpec &&
                isGrandIdolStageLocation(layer5RoomSpec.location) &&
                getLocById(locations, 'trung-tam-truyen-thong-quang-nao') && (
                  <button
                    type="button"
                    onClick={() => handleEnterLayer5('trung-tam-truyen-thong-quang-nao')}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 shadow-lg cursor-pointer transition-colors"
                  >
                    <span>📡 Sang Tháp Truyền Thông (Lớp 6)</span>
                  </button>
                )}
              {sceneMode.kind === 'layer5-room' &&
                layer5RoomSpec &&
                isGrandApartmentAtriumLocation(layer5RoomSpec.location) &&
                getLocById(locations, 'can-ho-ap-mai-penthouse') && (
                  <button
                    type="button"
                    onClick={() => handleEnterLayer5('can-ho-ap-mai-penthouse')}
                    className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 shadow-lg cursor-pointer transition-colors"
                  >
                    <span>🌇 Sang Căn Hộ Áp Mái Penthouse (Lớp 6)</span>
                  </button>
                )}
              {sceneMode.kind === 'layer5-room' &&
                layer5RoomSpec &&
                isGrandPenthouseLoftLocation(layer5RoomSpec.location) &&
                getLocById(locations, 'sanh-chung-cu-tien-loi') && (
                  <button
                    type="button"
                    onClick={() => handleEnterLayer5('sanh-chung-cu-tien-loi')}
                    className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 shadow-lg cursor-pointer transition-colors"
                  >
                    <span>🏬 Sang Đại Sảnh Chung Cư 24/7 (Lớp 6)</span>
                  </button>
                )}
            </>
          ) : sceneMode.parentId !== null ? (
            <button
              type="button"
              onClick={handleExitUp}
              className="px-2.5 py-1.5 rounded-lg bg-[#0b1326]/95 hover:bg-[#13203d] border border-slate-700 text-slate-100 text-xs font-semibold inline-flex items-center gap-1 shadow cursor-pointer transition-colors"
            >
              <ArrowUp className="w-3.5 h-3.5 text-cyan-400" />
              <span>Lên tầng</span>
            </button>
          ) : null}

          <nav
            aria-label="Đường dẫn tầng bản đồ 3D"
            className="flex items-center flex-wrap gap-1 px-2.5 py-1.5 rounded-lg bg-[#091020]/94 border border-slate-700/80 text-[11px] text-slate-300 shadow-lg"
          >
            <button
              type="button"
              onClick={() => handleNavigateOuterLayer(null)}
              className={`hover:text-cyan-300 transition-colors cursor-pointer ${
                sceneMode.kind === 'outer' && sceneMode.parentId === null
                  ? 'text-cyan-300 font-bold'
                  : 'text-slate-400'
              }`}
            >
              Thiên hà (T1)
            </button>
            {breadcrumbChain.map((node, idx) => {
              const isLast = idx === breadcrumbChain.length - 1;
              const hasChildren = locations.some((l) => l.parentId === node.id);
              return (
                <React.Fragment key={node.id}>
                  <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />
                  <button
                    type="button"
                    onClick={() => {
                      if (hasChildren) {
                        handleNavigateOuterLayer(node.id);
                      } else {
                        handleEnterLayer5(node.id);
                      }
                    }}
                    className={`truncate max-w-[130px] sm:max-w-[190px] transition-colors cursor-pointer ${
                      isLast && sceneMode.kind === 'outer'
                        ? 'text-cyan-300 font-bold'
                        : 'text-slate-300 hover:text-cyan-300'
                    }`}
                  >
                    {node.icon} {getShortLocationName(node.name)}
                  </button>
                </React.Fragment>
              );
            })}
            {sceneMode.kind === 'layer5-room' && (
              <>
                <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />
                <span className="text-amber-300 font-bold">
                  {layer5RoomSpec && isGrandHospitalLocation(layer5RoomSpec.location)
                    ? 'Đại Bản Đồ 1:1m · 84×68m (14 Phòng)'
                    : layer5RoomSpec &&
                        (isGrandCrystalArtsLocation(layer5RoomSpec.location) ||
                          isGrandMediaIdolLocation(layer5RoomSpec.location) ||
                          isGrandApartmentLocation(layer5RoomSpec.location))
                      ? 'Lớp 6 · Map Rộng (Không Tòa)'
                      : 'Tầng 5 · Cụ thể (1:1m)'}
                </span>
              </>
            )}
            {(sceneMode.kind === 'layer5-street' || sceneMode.kind === 'layer6-venue') && activeDistrict && (
              <>
                <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />
                <button
                  type="button"
                  onClick={() => {
                    if (sceneMode.kind === 'layer6-venue') {
                      transitionToMode({ kind: 'layer5-street', locationId: sceneMode.locationId }, true);
                    }
                  }}
                  className={`transition-colors cursor-pointer ${
                    sceneMode.kind === 'layer5-street'
                      ? 'text-amber-300 font-bold'
                      : 'text-slate-300 hover:text-amber-300'
                  }`}
                >
                  Tầng 5 ·{' '}
                  {activeDistrict.family === 'transit' || activeDistrict.family === 'tech'
                    ? activeDistrict.spec.districtNoun
                    : 'Khu Phố'}{' '}
                  ({activeDistrict.spec.venues.length}{' '}
                  {activeDistrict.family === 'transit' ? 'khu' : 'tòa'})
                </button>
              </>
            )}
            {sceneMode.kind === 'layer6-venue' && activeLayer6Venue && (
              <>
                <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />
                <span className="text-emerald-300 font-bold truncate max-w-[170px]">
                  Tầng 6 · {activeLayer6Venue.venue.icon} {activeLayer6Venue.venue.shortName}
                </span>
              </>
            )}
          </nav>
        </div>

        {/* Top-Right Context Readout */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#091020]/94 border border-slate-700/80 text-[11px] pointer-events-auto shadow-lg">
          {sceneMode.kind === 'layer6-venue' && activeLayer6Venue ? (
            <>
              <span className="font-mono text-emerald-300 font-bold">
                Tầng 6 · Nội thất{' '}
                {activeLayer6Venue.family === 'transit'
                  ? 'Phân khu'
                  : activeLayer6Venue.family === 'tech'
                    ? 'Tòa nhà'
                    : 'Quán'}{' '}
                1:1m
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-200">
                {activeLayer6Venue.family === 'transit'
                  ? TRANSIT_VENUE_ARCHETYPE_LABELS[activeLayer6Venue.venue.archetype]
                  : activeLayer6Venue.family === 'tech'
                    ? TECH_VENUE_ARCHETYPE_LABELS[activeLayer6Venue.venue.archetype]
                    : FOOD_VENUE_ARCHETYPE_LABELS[activeLayer6Venue.venue.archetype]}
              </span>
            </>
          ) : sceneMode.kind === 'layer5-street' && activeDistrict ? (
            <>
              <span className="font-mono text-amber-300 font-bold">
                Tầng 5 ·{' '}
                {activeDistrict.family === 'transit' || activeDistrict.family === 'tech'
                  ? activeDistrict.spec.districtNoun
                  : 'Phố Ẩm Thực 3D'}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-200">
                {activeDistrict.spec.venues.length}{' '}
                {activeDistrict.family === 'transit' ? 'phân khu bấm vào được' : 'tòa nhà bấm vào được'}
              </span>
            </>
          ) : sceneMode.kind === 'layer5-room' && layer5RoomSpec ? (
            <>
              <span className="font-mono text-amber-300 font-bold">
                {isGrandHospitalLocation(layer5RoomSpec.location)
                  ? 'Đại Bản Đồ · 84×68m'
                  : isGrandCrystalArtsLocation(layer5RoomSpec.location) ||
                      isGrandMediaIdolLocation(layer5RoomSpec.location) ||
                      isGrandApartmentLocation(layer5RoomSpec.location)
                    ? 'Lớp 6 · Map Rộng 1:1m'
                    : 'Tầng 5 · 1:1m'}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-200">
                {isGrandHospitalLocation(layer5RoomSpec.location)
                  ? 'Đại Bệnh Viện Sinh Học & Trị Liệu Tinh Thần (14 Phòng Rõ Nét · 2 Tầng)'
                  : isGrandPenthouseLoftLocation(layer5RoomSpec.location)
                  ? 'Căn Hộ Áp Mái Penthouse & Loft (Không Gian Mở Không Tòa)'
                  : isGrandApartmentAtriumLocation(layer5RoomSpec.location)
                    ? 'Đại Sảnh Chung Cư & Phố Tiện Lợi 24/7 (Map Mở Không Tòa)'
                    : isGrandIdolStageLocation(layer5RoomSpec.location)
                      ? 'Đấu Trường Sân Khấu Idol 360° (Map Mở Không Tòa)'
                      : isGrandBroadcastTowerLocation(layer5RoomSpec.location)
                        ? 'Tháp Truyền Thông Đế Đô (Đại Sảnh Mở Không Tòa)'
                        : isGrandRelicMuseumLocation(layer5RoomSpec.location)
                          ? 'Bảo Tàng Di Vật Cổ (Đại Sảnh Mở Không Tòa)'
                          : isGrandCrystalOperaLocation(layer5RoomSpec.location)
                            ? 'Nhà Hát Pha Lê Đế Đô (Đại Thính Phòng Mở Không Tòa)'
                            : isGrandBiosphereParkLocation(layer5RoomSpec.location)
                              ? 'Vườn Treo & Mái Vòm Sinh Quyển (2 Tầng Vòng Cung)'
                              : isGrandMaglevStationLocation(layer5RoomSpec.location)
                                ? 'Ga Tàu Điện Đệm Từ (Sân Ga Mở)'
                                : isGrandSkybarLocation(layer5RoomSpec.location)
                                  ? 'Skybar Mái Kính Toàn Cảnh'
                                  : INTERIOR_ARCHETYPE_LABELS[layer5RoomSpec.archetype]}
              </span>
            </>
          ) : (
            <>
              <span className="font-mono text-cyan-300 font-semibold">Bản đồ 3D Địa hình</span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-300">
                {outerData ? BIOME_LABELS[outerData.biome] || outerData.biome : 'Tinh Hệ'}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Active Characters Quick Strip (Layer 5 Street / Layer 5 Room / Layer 6 Venue) */}
      {sceneMode.kind !== 'outer' && detailCharTokens.length > 0 && (
        <div className="absolute top-14 left-3 z-20 flex items-center flex-wrap gap-1.5 max-w-[calc(100%-24px)] sm:max-w-xl pointer-events-auto">
          {detailCharTokens.map((tok) => {
            const isSel = selectedCharId === tok.character.id;
            return (
              <div
                key={tok.character.id}
                className={`inline-flex items-center rounded-md border text-[11px] transition-colors shadow ${
                  isSel
                    ? 'bg-cyan-950/95 border-cyan-400 text-cyan-100'
                    : 'bg-[#091020]/92 border-slate-700/80 text-slate-200 hover:border-slate-500'
                }`}
              >
                <button
                  type="button"
                  onClick={() => selectCharacterToken(tok.character.id)}
                  className="inline-flex items-center gap-1.5 px-2 py-1 cursor-pointer"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: tok.color }}
                  />
                  <span className="font-semibold">{tok.character.name}</span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {tok.heightM.toFixed(2)}m
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenDossier(tok.character.id)}
                  title={`Xem hồ sơ ${tok.character.name}`}
                  aria-label={`Xem hồ sơ ${tok.character.name}`}
                  className="px-1.5 py-1 border-l border-slate-700/80 text-slate-400 hover:text-cyan-300 cursor-pointer"
                >
                  <FileText className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* INSPECTOR A: Outer Map Landmark Card (Layers 1–4) */}
      {sceneMode.kind === 'outer' && selectedOuterNode && (() => {
        const loc = selectedOuterNode.location;
        const fac = getFactionById(factions, loc.factionId);
        const danger = getDangerMeta(loc.danger);
        const isFoodStreet = isFoodStreetLocation(loc);
        const isTechDistrict = isTechDistrictLocation(loc);
        const isTransitDistrict = isTransitDistrictLocation(loc);
        const districtPreviewCount = isTransitDistrict
          ? getTransitDistrictSpec(loc).venues.length
          : isTechDistrict
            ? getTechDistrictSpec(loc).venues.length
            : isFoodStreet
              ? getFoodStreetSpec(loc).venues.length
              : 0;
        const districtPreviewNoun = isTransitDistrict
          ? getTransitDistrictSpec(loc).districtNoun
          : isTechDistrict
            ? getTechDistrictSpec(loc).districtNoun
            : 'Phố Ẩm Thực';
        const archetypeLabel = INTERIOR_ARCHETYPE_LABELS[resolveInteriorArchetype(loc)];

        return (
          <aside
            aria-label={`Chi tiết ${loc.name}`}
            className="absolute right-3 bottom-16 sm:bottom-20 z-30 w-[calc(100%-24px)] sm:w-[360px] max-h-[62vh] flex flex-col rounded-xl bg-[#091020]/96 border border-slate-700/90 shadow-2xl overflow-hidden"
          >
            <div
              className="px-4 py-3 border-b border-slate-800 flex items-start justify-between gap-2 bg-[#0d162c]"
              style={{ borderTop: `3px solid ${fac.color}` }}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-cyan-300">
                  <span>Tầng {loc.layer}</span>
                  <span className="text-slate-600">·</span>
                  <span className="truncate">{loc.zoneLabel || 'Địa danh 3D'}</span>
                </div>
                <h2 className="text-sm font-bold text-slate-50 mt-0.5 truncate">
                  {loc.icon} {loc.name}
                </h2>
                <div className="flex items-center flex-wrap gap-2 mt-1 text-[11px]">
                  <span className="font-medium" style={{ color: fac.color }}>
                    {fac.icon} {fac.name}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className={`font-semibold ${danger.textClass}`}>
                    {danger.symbol} {danger.label}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLocId(null)}
                aria-label="Đóng bảng thông tin"
                className="p-1 rounded border border-slate-700 text-slate-400 hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {districtPreviewCount > 0 ? (
                <div className="rounded-lg bg-amber-500/10 border border-amber-500/40 px-2.5 py-2 space-y-1 text-[11px]">
                  <div className="font-semibold text-amber-300 flex items-center gap-1.5">
                    <Store className="w-3.5 h-3.5" />
                    <span>Khu Phố Mở Rộng 2 Lớp (Tầng 5 → Tầng 6)</span>
                  </div>
                  <div className="text-slate-300">
                    Gồm <strong className="text-amber-200">{districtPreviewCount} {isTransitDistrict ? 'phân khu chức năng' : isTechDistrict ? 'tòa nhà chuyên biệt' : 'tòa nhà ẩm thực'}</strong> đa dạng kiến trúc; bấm vào từng khu để bước vào nội thất Tầng 6 (1:1m).
                  </div>
                </div>
              ) : (
                <div className="rounded-lg bg-[#0d162b] border border-slate-800 px-2.5 py-2 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">
                    {isGrandCrystalArtsLocation(loc) ||
                    isGrandMediaIdolLocation(loc) ||
                    isGrandApartmentLocation(loc)
                      ? 'Không gian Lớp 6 (1:1m)'
                      : 'Không gian Tầng 5 (1:1m)'}
                  </span>
                  <span className="text-amber-300 font-semibold truncate ml-2">
                    {isGrandHospitalLocation(loc)
                      ? 'Đại Bệnh Viện 84×68m (14 Phòng · 2 Tầng)'
                      : isGrandPenthouseLoftLocation(loc)
                      ? 'Penthouse Áp Mái (Map Rộng · Không Tòa)'
                      : isGrandApartmentAtriumLocation(loc)
                        ? 'Đại Sảnh Chung Cư 24/7 (Map Rộng · Không Tòa)'
                        : isGrandIdolStageLocation(loc)
                          ? 'Sân Khấu Idol 360° (Map Rộng · Không Tòa)'
                          : isGrandBroadcastTowerLocation(loc)
                            ? 'Tháp Truyền Thông (Map Rộng · Không Tòa)'
                            : isGrandRelicMuseumLocation(loc)
                              ? 'Bảo Tàng Di Vật Cổ (Map Rộng · Không Tòa)'
                              : isGrandCrystalOperaLocation(loc)
                                ? 'Nhà Hát Pha Lê (Map Rộng · Không Tòa)'
                                : isGrandBiosphereParkLocation(loc)
                                  ? 'Vườn Treo 2 Tầng Vòng Cung (T2 Rỗng Giữa)'
                                  : isGrandMaglevStationLocation(loc)
                                    ? 'Ga Tàu Điện Đệm Từ Mở (Không có tòa nhà)'
                                    : isGrandSkybarLocation(loc)
                                      ? 'Skybar Mái Kính Toàn Cảnh'
                                      : archetypeLabel}
                  </span>
                </div>
              )}

              <p className="text-xs text-slate-300 leading-relaxed">
                {loc.desc || 'Chưa có dữ liệu mô tả cho khu vực này.'}
              </p>

              <div className="pt-2 border-t border-slate-800/80">
                <div className="text-[11px] font-semibold text-cyan-300 mb-1.5 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  <span>Nhân vật tại khu vực ({selectedOuterChars.length})</span>
                </div>
                {selectedOuterChars.length === 0 ? (
                  <p className="text-[11px] text-slate-500">
                    Hiện chưa có nhân vật nào đóng tại địa điểm này.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {selectedOuterChars.map((ch) => {
                      const caste = getVisibleCaste(ch, gmMode);
                      const cFac = getFactionById(factions, ch.factionId);
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => onOpenDossier(ch.id)}
                          className="w-full flex items-center gap-2 p-1.5 rounded-lg bg-[#0e182e] border border-slate-800 hover:border-cyan-500/60 text-left cursor-pointer transition-colors"
                        >
                          <AvatarBadge character={ch} gmMode={gmMode} size="sm" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-slate-100 truncate">
                              {ch.name}{' '}
                              <span className={`text-[10px] font-medium ${getCasteTextClass(caste)}`}>
                                {caste}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {cFac.icon} {ch.rank || cFac.name}
                            </div>
                          </div>
                          <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="p-3 border-t border-slate-800 bg-[#0b1325] space-y-2">
              {selectedOuterNode.childCount > 0 ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleNavigateOuterLayer(loc.id)}
                    className="w-full py-2 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Layers className="w-4 h-4" />
                    <span>
                      Đi sâu vào Bản đồ 3D Tầng {loc.layer + 1} ({selectedOuterNode.childCount} khu vực)
                    </span>
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleEnterLayer5(loc.id)}
                      className="flex-1 py-1.5 px-2.5 rounded-lg border border-amber-500/60 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                    >
                      <DoorOpen className="w-3.5 h-3.5" />
                      <span>Vào Tầng 5 Cụ thể (1:1m)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onJumpToLocation(loc.id)}
                      className="py-1.5 px-2.5 rounded-lg border border-slate-700 bg-[#101a30] hover:border-cyan-400 text-slate-200 text-xs inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MapIcon className="w-3.5 h-3.5" />
                      <span>2D</span>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleEnterLayer5(loc.id)}
                    className="w-full py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <DoorOpen className="w-4 h-4" />
                    <span>
                      {districtPreviewCount > 0
                        ? `${loc.icon} Bước vào Tầng 5 · ${districtPreviewNoun} (${districtPreviewCount} tòa nhà)`
                        : '🚪 Bước vào Tầng 5 · Không gian Cụ thể (1:1m)'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToLocation(loc.id)}
                    className="w-full py-1.5 px-2.5 rounded-lg border border-slate-700 bg-[#101a30] hover:border-cyan-400 text-slate-200 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <MapIcon className="w-3.5 h-3.5" />
                    <span>Mở Bản đồ 2D</span>
                  </button>
                </>
              )}
            </div>
          </aside>
        );
      })()}

      {/* INSPECTOR B: Layer 5 Multi-Building District Venue Card (Click any of the 6-8 buildings -> Enter Layer 6!) */}
      {sceneMode.kind === 'layer5-street' && selectedStreetVenue && (() => {
        const venue = selectedStreetVenue.venue;
        const isTechOrTransit =
          selectedStreetVenue.family === 'tech' || selectedStreetVenue.family === 'transit';
        const isTransit = selectedStreetVenue.family === 'transit';
        const highlightsHeading =
          selectedStreetVenue.family === 'tech' || selectedStreetVenue.family === 'transit'
            ? selectedStreetVenue.venue.highlightsTitle
            : 'Thực đơn Đặc sản Nổi bật';

        return (
          <aside
            aria-label={`Chi tiết ${venue.name}`}
            className="absolute right-3 bottom-16 sm:bottom-20 z-30 w-[calc(100%-24px)] sm:w-[370px] max-h-[66vh] flex flex-col rounded-xl bg-[#091020]/96 border border-slate-700/90 shadow-2xl overflow-hidden"
          >
            <div
              className="px-4 py-3 border-b border-slate-800 flex items-start justify-between gap-2 bg-[#0d162c]"
              style={{ borderTop: `3px solid ${venue.accent}` }}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-amber-300">
                  <span>{isTransit ? 'Phân khu Tầng 5' : 'Tòa nhà Tầng 5'}</span>
                  <span className="text-slate-600">·</span>
                  <span className="truncate">{venue.categoryLabel}</span>
                </div>
                <h2 className="text-sm font-bold text-slate-50 mt-0.5 truncate">
                  {venue.icon} {venue.name}
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5 truncate">{venue.tagline}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedVenueId(null)}
                aria-label="Đóng bảng thông tin tòa nhà"
                className="p-1 rounded border border-slate-700 text-slate-400 hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {/* Hours & Price Grid */}
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg bg-[#0d162b] border border-slate-800 p-2">
                  <div className="text-[10px] text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-cyan-400" />
                    <span>{isTransit ? 'Giờ hoạt động' : 'Giờ mở cửa'}</span>
                  </div>
                  <div className="font-mono text-slate-100 font-semibold mt-0.5">
                    {venue.openHours}
                  </div>
                </div>
                <div className="rounded-lg bg-[#0d162b] border border-slate-800 p-2">
                  <div className="text-[10px] text-slate-400">
                    {isTransit ? 'Quyền truy cập / Cước' : 'Mức giá tham khảo'}
                  </div>
                  <div className="text-amber-300 font-semibold mt-0.5 truncate">
                    {venue.priceTier}
                  </div>
                </div>
              </div>

              {/* Venue Description */}
              <p className="text-xs text-slate-300 leading-relaxed">{venue.desc}</p>

              {/* Featured Menu / Equipment / Services Highlights */}
              <div className="pt-2 border-t border-slate-800/80">
                <div className="text-[11px] font-semibold text-amber-300 mb-1.5 flex items-center gap-1.5">
                  {isTechOrTransit ? <Sparkles className="w-3.5 h-3.5" /> : <Utensils className="w-3.5 h-3.5" />}
                  <span>{highlightsHeading}</span>
                </div>
                <ul className="space-y-1 text-xs text-slate-200">
                  {venue.menuHighlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 rounded-md bg-[#0e172c] border border-slate-800/80 px-2.5 py-1.5"
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                        style={{ backgroundColor: venue.accent }}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="p-3 border-t border-slate-800 bg-[#0b1325]">
              <button
                type="button"
                onClick={() => handleEnterLayer6Venue(sceneMode.locationId, venue.id)}
                className="w-full py-2.5 px-3 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-lg"
              >
                <DoorOpen className="w-4 h-4" />
                <span>
                  🚪 Bước vào Tầng 6 · Bên trong {isTransit ? 'Phân khu' : isTechOrTransit ? 'Tòa nhà' : 'Quán'} (1:1m)
                </span>
              </button>
            </div>
          </aside>
        );
      })()}

      {/* INSPECTOR C: Interior Hotspot Card (Layer 5 Room or Layer 6 Venue) */}
      {(sceneMode.kind === 'layer5-room' || sceneMode.kind === 'layer6-venue') && selectedHotspot && (
        <aside
          aria-label={selectedHotspot.title}
          className="absolute right-3 bottom-16 sm:bottom-20 z-30 w-[calc(100%-24px)] sm:w-[320px] rounded-xl bg-[#091020]/96 border border-slate-700/90 shadow-2xl overflow-hidden"
          style={{ borderTop: `3px solid ${selectedHotspot.color}` }}
        >
          <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-[#0d162c]">
            <h3 className="text-xs font-bold text-slate-100 truncate">{selectedHotspot.title}</h3>
            <button
              type="button"
              onClick={() => setSelectedHotspot(null)}
              aria-label="Đóng thông tin điểm nóng"
              className="p-1 rounded border border-slate-700 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="p-3.5 text-xs text-slate-300 leading-relaxed">
            {selectedHotspot.desc}
          </div>
        </aside>
      )}

      {/* Subtle Bottom-Left Status Hint (Desktop only) */}
      <div className="hidden lg:block absolute left-3 bottom-16 z-20 max-w-sm rounded-lg bg-[#091020]/90 border border-slate-700/70 px-3 py-2 pointer-events-none">
        <div className="text-[11px] font-semibold text-cyan-300 truncate">{statusHint.title}</div>
        <div className="text-[10px] text-slate-300 mt-0.5 line-clamp-2">{statusHint.desc}</div>
        {sceneMode.kind !== 'outer' && selectedCharacter && (
          <div className="text-[10px] text-amber-300 mt-1 font-medium">
            Đang chọn: {selectedCharacter.name} — bấm sàn để di chuyển.
          </div>
        )}
      </div>

      {/* Single Collapsible Bottom Control Dock (Auto-collapsed on mobile, 'H' shortcut) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center max-w-[calc(100%-16px)]">
        {!dockOpen ? (
          <button
            type="button"
            onClick={() => setDockOpen(true)}
            className="px-3.5 py-2 rounded-full bg-[#091020]/95 hover:bg-[#111e38] border border-slate-700 text-xs font-semibold text-slate-100 inline-flex items-center gap-2 shadow-xl cursor-pointer transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
            <span>Điều khiển 3D &amp; Chuyển Khu</span>
            <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
          </button>
        ) : (
          <div className="rounded-xl bg-[#091020]/96 border border-slate-700/90 shadow-2xl px-3 py-2 flex flex-wrap items-center justify-center gap-2">
            {/* Context-Aware Quick Switcher */}
            {sceneMode.kind === 'layer5-street' && activeDistrict ? (
              <div className="flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <select
                  aria-label="Chọn nhanh tòa nhà trong khu phố"
                  value={selectedVenueId ?? ''}
                  onChange={(e) => {
                    const vid = e.target.value;
                    if (vid) focusStreetVenue(vid);
                  }}
                  className="bg-[#0e172c] border border-slate-700 rounded-md px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-amber-400 max-w-[210px]"
                >
                  <option value="">-- Chọn nhanh {activeDistrict.spec.venues.length} tòa nhà --</option>
                  {activeDistrict.spec.venues.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.icon} {v.shortName}
                    </option>
                  ))}
                </select>
              </div>
            ) : sceneMode.kind === 'layer6-venue' && activeDistrict && activeLayer6Venue ? (
              <div className="flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <select
                  aria-label="Chuyển sang tòa nhà khác trong khu phố"
                  value={activeLayer6Venue.venue.id}
                  onChange={(e) => {
                    const vid = e.target.value;
                    if (vid) handleEnterLayer6Venue(sceneMode.locationId, vid);
                  }}
                  className="bg-[#0e172c] border border-slate-700 rounded-md px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-emerald-400 max-w-[210px]"
                >
                  {activeDistrict.spec.venues.map((v) => (
                    <option key={v.id} value={v.id}>
                      T6: {v.icon} {v.shortName}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <select
                  aria-label="Chuyển nhanh khu vực 3D"
                  value={
                    sceneMode.kind === 'outer'
                      ? sceneMode.parentId ?? '__root__'
                      : '__layer5__'
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '__layer5__') return;
                    if (val.startsWith('street:') || val.startsWith('room:')) {
                      handleEnterLayer5(val.replace(/^(street|room):/, ''));
                    } else {
                      handleNavigateOuterLayer(val === '__root__' ? null : val);
                    }
                  }}
                  className="bg-[#0e172c] border border-slate-700 rounded-md px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-cyan-400 max-w-[215px]"
                >
                  {sceneMode.kind === 'layer5-room' && layer5RoomSpec && (
                    <option value="__layer5__">
                      🚪 Tầng 5: {getShortLocationName(layer5RoomSpec.location.name)}
                    </option>
                  )}
                  {quickRegions.map((reg) => (
                    <option key={reg.value} value={reg.value}>
                      {reg.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <span className="hidden sm:inline text-slate-700">|</span>

            {/* Camera Presets */}
            {sceneMode.kind === 'outer' ? (
              <div className="flex items-center gap-1">
                {MAP3D_CAMERA_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyOuterCameraPreset(preset.id)}
                    className="px-2 py-1 rounded-md bg-[#101a32] hover:bg-[#172647] border border-slate-700 text-[11px] text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {preset.id === 'overview' && <Camera className="w-3 h-3 text-cyan-400" />}
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => applyDetailCameraPreset('iso')}
                  className="px-2 py-1 rounded-md bg-[#101a32] hover:bg-[#172647] border border-slate-700 text-[11px] text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Camera className="w-3 h-3 text-amber-400" />
                  <span>{sceneMode.kind === 'layer5-street' ? 'Toàn Phố' : 'Iso 1:1m'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyDetailCameraPreset('top')}
                  className="px-2 py-1 rounded-md bg-[#101a32] hover:bg-[#172647] border border-slate-700 text-[11px] text-slate-200 cursor-pointer"
                >
                  Từ trên cao
                </button>
                <button
                  type="button"
                  onClick={() => applyDetailCameraPreset('street')}
                  className="px-2 py-1 rounded-md bg-[#101a32] hover:bg-[#172647] border border-slate-700 text-[11px] text-slate-200 cursor-pointer"
                >
                  {sceneMode.kind === 'layer5-street' ? 'Dạo Phố' : 'Gần người'}
                </button>
              </div>
            )}

            <span className="hidden sm:inline text-slate-700">|</span>

            {/* Mode-Specific & Shared Toggles */}
            <div className="flex items-center gap-1">
              {sceneMode.kind === 'outer' ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const order: Map3DAtmosphereId[] = ['night-cyber', 'sunset-imperial', 'day-tactical'];
                      const next = order[(order.indexOf(atmosphereId) + 1) % order.length];
                      setAtmosphereId(next);
                    }}
                    className="px-2 py-1 rounded-md border border-slate-700 bg-[#101a32] hover:border-cyan-400 text-[11px] text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                    title="Đổi thời gian & ánh sáng bản đồ 3D"
                  >
                    <Sun className="w-3 h-3 text-amber-300" />
                    <span>{MAP3D_ATMOSPHERES[atmosphereId].label}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRoutes((v) => !v)}
                    className={`px-2 py-1 rounded-md border text-[11px] inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      showRoutes
                        ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                        : 'bg-[#101a32] border-slate-700 text-slate-400'
                    }`}
                    title="Hiện/ẩn tuyến kết nối không gian"
                  >
                    <Route className="w-3 h-3" />
                    <span>Tuyến</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setBloomLevel((v) => (v === 'subtle' ? 'soft' : v === 'soft' ? 'off' : 'subtle'))
                  }
                  className={`px-2 py-1 rounded-md border text-[11px] inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    bloomLevel !== 'off'
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                      : 'bg-[#101a32] border-slate-700 text-slate-400'
                  }`}
                  title="Chỉnh mức hiệu ứng phát sáng Bloom (Nhẹ / Vừa / Tắt)"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>
                    {bloomLevel === 'subtle'
                      ? 'Bloom: Nhẹ'
                      : bloomLevel === 'soft'
                        ? 'Bloom: Vừa'
                        : 'Bloom: Tắt'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowLabels((v) => !v)}
                className={`px-2 py-1 rounded-md border text-[11px] inline-flex items-center gap-1 cursor-pointer transition-colors ${
                  showLabels
                    ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                    : 'bg-[#101a32] border-slate-700 text-slate-400'
                }`}
                title="Hiện/ẩn nhãn 3D"
              >
                {showLabels ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                <span>Nhãn</span>
              </button>
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                className={`px-2 py-1 rounded-md border text-[11px] inline-flex items-center gap-1 cursor-pointer transition-colors ${
                  autoRotate
                    ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                    : 'bg-[#101a32] border-slate-700 text-slate-400'
                }`}
                title="Tự động xoay camera"
              >
                <RotateCw className="w-3 h-3" />
                <span className="hidden sm:inline">Xoay</span>
              </button>
              <button
                type="button"
                onClick={() => setDockOpen(false)}
                aria-label="Thu gọn thanh điều khiển (phím H)"
                title="Thu gọn thanh điều khiển (H)"
                className="p-1 rounded-md border border-slate-700 bg-[#101a32] hover:border-slate-500 text-slate-400 hover:text-white cursor-pointer"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
};
