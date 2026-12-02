import React, { useEffect, useMemo, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  LayoutGrid,
  Maximize2,
  RotateCcw,
  X,
} from 'lucide-react';
import type { MapLocation } from '../types/world';
import { getLocationArtSpec, type LocationArtSpec } from '../data/locationIllustrations';
import { compressImageFile } from '../utils/worldLogic';

interface ConceptArtworkFrameProps {
  src: string;
  alt: string;
  spec: LocationArtSpec;
  isCustomUpload: boolean;
}

const ConceptArtworkFrame: React.FC<ConceptArtworkFrameProps> = ({
  src,
  alt,
  spec,
  isCustomUpload,
}) => {
  const imgStyle: React.CSSProperties = isCustomUpload
    ? {}
    : {
        objectPosition: `${spec.focalX}% ${spec.focalY}%`,
        transformOrigin: `${spec.focalX}% ${spec.focalY}%`,
        transform: `scale(${spec.zoom})`,
        filter: spec.cssFilter,
      };

  return (
    <>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        style={imgStyle}
        className="w-full h-full object-cover select-none"
      />

      {/* Subtle atmospheric color-grade glow tailored to each area */}
      {!isCustomUpload && spec.tintOpacity > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at ${spec.focalX}% ${spec.focalY}%, transparent 28%, ${spec.tintColor} 140%)`,
            opacity: spec.tintOpacity,
          }}
        />
      )}

      {/* Subtle corner viewfinder framing ticks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 opacity-40"
      >
        <span
          className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l"
          style={{ borderColor: spec.accent }}
        />
        <span
          className="absolute top-0 right-0 w-2.5 h-2.5 border-t border-r"
          style={{ borderColor: spec.accent }}
        />
        <span
          className="absolute bottom-0 left-0 w-2.5 h-2.5 border-b border-l"
          style={{ borderColor: spec.accent }}
        />
        <span
          className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r"
          style={{ borderColor: spec.accent }}
        />
      </div>
    </>
  );
};

interface LocationIllustrationProps {
  location: MapLocation;
  compact?: boolean;
  hideCaption?: boolean;
  onExpand?: () => void;
  onUploadImage?: (dataUrl: string) => void;
  onResetImage?: () => void;
}

export const LocationIllustration: React.FC<LocationIllustrationProps> = ({
  location,
  hideCaption = false,
  onExpand,
  onUploadImage,
  onResetImage,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const spec = useMemo(() => getLocationArtSpec(location), [location]);
  const isCustomUpload = Boolean(location.imageUrl);
  const activeImgSrc = location.imageUrl || spec.rasterUrl;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUploadImage) return;
    try {
      const compressed = await compressImageFile(file, 960, 0.84);
      onUploadImage(compressed);
    } catch {
      // Ignore unreadable file silently
    }
  };

  return (
    <div
      data-testid="location-illustration-card"
      className="group relative w-full shrink-0 overflow-hidden rounded-lg border border-slate-700/80 bg-[#060912] aspect-[16/9]"
    >
      <ConceptArtworkFrame
        src={activeImgSrc}
        alt={`Ảnh minh họa ${location.name}`}
        spec={spec}
        isCustomUpload={isCustomUpload}
      />

      {/* Bottom atmospheric gradient for readable title/caption */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#060912]/95 via-[#060912]/55 to-transparent" />

      {/* Top-left scene label */}
      <div className="pointer-events-none absolute top-2 left-2.5 flex items-center gap-1.5">
        <span
          className="text-[10px] font-mono font-semibold tracking-wider px-1.5 py-0.5 rounded bg-[#060912]/80 border border-slate-700/70 backdrop-blur-sm"
          style={{ color: spec.accent }}
        >
          {spec.styleTag}
        </span>
      </div>

      {/* Top-right interactive actions */}
      {(onExpand || onUploadImage) && (
        <div className="absolute top-2 right-2 flex items-center gap-1">
          {onUploadImage && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                title="Tải ảnh minh họa riêng cho khu vực này"
                aria-label="Tải ảnh minh họa riêng"
                className="p-1.5 rounded-md bg-[#060912]/85 border border-slate-700/80 text-slate-200 hover:border-cyan-400 hover:text-cyan-200 transition-colors cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          {location.imageUrl && onResetImage && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onResetImage();
              }}
              title="Khôi phục ảnh minh họa mặc định"
              aria-label="Khôi phục ảnh minh họa mặc định"
              className="p-1.5 rounded-md bg-[#060912]/85 border border-slate-700/80 text-slate-300 hover:border-amber-400 hover:text-amber-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
          {onExpand && (
            <button
              type="button"
              data-testid="expand-illustration-btn"
              onClick={(e) => {
                e.stopPropagation();
                onExpand();
              }}
              title="Xem ảnh minh họa phóng to"
              aria-label="Xem ảnh minh họa phóng to"
              className="p-1.5 rounded-md bg-[#060912]/85 border border-slate-700/80 text-slate-200 hover:border-cyan-400 hover:text-cyan-200 transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Bottom caption */}
      {!hideCaption ? (
        <button
          type="button"
          onClick={onExpand}
          disabled={!onExpand}
          className={`absolute inset-x-0 bottom-0 px-3 py-2 text-left ${
            onExpand ? 'cursor-pointer' : 'cursor-default'
          }`}
        >
          <p className="text-[11px] text-slate-200 leading-snug line-clamp-2">{spec.caption}</p>
        </button>
      ) : onExpand ? (
        <button
          type="button"
          onClick={onExpand}
          aria-label={`Xem chi tiết ${location.name}`}
          className="absolute inset-0 cursor-pointer"
        />
      ) : null}
    </div>
  );
};

interface LocationLightboxModalProps {
  location: MapLocation | null;
  siblings?: MapLocation[];
  onSelectLocation?: (locId: string) => void;
  onOpen2D?: (locId: string) => void;
  onUploadImage?: (locId: string, dataUrl: string) => void;
  onResetImage?: (locId: string) => void;
  onClose: () => void;
}

export const LocationLightboxModal: React.FC<LocationLightboxModalProps> = ({
  location,
  siblings = [],
  onSelectLocation,
  onOpen2D,
  onUploadImage,
  onResetImage,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!location) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (siblings.length > 1 && onSelectLocation) {
        const idx = siblings.findIndex((s) => s.id === location.id);
        if (idx === -1) return;
        if (e.key === 'ArrowRight') {
          onSelectLocation(siblings[(idx + 1) % siblings.length].id);
        } else if (e.key === 'ArrowLeft') {
          onSelectLocation(siblings[(idx - 1 + siblings.length) % siblings.length].id);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [location, siblings, onSelectLocation, onClose]);

  if (!location) return null;

  const spec = getLocationArtSpec(location);
  const isCustomUpload = Boolean(location.imageUrl);
  const activeImgSrc = location.imageUrl || spec.rasterUrl;
  const siblingIdx = siblings.findIndex((s) => s.id === location.id);
  const canBrowse = siblings.length > 1 && siblingIdx !== -1 && Boolean(onSelectLocation);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUploadImage) return;
    try {
      const compressed = await compressImageFile(file, 960, 0.84);
      onUploadImage(location.id, compressed);
    } catch {
      // ignore
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Ảnh minh họa ${location.name}`}
      data-testid="illustration-lightbox"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-[#0a1122] border border-slate-700 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        <div className="px-4 py-3 border-b border-slate-800 bg-[#0e172d] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-mono">
              <span style={{ color: spec.accent }}>{spec.styleTag}</span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-400">Tầng {location.layer}</span>
              {canBrowse && (
                <>
                  <span className="text-slate-600">·</span>
                  <span className="text-slate-400 tabular-nums">
                    {siblingIdx + 1} / {siblings.length}
                  </span>
                </>
              )}
            </div>
            <h2 className="text-base font-bold text-slate-50 truncate mt-0.5">
              {location.icon} {location.name}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onUploadImage && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-md border border-slate-700 bg-[#080d1a] hover:border-cyan-400 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5 text-cyan-300" />
                  <span className="hidden sm:inline">Đổi ảnh</span>
                </button>
              </>
            )}
            {location.imageUrl && onResetImage && (
              <button
                type="button"
                onClick={() => onResetImage(location.id)}
                className="px-2.5 py-1.5 rounded-md border border-slate-700 bg-[#080d1a] hover:border-amber-400 text-slate-300 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Mặc định</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng ảnh minh họa"
              className="p-1.5 rounded-md border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Full 16:9 Art Stage */}
        <div className="relative w-full aspect-[16/9] bg-[#060912] overflow-hidden">
          <ConceptArtworkFrame
            src={activeImgSrc}
            alt={`Ảnh minh họa ${location.name}`}
            spec={spec}
            isCustomUpload={isCustomUpload}
          />

          {canBrowse && (
            <>
              <button
                type="button"
                onClick={() =>
                  onSelectLocation!(siblings[(siblingIdx - 1 + siblings.length) % siblings.length].id)
                }
                aria-label="Khu vực trước"
                className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-[#060912]/80 border border-slate-600/80 text-slate-100 hover:border-cyan-400 hover:text-cyan-200 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => onSelectLocation!(siblings[(siblingIdx + 1) % siblings.length].id)}
                aria-label="Khu vực tiếp theo"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-[#060912]/80 border border-slate-600/80 text-slate-100 hover:border-cyan-400 hover:text-cyan-200 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
        </div>

        <div className="p-4 bg-[#080d1a] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-cyan-200">{spec.caption}</p>
            {location.desc && (
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">{location.desc}</p>
            )}
          </div>
          {onOpen2D && location.layer >= 2 && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpen2D(location.id);
              }}
              className="px-3.5 py-2 rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Mở Sơ đồ 2D</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface LayerGalleryModalProps {
  isOpen: boolean;
  title: string;
  locations: MapLocation[];
  allLocations: MapLocation[];
  onClose: () => void;
  onSelectLoc: (locId: string) => void;
  onDrillOrOpen2D: (loc: MapLocation, hasChildren: boolean) => void;
}

export const LayerGalleryModal: React.FC<LayerGalleryModalProps> = ({
  isOpen,
  title,
  locations,
  allLocations,
  onClose,
  onSelectLoc,
  onDrillOrOpen2D,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Thư viện ảnh minh họa ${title}`}
      data-testid="layer-gallery-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl max-h-[90vh] bg-[#0a1122] border border-slate-700 rounded-xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-slate-800 bg-[#0e172d] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-cyan-300">
              Thư viện Ảnh Minh Họa · {title} ({locations.length} khu vực)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Nhấp vào từng ảnh để xem chi tiết trên bản đồ hoặc mở thẳng Sơ đồ 2D nội khu.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thư viện ảnh"
            className="p-1.5 rounded-md border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
            {locations.map((loc) => {
              const hasChildren = allLocations.some((x) => x.parentId === loc.id);
              return (
                <div
                  key={loc.id}
                  className="rounded-lg border border-slate-800 bg-[#0e162a] hover:border-cyan-500/60 transition-colors overflow-hidden flex flex-col"
                >
                  <LocationIllustration
                    location={loc}
                    compact
                    hideCaption
                    onExpand={() => {
                      onClose();
                      onSelectLoc(loc.id);
                    }}
                  />
                  <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                    <div>
                      <div className="text-xs font-bold text-slate-100 truncate">
                        {loc.icon} {loc.name}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                        {loc.subtitle || loc.desc}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectLoc(loc.id);
                        }}
                        className="flex-1 px-2.5 py-1.5 rounded border border-slate-700 bg-[#080d1a] hover:border-cyan-400 text-slate-200 text-[11px] font-medium cursor-pointer"
                      >
                        Chọn trên Map
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onDrillOrOpen2D(loc, hasChildren);
                        }}
                        className="flex-1 px-2.5 py-1.5 rounded bg-cyan-500/15 border border-cyan-500/50 hover:bg-cyan-500/25 text-cyan-200 text-[11px] font-semibold cursor-pointer"
                      >
                        {hasChildren ? `Mở Tầng ${loc.layer + 1}` : 'Mở Sơ đồ 2D'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
