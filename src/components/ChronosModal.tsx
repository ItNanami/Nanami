import React, { useEffect, useState } from 'react';
import { Dices, FastForward, X } from 'lucide-react';
import type { ChronosState, Season } from '../types/world';
import { FORTUNE_TABLE, SEASON_DETAILS, SEASONS_ORDER, TIME_PHASES } from '../data/defaultWorld';
import { advanceChronosPhase } from '../utils/worldLogic';

interface ChronosModalProps {
  isOpen: boolean;
  chronos: ChronosState;
  onClose: () => void;
  onUpdate: (next: ChronosState) => void;
}

export const ChronosModal: React.FC<ChronosModalProps> = ({
  isOpen,
  chronos,
  onClose,
  onUpdate,
}) => {
  const [draft, setDraft] = useState<ChronosState>(chronos);

  useEffect(() => {
    if (isOpen) setDraft(chronos);
  }, [isOpen, chronos]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const fortune = draft.fortune ? FORTUNE_TABLE[draft.fortune] : null;

  const handleRollFortune = () => {
    const roll = Math.floor(Math.random() * 10) + 1;
    const next = { ...draft, fortune: roll };
    setDraft(next);
    onUpdate(next);
  };

  const handleAdvancePhase = () => {
    const next = advanceChronosPhase(draft);
    setDraft(next);
    onUpdate(next);
  };

  const handleSaveAndClose = () => {
    onUpdate({
      ...draft,
      day: Math.max(1, Math.min(28, Number(draft.day) || 1)),
    });
    onClose();
  };

  const inputCls =
    'w-full bg-[#070b16] border border-slate-700/80 rounded-md px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-400';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="chronos-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#0a1122] border border-slate-700 rounded-xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-slate-800 bg-[#0e172d] flex items-center justify-between">
          <h2 id="chronos-modal-title" className="text-sm font-bold text-amber-300">
            Hệ thống Thời gian &amp; Khí vận 1D10
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng quản lý thời gian"
            className="p-1.5 rounded-md border border-slate-700 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="chronos-day" className="block text-[11px] font-medium text-slate-400 mb-1">
                Ngày hiện tại (1 Mùa = 28 Ngày)
              </label>
              <input
                id="chronos-day"
                type="number"
                min={1}
                max={28}
                value={draft.day}
                onChange={(e) => setDraft((p) => ({ ...p, day: Number(e.target.value) }))}
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="chronos-season" className="block text-[11px] font-medium text-slate-400 mb-1">
                Mùa trong năm
              </label>
              <select
                id="chronos-season"
                value={draft.season}
                onChange={(e) => setDraft((p) => ({ ...p, season: e.target.value as Season }))}
                className={inputCls}
              >
                {SEASONS_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {SEASON_DETAILS[s]}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="chronos-phase" className="block text-[11px] font-medium text-slate-400 mb-1">
                Giai đoạn trong ngày
              </label>
              <select
                id="chronos-phase"
                value={draft.phase}
                onChange={(e) => setDraft((p) => ({ ...p, phase: e.target.value }))}
                className={inputCls}
              >
                {TIME_PHASES.map((ph) => (
                  <option key={ph} value={ph}>
                    {ph}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-lg bg-[#0f182e] border border-slate-800 p-4 text-center space-y-2.5">
            <div className="text-[11px] font-semibold text-cyan-300 uppercase tracking-wider">
              Xúc xắc Khí vận Hôm nay (1D10)
            </div>
            <div
              data-testid="chronos-fortune-result"
              className="text-xl font-bold font-mono tabular-nums text-amber-300"
            >
              {fortune ? fortune.label : 'Chưa gieo'}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed min-h-[2.5rem]">
              {fortune
                ? fortune.desc
                : 'Nhấn Gieo Khí vận 1D10 để xác định vận thế và biến cố cho ngày hôm nay.'}
            </p>
            <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
              <button
                type="button"
                onClick={handleRollFortune}
                className="px-3.5 py-2 rounded-md border border-amber-500/70 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Dices className="w-4 h-4" />
                <span>Gieo Khí vận 1D10</span>
              </button>
              <button
                type="button"
                onClick={handleAdvancePhase}
                className="px-3.5 py-2 rounded-md bg-cyan-500/20 border border-cyan-500/60 hover:bg-cyan-500/30 text-cyan-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FastForward className="w-4 h-4" />
                <span>Qua lượt (+1 Giai đoạn)</span>
              </button>
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-800 bg-[#080d1a] flex justify-end">
          <button
            type="button"
            onClick={handleSaveAndClose}
            className="px-4 py-1.5 rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold cursor-pointer"
          >
            Đóng &amp; Cập nhật
          </button>
        </div>
      </div>
    </div>
  );
};
