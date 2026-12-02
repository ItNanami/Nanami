import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Box,
  ChevronRight,
  Crosshair,
  Edit3,
  FileText,
  Images,
  Layers,
  LayoutGrid,
  MapPin,
  Minus,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  SlidersHorizontal,
  UserPlus,
  X,
} from 'lucide-react';
import type { Character, Faction, MapLocation } from '../types/world';
import { getFloorplanForLocation } from '../data/floorplans';
import { isFoodStreetLocation } from '../utils/foodStreetLogic';
import { isTechDistrictLocation } from '../utils/techMechaPlazaLogic';
import {
  isGrandMaglevStationLocation,
  isTransitDistrictLocation,
} from '../utils/transitSkyportLogic';
import { isGrandBiosphereParkLocation } from '../utils/biosphereParkLogic';
import {
  isGrandCrystalOperaLocation,
  isGrandRelicMuseumLocation,
} from '../utils/crystalArtsLogic';
import {
  isGrandBroadcastTowerLocation,
  isGrandIdolStageLocation,
} from '../utils/mediaIdolLogic';
import {
  isGrandApartmentAtriumLocation,
  isGrandPenthouseLoftLocation,
} from '../utils/apartmentComplexLogic';
import { isGrandHospitalLocation } from '../utils/grandHospitalLogic';
import {
  computeFittedCamera,
  computePinchCamera,
  getLayerDepth,
  getPinchSnapshot,
  resolveLayerTransition,
  type CameraTransform,
  type LayerTransitionDirection,
  type PinchSnapshot,
} from '../utils/mapTransitionLogic';
import {
  getCasteRingColor,
  getCasteTextClass,
  getCharsDirectAtNode,
  getCharsInNodeAndSub,
  getDangerMeta,
  getFactionById,
  getInitials,
  getLocById,
  getLocChain,
  getLocPathString,
  getVisibleCaste,
} from '../utils/worldLogic';
import { AvatarBadge } from './AvatarBadge';
import { Floorplan2DView } from './Floorplan2DView';
import {
  LayerGalleryModal,
  LocationIllustration,
  LocationLightboxModal,
} from './LocationIllustration';

interface MapViewProps {
  locations: MapLocation[];
  factions: Faction[];
  characters: Character[];
  gmMode: boolean;
  currentLayerParentId: string | null;
  selectedLocId: string | null;
  onNavigateLayer: (parentId: string | null) => void;
  onSelectLoc: (locId: string | null) => void;
  onMoveCharToLoc: (charId: string, locId: string, roomId?: string) => void;
  onUpdateLocCoords: (locId: string, x: number, y: number) => void;
  onUpdateLocImage: (locId: string, imageUrl: string | undefined) => void;
  onOpenAddLocAt: (x: number, y: number, parentId: string | null) => void;
  onOpenEditLoc: (locId: string) => void;
  onOpenDossier: (charId: string) => void;
  onOpenCharEditor: (charId: string | null, presetLocId?: string | null) => void;
  onOpenIn3D?: (locId: string) => void;
  onToast: (msg: string) => void;
}

const STAGE_W = 1600;
const STAGE_H = 1000;
const MAP_MIN_SCALE = 0.24;
const MAP_MAX_SCALE = 2.4;

const NODE_ACCENT_BY_ID: Record<string, string> = {
  // Dormitories
  'ktx-prenn-alpha': '#f43f5e',
  'ktx-prenn-beta': '#14b8a6',
  'ktx-prenn-omega': '#f472b6',
  'ktx-prenn-chua-phan-hoa': '#84cc16',
  'ktx-prenn-quy-toc': '#f5c542',
  'ktx-prenn-cang-tin': '#38bdf8',
  'lierre-ktx-beta': '#14b8a6',
  'bouclier-ktx-quan-su': '#f97316',
  // Expanded Upper City Layer 3 districts
  'thap-quang-nao': '#06b6d4',
  'san-van-dong-esports': '#38bdf8',
  'trung-tam-tai-chinh': '#f5c542',
  'vuon-treo-thien-ha': '#10b981',
  'pho-thuong-mai': '#a855f7',
  'ga-tau-dem-tu-truong': '#3b82f6',
  'tap-doan-duoc': '#2dd4bf',
  'nha-hat-pha-le': '#e879f9',
  'khu-dan-cu-cao-cap': '#fbbf24',
  'benh-vien-de-do': '#34d399',
  // Upper City Layer 4 sub-venues (pho-thuong-mai)
  'pho-am-thuc-sinh-hoc': '#f97316',
  'tiem-huong-pheromone': '#f472b6',
  'cho-cong-nghe-quang-nao': '#22d3ee',
  'skybar-anh-sao': '#c084fc',
  // Crystal Opera & Ancient Relics Museum Layer 4 sub-venues
  'thinh-phong-nha-hat-pha-le': '#f5c542',
  'bao-tang-di-vat-co': '#f59e0b',
  // Broadcast Tower & 360 Idol Stage Layer 4 sub-venues
  'trung-tam-truyen-thong-quang-nao': '#22d3ee',
  'san-khau-idol-360': '#f472b6',
  // Apartment Complex Layer 4 sub-venues
  'sanh-chung-cu-tien-loi': '#fbbf24',
  'can-ho-ap-mai-penthouse': '#f59e0b',
};

export const MapView: React.FC<MapViewProps> = ({
  locations,
  factions,
  characters,
  gmMode,
  currentLayerParentId,
  selectedLocId,
  onNavigateLayer,
  onSelectLoc,
  onMoveCharToLoc,
  onUpdateLocCoords,
  onUpdateLocImage,
  onOpenAddLocAt,
  onOpenEditLoc,
  onOpenDossier,
  onOpenCharEditor,
  onOpenIn3D,
  onToast,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [factionFilter, setFactionFilter] = useState('');
  const [showChars, setShowChars] = useState(true);
  const [dragNodeMode, setDragNodeMode] = useState(false);
  const [addLocMode, setAddLocMode] = useState(false);
  const [dropHoverLocId, setDropHoverLocId] = useState<string | null>(null);
  const [moveSelectCharId, setMoveSelectCharId] = useState('');
  const [activeFloorplanLocId, setActiveFloorplanLocId] = useState<string | null>(null);
  const [lightboxLocId, setLightboxLocId] = useState<string | null>(null);
  const [layerGalleryOpen, setLayerGalleryOpen] = useState(false);

  // Auto-collapse left sidebar when entering mobile viewport (< 768px)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 767px)');
    if (mq.matches) {
      setSidebarOpen(false);
    }
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setSidebarOpen(false);
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Camera state
  const [cam, setCam] = useState<CameraTransform>({ x: 40, y: 20, scale: 0.72 });
  const camRef = useRef<CameraTransform>(cam);
  camRef.current = cam;
  const [smoothCamera, setSmoothCamera] = useState(false);

  // Spatial layer transition state
  const prevLayerParentIdRef = useRef<string | null>(currentLayerParentId);
  const layerSeqRef = useRef(0);
  const [layerTransition, setLayerTransition] = useState<{
    seq: number;
    direction: LayerTransitionDirection;
    focalOriginX: number;
    focalOriginY: number;
    outgoingNodes: MapLocation[];
    outgoingParentId: string | null;
    outgoingCam: CameraTransform;
    outgoingActive: boolean;
    showPulse: boolean;
  }>({
    seq: 0,
    direction: 'none',
    focalOriginX: 50,
    focalOriginY: 50,
    outgoingNodes: [],
    outgoingParentId: null,
    outgoingCam: { x: 40, y: 20, scale: 0.72 },
    outgoingActive: false,
    showPulse: false,
  });

  const panStateRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    startClientX: 0,
    startClientY: 0,
    moved: false,
  });
  const pinchStateRef = useRef<{ active: boolean; prev: PinchSnapshot }>({
    active: false,
    prev: { dist: 0, midX: 0, midY: 0 },
  });
  const pinchSuppressTimerRef = useRef<number | null>(null);
  const suppressNodeClickRef = useRef(false);
  const [isPanning, setIsPanning] = useState(false);

  // Node drag live preview state
  const [draggingNode, setDraggingNode] = useState<{ id: string; x: number; y: number } | null>(
    null
  );

  const currentLayerDepth = useMemo(
    () => getLayerDepth(locations, currentLayerParentId),
    [locations, currentLayerParentId]
  );

  const resetCamera = useCallback((animate = false) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const fitted = computeFittedCamera(vp.clientWidth, vp.clientHeight, STAGE_W, STAGE_H);
    setSmoothCamera(animate);
    setCam(fitted);
  }, []);

  // Synchronously stage outgoing ghost + snap incoming camera before paint when switching layers
  useLayoutEffect(() => {
    const prevParentId = prevLayerParentIdRef.current;
    if (prevParentId === currentLayerParentId) return;

    const meta = resolveLayerTransition(
      locations,
      prevParentId,
      currentLayerParentId,
      STAGE_W,
      STAGE_H
    );
    const outgoingNodes = locations.filter((l) => (l.parentId || null) === prevParentId);
    const outgoingCam = camRef.current;
    prevLayerParentIdRef.current = currentLayerParentId;

    setActiveFloorplanLocId(null);
    setSmoothCamera(false);

    const vp = viewportRef.current;
    if (vp) {
      setCam(computeFittedCamera(vp.clientWidth, vp.clientHeight, STAGE_W, STAGE_H));
    }

    const nextSeq = layerSeqRef.current + 1;
    layerSeqRef.current = nextSeq;
    setLayerTransition({
      seq: nextSeq,
      direction: meta.direction,
      focalOriginX: meta.focalOriginX,
      focalOriginY: meta.focalOriginY,
      outgoingNodes,
      outgoingParentId: prevParentId,
      outgoingCam,
      outgoingActive: false,
      showPulse: meta.direction === 'dive' || meta.direction === 'ascend',
    });

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setLayerTransition((cur) =>
          cur.seq === nextSeq ? { ...cur, outgoingActive: true } : cur
        );
      });
    });

    const cleanupTimer = window.setTimeout(() => {
      setLayerTransition((cur) =>
        cur.seq === nextSeq
          ? { ...cur, outgoingNodes: [], outgoingActive: false, showPulse: false }
          : cur
      );
    }, 420);

    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      window.clearTimeout(cleanupTimer);
    };
  }, [currentLayerParentId, locations]);

  // Initial mount fit
  useEffect(() => {
    const timer = window.setTimeout(() => resetCamera(false), 20);
    return () => window.clearTimeout(timer);
  }, [resetCamera]);

  // Refit camera cleanly when entering/exiting fullscreen, resizing the window, or toggling sidebars/drawers
  useEffect(() => {
    let rafId = 0;
    const handleViewportResize = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        panStateRef.current.active = false;
        panStateRef.current.moved = false;
        suppressNodeClickRef.current = false;
        setIsPanning(false);
        if (window.innerWidth < 768 && selectedLocId) {
          setSidebarOpen(false);
        }
        resetCamera(true);
      });
    };
    window.addEventListener('resize', handleViewportResize);
    document.addEventListener('fullscreenchange', handleViewportResize);

    const vp = viewportRef.current;
    let ro: ResizeObserver | null = null;
    if (vp && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        if (rafId) window.cancelAnimationFrame(rafId);
        rafId = window.requestAnimationFrame(() => {
          resetCamera(true);
        });
      });
      ro.observe(vp);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleViewportResize);
      document.removeEventListener('fullscreenchange', handleViewportResize);
      if (ro) ro.disconnect();
    };
  }, [resetCamera, selectedLocId, activeFloorplanLocId]);

  useEffect(() => {
    setMoveSelectCharId('');
  }, [selectedLocId]);

  // Global pan mouse listeners
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!panStateRef.current.active) return;
      const dx = e.clientX - panStateRef.current.startClientX;
      const dy = e.clientY - panStateRef.current.startClientY;
      if (!panStateRef.current.moved && Math.hypot(dx, dy) > 5) {
        panStateRef.current.moved = true;
      }
      setCam((prev) => ({
        ...prev,
        x: e.clientX - panStateRef.current.startX,
        y: e.clientY - panStateRef.current.startY,
      }));
    };
    const handleMouseUp = () => {
      if (panStateRef.current.active) {
        panStateRef.current.active = false;
        setIsPanning(false);
        // Reset moved immediately on the next tick so future node clicks are never blocked
        window.setTimeout(() => {
          panStateRef.current.moved = false;
        }, 0);
      }
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('blur', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('blur', handleMouseUp);
    };
  }, []);

  const handleViewportMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('[data-map-interactive="true"]')) return;

    if (addLocMode) {
      const vp = viewportRef.current;
      if (!vp) return;
      const rect = vp.getBoundingClientRect();
      const stageX = Math.round((e.clientX - rect.left - cam.x) / cam.scale);
      const stageY = Math.round((e.clientY - rect.top - cam.y) / cam.scale);
      const clampedX = Math.max(80, Math.min(STAGE_W - 80, stageX));
      const clampedY = Math.max(80, Math.min(STAGE_H - 80, stageY));
      setAddLocMode(false);
      onOpenAddLocAt(clampedX, clampedY, currentLayerParentId);
      return;
    }

    setSmoothCamera(false);
    panStateRef.current = {
      active: true,
      startX: e.clientX - cam.x,
      startY: e.clientY - cam.y,
      startClientX: e.clientX,
      startClientY: e.clientY,
      moved: false,
    };
    setIsPanning(true);
  };

  const scheduleClearPinchSuppress = () => {
    if (pinchSuppressTimerRef.current !== null) {
      window.clearTimeout(pinchSuppressTimerRef.current);
    }
    pinchSuppressTimerRef.current = window.setTimeout(() => {
      suppressNodeClickRef.current = false;
      panStateRef.current.moved = false;
      pinchSuppressTimerRef.current = null;
    }, 120);
  };

  const getRelativePinch = (touches: React.TouchList): PinchSnapshot | null => {
    const vp = viewportRef.current;
    if (!vp || touches.length < 2) return null;
    const rect = vp.getBoundingClientRect();
    return getPinchSnapshot(
      { x: touches[0].clientX - rect.left, y: touches[0].clientY - rect.top },
      { x: touches[1].clientX - rect.left, y: touches[1].clientY - rect.top }
    );
  };

  const handleViewportTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('[data-map-hud="true"]')) return;

    // Two-finger pinch-to-zoom (works anywhere over the map stage, even above nodes)
    if (e.touches.length >= 2) {
      const snap = getRelativePinch(e.touches);
      if (!snap) return;
      if (addLocMode) setAddLocMode(false);
      panStateRef.current.active = false;
      panStateRef.current.moved = true;
      suppressNodeClickRef.current = true;
      pinchStateRef.current = { active: true, prev: snap };
      setSmoothCamera(false);
      setIsPanning(true);
      return;
    }

    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    if (addLocMode) {
      if (target.closest('[data-map-interactive="true"]')) return;
      const vp = viewportRef.current;
      if (!vp) return;
      const rect = vp.getBoundingClientRect();
      const stageX = Math.round((t.clientX - rect.left - camRef.current.x) / camRef.current.scale);
      const stageY = Math.round((t.clientY - rect.top - camRef.current.y) / camRef.current.scale);
      setAddLocMode(false);
      onOpenAddLocAt(
        Math.max(80, Math.min(STAGE_W - 80, stageX)),
        Math.max(80, Math.min(STAGE_H - 80, stageY)),
        currentLayerParentId
      );
      return;
    }

    setSmoothCamera(false);
    panStateRef.current = {
      active: true,
      startX: t.clientX - camRef.current.x,
      startY: t.clientY - camRef.current.y,
      startClientX: t.clientX,
      startClientY: t.clientY,
      moved: false,
    };
    setIsPanning(true);
  };

  const handleViewportTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    // Live two-finger pinch-to-zoom + simultaneous two-finger pan
    if (e.touches.length >= 2) {
      const curr = getRelativePinch(e.touches);
      if (!curr) return;
      if (!pinchStateRef.current.active) {
        panStateRef.current.active = false;
        panStateRef.current.moved = true;
        suppressNodeClickRef.current = true;
        pinchStateRef.current = { active: true, prev: curr };
        setSmoothCamera(false);
        setIsPanning(true);
        return;
      }
      const nextCam = computePinchCamera(
        camRef.current,
        pinchStateRef.current.prev,
        curr,
        MAP_MIN_SCALE,
        MAP_MAX_SCALE
      );
      pinchStateRef.current.prev = curr;
      camRef.current = nextCam;
      setCam(nextCam);
      return;
    }

    if (!panStateRef.current.active || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - panStateRef.current.startClientX;
    const dy = t.clientY - panStateRef.current.startClientY;
    if (!panStateRef.current.moved && Math.hypot(dx, dy) > 6) {
      panStateRef.current.moved = true;
    }
    const nextCam: CameraTransform = {
      ...camRef.current,
      x: t.clientX - panStateRef.current.startX,
      y: t.clientY - panStateRef.current.startY,
    };
    camRef.current = nextCam;
    setCam(nextCam);
  };

  const handleViewportTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (pinchStateRef.current.active) {
      if (e.touches.length >= 2) {
        const snap = getRelativePinch(e.touches);
        if (snap) pinchStateRef.current.prev = snap;
        return;
      }
      pinchStateRef.current.active = false;
      // Seamless 2-finger -> 1-finger handoff without camera jump
      if (e.touches.length === 1) {
        const t = e.touches[0];
        panStateRef.current = {
          active: true,
          startX: t.clientX - camRef.current.x,
          startY: t.clientY - camRef.current.y,
          startClientX: t.clientX,
          startClientY: t.clientY,
          moved: true,
        };
        setIsPanning(true);
        return;
      }
      panStateRef.current.active = false;
      setIsPanning(false);
      scheduleClearPinchSuppress();
      return;
    }

    if (panStateRef.current.active && e.touches.length === 0) {
      panStateRef.current.active = false;
      setIsPanning(false);
      if (panStateRef.current.moved) {
        suppressNodeClickRef.current = true;
        scheduleClearPinchSuppress();
      } else {
        window.setTimeout(() => {
          panStateRef.current.moved = false;
        }, 0);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const vp = viewportRef.current;
    if (!vp) return;
    setSmoothCamera(false);
    const rect = vp.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    setCam((prev) => {
      const nextScale = Math.max(MAP_MIN_SCALE, Math.min(MAP_MAX_SCALE, prev.scale * factor));
      return {
        scale: nextScale,
        x: mx - ((mx - prev.x) / prev.scale) * nextScale,
        y: my - ((my - prev.y) / prev.scale) * nextScale,
      };
    });
  };

  const zoomMap = (factor: number) => {
    const vp = viewportRef.current;
    if (!vp) return;
    setSmoothCamera(true);
    const cx = vp.clientWidth / 2;
    const cy = vp.clientHeight / 2;
    setCam((prev) => {
      const nextScale = Math.max(MAP_MIN_SCALE, Math.min(MAP_MAX_SCALE, prev.scale * factor));
      return {
        scale: nextScale,
        x: cx - ((cx - prev.x) / prev.scale) * nextScale,
        y: cy - ((cy - prev.y) / prev.scale) * nextScale,
      };
    });
  };

  const currentNodes = useMemo(
    () => locations.filter((l) => (l.parentId || null) === currentLayerParentId),
    [locations, currentLayerParentId]
  );

  const parentLoc = useMemo(
    () => getLocById(locations, currentLayerParentId),
    [locations, currentLayerParentId]
  );

  const breadcrumbChain = useMemo(
    () => getLocChain(locations, currentLayerParentId),
    [locations, currentLayerParentId]
  );

  const selectedLoc = useMemo(
    () => getLocById(locations, selectedLocId),
    [locations, selectedLocId]
  );

  // Deduplicated route segments for SVG
  const routeLines = useMemo(() => {
    const drawn = new Set<string>();
    const lines: { key: string; x1: number; y1: number; x2: number; y2: number; danger: boolean }[] =
      [];
    for (const n of currentNodes) {
      const nx = draggingNode?.id === n.id ? draggingNode.x : n.x;
      const ny = draggingNode?.id === n.id ? draggingNode.y : n.y;
      for (const targetId of n.routesTo || []) {
        const target = currentNodes.find((x) => x.id === targetId);
        if (!target) continue;
        const pairKey = [n.id, target.id].sort().join('--');
        if (drawn.has(pairKey)) continue;
        drawn.add(pairKey);
        const tx = draggingNode?.id === target.id ? draggingNode.x : target.x;
        const ty = draggingNode?.id === target.id ? draggingNode.y : target.y;
        lines.push({
          key: pairKey,
          x1: nx,
          y1: ny,
          x2: tx,
          y2: ty,
          danger: n.danger === 'red' || target.danger === 'red',
        });
      }
    }
    return lines;
  }, [currentNodes, draggingNode]);

  // Filtered sidebar characters
  const filteredSidebarChars = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return characters;
    return characters.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.alias && c.alias.toLowerCase().includes(q)) ||
        getLocPathString(locations, c.locationId).toLowerCase().includes(q)
    );
  }, [characters, locations, sidebarSearch]);

  const activeFloorplanLoc = useMemo(
    () => getLocById(locations, activeFloorplanLocId),
    [locations, activeFloorplanLocId]
  );

  const activeBlueprint = useMemo(
    () => (activeFloorplanLoc ? getFloorplanForLocation(activeFloorplanLoc) : null),
    [activeFloorplanLoc]
  );

  // Recursive location tree list (supports 4 map layers)
  const treeRows = useMemo(() => {
    const rows: { loc: MapLocation; depth: 1 | 2 | 3 | 4; count: number }[] = [];
    const visit = (parentId: string | null, depth: 1 | 2 | 3 | 4) => {
      const list = locations.filter((l) => (l.parentId || null) === parentId);
      for (const loc of list) {
        const count = getCharsInNodeAndSub(locations, characters, loc.id).length;
        rows.push({ loc, depth, count });
        if (depth < 4) {
          visit(loc.id, (depth + 1) as 2 | 3 | 4);
        }
      }
    };
    visit(null, 1);
    return rows;
  }, [locations, characters]);

  const handleTreeClick = (loc: MapLocation) => {
    setActiveFloorplanLocId(null);
    if (loc.parentId !== currentLayerParentId) {
      onNavigateLayer(loc.parentId);
    }
    onSelectLoc(loc.id);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  const handleFocusChar = (char: Character) => {
    setActiveFloorplanLocId(null);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
    if (!char.locationId) {
      onOpenDossier(char.id);
      return;
    }
    const loc = getLocById(locations, char.locationId);
    if (!loc) {
      onOpenDossier(char.id);
      return;
    }
    onNavigateLayer(loc.parentId);
    onSelectLoc(loc.id);
  };

  const handleStartNodeDrag = (e: React.MouseEvent, loc: MapLocation) => {
    if (!dragNodeMode || e.button !== 0) return;
    e.stopPropagation();
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origX = loc.x;
    const origY = loc.y;
    let moved = false;
    let latestX = origX;
    let latestY = origY;

    const onMove = (ev: MouseEvent) => {
      const dist = Math.hypot(ev.clientX - startClientX, ev.clientY - startClientY);
      if (!moved && dist < 5) return;
      moved = true;
      latestX = Math.round(
        Math.max(60, Math.min(STAGE_W - 60, origX + (ev.clientX - startClientX) / cam.scale))
      );
      latestY = Math.round(
        Math.max(60, Math.min(STAGE_H - 60, origY + (ev.clientY - startClientY) / cam.scale))
      );
      setDraggingNode({ id: loc.id, x: latestX, y: latestY });
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      setDraggingNode(null);
      if (moved) {
        suppressNodeClickRef.current = true;
        onUpdateLocCoords(loc.id, latestX, latestY);
        window.setTimeout(() => {
          suppressNodeClickRef.current = false;
        }, 0);
      }
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  // Decorative background stars (deterministic)
  const bgStars = useMemo(() => {
    return Array.from({ length: 60 }, (_, i) => ({
      x: ((i * 257) % 1560) + 20,
      y: ((i * 193) % 960) + 20,
      r: i % 3 === 0 ? 1.6 : 0.9,
      opacity: 0.14 + (i % 5) * 0.06,
    }));
  }, []);

  // Selected drawer data
  const selectedDrawerData = useMemo(() => {
    if (!selectedLoc) return null;
    const fac = getFactionById(factions, selectedLoc.factionId);
    const danger = getDangerMeta(selectedLoc.danger);
    const children = locations.filter((l) => l.parentId === selectedLoc.id);
    const directChars = getCharsDirectAtNode(characters, selectedLoc.id);
    const subChars = getCharsInNodeAndSub(locations, characters, selectedLoc.id).filter(
      (c) => c.locationId !== selectedLoc.id
    );
    const availableToMove = characters.filter((c) => c.locationId !== selectedLoc.id);
    return { fac, danger, children, directChars, subChars, availableToMove };
  }, [selectedLoc, factions, locations, characters]);

  return (
    <main className="flex-1 flex relative overflow-hidden bg-[#060912]">
      {/* Mobile Backdrop Scrim for Left Sidebar */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
          className="md:hidden absolute inset-0 z-20 bg-slate-950/65"
        />
      )}

      {/* Left Sidebar: 3-Layer Tree & Draggable Characters */}
      {sidebarOpen && (
        <aside
          aria-label="Cây địa danh và nhân vật"
          className="w-72 max-md:w-[min(300px,84vw)] shrink-0 bg-[#0b1224] border-r border-slate-800 flex flex-col z-30 max-md:absolute max-md:inset-y-0 max-md:left-0 max-md:shadow-2xl"
        >
          {/* Layer Tree Section */}
          <div className="p-3 border-b border-slate-800">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5 min-w-0 truncate">
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Cấu trúc 4 Tầng Bản đồ</span>
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveFloorplanLocId(null);
                    onNavigateLayer(null);
                    if (typeof window !== 'undefined' && window.innerWidth < 768) {
                      setSidebarOpen(false);
                    }
                  }}
                  className="px-2 py-0.5 text-[11px] font-medium rounded border border-slate-700 text-slate-300 hover:border-cyan-400 hover:text-cyan-200 transition-colors cursor-pointer"
                >
                  Thiên hà
                </button>
                <button
                  type="button"
                  data-testid="close-sidebar-btn"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Thu gọn thanh cấu trúc bản đồ"
                  title="Thu gọn thanh bên"
                  className="p-1.5 rounded border border-slate-700 bg-[#080d1a] text-slate-300 hover:text-white hover:border-cyan-400 transition-colors cursor-pointer"
                >
                  <PanelLeftClose className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="max-h-60 overflow-y-auto space-y-0.5 pr-1">
              {treeRows.map(({ loc, depth, count }) => {
                const isActive =
                  activeFloorplanLocId === loc.id ||
                  currentLayerParentId === loc.id ||
                  selectedLocId === loc.id;
                const indentCls =
                  depth === 1
                    ? 'pl-2 font-medium'
                    : depth === 2
                    ? 'pl-4'
                    : depth === 3
                    ? 'pl-6 text-slate-300'
                    : 'pl-8 text-slate-400';
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => handleTreeClick(loc)}
                    className={`w-full text-left flex items-center justify-between gap-2 py-1 pr-2 rounded text-xs transition-colors cursor-pointer ${indentCls} ${
                      isActive
                        ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/35'
                        : 'text-slate-300 hover:bg-slate-800/70 border border-transparent'
                    }`}
                  >
                    <span className="truncate">
                      <span className="mr-1.5">{loc.icon}</span>
                      {loc.name}
                    </span>
                    {count > 0 && (
                      <span className="font-mono tabular-nums text-[11px] text-cyan-400 shrink-0">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Draggable Characters List */}
          <div className="p-3 pb-2 border-b border-slate-800/60">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-200">
                Kéo thả Nhân vật vào Map
              </span>
              <span className="font-mono tabular-nums text-[11px] text-slate-400">
                {filteredSidebarChars.length}
              </span>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                placeholder="Tìm nhanh nhân vật..."
                aria-label="Tìm nhanh nhân vật trong thanh bên"
                className="w-full bg-[#070b16] border border-slate-700/80 rounded-md pl-8 pr-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
            {filteredSidebarChars.length === 0 ? (
              <div className="text-xs text-slate-500 text-center py-6">
                Không tìm thấy nhân vật phù hợp.
              </div>
            ) : (
              filteredSidebarChars.map((c) => {
                const caste = getVisibleCaste(c, gmMode);
                const loc = getLocById(locations, c.locationId);
                return (
                  <div
                    key={c.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', c.id);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    className="flex items-center gap-2.5 p-2 rounded-lg bg-[#10192e] border border-slate-800 hover:border-cyan-500/60 transition-colors cursor-grab active:cursor-grabbing"
                  >
                    <AvatarBadge character={c} gmMode={gmMode} size="sm" />
                    <button
                      type="button"
                      onClick={() => handleFocusChar(c)}
                      className="min-w-0 flex-1 text-left cursor-pointer focus-visible:outline-none"
                    >
                      <div className="text-xs font-semibold text-slate-100 truncate">
                        {c.name}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        <span className={`font-medium ${getCasteTextClass(caste)}`}>{caste}</span>
                        <span className="mx-1 text-slate-600">·</span>
                        <span>{loc ? loc.name : 'Chưa đặt'}</span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenDossier(c.id)}
                      aria-label={`Xem hồ sơ ${c.name}`}
                      title="Xem Hồ sơ"
                      className="p-1.5 rounded border border-slate-700/80 bg-[#080d1a] text-slate-300 hover:text-cyan-300 hover:border-cyan-500/60 transition-colors cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      )}

      {/* Center + Right Area: Either 2D Architectural Floorplan OR Strategic Multi-Layer Map */}
      {activeFloorplanLoc && activeBlueprint ? (
        <Floorplan2DView
          location={activeFloorplanLoc}
          blueprint={activeBlueprint}
          characters={characters}
          factions={factions}
          gmMode={gmMode}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
          onBackToMap={() => {
            const exitingLoc = activeFloorplanLoc;
            setActiveFloorplanLocId(null);
            const nextSeq = layerSeqRef.current + 1;
            layerSeqRef.current = nextSeq;
            const focalX = exitingLoc
              ? Math.max(12, Math.min(88, Math.round((exitingLoc.x / STAGE_W) * 10000) / 100))
              : 50;
            const focalY = exitingLoc
              ? Math.max(12, Math.min(88, Math.round((exitingLoc.y / STAGE_H) * 10000) / 100))
              : 50;
            setLayerTransition({
              seq: nextSeq,
              direction: 'ascend',
              focalOriginX: focalX,
              focalOriginY: focalY,
              outgoingNodes: [],
              outgoingParentId: null,
              outgoingCam: camRef.current,
              outgoingActive: false,
              showPulse: true,
            });
            window.setTimeout(() => {
              setLayerTransition((cur) =>
                cur.seq === nextSeq ? { ...cur, showPulse: false } : cur
              );
            }, 420);
          }}
          onMoveCharToRoom={(charId, locId, roomId) => onMoveCharToLoc(charId, locId, roomId)}
          onOpenDossier={onOpenDossier}
          onOpenCharEditor={onOpenCharEditor}
          onOpenEditLoc={onOpenEditLoc}
          onUpdateLocImage={onUpdateLocImage}
        />
      ) : (
        <>
          {/* Center Interactive Map Stage */}
          <section
            ref={viewportRef}
            data-testid="map-viewport"
            data-layer-depth={currentLayerDepth}
            data-cam-scale={cam.scale.toFixed(3)}
            onMouseDown={handleViewportMouseDown}
            onTouchStart={handleViewportTouchStart}
            onTouchMove={handleViewportTouchMove}
            onTouchEnd={handleViewportTouchEnd}
            onTouchCancel={handleViewportTouchEnd}
            onWheel={handleWheel}
            className={`flex-1 relative overflow-hidden touch-none bg-[radial-gradient(ellipse_at_center,#0d1730_0%,#060912_78%)] select-none ${
              addLocMode ? 'cursor-crosshair' : isPanning ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {/* Subtle Atmospheric Layer Depth Tint (single lightweight CSS transition) */}
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none transition-[background-color,opacity] duration-500 ease-out"
              style={{
                backgroundColor:
                  currentLayerDepth === 2
                    ? 'rgba(14, 116, 144, 0.08)'
                    : currentLayerDepth === 3
                    ? 'rgba(6, 182, 212, 0.09)'
                    : currentLayerDepth >= 4
                    ? 'rgba(139, 92, 246, 0.1)'
                    : 'transparent',
                opacity: currentLayerDepth === 1 ? 0 : 1,
              }}
            />

            {/* Subtle Focal Depth Reticle Pulse on Dive / Ascend */}
            {layerTransition.showPulse &&
              (layerTransition.direction === 'dive' || layerTransition.direction === 'ascend') && (() => {
                const refCam =
                  layerTransition.direction === 'dive' ? layerTransition.outgoingCam : cam;
                const px =
                  refCam.x + (layerTransition.focalOriginX / 100) * STAGE_W * refCam.scale;
                const py =
                  refCam.y + (layerTransition.focalOriginY / 100) * STAGE_H * refCam.scale;
                return (
                  <div
                    key={`pulse-${layerTransition.seq}`}
                    aria-hidden="true"
                    className={`absolute pointer-events-none z-[4] w-72 h-72 rounded-full border border-cyan-400/35 shadow-[0_0_40px_rgba(56,189,248,0.12)] ${
                      layerTransition.direction === 'dive'
                        ? 'map-depth-pulse-dive'
                        : 'map-depth-pulse-ascend'
                    }`}
                    style={{ left: px, top: py }}
                  />
                );
              })()}

            {/* Outgoing Spatial Layer Ghost (CSS transition fade + scale out) */}
            {layerTransition.outgoingNodes.length > 0 && (
              <div
                key={`exit-${layerTransition.seq}`}
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none overflow-hidden z-[2]"
              >
                <div
                  className="absolute top-0 left-0 origin-top-left"
                  style={{
                    width: STAGE_W,
                    height: STAGE_H,
                    transform: `translate(${layerTransition.outgoingCam.x}px, ${layerTransition.outgoingCam.y}px) scale(${layerTransition.outgoingCam.scale})`,
                  }}
                >
                  <div
                    className={`relative w-full h-full map-layer-exit-base ${
                      layerTransition.outgoingActive
                        ? layerTransition.direction === 'dive'
                          ? 'map-layer-exit-dive'
                          : layerTransition.direction === 'ascend'
                          ? 'map-layer-exit-ascend'
                          : 'map-layer-exit-lateral'
                        : ''
                    }`}
                    style={{
                      transformOrigin:
                        layerTransition.direction === 'dive'
                          ? `${layerTransition.focalOriginX}% ${layerTransition.focalOriginY}%`
                          : '50% 50%',
                    }}
                  >
                    <svg
                      className="absolute inset-0 pointer-events-none"
                      width={STAGE_W}
                      height={STAGE_H}
                      viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
                    >
                      {!layerTransition.outgoingParentId ? (
                        <>
                          <circle
                            cx="740"
                            cy="490"
                            r="340"
                            fill="none"
                            stroke="rgba(16, 185, 129, 0.22)"
                            strokeDasharray="10 8"
                            strokeWidth="1.5"
                          />
                          <circle
                            cx="1380"
                            cy="470"
                            r="275"
                            fill="none"
                            stroke="rgba(244, 63, 94, 0.28)"
                            strokeDasharray="6 6"
                            strokeWidth="1.5"
                          />
                        </>
                      ) : (
                        <rect
                          x="44"
                          y="44"
                          width={STAGE_W - 88}
                          height={STAGE_H - 88}
                          rx="16"
                          fill="none"
                          stroke="rgba(56, 189, 248, 0.16)"
                          strokeWidth="1.5"
                          strokeDasharray="12 8"
                        />
                      )}
                    </svg>
                    {layerTransition.outgoingNodes.map((gLoc) => {
                      const gFac = getFactionById(factions, gLoc.factionId);
                      const gAccent = NODE_ACCENT_BY_ID[gLoc.id] || gFac.color;
                      const gSize =
                        gLoc.layer === 1
                          ? 'w-[74px] h-[74px] text-3xl rounded-full'
                          : gLoc.layer === 4
                          ? 'w-14 h-14 text-2xl rounded-xl'
                          : gLoc.layer === 3
                          ? 'w-14 h-14 text-2xl rounded-2xl'
                          : 'w-16 h-16 text-2xl rounded-full';
                      return (
                        <div
                          key={gLoc.id}
                          style={{ left: gLoc.x, top: gLoc.y }}
                          className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                        >
                          <div
                            className={`${gSize} bg-[#0b1328]/90 flex items-center justify-center`}
                            style={{ border: `2px solid ${gAccent}` }}
                          >
                            <span>{gLoc.icon || '📍'}</span>
                          </div>
                          <div
                            className="mt-2 bg-[#080e1f]/90 border px-3 py-1 rounded-md text-center max-w-[220px]"
                            style={{ borderColor: `${gAccent}66` }}
                          >
                            <div className="text-[13px] font-bold text-slate-100 truncate">
                              {gLoc.name}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Top Map HUD Overlay */}
            <div
              data-map-interactive="true"
              data-map-hud="true"
              className="absolute top-2 left-2 right-2 sm:top-3 sm:left-3 sm:right-3 z-10 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1.5 sm:gap-3 pointer-events-none"
            >
              {/* Row 1 on mobile: Sidebar trigger + Single-line Breadcrumbs + Mobile Filter Toggle */}
              <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto min-w-0 max-w-full">
                <button
                  type="button"
                  data-testid="toggle-sidebar-btn"
                  onClick={() =>
                    setSidebarOpen((v) => {
                      const next = !v;
                      if (next && typeof window !== 'undefined' && window.innerWidth < 768) {
                        onSelectLoc(null);
                      }
                      return next;
                    })
                  }
                  aria-expanded={sidebarOpen}
                  aria-label={sidebarOpen ? 'Thu gọn thanh cấu trúc bản đồ' : 'Mở thanh cấu trúc 4 tầng bản đồ'}
                  className={`px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg bg-[#0b1224]/95 border text-slate-100 hover:border-cyan-400 transition-colors inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    sidebarOpen
                      ? 'border-slate-700/80 text-slate-200'
                      : 'border-cyan-500/70 text-cyan-200'
                  }`}
                >
                  {sidebarOpen ? (
                    <PanelLeftClose className="w-4 h-4 shrink-0" />
                  ) : (
                    <PanelLeftOpen className="w-4 h-4 shrink-0" />
                  )}
                  <span className="md:hidden text-[11px] font-semibold whitespace-nowrap">
                    {sidebarOpen ? 'Ẩn' : '4 Tầng'}
                  </span>
                </button>

                {/* Breadcrumbs (single-line scrollable on mobile, wraps cleanly on desktop) */}
                <nav
                  aria-label="Đường dẫn tầng bản đồ"
                  className="flex-1 sm:flex-initial flex items-center gap-1 flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar bg-[#0b1224]/95 border border-slate-700/80 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs min-w-0"
                >
                  <button
                    type="button"
                    onClick={() => onNavigateLayer(null)}
                    className={`px-1.5 py-0.5 rounded font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      !currentLayerParentId
                        ? 'text-cyan-300'
                        : 'text-slate-400 hover:text-cyan-200 hover:bg-slate-800'
                    }`}
                  >
                    <span className="sm:hidden">Tinh Đồ</span>
                    <span className="hidden sm:inline">Tinh Đồ (Tầng 1)</span>
                  </button>
                  {breadcrumbChain.map((loc, idx) => {
                    const isLast = idx === breadcrumbChain.length - 1;
                    return (
                      <span key={loc.id} className="inline-flex items-center gap-1 shrink-0 map-crumb-enter">
                        <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-600 shrink-0" />
                        <button
                          type="button"
                          onClick={() => onNavigateLayer(loc.id)}
                          className={`px-1.5 py-0.5 rounded font-medium transition-colors cursor-pointer truncate max-w-[135px] sm:max-w-none ${
                            isLast
                              ? 'text-cyan-300'
                              : 'text-slate-400 hover:text-cyan-200 hover:bg-slate-800'
                          }`}
                        >
                          {loc.icon} {loc.name}
                          <span className="hidden sm:inline"> (Tầng {loc.layer + 1})</span>
                        </button>
                      </span>
                    );
                  })}
                </nav>

                {/* Mobile Compact Filter Toggle (< sm) */}
                <button
                  type="button"
                  data-testid="mobile-map-filters-btn"
                  aria-expanded={mobileFiltersOpen}
                  aria-label="Mở bộ lọc và tùy chọn bản đồ"
                  onClick={() => setMobileFiltersOpen((v) => !v)}
                  className={`sm:hidden px-2 py-1.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
                    mobileFiltersOpen || Boolean(factionFilter) || dragNodeMode || !showChars
                      ? 'bg-[#0c1a33]/95 border-cyan-400/80 text-cyan-200'
                      : 'bg-[#0b1224]/95 border-slate-700/80 text-slate-300'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Lọc</span>
                </button>
              </div>

              {/* Map Layer Filters (inline on sm+, collapsible popover on < sm) */}
              <div
                className={`${
                  mobileFiltersOpen ? 'flex popover-pop-up' : 'hidden sm:flex'
                } items-center gap-2 sm:gap-3 flex-wrap bg-[#0b1224]/95 border border-slate-700/80 px-2.5 sm:px-3 py-1.5 rounded-lg pointer-events-auto text-xs max-w-full`}
              >
                <select
                  value={factionFilter}
                  onChange={(e) => setFactionFilter(e.target.value)}
                  aria-label="Lọc bản đồ theo thế lực"
                  className="bg-[#070b16] border border-slate-700 rounded px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-400 max-w-[165px] sm:max-w-none"
                >
                  <option value="">Tất cả Thế lực</option>
                  {factions.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.icon} {f.name}
                    </option>
                  ))}
                </select>

                <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={showChars}
                    onChange={(e) => setShowChars(e.target.checked)}
                    className="accent-cyan-400 rounded"
                  />
                  <span>Nhân vật</span>
                </label>

                <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={dragNodeMode}
                    onChange={(e) => setDragNodeMode(e.target.checked)}
                    className="accent-amber-400 rounded"
                  />
                  <span>Sắp xếp Node</span>
                </label>
              </div>
            </div>

        {/* Pan/Zoom Transformed Map Stage */}
        <div
          data-testid="map-stage-camera"
          className={`absolute top-0 left-0 origin-top-left z-[3] ${
            smoothCamera && !isPanning && !draggingNode ? 'map-camera-smooth' : ''
          }`}
          style={{
            width: STAGE_W,
            height: STAGE_H,
            transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.scale})`,
          }}
        >
          <div
            key={layerTransition.seq}
            data-testid="map-layer-stage"
            data-layer-depth={currentLayerDepth}
            data-transition-dir={layerTransition.direction}
            className={`relative w-full h-full ${
              layerTransition.direction === 'dive'
                ? 'map-layer-enter-dive'
                : layerTransition.direction === 'ascend'
                ? 'map-layer-enter-ascend'
                : layerTransition.direction === 'lateral'
                ? 'map-layer-enter-lateral'
                : ''
            }`}
            style={{
              transformOrigin:
                layerTransition.direction === 'ascend'
                  ? `${layerTransition.focalOriginX}% ${layerTransition.focalOriginY}%`
                  : '50% 50%',
            }}
          >
          {/* SVG Backdrop, Zones & Hyperlanes */}
          <svg
            className="absolute inset-0 pointer-events-none"
            width={STAGE_W}
            height={STAGE_H}
            viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
          >
            <defs>
              <pattern id="tactical-grid" width="80" height="80" patternUnits="userSpaceOnUse">
                <path
                  d="M 80 0 L 0 0 0 80"
                  fill="none"
                  stroke="rgba(56, 189, 248, 0.06)"
                  strokeWidth="1"
                />
              </pattern>
              <radialGradient id="safe-core-grad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(16, 185, 129, 0.11)" />
                <stop offset="100%" stopColor="transparent" />
              </radialGradient>
              <radialGradient id="red-zone-grad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(244, 63, 94, 0.16)" />
                <stop offset="100%" stopColor="transparent" />
              </radialGradient>
            </defs>

            <rect width={STAGE_W} height={STAGE_H} fill="url(#tactical-grid)" />

            {!currentLayerParentId ? (
              <>
                <circle
                  cx="740"
                  cy="490"
                  r="340"
                  fill="url(#safe-core-grad)"
                  stroke="rgba(16, 185, 129, 0.25)"
                  strokeDasharray="10 8"
                  strokeWidth="1.5"
                />
                <text
                  x="740"
                  y="174"
                  textAnchor="middle"
                  fill="rgba(52, 211, 153, 0.5)"
                  fontSize="12"
                  fontFamily="JetBrains Mono, monospace"
                  letterSpacing="2.5"
                >
                  VÙNG LÕI AN TOÀN ĐẾ QUỐC
                </text>

                <circle
                  cx="1380"
                  cy="470"
                  r="275"
                  fill="url(#red-zone-grad)"
                  stroke="rgba(244, 63, 94, 0.32)"
                  strokeDasharray="6 6"
                  strokeWidth="1.5"
                />
                <text
                  x="1360"
                  y="218"
                  textAnchor="middle"
                  fill="rgba(251, 113, 133, 0.6)"
                  fontSize="12"
                  fontFamily="JetBrains Mono, monospace"
                  letterSpacing="2"
                >
                  TIỀN TUYẾN VÙNG ĐỎ
                </text>

                {bgStars.map((s, idx) => (
                  <circle
                    key={idx}
                    cx={s.x}
                    cy={s.y}
                    r={s.r}
                    fill={`rgba(226, 232, 240, ${s.opacity})`}
                  />
                ))}
              </>
            ) : (
              <>
                <rect
                  x="44"
                  y="44"
                  width={STAGE_W - 88}
                  height={STAGE_H - 88}
                  rx="16"
                  fill="none"
                  stroke="rgba(56, 189, 248, 0.16)"
                  strokeWidth="1.5"
                  strokeDasharray="12 8"
                />
                {parentLoc && (
                  <text
                    x="72"
                    y="82"
                    fill="rgba(148, 163, 184, 0.45)"
                    fontSize="14"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="600"
                    letterSpacing="2"
                  >
                    BẢN ĐỒ PHÂN KHU · {parentLoc.name.toUpperCase()}
                  </text>
                )}

                {currentLayerParentId === 'do-thi-tang-tren' && (
                  <>
                    {/* Metropolitan Maglev Ring & District Sectors */}
                    <ellipse
                      cx="800"
                      cy="495"
                      rx="640"
                      ry="350"
                      fill="none"
                      stroke="rgba(56, 189, 248, 0.14)"
                      strokeWidth="1.5"
                      strokeDasharray="10 8"
                    />
                    <ellipse
                      cx="800"
                      cy="495"
                      rx="370"
                      ry="195"
                      fill="none"
                      stroke="rgba(168, 85, 247, 0.14)"
                      strokeWidth="1.5"
                      strokeDasharray="6 6"
                    />
                    <line
                      x1="90"
                      y1="325"
                      x2="1510"
                      y2="325"
                      stroke="rgba(56, 189, 248, 0.08)"
                      strokeWidth="1"
                    />
                    <line
                      x1="90"
                      y1="665"
                      x2="1510"
                      y2="665"
                      stroke="rgba(56, 189, 248, 0.08)"
                      strokeWidth="1"
                    />
                    <text
                      x="1510"
                      y="82"
                      textAnchor="end"
                      fill="rgba(56, 189, 248, 0.42)"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                      letterSpacing="1.8"
                    >
                      VÀNH ĐAI ĐỆM TỪ · 10 QUẬN TRUNG TÂM ĐẾ ĐÔ
                    </text>
                    <text
                      x="80"
                      y="314"
                      fill="rgba(148, 163, 184, 0.34)"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                      letterSpacing="1.5"
                    >
                      TRỤC BẮC · TRUYỀN THÔNG · E-SPORTS · TÀI CHÍNH
                    </text>
                    <text
                      x="80"
                      y="654"
                      fill="rgba(168, 85, 247, 0.36)"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                      letterSpacing="1.5"
                    >
                      TRỤC TRUNG TÂM · VƯỜN TREO · ĐẠI LỘ HOLOGRAM · GA TÀU · DƯỢC PHẨM
                    </text>
                    <text
                      x="80"
                      y="936"
                      fill="rgba(52, 211, 153, 0.36)"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                      letterSpacing="1.5"
                    >
                      TRỤC NAM · NGHỆ THUẬT · DÂN CƯ CAO CẤP · BỆNH VIỆN ĐẾ ĐÔ
                    </text>
                  </>
                )}

                {currentLayerParentId === 'pho-thuong-mai' && (
                  <>
                    <rect
                      x="160"
                      y="130"
                      width="1280"
                      height="740"
                      rx="24"
                      fill="none"
                      stroke="rgba(192, 132, 252, 0.16)"
                      strokeWidth="1.5"
                      strokeDasharray="8 6"
                    />
                    <line
                      x1="800"
                      y1="145"
                      x2="800"
                      y2="855"
                      stroke="rgba(56, 189, 248, 0.1)"
                      strokeWidth="1.5"
                      strokeDasharray="6 6"
                    />
                    <text
                      x="1510"
                      y="82"
                      textAnchor="end"
                      fill="rgba(192, 132, 252, 0.5)"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                      letterSpacing="1.8"
                    >
                      PHÂN KHU ĐẠI LỘ HOLOGRAM · 4 TUYẾN PHỐ CHUYÊN BIỆT
                    </text>
                  </>
                )}
              </>
            )}

            {routeLines.map((line) => (
              <line
                key={line.key}
                x1={line.x1}
                y1={line.y1}
                x2={line.x2}
                y2={line.y2}
                stroke={line.danger ? 'rgba(244, 63, 94, 0.42)' : 'rgba(56, 189, 248, 0.3)'}
                strokeWidth="2"
                className={line.danger ? 'hyperlane-danger-flow' : 'hyperlane-flow'}
              />
            ))}
          </svg>

          {/* Interactive Location Nodes */}
          {currentNodes.map((loc, nodeIdx) => {
            const fac = getFactionById(factions, loc.factionId);
            const danger = getDangerMeta(loc.danger);
            const subCount = locations.filter((x) => x.parentId === loc.id).length;
            const totalChars = getCharsInNodeAndSub(locations, characters, loc.id);
            const isSelected = selectedLocId === loc.id;
            const isDropHover = dropHoverLocId === loc.id;
            const isFilteredOut =
              Boolean(factionFilter) &&
              loc.factionId !== factionFilter &&
              !totalChars.some((c) => c.factionId === factionFilter);

            const posX = draggingNode?.id === loc.id ? draggingNode.x : loc.x;
            const posY = draggingNode?.id === loc.id ? draggingNode.y : loc.y;
            const nodeAccent = NODE_ACCENT_BY_ID[loc.id] || fac.color;
            const canOpen2D = loc.layer >= 2 && subCount === 0;

            const coreSize =
              loc.layer === 1
                ? 'w-[74px] h-[74px] text-3xl rounded-full'
                : loc.layer === 4
                ? 'w-14 h-14 text-2xl rounded-xl'
                : loc.layer === 3
                ? 'w-14 h-14 text-2xl rounded-2xl'
                : 'w-16 h-16 text-2xl rounded-full';

            return (
              <div
                key={loc.id}
                data-map-interactive="true"
                data-testid={`map-node-${loc.id}`}
                style={{
                  left: posX,
                  top: posY,
                  opacity: isFilteredOut ? 0.28 : 1,
                }}
                onMouseDown={(e) => handleStartNodeDrag(e, loc)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropHoverLocId(loc.id);
                }}
                onDragLeave={() => setDropHoverLocId((cur) => (cur === loc.id ? null : cur))}
                onDrop={(e) => {
                  e.preventDefault();
                  setDropHoverLocId(null);
                  const charId = e.dataTransfer.getData('text/plain');
                  if (charId) onMoveCharToLoc(charId, loc.id);
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center transition-[transform,opacity] duration-200 ease-out ${
                  isSelected ? 'z-20 scale-105' : 'z-10 hover:z-20 hover:scale-105'
                }`}
              >
                <div
                  className={`flex flex-col items-center ${
                    layerTransition.direction !== 'none' ? 'map-node-settle' : ''
                  }`}
                  style={
                    layerTransition.direction !== 'none'
                      ? { animationDelay: `${Math.min(nodeIdx * 18, 126)}ms` }
                      : undefined
                  }
                >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (suppressNodeClickRef.current || panStateRef.current.moved) return;
                    onSelectLoc(loc.id);
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (subCount > 0) {
                      onNavigateLayer(loc.id);
                    } else if (loc.layer >= 2) {
                      setActiveFloorplanLocId(loc.id);
                    } else {
                      onNavigateLayer(loc.id);
                    }
                  }}
                  aria-label={`Địa danh ${loc.name}, ${fac.name}, ${danger.label}`}
                  className="flex flex-col items-center cursor-pointer focus-visible:outline-none group"
                >
                  {/* Node Core */}
                  <div className="relative flex items-center justify-center">
                    <div
                      aria-hidden="true"
                      className="absolute rounded-full pointer-events-none"
                      style={{
                        width: loc.layer === 1 ? 104 : 84,
                        height: loc.layer === 1 ? 104 : 84,
                        background: `radial-gradient(circle, ${NODE_ACCENT_BY_ID[loc.id] || danger.color}38 0%, transparent 70%)`,
                      }}
                    />
                    <div
                      className={`${coreSize} bg-[#0b1328] flex items-center justify-center relative transition-transform duration-150 ${
                        isDropHover ? 'scale-110 ring-2 ring-cyan-300' : ''
                      }`}
                      style={{
                        border: `2px solid ${isSelected ? '#38bdf8' : nodeAccent}`,
                        boxShadow: isSelected
                          ? '0 0 0 4px rgba(56,189,248,0.22)'
                          : `0 4px 16px rgba(0,0,0,0.55)`,
                      }}
                    >
                      <span>{loc.icon || '📍'}</span>
                      {subCount > 0 ? (
                        <span
                          title={`Có ${subCount} khu vực bên trong`}
                          className="absolute -top-1.5 -right-1.5 bg-[#070d1d] border border-cyan-500/70 text-cyan-300 font-mono tabular-nums text-[10px] font-semibold px-1.5 py-0.5 rounded-md leading-none"
                        >
                          {subCount}
                        </span>
                      ) : canOpen2D ? (
                        <span
                          title="Nhấp đúp hoặc chọn để mở Bản đồ 2D Nội khu"
                          className="absolute -top-1.5 -right-2 bg-[#070d1d] border border-cyan-500/70 text-cyan-300 font-mono text-[9px] font-bold px-1.5 py-0.5 rounded-md leading-none"
                        >
                          2D
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {/* Node Label Plate */}
                  <div
                    className="mt-2 bg-[#080e1f]/95 border px-3 py-1.5 rounded-md text-center max-w-[260px] shadow-md"
                    style={{ borderColor: isSelected ? '#38bdf8' : `${nodeAccent}70` }}
                  >
                    <div className="text-[13px] font-bold text-slate-50 truncate">{loc.name}</div>
                    <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-300 mt-0.5">
                      <span className="truncate">{loc.layer === 4 ? loc.zoneLabel : fac.name}</span>
                      <span className="text-slate-600 shrink-0" aria-hidden="true">
                        ·
                      </span>
                      <span className={`font-semibold shrink-0 whitespace-nowrap ${danger.textClass}`}>
                        {danger.shortLabel}
                      </span>
                    </div>
                  </div>
                </button>

                {/* Floating Character Cluster */}
                {showChars && totalChars.length > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (suppressNodeClickRef.current) return;
                      onSelectLoc(loc.id);
                    }}
                    title={`${totalChars.length} nhân vật tại khu vực này`}
                    className="flex items-center mt-1.5 px-2 py-0.5 rounded-full bg-[#070c18]/90 border border-slate-700/80 hover:border-cyan-400/70 cursor-pointer"
                  >
                    {totalChars.slice(0, 4).map((c, idx) => {
                      const ring = getCasteRingColor(getVisibleCaste(c, gmMode));
                      return (
                        <div
                          key={c.id}
                          className={`w-6 h-6 rounded-full bg-[#111b36] overflow-hidden flex items-center justify-center text-[9px] font-bold text-slate-100 ${
                            idx > 0 ? '-ml-1.5' : ''
                          }`}
                          style={{ border: `1.5px solid ${ring}` }}
                        >
                          {c.avatar ? (
                            <img
                              src={c.avatar}
                              alt={c.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            getInitials(c.name)
                          )}
                        </div>
                      );
                    })}
                    {totalChars.length > 4 && (
                      <span className="ml-1.5 font-mono tabular-nums text-[10px] font-semibold text-cyan-300">
                        +{totalChars.length - 4}
                      </span>
                    )}
                  </button>
                )}
                </div>
              </div>
            );
          })}
          </div>
        </div>

        {/* Bottom Map Controls & Legend */}
        <div
          data-map-interactive="true"
          data-map-hud="true"
          className="absolute bottom-2.5 left-2.5 right-2.5 sm:bottom-3 sm:left-3 sm:right-3 z-10 flex items-center justify-between gap-2 pointer-events-none"
        >
          <div className="flex items-center gap-1.5 sm:gap-2 flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar max-w-full pointer-events-auto">
            <div className="flex items-center gap-0.5 sm:gap-1 bg-[#0b1224]/95 border border-slate-700/80 p-1 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => zoomMap(1.2)}
                aria-label="Phóng to bản đồ"
                className="p-1 sm:p-1.5 rounded text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <span
                data-testid="map-zoom-percent"
                className="px-1 font-mono tabular-nums text-[11px] font-medium text-cyan-300 select-none min-w-[36px] text-center"
              >
                {Math.round(cam.scale * 100)}%
              </span>
              <button
                type="button"
                onClick={() => zoomMap(0.82)}
                aria-label="Thu nhỏ bản đồ"
                className="p-1 sm:p-1.5 rounded text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Căn giữa bản đồ"
                title="Căn giữa bản đồ"
                onClick={() => resetCamera(true)}
                className="px-1.5 sm:px-2 py-1 rounded text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors inline-flex items-center gap-1 cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Căn giữa</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                const next = !addLocMode;
                setAddLocMode(next);
                if (next) {
                  onToast('Nhấp vào bất kỳ điểm nào trên bản đồ hiện tại để đặt địa danh mới.');
                }
              }}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg border text-[11px] sm:text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                addLocMode
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'bg-[#0b1224]/95 border-cyan-500/60 text-cyan-300 hover:bg-cyan-500/15'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">
                {addLocMode ? 'Chạm đặt (Hủy)' : 'Thêm Địa danh'}
              </span>
              <span className="hidden sm:inline">
                {addLocMode ? 'Nhấp lên bản đồ để đặt... (Hủy)' : 'Thêm Địa danh ở Tầng này'}
              </span>
            </button>

            {currentNodes.length > 0 && (
              <button
                type="button"
                data-testid="open-layer-gallery-btn"
                onClick={() => setLayerGalleryOpen(true)}
                className="px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-700/80 bg-[#0b1224]/95 hover:border-cyan-400 text-slate-200 hover:text-cyan-200 text-[11px] sm:text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Images className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="sm:hidden">Ảnh ({currentNodes.length})</span>
                <span className="hidden sm:inline">Ảnh khu vực ({currentNodes.length})</span>
              </button>
            )}
          </div>

          {/* Security Zone Legend (Desktop lg+ only to keep mobile & narrow screens clean) */}
          <div className="hidden lg:flex bg-[#0b1224]/95 border border-slate-700/80 px-3 py-1.5 rounded-lg text-[11px] items-center gap-3.5 text-slate-300 pointer-events-auto shrink-0">
            <span className="text-emerald-400 font-medium">● An toàn</span>
            <span className="text-amber-400 font-medium">▲ Bán an toàn</span>
            <span className="text-orange-400 font-medium">◆ Vô pháp / Ngầm</span>
            <span className="text-rose-400 font-medium">✖ Vùng Đỏ Trùng Tộc</span>
          </div>
        </div>
      </section>

      {/* Mobile Backdrop Scrim for Location Bottom Sheet */}
      {selectedLoc && selectedDrawerData && (
        <div
          onClick={() => onSelectLoc(null)}
          aria-hidden="true"
          className="md:hidden absolute inset-0 z-20 bg-slate-950/50"
        />
      )}

      {/* Right Location Inspector Drawer (Desktop side panel, Mobile 54vh bottom sheet) */}
      {selectedLoc && selectedDrawerData && (
        <aside
          aria-label={`Chi tiết địa danh ${selectedLoc.name}`}
          className="w-96 shrink-0 bg-[#0b1224] border-l border-slate-800 flex flex-col z-30 max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:top-auto max-md:w-full max-md:max-w-none max-md:max-h-[54vh] max-md:rounded-t-2xl max-md:border-l-0 max-md:border-t max-md:border-slate-700 max-md:shadow-2xl bottom-sheet-enter md:map-drawer-enter overflow-hidden"
        >
          <div className="md:hidden pt-2 pb-0.5 bg-[#0f182e] flex justify-center shrink-0">
            <span className="w-10 h-1 rounded-full bg-slate-600/80" aria-hidden="true" />
          </div>
          <div className="px-4 py-3 md:p-4 border-b border-slate-800 flex items-start justify-between gap-3 bg-[#0f182e] shrink-0">
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-cyan-400">
                Tầng {selectedLoc.layer} · {selectedLoc.zoneLabel || 'Khu vực'}
              </div>
              <h2 className="text-sm sm:text-base font-bold text-slate-50 mt-0.5 truncate">
                {selectedLoc.icon} {selectedLoc.name}
              </h2>
              {selectedLoc.subtitle && (
                <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{selectedLoc.subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onSelectLoc(null)}
              aria-label="Đóng bảng chi tiết địa danh"
              className="p-1.5 rounded border border-slate-700 text-slate-400 hover:text-white hover:border-slate-500 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Location Architectural Concept Illustration */}
            <LocationIllustration
              location={selectedLoc}
              onExpand={() => setLightboxLocId(selectedLoc.id)}
              onUploadImage={(dataUrl) => onUpdateLocImage(selectedLoc.id, dataUrl)}
              onResetImage={() => onUpdateLocImage(selectedLoc.id, undefined)}
            />

            {/* Clean Metadata Row (Zero-Pill) */}
            <div className="flex items-center flex-wrap gap-2 text-xs">
              <span className={`font-semibold ${selectedDrawerData.danger.textClass}`}>
                {selectedDrawerData.danger.symbol} {selectedDrawerData.danger.label}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="font-medium" style={{ color: selectedDrawerData.fac.color }}>
                {selectedDrawerData.fac.icon} {selectedDrawerData.fac.name}
              </span>
            </div>

            {/* Primary Drawer Actions */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                {selectedDrawerData.children.length > 0 || selectedLoc.layer === 1 ? (
                  <button
                    type="button"
                    data-testid="drill-layer-btn"
                    onClick={() => onNavigateLayer(selectedLoc.id)}
                    className="flex-1 px-3 py-2 rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Đi sâu vào Bản đồ Tầng {selectedLoc.layer + 1} (
                    {selectedDrawerData.children.length} khu vực)
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="open-floorplan-btn"
                    onClick={() => setActiveFloorplanLocId(selectedLoc.id)}
                    className="flex-1 px-3 py-2 rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                    <span>Mở Bản đồ 2D Nội khu</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenEditLoc(selectedLoc.id)}
                  className="px-3 py-2 rounded-md border border-slate-700 bg-[#10192e] hover:border-cyan-400 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Sửa</span>
                </button>
              </div>

              {/* Also allow viewing 2D architectural schematic for Layer 3 hubs that have sub-locations */}
              {selectedLoc.layer >= 3 && selectedDrawerData.children.length > 0 && (
                <button
                  type="button"
                  data-testid="open-floorplan-btn"
                  onClick={() => setActiveFloorplanLocId(selectedLoc.id)}
                  className="w-full px-3 py-1.5 rounded-md border border-cyan-500/50 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                  <span>Xem Sơ đồ 2D Toàn khu</span>
                </button>
              )}

              {onOpenIn3D && (
                <button
                  type="button"
                  data-testid="open-3d-space-btn"
                  onClick={() => onOpenIn3D(selectedLoc.id)}
                  className="w-full px-3 py-1.5 rounded-md border border-amber-500/50 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Box className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {selectedDrawerData.children.length > 0
                      ? 'Mở Bản đồ 3D Địa hình Khu vực'
                      : isGrandHospitalLocation(selectedLoc)
                        ? 'Mở Đại Bản Đồ 3D · Bệnh Viện Sinh Học (84×68m · 14 Phòng Rõ Nét)'
                        : isGrandPenthouseLoftLocation(selectedLoc)
                        ? 'Mở Lớp 6 · Căn Hộ Áp Mái Penthouse & Loft (Map Rộng Không Tòa)'
                        : isGrandApartmentAtriumLocation(selectedLoc)
                          ? 'Mở Lớp 6 · Đại Sảnh Chung Cư & Tiện Lợi 24/7 (Map Rộng Không Tòa)'
                          : isGrandIdolStageLocation(selectedLoc)
                            ? 'Mở Lớp 6 · Đấu Trường Sân Khấu Idol 360° (Map Rộng Không Tòa)'
                            : isGrandBroadcastTowerLocation(selectedLoc)
                              ? 'Mở Lớp 6 · Tháp Truyền Thông Đế Đô (Map Rộng Không Tòa)'
                          : isGrandRelicMuseumLocation(selectedLoc)
                            ? 'Mở Lớp 6 · Bảo Tàng Di Vật Cổ (Map Rộng Không Tòa)'
                            : isGrandCrystalOperaLocation(selectedLoc)
                              ? 'Mở Lớp 6 · Nhà Hát Pha Lê Đế Đô (Map Rộng Không Tòa)'
                              : isGrandBiosphereParkLocation(selectedLoc)
                                ? 'Mở Tầng 5 · Vườn Treo & Mái Vòm Sinh Quyển (2 Tầng Vòng Cung)'
                                : isGrandMaglevStationLocation(selectedLoc)
                                  ? 'Mở Tầng 5 · Ga Tàu Điện Đệm Từ Tương Lai (Sân Ga Mở)'
                                  : isTransitDistrictLocation(selectedLoc)
                                    ? 'Mở Tầng 5 · Bãi Đáp Phi Hành Khí Rộng Rãi (→ Tầng 6)'
                                    : isFoodStreetLocation(selectedLoc)
                                      ? 'Mở Tầng 5 · Toàn cảnh Khu Phố Ẩm Thực (→ Tầng 6)'
                                      : isTechDistrictLocation(selectedLoc)
                                        ? 'Mở Tầng 5 · Toàn cảnh Khu Phố Công Nghệ/Thương Mại (→ Tầng 6)'
                                        : 'Bước vào Tầng 5 · Không gian Cụ thể (1:1m)'}
                  </span>
                </button>
              )}
            </div>

            {/* Area Description */}
            <div className="pt-3 border-t border-slate-800/80">
              <h3 className="text-xs font-semibold text-cyan-300 mb-1.5">
                Tình báo &amp; Mô tả Khu vực
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {selectedLoc.desc || 'Chưa có dữ liệu mô tả.'}
              </p>
            </div>

            {/* Sub-locations */}
            {selectedDrawerData.children.length > 0 && (
              <div className="pt-3 border-t border-slate-800/80">
                <h3 className="text-xs font-semibold text-cyan-300 mb-2">
                  Các Khu vực Trực thuộc ({selectedDrawerData.children.length})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {selectedDrawerData.children.map((ch) => {
                    const cnt = getCharsInNodeAndSub(locations, characters, ch.id).length;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          onNavigateLayer(selectedLoc.id);
                          onSelectLoc(ch.id);
                        }}
                        className="px-2.5 py-1 rounded border border-slate-700/80 bg-[#10192e] hover:border-cyan-400 text-xs text-slate-200 transition-colors cursor-pointer"
                      >
                        {ch.icon} {ch.name}
                        {cnt > 0 && (
                          <span className="ml-1 font-mono text-cyan-300">({cnt})</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Direct Characters at this Location */}
            <div className="pt-3 border-t border-slate-800/80">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-cyan-300">
                  Nhân vật tại đây ({selectedDrawerData.directChars.length})
                </h3>
                <button
                  type="button"
                  onClick={() => onOpenCharEditor(null, selectedLoc.id)}
                  className="px-2 py-1 rounded border border-cyan-500/50 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <UserPlus className="w-3 h-3" />
                  <span>Tạo mới ở đây</span>
                </button>
              </div>

              {/* Relocate existing character */}
              <div className="flex items-center gap-1.5 mb-3">
                <select
                  value={moveSelectCharId}
                  onChange={(e) => setMoveSelectCharId(e.target.value)}
                  aria-label="Chọn nhân vật để điều chuyển tới địa danh này"
                  className="flex-1 bg-[#070b16] border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
                >
                  <option value="">-- Điều chuyển nhân vật tới đây --</option>
                  {selectedDrawerData.availableToMove.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({getVisibleCaste(c, gmMode)})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!moveSelectCharId}
                  onClick={() => {
                    if (moveSelectCharId) {
                      onMoveCharToLoc(moveSelectCharId, selectedLoc.id);
                      setMoveSelectCharId('');
                    }
                  }}
                  className="px-2.5 py-1.5 rounded border border-amber-500/60 bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-40 text-amber-200 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
                >
                  Đặt vào
                </button>
              </div>

              <div className="space-y-2">
                {selectedDrawerData.directChars.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">
                    Chưa có nhân vật nào đóng trực tiếp tại đây.
                  </p>
                ) : (
                  selectedDrawerData.directChars.map((c) => {
                    const caste = getVisibleCaste(c, gmMode);
                    const cFac = getFactionById(factions, c.factionId);
                    return (
                      <div
                        key={c.id}
                        className="flex items-center gap-2.5 p-2 rounded-lg bg-[#10192e] border border-slate-800 hover:border-cyan-500/50 transition-colors"
                      >
                        <AvatarBadge character={c} gmMode={gmMode} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-slate-100 truncate">
                            {c.name}
                            <span className={`ml-1.5 text-[11px] font-medium ${getCasteTextClass(caste)}`}>
                              {caste}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {cFac.icon} {c.rank || cFac.name}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenDossier(c.id)}
                          aria-label={`Xem hồ sơ ${c.name}`}
                          className="p-1.5 rounded border border-slate-700 text-slate-300 hover:text-cyan-300 hover:border-cyan-500 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenCharEditor(c.id)}
                          aria-label={`Sửa hồ sơ ${c.name}`}
                          className="p-1.5 rounded border border-slate-700 text-slate-300 hover:text-cyan-300 hover:border-cyan-500 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Characters inside Child Sub-Zones */}
            {selectedDrawerData.subChars.length > 0 && (
              <div className="pt-3 border-t border-slate-800/80">
                <h3 className="text-xs font-semibold text-slate-300 mb-2">
                  Đang ở các Phân khu bên trong ({selectedDrawerData.subChars.length})
                </h3>
                <div className="space-y-1.5">
                  {selectedDrawerData.subChars.map((c) => {
                    const caste = getVisibleCaste(c, gmMode);
                    const subLoc = getLocById(locations, c.locationId);
                    return (
                      <div
                        key={c.id}
                        className="flex items-center gap-2.5 p-2 rounded-lg bg-[#0d1528] border border-slate-800/80"
                      >
                        <AvatarBadge character={c} gmMode={gmMode} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-slate-100 truncate">
                            {c.name}
                            <span className={`ml-1.5 text-[11px] font-medium ${getCasteTextClass(caste)}`}>
                              {caste}
                            </span>
                          </div>
                          {subLoc && (
                            <div className="text-[11px] text-cyan-400 truncate">
                              ↳ {subLoc.name}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenDossier(c.id)}
                          aria-label={`Xem hồ sơ ${c.name}`}
                          className="p-1.5 rounded border border-slate-700 text-slate-300 hover:text-cyan-300 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </aside>
      )}
        </>
      )}

      {/* Full-Size Illustration Lightbox with Sibling Area Browsing */}
      <LocationLightboxModal
        location={lightboxLocId ? getLocById(locations, lightboxLocId) : null}
        siblings={currentNodes}
        onSelectLocation={(locId) => {
          setLightboxLocId(locId);
          onSelectLoc(locId);
        }}
        onOpen2D={(locId) => {
          const target = getLocById(locations, locId);
          if (target && target.layer >= 2) {
            setActiveFloorplanLocId(locId);
          }
        }}
        onUploadImage={onUpdateLocImage}
        onResetImage={(locId) => onUpdateLocImage(locId, undefined)}
        onClose={() => setLightboxLocId(null)}
      />

      {/* Layer Visual Gallery Modal */}
      <LayerGalleryModal
        isOpen={layerGalleryOpen}
        title={parentLoc ? parentLoc.name : 'Tinh Đồ Đế Quốc (Tầng 1)'}
        locations={currentNodes}
        allLocations={locations}
        onClose={() => setLayerGalleryOpen(false)}
        onSelectLoc={(locId) => onSelectLoc(locId)}
        onDrillOrOpen2D={(loc, hasChildren) => {
          if (hasChildren || loc.layer === 1) {
            onNavigateLayer(loc.id);
          } else {
            setActiveFloorplanLocId(loc.id);
          }
        }}
      />
    </main>
  );
};
