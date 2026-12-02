import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ImagePlus, RotateCcw, Trash2, X } from 'lucide-react';
import type { DangerLevel, Faction, MapLocation } from '../types/world';
import { compressImageFile } from '../utils/worldLogic';
import { LocationIllustration } from './LocationIllustration';

interface LocationModalProps {
  isOpen: boolean;
  editingLoc: MapLocation | null;
  parentId: string | null;
  layer: 1 | 2 | 3 | 4;
  coords: { x: number; y: number };
  factions: Faction[];
  onClose: () => void;
  onSave: (loc: MapLocation) => void;
  onDelete: (locId: string) => void;
}

export const LocationModal: React.FC<LocationModalProps> = ({
  isOpen,
  editingLoc,
  parentId,
  layer,
  coords,
  factions,
  onClose,
  onSave,
  onDelete,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [icon, setIcon] = useState('🛰️');
  const [danger, setDanger] = useState<DangerLevel>('safe');
  const [factionId, setFactionId] = useState('');
  const [zoneLabel, setZoneLabel] = useState('');
  const [desc, setDesc] = useState('');
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setConfirmDelete(false);
    if (editingLoc) {
      setName(editingLoc.name);
      setSubtitle(editingLoc.subtitle);
      setIcon(editingLoc.icon || '📍');
      setDanger(editingLoc.danger);
      setFactionId(editingLoc.factionId);
      setZoneLabel(editingLoc.zoneLabel);
      setDesc(editingLoc.desc);
      setImageUrl(editingLoc.imageUrl);
    } else {
      setName('');
      setSubtitle('');
      setIcon(layer === 1 ? '🪐' : layer === 2 ? '🏙️' : '🛰️');
      setDanger('safe');
      setFactionId(factions[0]?.id || 'hoang-that');
      setZoneLabel('');
      setDesc('');
      setImageUrl(undefined);
    }
  }, [isOpen, editingLoc, layer, factions]);

  const previewLoc: MapLocation = useMemo(
    () => ({
      id: editingLoc?.id || `preview-${layer}-${name || 'new'}`,
      parentId,
      layer,
      name: name.trim() || 'Địa danh mới',
      subtitle: subtitle.trim(),
      icon: icon.trim() || '📍',
      danger,
      factionId,
      x: coords.x,
      y: coords.y,
      zoneLabel: zoneLabel.trim() || `Tầng ${layer}`,
      routesTo: editingLoc?.routesTo || [],
      desc: desc.trim(),
      imageUrl,
    }),
    [editingLoc, parentId, layer, name, subtitle, icon, danger, factionId, coords, zoneLabel, desc, imageUrl]
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Vui lòng nhập tên địa danh.');
      return;
    }
    const saved: MapLocation = editingLoc
      ? {
          ...editingLoc,
          name: name.trim(),
          subtitle: subtitle.trim(),
          icon: icon.trim() || '📍',
          danger,
          factionId,
          zoneLabel: zoneLabel.trim() || 'Khu vực',
          desc: desc.trim(),
          imageUrl,
        }
      : {
          id: `loc-${Date.now()}`,
          parentId,
          layer,
          name: name.trim(),
          subtitle: subtitle.trim(),
          icon: icon.trim() || '📍',
          danger,
          factionId,
          x: coords.x,
          y: coords.y,
          zoneLabel: zoneLabel.trim() || `Khu vực Tầng ${layer}`,
          routesTo: [],
          desc: desc.trim(),
          imageUrl,
        };
    onSave(saved);
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 960, 0.84);
      setImageUrl(compressed);
    } catch {
      setErrorMsg('Không thể đọc tệp hình ảnh đã chọn.');
    }
  };

  const inputCls =
    'w-full bg-[#070b16] border border-slate-700/80 rounded-md px-2.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400';
  const labelCls = 'block text-[11px] font-medium text-slate-400 mb-1';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="loc-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#0a1122] border border-slate-700 rounded-xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-slate-800 bg-[#0e172d] flex items-center justify-between">
          <h2 id="loc-modal-title" className="text-sm font-bold text-cyan-300">
            {editingLoc ? `Chỉnh sửa Địa danh: ${editingLoc.name}` : `Thêm Địa danh Mới (Tầng ${layer})`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng biểu mẫu địa danh"
            className="p-1.5 rounded-md border border-slate-700 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5 max-h-[75vh] overflow-y-auto">
          {errorMsg && (
            <div
              role="alert"
              className="p-2.5 rounded-lg bg-rose-950/50 border border-rose-500/60 text-rose-200 text-xs flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Illustration Preview & Custom Upload */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-400">
                Ảnh minh họa Khu vực
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1 rounded border border-cyan-500/50 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <ImagePlus className="w-3 h-3" />
                  <span>Tải ảnh riêng</span>
                </button>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl(undefined)}
                    className="px-2 py-1 rounded border border-slate-700 hover:border-amber-400 text-slate-300 text-[11px] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Mặc định</span>
                  </button>
                )}
              </div>
            </div>
            <LocationIllustration location={previewLoc} compact />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="loc-f-name" className={labelCls}>
                Tên Địa danh *
              </label>
              <input
                id="loc-f-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="VD: Phòng thí nghiệm Sinh học Tuyến thể B-04"
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="loc-f-sub" className={labelCls}>
                Mô tả ngắn (Phụ đề trên Bản đồ)
              </label>
              <input
                id="loc-f-sub"
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="VD: Khu vực kiểm soát nghiêm ngặt của Hoàng thất"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="loc-f-icon" className={labelCls}>
                Biểu tượng (Emoji)
              </label>
              <input
                id="loc-f-icon"
                type="text"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="loc-f-danger" className={labelCls}>
                Mức độ An ninh / Nguy hiểm
              </label>
              <select
                id="loc-f-danger"
                value={danger}
                onChange={(e) => setDanger(e.target.value as DangerLevel)}
                className={inputCls}
              >
                <option value="safe">An toàn tuyệt đối (Safe Zone)</option>
                <option value="semi">Bán an toàn (Thực tập / Biên giới)</option>
                <option value="lawless">Vô pháp / Khu Ngầm</option>
                <option value="red">Vùng Đỏ Trùng Tộc (Red Zone)</option>
              </select>
            </div>

            <div>
              <label htmlFor="loc-f-fac" className={labelCls}>
                Thế lực Kiểm soát
              </label>
              <select
                id="loc-f-fac"
                value={factionId}
                onChange={(e) => setFactionId(e.target.value)}
                className={inputCls}
              >
                {factions.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.icon} {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="loc-f-zone" className={labelCls}>
                Nhãn Vùng / Phân khu
              </label>
              <input
                id="loc-f-zone"
                type="text"
                value={zoneLabel}
                onChange={(e) => setZoneLabel(e.target.value)}
                placeholder="VD: Khối Quân sự"
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="loc-f-desc" className={labelCls}>
                Mô tả Địa lý, Luật lệ &amp; Tình báo
              </label>
              <textarea
                id="loc-f-desc"
                rows={3}
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Ghi chú đặc điểm khí hậu, máy quét an ninh, hoặc sự kiện tại đây..."
                className={inputCls}
              />
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-800 bg-[#080d1a] flex items-center justify-between gap-2">
          <div>
            {editingLoc && (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-rose-300">Xóa cả khu vực con?</span>
                  <button
                    type="button"
                    onClick={() => onDelete(editingLoc.id)}
                    className="px-2.5 py-1.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Đồng ý Xóa
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2 py-1.5 rounded-md border border-slate-700 text-xs text-slate-300 cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="px-3 py-1.5 rounded-md border border-rose-500/50 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa Địa danh</span>
                </button>
              )
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-md border border-slate-700 text-slate-300 hover:text-white text-xs font-medium cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold cursor-pointer"
            >
              Lưu Địa danh
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
