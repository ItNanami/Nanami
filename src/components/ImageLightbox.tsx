import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff, X } from 'lucide-react';

export interface LightboxImageItem {
  id: string;
  url: string;
  caption?: string;
  tag?: string;
}

interface ImageLightboxProps {
  images: LightboxImageItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  images,
  activeIndex,
  onClose,
  onChangeIndex,
}) => {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);

  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < images.length;
  const current = isOpen ? images[activeIndex] : null;

  useEffect(() => {
    setBrokenUrl(null);
  }, [activeIndex, current?.url]);

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowLeft' && images.length > 1) {
        e.stopPropagation();
        onChangeIndex((activeIndex - 1 + images.length) % images.length);
      } else if (e.key === 'ArrowRight' && images.length > 1) {
        e.stopPropagation();
        onChangeIndex((activeIndex + 1) % images.length);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isOpen, activeIndex, images.length, onClose, onChangeIndex]);

  if (!isOpen || !current || activeIndex === null) return null;

  const isBroken = brokenUrl === current.url;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Xem ảnh phóng to"
      data-testid="image-lightbox"
      onClick={onClose}
      className="fixed inset-0 z-[70] bg-slate-950/92 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-6"
    >
      {/* Top Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl flex items-center justify-between gap-4 pb-3 text-xs text-slate-300"
      >
        <div className="font-mono tabular-nums text-slate-400">
          {activeIndex + 1} / {images.length}
          {current.tag && <span className="text-cyan-300 font-sans"> · {current.tag}</span>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng trình xem ảnh"
          className="px-2.5 py-1.5 rounded-md border border-slate-700 bg-[#0b1224] hover:border-cyan-400 text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span>Đóng</span>
        </button>
      </div>

      {/* Main Stage */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-5xl flex-1 min-h-0 flex items-center justify-center"
      >
        {images.length > 1 && (
          <button
            type="button"
            onClick={() => onChangeIndex((activeIndex - 1 + images.length) % images.length)}
            aria-label="Ảnh trước"
            className="absolute left-2 sm:left-3 z-10 p-2.5 rounded-lg bg-[#0b1224]/90 border border-slate-700 hover:border-cyan-400 text-slate-100 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        {isBroken ? (
          <div className="w-full max-w-md aspect-[4/3] rounded-xl bg-[#0b1224] border border-slate-800 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs p-6 text-center">
            <ImageOff className="w-8 h-8 text-slate-500" />
            <span>Không thể tải hình ảnh này.</span>
          </div>
        ) : (
          <img
            src={current.url}
            alt={current.caption || 'Hình ảnh nhân vật'}
            referrerPolicy="no-referrer"
            onError={() => setBrokenUrl(current.url)}
            className="max-h-[75vh] max-w-full object-contain rounded-lg border border-slate-800 bg-[#060912] shadow-2xl"
          />
        )}

        {images.length > 1 && (
          <button
            type="button"
            onClick={() => onChangeIndex((activeIndex + 1) % images.length)}
            aria-label="Ảnh tiếp theo"
            className="absolute right-2 sm:right-3 z-10 p-2.5 rounded-lg bg-[#0b1224]/90 border border-slate-700 hover:border-cyan-400 text-slate-100 cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Caption Bar */}
      {current.caption && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-3xl pt-3 text-center text-xs sm:text-sm text-slate-200 leading-relaxed"
        >
          {current.caption}
        </div>
      )}
    </div>
  );
};
