import React, { useEffect, useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import type { Faction, MapLocation } from '../types/world';

interface FactionModalProps {
  isOpen: boolean;
  editingFaction: Faction | null;
  locations: MapLocation[];
  onClose: () => void;
  onSave: (faction: Faction) => void;
  onDelete: (factionId: string) => void;
}

export const FactionModal: React.FC<FactionModalProps> = ({
  isOpen,
  editingFaction,
  locations,
  onClose,
  onSave,
  onDelete,
}) => {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('⚜️');
  const [color, setColor] = useState('#38bdf8');
  const [hq, setHq] = useState('');
  const [desc, setDesc] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setConfirmDelete(false);
    if (editingFaction) {
      setName(editingFaction.name);
      setIcon(editingFaction.icon || '⚜️');
      setColor(editingFaction.color || '#38bdf8');
      setHq(editingFaction.hq || '');
      setDesc(editingFaction.desc || '');
    } else {
      setName('');
      setIcon('⚜️');
      setColor('#38bdf8');
      setHq('');
      setDesc('');
    }
  }, [isOpen, editingFaction]);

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
      setErrorMsg('Vui lòng nhập tên thế lực.');
      return;
    }
    const saved: Faction = editingFaction
      ? {
          ...editingFaction,
          name: name.trim(),
          icon: icon.trim() || '⚜️',
          color,
          hq,
          desc: desc.trim(),
        }
      : {
          id: `fac-${Date.now()}`,
          name: name.trim(),
          icon: icon.trim() || '⚜️',
          color,
          hq,
          desc: desc.trim(),
        };
    onSave(saved);
  };

  const inputCls =
    'w-full bg-[#070b16] border border-slate-700/80 rounded-md px-2.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400';
  const labelCls = 'block text-[11px] font-medium text-slate-400 mb-1';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fac-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#0a1122] border border-slate-700 rounded-xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-slate-800 bg-[#0e172d] flex items-center justify-between">
          <h2 id="fac-modal-title" className="text-sm font-bold text-cyan-300">
            {editingFaction ? `Chỉnh sửa Thế lực: ${editingFaction.name}` : 'Thêm Thế lực Mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng biểu mẫu thế lực"
            className="p-1.5 rounded-md border border-slate-700 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5">
          {errorMsg && (
            <div
              role="alert"
              className="p-2.5 rounded-lg bg-rose-950/50 border border-rose-500/60 text-rose-200 text-xs flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="fac-f-name" className={labelCls}>
                Tên Thế lực *
              </label>
              <input
                id="fac-f-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="VD: Tập đoàn Dược phẩm Elysium"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="fac-f-icon" className={labelCls}>
                Biểu tượng
              </label>
              <input
                id="fac-f-icon"
                type="text"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="fac-f-color" className={labelCls}>
                Màu đại diện
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="fac-f-color"
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="h-9 w-12 bg-[#070b16] border border-slate-700 rounded cursor-pointer p-0.5"
                />
                <span className="text-xs font-mono text-slate-300">{color}</span>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="fac-f-hq" className={labelCls}>
                Đại bản doanh (Trên Bản đồ)
              </label>
              <select
                id="fac-f-hq"
                value={hq}
                onChange={(e) => setHq(e.target.value)}
                className={inputCls}
              >
                <option value="">-- Không cố định --</option>
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {'— '.repeat(l.layer - 1)}
                    {l.icon} {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="fac-f-desc" className={labelCls}>
                Mô tả Quyền lực, Chủ trương &amp; Bí mật
              </label>
              <textarea
                id="fac-f-desc"
                rows={3}
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-800 bg-[#080d1a] flex items-center justify-between gap-2">
          <div>
            {editingFaction && (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-rose-300">Xác nhận xóa?</span>
                  <button
                    type="button"
                    onClick={() => onDelete(editingFaction.id)}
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
                  <span>Xóa</span>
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
              Lưu Thế lực
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
