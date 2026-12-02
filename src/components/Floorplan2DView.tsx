import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Crosshair,
  Edit3,
  FileText,
  Image as ImageIcon,
  Lock,
  Minus,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  Character,
  Faction,
  FloorplanBlueprint,
  FloorplanRoom,
  MapLocation,
} from '../types/world';
import { ROOM_KIND_META } from '../data/floorplans';
import {
  computePinchCamera,
  getPinchSnapshot,
  type CameraTransform,
  type PinchSnapshot,
} from '../utils/mapTransitionLogic';
import {
  getCasteRingColor,
  getCasteTextClass,
  getFactionById,
  getInitials,
  getVisibleCaste,
} from '../utils/worldLogic';
import { AvatarBadge } from './AvatarBadge';
import { LocationIllustration, LocationLightboxModal } from './LocationIllustration';

interface Floorplan2DViewProps {
  location: MapLocation;
  blueprint: FloorplanBlueprint;
  characters: Character[];
  factions: Faction[];
  gmMode: boolean;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onBackToMap: () => void;
  onMoveCharToRoom: (charId: string, locId: string, roomId: string) => void;
  onOpenDossier: (charId: string) => void;
  onOpenCharEditor: (charId: string | null, presetLocId?: string | null) => void;
  onOpenEditLoc: (locId: string) => void;
  onUpdateLocImage: (locId: string, imageUrl: string | undefined) => void;
}

/** Renders subtle CAD schematic lines inside each room according to room kind */
function renderRoomSchematics(room: FloorplanRoom) {
  const { x, y, w, h, kind } = room;
  const stroke = 'rgba(148, 163, 184, 0.16)';
  if (kind === 'dorm' || kind === 'vip') {
    const bedW = Math.min(48, w * 0.28);
    const bedH = Math.min(72, h * 0.34);
    const deskW = Math.min(54, w * 0.3);
    return (
      <g pointerEvents="none" stroke={stroke} strokeWidth="1" fill="none">
        {/* Bed */}
        <rect x={x + 14} y={y + h - bedH - 14} width={bedW} height={bedH} rx="3" />
        <rect x={x + 18} y={y + h - bedH - 10} width={bedW - 8} height={14} rx="2" />
        {/* Study desk */}
        <rect x={x + w - deskW - 14} y={y + h - 38} width={deskW} height={24} rx="2" />
        {kind === 'vip' && (
          <circle cx={x + w - 34} cy={y + 38} r="14" strokeDasharray="3 2" />
        )}
      </g>
    );
  }
  if (kind === 'medical') {
    const cx = x + w / 2;
    const cy = y + h / 2 + 12;
    return (
      <g pointerEvents="none" stroke="rgba(244, 114, 182, 0.22)" strokeWidth="1.2" fill="none">
        <line x1={cx - 12} y1={cy} x2={cx + 12} y2={cy} />
        <line x1={cx} y1={cy - 12} x2={cx} y2={cy + 12} />
        <rect x={x + 16} y={y + h - 36} width={Math.min(52, w * 0.32)} height={20} rx="3" />
      </g>
    );
  }
  if (kind === 'security') {
    const cx = x + w / 2;
    const cy = y + h / 2 + 16;
    return (
      <g pointerEvents="none" stroke="rgba(245, 158, 11, 0.24)" strokeWidth="1.2" fill="none">
        <circle cx={cx} cy={cy} r="22" strokeDasharray="4 3" />
        <circle cx={cx} cy={cy} r="10" />
      </g>
    );
  }
  if (kind === 'tactical') {
    const cx = x + w / 2;
    const cy = y + h / 2 + 12;
    return (
      <g pointerEvents="none" stroke="rgba(244, 63, 94, 0.2)" strokeWidth="1" fill="none">
        <rect x={x + 18} y={y + 42} width={w - 36} height={h - 60} rx="4" strokeDasharray="6 4" />
        <line x1={cx - 18} y1={cy} x2={cx + 18} y2={cy} />
        <line x1={cx} y1={cy - 18} x2={cx} y2={cy + 18} />
      </g>
    );
  }
  if (kind === 'common') {
    const cx = x + w / 2;
    const cy = y + h / 2 + 16;
    return (
      <g pointerEvents="none" stroke="rgba(20, 184, 166, 0.2)" strokeWidth="1" fill="none">
        <circle cx={cx - 32} cy={cy} r="14" />
        <circle cx={cx + 32} cy={cy} r="14" />
      </g>
    );
  }
  return null;
}

export const Floorplan2DView: React.FC<Floorplan2DViewProps> = ({
  location,
  blueprint,
  characters,
  factions,
  gmMode,
  sidebarOpen,
  onToggleSidebar,
  onBackToMap,
  onMoveCharToRoom,
  onOpenDossier,
  onOpenCharEditor,
  onOpenEditLoc,
  onUpdateLocImage,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const firstMeaningfulRoomId = useMemo(() => {
    const nonCorridor = blueprint.rooms.find((r) => r.kind !== 'corridor');
    return nonCorridor?.id || blueprint.rooms[0]?.id || null;
  }, [blueprint]);

  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(() =>
    typeof window !== 'undefined' && window.innerWidth >= 768 ? firstMeaningfulRoomId : null
  );
  const [hoveredRoomId, setHoveredRoomId] = useState<string | null>(null);
  const [dropHoverRoomId, setDropHoverRoomId] = useState<string | null>(null);
  const [moveSelectCharId, setMoveSelectCharId] = useState('');

  // Reset selected room when switching to another location's floorplan
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 768) {
      setSelectedRoomId(firstMeaningfulRoomId);
    } else {
      setSelectedRoomId(null);
    }
    setMoveSelectCharId('');
  }, [blueprint.locationId, firstMeaningfulRoomId]);

  useEffect(() => {
    setMoveSelectCharId('');
  }, [selectedRoomId]);

  // Camera state for 2D blueprint pan/zoom
  const FP_MIN_SCALE = 0.25;
  const FP_MAX_SCALE = 2.6;
  const [cam, setCam] = useState<CameraTransform>({ x: 32, y: 40, scale: 0.82 });
  const camRef = useRef<CameraTransform>(cam);
  camRef.current = cam;
  const [smoothCamera, setSmoothCamera] = useState(false);
  const panRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    startClientX: 0,
    startClientY: 0,
    moved: false,
  });
  const pinchRef = useRef<{ active: boolean; prev: PinchSnapshot }>({
    active: false,
    prev: { dist: 0, midX: 0, midY: 0 },
  });
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef<number | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  const resetCamera = useCallback((animate = false) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const isNarrow = vp.clientWidth < 640;
    const padX = isNarrow ? 20 : 56;
    const padY = isNarrow ? 128 : 112;
    const scaleX = (vp.clientWidth - padX) / blueprint.width;
    const scaleY = (vp.clientHeight - padY) / blueprint.height;
    const minScale = isNarrow ? 0.28 : 0.48;
    const nextScale = Math.max(minScale, Math.min(1.15, Math.min(scaleX, scaleY)));
    setSmoothCamera(animate);
    setCam({
      scale: nextScale,
      x: Math.round((vp.clientWidth - blueprint.width * nextScale) / 2),
      y: Math.round((vp.clientHeight - blueprint.height * nextScale) / 2 + 8),
    });
  }, [blueprint.width, blueprint.height]);

  useEffect(() => {
    const timer = window.setTimeout(() => resetCamera(false), 25);
    return () => window.clearTimeout(timer);
  }, [blueprint.locationId, resetCamera]);

  useEffect(() => {
    let rafId = 0;
    const onResize = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        panRef.current.active = false;
        panRef.current.moved = false;
        setIsPanning(false);
        resetCamera(true);
      });
    };
    window.addEventListener('resize', onResize);
    document.addEventListener('fullscreenchange', onResize);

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
      window.removeEventListener('resize', onResize);
      document.removeEventListener('fullscreenchange', onResize);
      if (ro) ro.disconnect();
    };
  }, [resetCamera]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!panRef.current.active) return;
      const dx = e.clientX - panRef.current.startClientX;
      const dy = e.clientY - panRef.current.startClientY;
      if (!panRef.current.moved && Math.hypot(dx, dy) > 5) {
        panRef.current.moved = true;
      }
      setCam((prev) => ({
        ...prev,
        x: e.clientX - panRef.current.startX,
        y: e.clientY - panRef.current.startY,
      }));
    };
    const onUp = () => {
      if (panRef.current.active) {
        panRef.current.active = false;
        setIsPanning(false);
        window.setTimeout(() => {
          panRef.current.moved = false;
        }, 0);
      }
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('blur', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('blur', onUp);
    };
  }, []);

  const handleViewportMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('[data-fp-interactive="true"]')) return;
    setSmoothCamera(false);
    panRef.current = {
      active: true,
      startX: e.clientX - cam.x,
      startY: e.clientY - cam.y,
      startClientX: e.clientX,
      startClientY: e.clientY,
      moved: false,
    };
    setIsPanning(true);
  };

  const scheduleClearSuppress = () => {
    if (suppressTimerRef.current !== null) {
      window.clearTimeout(suppressTimerRef.current);
    }
    suppressTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false;
      panRef.current.moved = false;
      suppressTimerRef.current = null;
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
    if (target.closest('[data-fp-hud="true"]')) return;

    // Two-finger pinch-to-zoom works everywhere on the floorplan, including over rooms
    if (e.touches.length >= 2) {
      const snap = getRelativePinch(e.touches);
      if (!snap) return;
      panRef.current.active = false;
      panRef.current.moved = true;
      suppressClickRef.current = true;
      pinchRef.current = { active: true, prev: snap };
      setSmoothCamera(false);
      setIsPanning(true);
      return;
    }

    if (e.touches.length !== 1) return;
    setSmoothCamera(false);
    const t = e.touches[0];
    panRef.current = {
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
    if (e.touches.length >= 2) {
      const curr = getRelativePinch(e.touches);
      if (!curr) return;
      if (!pinchRef.current.active) {
        panRef.current.active = false;
        panRef.current.moved = true;
        suppressClickRef.current = true;
        pinchRef.current = { active: true, prev: curr };
        setSmoothCamera(false);
        setIsPanning(true);
        return;
      }
      const nextCam = computePinchCamera(
        camRef.current,
        pinchRef.current.prev,
        curr,
        FP_MIN_SCALE,
        FP_MAX_SCALE
      );
      pinchRef.current.prev = curr;
      camRef.current = nextCam;
      setCam(nextCam);
      return;
    }

    if (!panRef.current.active || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - panRef.current.startClientX;
    const dy = t.clientY - panRef.current.startClientY;
    if (!panRef.current.moved && Math.hypot(dx, dy) > 6) {
      panRef.current.moved = true;
    }
    const nextCam: CameraTransform = {
      ...camRef.current,
      x: t.clientX - panRef.current.startX,
      y: t.clientY - panRef.current.startY,
    };
    camRef.current = nextCam;
    setCam(nextCam);
  };

  const handleViewportTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (pinchRef.current.active) {
      if (e.touches.length >= 2) {
        const snap = getRelativePinch(e.touches);
        if (snap) pinchRef.current.prev = snap;
        return;
      }
      pinchRef.current.active = false;
      if (e.touches.length === 1) {
        const t = e.touches[0];
        panRef.current = {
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
      panRef.current.active = false;
      setIsPanning(false);
      scheduleClearSuppress();
      return;
    }

    if (panRef.current.active && e.touches.length === 0) {
      panRef.current.active = false;
      setIsPanning(false);
      if (panRef.current.moved) {
        suppressClickRef.current = true;
        scheduleClearSuppress();
      } else {
        window.setTimeout(() => {
          panRef.current.moved = false;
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
      const nextScale = Math.max(FP_MIN_SCALE, Math.min(FP_MAX_SCALE, prev.scale * factor));
      return {
        scale: nextScale,
        x: mx - ((mx - prev.x) / prev.scale) * nextScale,
        y: my - ((my - prev.y) / prev.scale) * nextScale,
      };
    });
  };

  const zoomBlueprint = (factor: number) => {
    const vp = viewportRef.current;
    if (!vp) return;
    setSmoothCamera(true);
    const cx = vp.clientWidth / 2;
    const cy = vp.clientHeight / 2;
    setCam((prev) => {
      const nextScale = Math.max(FP_MIN_SCALE, Math.min(FP_MAX_SCALE, prev.scale * factor));
      return {
        scale: nextScale,
        x: cx - ((cx - prev.x) / prev.scale) * nextScale,
        y: cy - ((cy - prev.y) / prev.scale) * nextScale,
      };
    });
  };

  // Characters currently residing at this location, grouped by roomId
  const charsByRoom = useMemo(() => {
    const map = new Map<string, Character[]>();
    const validRoomIds = new Set(blueprint.rooms.map((r) => r.id));
    const fallbackRoomId = firstMeaningfulRoomId || blueprint.rooms[0]?.id || '';

    for (const c of characters) {
      if (c.locationId !== location.id) continue;
      const targetRoomId = c.roomId && validRoomIds.has(c.roomId) ? c.roomId : fallbackRoomId;
      if (!targetRoomId) continue;
      const list = map.get(targetRoomId) || [];
      list.push(c);
      map.set(targetRoomId, list);
    }
    return map;
  }, [characters, location.id, blueprint.rooms, firstMeaningfulRoomId]);

  const selectedRoom = useMemo(
    () => blueprint.rooms.find((r) => r.id === selectedRoomId) || null,
    [blueprint.rooms, selectedRoomId]
  );

  const presentRoomKinds = useMemo(() => {
    const seen = new Set(blueprint.rooms.map((r) => r.kind));
    return Array.from(seen).filter((k) => k !== 'corridor');
  }, [blueprint.rooms]);

  const totalCharsHere = useMemo(
    () => characters.filter((c) => c.locationId === location.id).length,
    [characters, location.id]
  );

  const selectedRoomChars = selectedRoom ? charsByRoom.get(selectedRoom.id) || [] : [];
  const availableToMove = useMemo(() => {
    if (!selectedRoom) return [];
    return characters.filter(
      (c) => !(c.locationId === location.id && (c.roomId || firstMeaningfulRoomId) === selectedRoom.id)
    );
  }, [characters, location.id, selectedRoom, firstMeaningfulRoomId]);

  return (
    <>
      {/* Center 2D Architectural Blueprint Viewport */}
      <section
        ref={viewportRef}
        data-testid="floorplan-viewport"
        data-cam-scale={cam.scale.toFixed(3)}
        onMouseDown={handleViewportMouseDown}
        onTouchStart={handleViewportTouchStart}
        onTouchMove={handleViewportTouchMove}
        onTouchEnd={handleViewportTouchEnd}
        onTouchCancel={handleViewportTouchEnd}
        onWheel={handleWheel}
        className={`flex-1 relative overflow-hidden touch-none bg-[#050a14] select-none ${
          isPanning ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* Top Floorplan HUD */}
        <div
          data-fp-interactive="true"
          data-fp-hud="true"
          className="absolute top-2 left-2 right-2 sm:top-3 sm:left-3 sm:right-3 z-10 flex items-start justify-between gap-2 pointer-events-none"
        >
          <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto min-w-0 max-w-full">
            <button
              type="button"
              data-testid="toggle-sidebar-btn"
              onClick={onToggleSidebar}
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

            <button
              type="button"
              data-testid="floorplan-back-btn"
              onClick={onBackToMap}
              className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg bg-[#0b1224]/95 border border-cyan-500/60 text-cyan-200 hover:bg-cyan-500/15 hover:border-cyan-400 text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1 sm:gap-1.5 transition-colors shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">Bản đồ</span>
              <span className="hidden sm:inline">Quay lại Bản đồ</span>
            </button>

            <div className="bg-[#0b1224]/95 border border-slate-700/80 px-2.5 sm:px-3 py-1.5 rounded-lg min-w-0">
              <div className="flex items-center gap-2 text-[11px] sm:text-xs min-w-0">
                <span className="hidden sm:inline font-mono text-[11px] font-semibold text-cyan-400 shrink-0">
                  MAP 2D · {blueprint.code}
                </span>
                <span className="text-slate-600 hidden sm:inline">·</span>
                <span className="font-bold text-slate-100 truncate">
                  {location.icon} {location.name}
                </span>
              </div>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-2 bg-[#0b1224]/95 border border-slate-700/80 px-3 py-1.5 rounded-lg pointer-events-auto text-xs text-slate-300">
            <span className="font-mono tabular-nums text-cyan-300 font-semibold">
              {blueprint.rooms.filter((r) => r.kind !== 'corridor').length} phòng
            </span>
            <span className="text-slate-600">·</span>
            <span className="font-mono tabular-nums text-slate-200">
              {totalCharsHere} nhân vật
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="ml-1 px-2 py-0.5 rounded border border-cyan-500/50 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <ImageIcon className="w-3 h-3" />
              <span>Ảnh khu</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenEditLoc(location.id)}
              className="px-2 py-0.5 rounded border border-slate-700 hover:border-cyan-400 text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <Edit3 className="w-3 h-3" />
              <span>Sửa khu</span>
            </button>
          </div>
        </div>

        {/* Transformed 2D Blueprint Canvas */}
        <div
          className={`absolute top-0 left-0 origin-top-left ${
            smoothCamera && !isPanning ? 'map-camera-smooth' : ''
          }`}
          style={{
            width: blueprint.width,
            height: blueprint.height,
            transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.scale})`,
          }}
        >
          <div key={blueprint.locationId} className="relative w-full h-full floorplan-enter">
          {/* Architectural SVG Blueprint */}
          <svg
            width={blueprint.width}
            height={blueprint.height}
            viewBox={`0 0 ${blueprint.width} ${blueprint.height}`}
            className="block"
          >
            <defs>
              <pattern id="fp-minor-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path
                  d="M 20 0 L 0 0 0 20"
                  fill="none"
                  stroke="rgba(56, 189, 248, 0.045)"
                  strokeWidth="0.75"
                />
              </pattern>
              <pattern id="fp-major-grid" width="100" height="100" patternUnits="userSpaceOnUse">
                <rect width="100" height="100" fill="url(#fp-minor-grid)" />
                <path
                  d="M 100 0 L 0 0 0 100"
                  fill="none"
                  stroke="rgba(56, 189, 248, 0.11)"
                  strokeWidth="1"
                />
              </pattern>
            </defs>

            {/* Blueprint paper background */}
            <rect
              x="0"
              y="0"
              width={blueprint.width}
              height={blueprint.height}
              rx="14"
              fill="#07101f"
              stroke="rgba(56, 189, 248, 0.25)"
              strokeWidth="1.5"
            />
            <rect
              x="0"
              y="0"
              width={blueprint.width}
              height={blueprint.height}
              rx="14"
              fill="url(#fp-major-grid)"
            />

            {/* Architectural Header Stamp inside Blueprint */}
            <text
              x="34"
              y="36"
              fill={blueprint.accentColor}
              fontSize="12"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="700"
              letterSpacing="1.8"
            >
              {blueprint.code} · {blueprint.scaleLabel}
            </text>
            <text
              x="34"
              y="56"
              fill="rgba(226, 232, 240, 0.78)"
              fontSize="14"
              fontFamily="Inter, sans-serif"
              fontWeight="600"
            >
              {blueprint.title}
            </text>

            {/* Compass Rose (Top Right) */}
            <g transform={`translate(${blueprint.width - 54}, 42)`} opacity="0.75">
              <circle cx="0" cy="0" r="18" fill="none" stroke="rgba(56, 189, 248, 0.35)" strokeWidth="1" />
              <polygon points="0,-14 4,0 0,-3 -4,0" fill="#38bdf8" />
              <polygon points="0,14 4,0 0,3 -4,0" fill="rgba(148, 163, 184, 0.35)" />
              <text
                x="0"
                y="-22"
                textAnchor="middle"
                fill="#38bdf8"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="700"
              >
                BẮC
              </text>
            </g>

            {/* Outer Building Perimeter Wall */}
            <rect
              x="64"
              y="74"
              width={blueprint.width - 128}
              height={blueprint.height - 134}
              rx="6"
              fill="rgba(11, 20, 38, 0.55)"
              stroke="rgba(148, 163, 184, 0.32)"
              strokeWidth="2.5"
            />

            {/* Rooms Layer */}
            {blueprint.rooms.map((room) => {
              const meta = ROOM_KIND_META[room.kind];
              const isSelected = selectedRoomId === room.id;
              const isHovered = hoveredRoomId === room.id;
              const isDropHover = dropHoverRoomId === room.id;
              const roomChars = charsByRoom.get(room.id) || [];

              return (
                <g
                  key={room.id}
                  data-fp-interactive="true"
                  data-testid={`fp-room-${room.id}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Phòng ${room.code} ${room.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (panRef.current.moved || suppressClickRef.current) return;
                    setSelectedRoomId(room.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedRoomId(room.id);
                    }
                  }}
                  onMouseEnter={() => setHoveredRoomId(room.id)}
                  onMouseLeave={() => setHoveredRoomId((cur) => (cur === room.id ? null : cur))}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDropHoverRoomId(room.id);
                  }}
                  onDragLeave={() => setDropHoverRoomId((cur) => (cur === room.id ? null : cur))}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDropHoverRoomId(null);
                    const charId = e.dataTransfer.getData('text/plain');
                    if (charId) {
                      onMoveCharToRoom(charId, location.id, room.id);
                      setSelectedRoomId(room.id);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  {/* Room Fill & Wall Border */}
                  <rect
                    x={room.x}
                    y={room.y}
                    width={room.w}
                    height={room.h}
                    rx="3"
                    fill={
                      isDropHover
                        ? 'rgba(56, 189, 248, 0.28)'
                        : isSelected
                        ? `${meta.stroke}33`
                        : isHovered
                        ? `${meta.stroke}24`
                        : meta.fill
                    }
                    stroke={
                      isDropHover
                        ? '#7dd3fc'
                        : isSelected
                        ? '#38bdf8'
                        : isHovered
                        ? meta.stroke
                        : `${meta.stroke}aa`
                    }
                    strokeWidth={isSelected || isDropHover ? 3 : 1.75}
                  />

                  {/* Selected Corner Reticle Marks */}
                  {isSelected && (
                    <g stroke="#38bdf8" strokeWidth="2.5" fill="none" pointerEvents="none">
                      <path d={`M ${room.x + 6} ${room.y + 18} L ${room.x + 6} ${room.y + 6} L ${room.x + 18} ${room.y + 6}`} />
                      <path d={`M ${room.x + room.w - 18} ${room.y + 6} L ${room.x + room.w - 6} ${room.y + 6} L ${room.x + room.w - 6} ${room.y + 18}`} />
                      <path d={`M ${room.x + 6} ${room.y + room.h - 18} L ${room.x + 6} ${room.y + room.h - 6} L ${room.x + 18} ${room.y + room.h - 6}`} />
                      <path d={`M ${room.x + room.w - 18} ${room.y + room.h - 6} L ${room.x + room.w - 6} ${room.y + room.h - 6} L ${room.x + room.w - 6} ${room.y + room.h - 18}`} />
                    </g>
                  )}

                  {/* Subtle CAD Interior Lines */}
                  {renderRoomSchematics(room)}

                  {/* Room Code & Title */}
                  <text
                    x={room.x + 12}
                    y={room.y + 22}
                    fill={meta.stroke}
                    fontSize="11"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="700"
                    pointerEvents="none"
                  >
                    {room.code}
                  </text>
                  <text
                    x={room.x + 12}
                    y={room.y + 40}
                    fill="#f1f5f9"
                    fontSize={room.kind === 'corridor' ? '12' : '13'}
                    fontFamily="Inter, sans-serif"
                    fontWeight="600"
                    pointerEvents="none"
                  >
                    {room.name.length > Math.floor(room.w / 7.6)
                      ? `${room.name.slice(0, Math.max(10, Math.floor(room.w / 7.6) - 1))}…`
                      : room.name}
                  </text>

                  {/* Character Count Badge on Room Corner */}
                  {roomChars.length > 0 && (
                    <g
                      transform={`translate(${room.x + room.w - 32}, ${room.y + 10})`}
                      pointerEvents="none"
                    >
                      <rect
                        width="22"
                        height="18"
                        rx="4"
                        fill="#07101f"
                        stroke="#38bdf8"
                        strokeWidth="1.2"
                      />
                      <text
                        x="11"
                        y="12.5"
                        textAnchor="middle"
                        fill="#7dd3fc"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="700"
                      >
                        {roomChars.length}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Architectural Doors */}
            {blueprint.doors.map((door, idx) => {
              const mx = (door.x1 + door.x2) / 2;
              const my = (door.y1 + door.y2) / 2;
              return (
                <g key={idx} pointerEvents="none">
                  {/* Door threshold clearing */}
                  <line
                    x1={door.x1}
                    y1={door.y1}
                    x2={door.x2}
                    y2={door.y2}
                    stroke="#07101f"
                    strokeWidth="6"
                  />
                  {/* Door leaf line */}
                  <line
                    x1={door.x1}
                    y1={door.y1}
                    x2={door.x2}
                    y2={door.y2}
                    stroke={door.locked ? '#f59e0b' : '#38bdf8'}
                    strokeWidth="2.5"
                    strokeDasharray={door.locked ? '4 2' : undefined}
                  />
                  {door.locked && (
                    <circle
                      cx={mx}
                      cy={my}
                      r="5"
                      fill="#07101f"
                      stroke="#f59e0b"
                      strokeWidth="1.6"
                    />
                  )}
                </g>
              );
            })}

            {/* Scale Bar & Footer Legend inside Blueprint */}
            <g transform={`translate(64, ${blueprint.height - 34})`} pointerEvents="none">
              <line x1="0" y1="0" x2="100" y2="0" stroke="rgba(148, 163, 184, 0.55)" strokeWidth="1.5" />
              <line x1="0" y1="-5" x2="0" y2="5" stroke="rgba(148, 163, 184, 0.55)" strokeWidth="1.5" />
              <line x1="50" y1="-3" x2="50" y2="3" stroke="rgba(148, 163, 184, 0.55)" strokeWidth="1.2" />
              <line x1="100" y1="-5" x2="100" y2="5" stroke="rgba(148, 163, 184, 0.55)" strokeWidth="1.5" />
              <text
                x="112"
                y="4"
                fill="rgba(148, 163, 184, 0.7)"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                0m — 10m — 20m · CỬA XANH: TỰ DO · CỬA VÀNG: KHÓA SINH TRẮC
              </text>
            </g>
          </svg>

          {/* Interactive Character Tokens Overlay inside Rooms */}
          {blueprint.rooms.map((room) => {
            const roomChars = charsByRoom.get(room.id) || [];
            if (roomChars.length === 0) return null;
            return (
              <div
                key={`tokens-${room.id}`}
                data-fp-interactive="true"
                style={{
                  left: room.x + 10,
                  top: room.y + Math.min(54, room.h - 46),
                  maxWidth: Math.max(80, room.w - 20),
                }}
                className="absolute flex items-center flex-wrap gap-1.5 pointer-events-auto"
              >
                {roomChars.map((c) => {
                  const caste = getVisibleCaste(c, gmMode);
                  const ring = getCasteRingColor(caste);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      data-testid={`fp-char-${c.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (panRef.current.moved || suppressClickRef.current) return;
                        setSelectedRoomId(room.id);
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        onOpenDossier(c.id);
                      }}
                      title={`${c.name} (${caste}) — Nhấn để xem phòng, nhấn đúp để mở hồ sơ`}
                      className="flex items-center gap-1.5 pr-2 pl-1 py-0.5 rounded-full bg-[#091226]/95 border border-slate-700 hover:border-cyan-400 transition-colors shadow-md cursor-pointer"
                    >
                      <div
                        className="w-6 h-6 rounded-full bg-[#111b36] overflow-hidden flex items-center justify-center text-[9px] font-bold text-slate-100 shrink-0"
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
                      <span className="text-[11px] font-semibold text-slate-100 truncate max-w-[95px]">
                        {c.name.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
          </div>
        </div>

        {/* Bottom Controls & Room Kind Legend */}
        <div
          data-fp-interactive="true"
          data-fp-hud="true"
          className="absolute bottom-2.5 left-2.5 right-2.5 sm:bottom-3 sm:left-3 sm:right-3 z-10 flex items-center justify-between gap-2 pointer-events-none"
        >
          <div className="flex items-center gap-0.5 sm:gap-1 bg-[#0b1224]/95 border border-slate-700/80 p-1 rounded-lg pointer-events-auto shrink-0">
            <button
              type="button"
              onClick={() => zoomBlueprint(1.2)}
              aria-label="Phóng to sơ đồ 2D"
              className="p-1 sm:p-1.5 rounded text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <span
              data-testid="floorplan-zoom-percent"
              className="px-1 font-mono tabular-nums text-[11px] font-medium text-cyan-300 select-none min-w-[36px] text-center"
            >
              {Math.round(cam.scale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => zoomBlueprint(0.82)}
              aria-label="Thu nhỏ sơ đồ 2D"
              className="p-1 sm:p-1.5 rounded text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Căn giữa sơ đồ 2D"
              onClick={() => resetCamera(true)}
              className="px-1.5 sm:px-2 py-1 rounded text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Căn giữa</span>
            </button>
          </div>

          <div className="hidden lg:flex bg-[#0b1224]/95 border border-slate-700/80 px-3 py-1.5 rounded-lg text-[11px] items-center gap-3 text-slate-300 pointer-events-auto flex-wrap">
            {presentRoomKinds.map((kind) => {
              const meta = ROOM_KIND_META[kind];
              return (
                <span key={kind} className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-xs inline-block"
                    style={{ backgroundColor: meta.stroke }}
                  />
                  <span>{meta.label}</span>
                </span>
              );
            })}
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Lock className="w-3 h-3" />
              <span>Khóa sinh trắc</span>
            </span>
          </div>
        </div>
      </section>

      {/* Mobile Backdrop Scrim for Room Inspector */}
      {selectedRoom && (
        <div
          onClick={() => setSelectedRoomId(null)}
          aria-hidden="true"
          className="md:hidden absolute inset-0 z-20 bg-slate-950/50"
        />
      )}

      {/* Right Room Inspector Drawer (Desktop side panel, Mobile 54vh bottom sheet) */}
      {selectedRoom && (
        <aside
          data-testid="floorplan-room-drawer"
          aria-label={`Chi tiết phòng ${selectedRoom.name}`}
          className="w-96 shrink-0 bg-[#0b1224] border-l border-slate-800 flex flex-col z-30 max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:top-auto max-md:w-full max-md:max-w-none max-md:max-h-[54vh] max-md:rounded-t-2xl max-md:border-l-0 max-md:border-t max-md:border-slate-700 max-md:shadow-2xl bottom-sheet-enter md:map-drawer-enter overflow-hidden"
        >
          <div className="md:hidden pt-2 pb-0.5 bg-[#0f182e] flex justify-center shrink-0">
            <span className="w-10 h-1 rounded-full bg-slate-600/80" aria-hidden="true" />
          </div>
          <div className="px-4 py-3 md:p-4 border-b border-slate-800 flex items-start justify-between gap-3 bg-[#0f182e] shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-mono">
                <span style={{ color: ROOM_KIND_META[selectedRoom.kind].stroke }} className="font-bold">
                  {selectedRoom.code}
                </span>
                <span className="text-slate-600">·</span>
                <span className={ROOM_KIND_META[selectedRoom.kind].badgeText}>
                  {ROOM_KIND_META[selectedRoom.kind].label}
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-bold text-slate-50 mt-0.5 leading-snug">
                {selectedRoom.name}
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                {location.icon} {location.name}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedRoomId(null)}
              aria-label="Đóng bảng chi tiết phòng"
              className="p-1.5 rounded border border-slate-700 text-slate-400 hover:text-white hover:border-slate-500 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Location Illustration Card */}
            <LocationIllustration
              location={location}
              compact
              onExpand={() => setLightboxOpen(true)}
              onUploadImage={(dataUrl) => onUpdateLocImage(location.id, dataUrl)}
              onResetImage={() => onUpdateLocImage(location.id, undefined)}
            />

            {/* Access Rule Box */}
            <div className="p-3 rounded-lg bg-[#080f1e] border border-slate-800">
              <div className="text-[11px] font-semibold text-amber-300 flex items-center gap-1.5 mb-1">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Quy định Phân khu &amp; Ra vào</span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">{selectedRoom.accessRule}</p>
            </div>

            {/* Room Description */}
            <div>
              <h3 className="text-xs font-semibold text-cyan-300 mb-1.5">Mô tả Không gian</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{selectedRoom.desc}</p>
            </div>

            {/* Room Features / Equipment */}
            {selectedRoom.features && selectedRoom.features.length > 0 && (
              <div className="pt-3 border-t border-slate-800/80">
                <h3 className="text-xs font-semibold text-cyan-300 mb-2">
                  Trang thiết bị &amp; Chi tiết Nội khu
                </h3>
                <ul className="space-y-1 text-xs text-slate-300">
                  {selectedRoom.features.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-cyan-400 mt-0.5">▪</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Characters in this Room */}
            <div className="pt-3 border-t border-slate-800/80">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-cyan-300">
                  Nhân vật trong phòng ({selectedRoomChars.length})
                </h3>
                <button
                  type="button"
                  onClick={() => onOpenCharEditor(null, location.id)}
                  className="px-2 py-1 rounded border border-cyan-500/50 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <UserPlus className="w-3 h-3" />
                  <span>Tạo mới</span>
                </button>
              </div>

              {/* Relocate character directly into this room */}
              <div className="flex items-center gap-1.5 mb-3">
                <select
                  data-testid="fp-move-char-select"
                  value={moveSelectCharId}
                  onChange={(e) => setMoveSelectCharId(e.target.value)}
                  aria-label="Chọn nhân vật đưa vào phòng này"
                  className="flex-1 bg-[#070b16] border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
                >
                  <option value="">-- Đưa nhân vật vào phòng này --</option>
                  {availableToMove.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({getVisibleCaste(c, gmMode)})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  data-testid="fp-move-char-btn"
                  disabled={!moveSelectCharId}
                  onClick={() => {
                    if (moveSelectCharId) {
                      onMoveCharToRoom(moveSelectCharId, location.id, selectedRoom.id);
                      setMoveSelectCharId('');
                    }
                  }}
                  className="px-2.5 py-1.5 rounded border border-amber-500/60 bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-40 text-amber-200 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
                >
                  Đặt vào
                </button>
              </div>

              <div className="space-y-2">
                {selectedRoomChars.length === 0 ? (
                  <p className="text-xs text-slate-500 py-1.5">
                    Phòng hiện đang trống. Bạn có thể chọn nhân vật ở trên hoặc kéo thả trực tiếp từ thanh bên trái vào sơ đồ 2D.
                  </p>
                ) : (
                  selectedRoomChars.map((c) => {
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

            {/* Quick Room Directory */}
            <div className="pt-3 border-t border-slate-800/80">
              <h3 className="text-xs font-semibold text-slate-300 mb-2">
                Danh sách Phòng trong Khu ({blueprint.rooms.length})
              </h3>
              <div className="space-y-1">
                {blueprint.rooms.map((r) => {
                  const cnt = (charsByRoom.get(r.id) || []).length;
                  const active = r.id === selectedRoom.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setSelectedRoomId(r.id)}
                      className={`w-full text-left flex items-center justify-between gap-2 px-2.5 py-1.5 rounded text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-cyan-500/15 border border-cyan-500/45 text-cyan-200'
                          : 'bg-[#080f1e] border border-slate-800/80 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span className="truncate">
                        <span
                          className="font-mono text-[10px] mr-1.5 font-semibold"
                          style={{ color: ROOM_KIND_META[r.kind].stroke }}
                        >
                          {r.code}
                        </span>
                        {r.name}
                      </span>
                      {cnt > 0 && (
                        <span className="font-mono tabular-nums text-[11px] text-cyan-400 shrink-0">
                          {cnt}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>
      )}

      <LocationLightboxModal
        location={lightboxOpen ? location : null}
        onUploadImage={onUpdateLocImage}
        onResetImage={(locId) => onUpdateLocImage(locId, undefined)}
        onClose={() => setLightboxOpen(false)}
      />
    </>
  );
};
