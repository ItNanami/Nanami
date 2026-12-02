import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BedDouble,
  BookOpen,
  Box,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Cpu,
  Database,
  Eye,
  EyeOff,
  Globe,
  Map as MapIcon,
  Network,
  Plus,
  Shield,
  Users,
} from 'lucide-react';
import type { ChronosState, ViewMode } from '../types/world';
import { FORTUNE_TABLE } from '../data/defaultWorld';

interface TopHeaderProps {
  activeView: ViewMode;
  onChangeView: (view: ViewMode) => void;
  chronos: ChronosState;
  gmMode: boolean;
  onToggleGmMode: () => void;
  onOpenChronos: () => void;
  onOpenAddChar: () => void;
  onOpenDataIO: () => void;
  stats: {
    locations: number;
    characters: number;
    factions: number;
  };
}

interface NavScrollMetrics {
  hasOverflow: boolean;
  canScrollLeft: boolean;
  canScrollRight: boolean;
  thumbWidthPct: number;
  thumbLeftPct: number;
}

const NAV_ITEMS: { id: ViewMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'map', label: 'Bản đồ', icon: MapIcon },
  { id: 'map3d', label: 'Bản đồ 3D', icon: Box },
  { id: 'roster', label: 'Hồ sơ NV', icon: Users },
  { id: 'starnet', label: 'Tinh Võng', icon: Globe },
  { id: 'bedrooms', label: 'Phòng Ngủ', icon: BedDouble },
  { id: 'mecha', label: 'Cơ Giáp', icon: Cpu },
  { id: 'relations', label: 'Quan hệ', icon: Network },
  { id: 'factions', label: 'Thế lực', icon: Shield },
  { id: 'appendix', label: 'Phụ lục', icon: BookOpen },
];

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeView,
  onChangeView,
  chronos,
  gmMode,
  onToggleGmMode,
  onOpenChronos,
  onOpenAddChar,
  onOpenDataIO,
  stats,
}) => {
  const shortPhase = chronos.phase.split(' ')[0];
  const fortuneInfo = chronos.fortune ? FORTUNE_TABLE[chronos.fortune] : null;

  const navRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const activeBtnRef = useRef<HTMLButtonElement | null>(null);
  const isDraggingTrackRef = useRef(false);

  const [scrollMetrics, setScrollMetrics] = useState<NavScrollMetrics>({
    hasOverflow: false,
    canScrollLeft: false,
    canScrollRight: false,
    thumbWidthPct: 100,
    thumbLeftPct: 0,
  });

  const updateScrollMetrics = useCallback(() => {
    const el = navRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    const maxScroll = Math.max(0, scrollWidth - clientWidth);
    const hasOverflow = maxScroll > 4;

    if (!hasOverflow) {
      setScrollMetrics((prev) =>
        !prev.hasOverflow && prev.thumbWidthPct === 100 && prev.thumbLeftPct === 0
          ? prev
          : {
              hasOverflow: false,
              canScrollLeft: false,
              canScrollRight: false,
              thumbWidthPct: 100,
              thumbLeftPct: 0,
            },
      );
      return;
    }

    const rawThumbWidth = (clientWidth / scrollWidth) * 100;
    const thumbWidthPct = Math.max(20, Math.min(85, rawThumbWidth));
    const progress = Math.max(0, Math.min(1, scrollLeft / maxScroll));
    const thumbLeftPct = progress * (100 - thumbWidthPct);

    setScrollMetrics({
      hasOverflow: true,
      canScrollLeft: scrollLeft > 3,
      canScrollRight: scrollLeft < maxScroll - 3,
      thumbWidthPct,
      thumbLeftPct,
    });
  }, []);

  useEffect(() => {
    const el = navRef.current;
    if (!el) return;

    const rafId = window.requestAnimationFrame(updateScrollMetrics);
    window.addEventListener('resize', updateScrollMetrics);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateScrollMetrics);
      observer.observe(el);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateScrollMetrics);
      observer?.disconnect();
    };
  }, [updateScrollMetrics]);

  useEffect(() => {
    const btn = activeBtnRef.current;
    if (btn && typeof btn.scrollIntoView === 'function') {
      btn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }
    const timer = window.setTimeout(updateScrollMetrics, 240);
    return () => window.clearTimeout(timer);
  }, [activeView, updateScrollMetrics]);

  const scrollNavBy = useCallback((direction: -1 | 1) => {
    const el = navRef.current;
    if (!el) return;
    const step = Math.max(140, Math.round(el.clientWidth * 0.65));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  }, []);

  const handleNavWheel = useCallback((e: React.WheelEvent<HTMLElement>) => {
    const el = navRef.current;
    if (!el || el.scrollWidth <= el.clientWidth + 4) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      el.scrollLeft += e.deltaY;
    }
  }, []);

  const scrollToTrackClientX = useCallback((clientX: number) => {
    const navEl = navRef.current;
    const trackEl = trackRef.current;
    if (!navEl || !trackEl) return;
    const rect = trackEl.getBoundingClientRect();
    if (rect.width <= 0) return;
    const maxScroll = Math.max(0, navEl.scrollWidth - navEl.clientWidth);
    if (maxScroll <= 0) return;

    const thumbFrac = Math.max(0.2, Math.min(0.85, navEl.clientWidth / navEl.scrollWidth));
    const thumbPx = rect.width * thumbFrac;
    const usablePx = Math.max(1, rect.width - thumbPx);
    const localX = clientX - rect.left - thumbPx / 2;
    const ratio = Math.max(0, Math.min(1, localX / usablePx));
    navEl.scrollLeft = ratio * maxScroll;
  }, []);

  const handleTrackPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      isDraggingTrackRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      scrollToTrackClientX(e.clientX);
    },
    [scrollToTrackClientX],
  );

  const handleTrackPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDraggingTrackRef.current) return;
      scrollToTrackClientX(e.clientX);
    },
    [scrollToTrackClientX],
  );

  const handleTrackPointerEnd = useCallback(() => {
    isDraggingTrackRef.current = false;
  }, []);

  const scrollProgressPct =
    scrollMetrics.thumbWidthPct < 100
      ? Math.round((scrollMetrics.thumbLeftPct / (100 - scrollMetrics.thumbWidthPct)) * 100)
      : 0;

  return (
    <div data-testid="top-header-shell" className="shrink-0 z-40">
      {/* Primary Top Bar (compact 2-row on mobile < md, 3-zone 1-row on desktop md+) */}
      <header className="py-1.5 md:py-0 md:h-14 bg-[#090f1e] border-b border-slate-800 px-2.5 sm:px-4 lg:px-6 flex flex-wrap md:flex-nowrap items-center justify-between gap-y-1.5 gap-x-2 md:gap-6">
        {/* Zone 1: Clean Brand Wordmark */}
        <div className="flex items-center gap-2 whitespace-nowrap shrink-0 min-w-0">
          <span
            className="w-7 h-7 md:w-8 md:h-8 rounded-lg border border-cyan-500/50 bg-cyan-500/10 text-cyan-300 flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <Compass className="w-3.5 h-3.5 md:w-4 md:h-4" />
          </span>
          <span className="text-[13px] sm:text-sm lg:text-base font-bold tracking-tight text-slate-50 whitespace-nowrap">
            <span className="hidden sm:inline">Đế Tinh Quang Não</span>
            <span className="sm:hidden">Quang Não</span>
          </span>
        </div>

        {/* Zone 2: Clean Single-Line Navigation Links + Mobile Horizontal Scroll Bar */}
        <div className="order-last md:order-none w-full md:w-auto pt-1.5 md:pt-0 border-t border-slate-800/70 md:border-t-0 min-w-0">
          <div className="relative flex items-center gap-1 min-w-0">
            {/* Mobile Left Scroll Trigger */}
            {scrollMetrics.hasOverflow && (
              <button
                type="button"
                onClick={() => scrollNavBy(-1)}
                disabled={!scrollMetrics.canScrollLeft}
                aria-label="Cuộn thanh mục sang trái"
                className={`md:hidden shrink-0 w-6 h-7 rounded-md border flex items-center justify-center transition-colors ${
                  scrollMetrics.canScrollLeft
                    ? 'border-cyan-500/45 bg-[#0b152b] text-cyan-300 hover:bg-cyan-500/15 cursor-pointer'
                    : 'border-slate-800/80 bg-[#070c18]/70 text-slate-600 cursor-default'
                }`}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Scrollable Navigation Strip with Edge Fades */}
            <div className="relative flex-1 min-w-0 overflow-hidden">
              <div
                aria-hidden="true"
                className={`md:hidden pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-[#090f1e] to-transparent z-10 transition-opacity duration-150 ${
                  scrollMetrics.canScrollLeft ? 'opacity-100' : 'opacity-0'
                }`}
              />
              <nav
                id="main-nav-list"
                ref={navRef}
                aria-label="Điều hướng chính"
                onScroll={updateScrollMetrics}
                onWheel={handleNavWheel}
                className="flex items-center gap-1 overflow-x-auto no-scrollbar touch-scroll-x"
              >
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      ref={isActive ? activeBtnRef : null}
                      type="button"
                      onClick={() => onChangeView(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`px-2 sm:px-2.5 py-1 md:py-1.5 rounded-md text-[11px] sm:text-xs lg:text-[13px] font-medium transition-colors duration-150 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                        isActive
                          ? 'bg-cyan-500/15 text-cyan-300'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
              <div
                aria-hidden="true"
                className={`md:hidden pointer-events-none absolute inset-y-0 right-0 w-5 bg-gradient-to-l from-[#090f1e] to-transparent z-10 transition-opacity duration-150 ${
                  scrollMetrics.canScrollRight ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </div>

            {/* Mobile Right Scroll Trigger */}
            {scrollMetrics.hasOverflow && (
              <button
                type="button"
                onClick={() => scrollNavBy(1)}
                disabled={!scrollMetrics.canScrollRight}
                aria-label="Cuộn thanh mục sang phải"
                className={`md:hidden shrink-0 w-6 h-7 rounded-md border flex items-center justify-center transition-colors ${
                  scrollMetrics.canScrollRight
                    ? 'border-cyan-500/45 bg-[#0b152b] text-cyan-300 hover:bg-cyan-500/15 cursor-pointer'
                    : 'border-slate-800/80 bg-[#070c18]/70 text-slate-600 cursor-default'
                }`}
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Mobile Always-Visible Interactive Horizontal Scrollbar ("Thanh lướt mục") */}
          {scrollMetrics.hasOverflow && (
            <div
              ref={trackRef}
              data-testid="mobile-nav-scrollbar"
              role="scrollbar"
              aria-controls="main-nav-list"
              aria-orientation="horizontal"
              aria-label="Thanh lướt mục điều hướng"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={scrollProgressPct}
              onPointerDown={handleTrackPointerDown}
              onPointerMove={handleTrackPointerMove}
              onPointerUp={handleTrackPointerEnd}
              onPointerCancel={handleTrackPointerEnd}
              className="md:hidden mt-1 py-1 cursor-ew-resize select-none touch-none"
            >
              <div className="relative h-1.5 w-full rounded-full bg-slate-800/95 border border-slate-700/70 overflow-hidden">
                <div
                  data-testid="mobile-nav-scrollbar-thumb"
                  style={{
                    width: `${scrollMetrics.thumbWidthPct}%`,
                    left: `${scrollMetrics.thumbLeftPct}%`,
                  }}
                  className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-cyan-400 to-sky-300 shadow-[0_0_8px_rgba(56,189,248,0.65)]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Zone 3: Mobile Compact Utility Triggers + Primary Action */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Mobile-only compact operational buttons (replaces the full 3rd row on < md) */}
          <button
            type="button"
            onClick={onOpenChronos}
            aria-label="Quản lý Thời gian và Khí vận"
            title="Quản lý Thời gian & Khí vận 1D10"
            className="md:hidden px-2 py-1 rounded-md border border-slate-700/80 bg-[#070c18] hover:border-amber-400/70 text-[11px] text-slate-200 font-mono tabular-nums inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <Clock className="w-3 h-3 text-amber-400 shrink-0" />
            <span>N{chronos.day}</span>
          </button>

          <button
            type="button"
            onClick={onToggleGmMode}
            aria-pressed={gmMode}
            aria-label={gmMode ? 'Tắt chế độ GM Toàn tri' : 'Bật chế độ GM Toàn tri'}
            title={gmMode ? 'Chế độ GM (Toàn tri)' : 'Chế độ Công khai'}
            className={`md:hidden p-1.5 rounded-md border transition-colors cursor-pointer ${
              gmMode
                ? 'border-purple-500/80 bg-purple-500/20 text-purple-200'
                : 'border-slate-700/80 bg-[#070c18] text-slate-300 hover:text-white'
            }`}
          >
            {gmMode ? <Eye className="w-3.5 h-3.5 text-purple-300" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
          </button>

          <button
            type="button"
            onClick={onOpenDataIO}
            aria-label="Quản lý Dữ liệu và Sao lưu"
            title="Dữ liệu & Sao lưu"
            className="md:hidden p-1.5 rounded-md border border-slate-700/80 bg-[#070c18] hover:border-cyan-500/70 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <Database className="w-3.5 h-3.5 text-cyan-400" />
          </button>

          <button
            type="button"
            onClick={onOpenAddChar}
            className="px-2.5 sm:px-3.5 py-1 sm:py-2 rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[11px] sm:text-xs lg:text-sm font-semibold transition-colors duration-150 inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Thêm Nhân vật</span>
            <span className="sm:hidden">Thêm NV</span>
          </button>
        </div>
      </header>

      {/* Secondary Operational Utility Ribbon (Desktop & Tablet md+ only) */}
      <div className="hidden md:flex h-10 bg-[#0b1224] border-b border-slate-800/80 px-3 sm:px-4 lg:px-6 items-center justify-between gap-3 sm:gap-4 text-xs overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-4 text-slate-400 whitespace-nowrap shrink-0 font-mono tabular-nums">
          <span>
            <strong className="text-slate-200">{stats.locations}</strong> địa danh
          </span>
          <span aria-hidden="true" className="text-slate-700">·</span>
          <span>
            <strong className="text-slate-200">{stats.characters}</strong> nhân vật
          </span>
          <span aria-hidden="true" className="text-slate-700">·</span>
          <span>
            <strong className="text-slate-200">{stats.factions}</strong> thế lực
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenChronos}
            title="Quản lý Thời gian & Khí vận 1D10"
            className="px-2.5 py-1 rounded border border-slate-700/80 bg-[#070c18] hover:border-amber-400/70 text-slate-200 font-mono tabular-nums transition-colors duration-150 inline-flex items-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              Ngày {chronos.day} · {chronos.season} · {shortPhase}
            </span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="text-amber-300 font-semibold">
              {fortuneInfo ? fortuneInfo.label : 'Chưa gieo 1D10'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleGmMode}
            aria-pressed={gmMode}
            title="Bật/Tắt chế độ soi thân phận ngụy trang, Trùng tộc và bí mật"
            className={`px-2.5 py-1 rounded border text-xs font-medium transition-colors duration-150 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 ${
              gmMode
                ? 'border-purple-500/80 bg-purple-500/20 text-purple-200'
                : 'border-slate-700/80 bg-[#070c18] text-slate-300 hover:border-slate-500 hover:text-white'
            }`}
          >
            {gmMode ? <Eye className="w-3.5 h-3.5 text-purple-300" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
            <span>{gmMode ? 'Chế độ GM (Toàn tri)' : 'Công khai'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenDataIO}
            className="px-2.5 py-1 rounded border border-slate-700/80 bg-[#070c18] hover:border-cyan-500/70 text-slate-300 hover:text-white text-xs font-medium transition-colors duration-150 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <Database className="w-3.5 h-3.5 text-cyan-400" />
            <span>Dữ liệu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
