import React, { useMemo, useState } from 'react';
import { BedDouble, Edit3, FileText, Globe, MapPin, Search } from 'lucide-react';
import type { Character, Faction, MapLocation } from '../types/world';
import {
  getCasteTextClass,
  getFactionById,
  getLocPathString,
  getVisibleCaste,
  getVisibleScent,
} from '../utils/worldLogic';
import { AvatarBadge } from './AvatarBadge';

interface RosterViewProps {
  characters: Character[];
  factions: Faction[];
  locations: MapLocation[];
  gmMode: boolean;
  onOpenDossier: (charId: string) => void;
  onOpenCharEditor: (charId: string) => void;
  onLocateOnMap: (charId: string) => void;
  onOpenBedroom: (charId: string) => void;
  onOpenStarNet: (charId: string) => void;
}

export const RosterView: React.FC<RosterViewProps> = ({
  characters,
  factions,
  locations,
  gmMode,
  onOpenDossier,
  onOpenCharEditor,
  onLocateOnMap,
  onOpenBedroom,
  onOpenStarNet,
}) => {
  const [search, setSearch] = useState('');
  const [factionFilter, setFactionFilter] = useState('');
  const [casteFilter, setCasteFilter] = useState('');
  const [locFilter, setLocFilter] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return characters.filter((c) => {
      const visCaste = getVisibleCaste(c, gmMode);
      const visScent = getVisibleScent(c, gmMode);
      if (factionFilter && c.factionId !== factionFilter) return false;
      if (casteFilter && visCaste !== casteFilter && (!gmMode || c.trueCaste !== casteFilter)) {
        return false;
      }
      if (locFilter && c.locationId !== locFilter) return false;
      if (q) {
        const hay = `${c.name} ${c.alias || ''} ${c.rank || ''} ${visScent} ${c.mechaName || ''} ${
          c.dept || ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [characters, gmMode, search, factionFilter, casteFilter, locFilter]);

  return (
    <main className="flex-1 overflow-y-auto bg-[#060912] p-5 lg:p-7">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-xl bg-[#0b1224] border border-slate-800">
          <div className="relative flex-1 min-w-[220px] max-w-xs">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên, bí danh, mùi hương, cơ giáp..."
              aria-label="Tìm kiếm hồ sơ nhân vật"
              className="w-full bg-[#070b16] border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <select
            value={factionFilter}
            onChange={(e) => setFactionFilter(e.target.value)}
            aria-label="Lọc theo thế lực"
            className="bg-[#070b16] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
          >
            <option value="">Tất cả Thế lực</option>
            {factions.map((f) => (
              <option key={f.id} value={f.id}>
                {f.icon} {f.name}
              </option>
            ))}
          </select>

          <select
            value={casteFilter}
            onChange={(e) => setCasteFilter(e.target.value)}
            aria-label="Lọc theo giới tính EABO"
            className="bg-[#070b16] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
          >
            <option value="">Tất cả Giới tính EABO</option>
            <option value="Enigma">Enigma</option>
            <option value="Alpha">Alpha</option>
            <option value="Beta">Beta</option>
            <option value="Omega">Omega</option>
            <option value="Chưa phân hóa">Chưa phân hóa (&lt;18)</option>
            <option value="Trùng Tộc Cao Cấp">Trùng Tộc Cao Cấp (GM)</option>
            <option value="Trùng Vương">Trùng Vương (GM)</option>
          </select>

          <select
            value={locFilter}
            onChange={(e) => setLocFilter(e.target.value)}
            aria-label="Lọc theo vị trí"
            className="bg-[#070b16] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-400 max-w-[230px]"
          >
            <option value="">Tất cả Vị trí</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {'— '.repeat(l.layer - 1)}
                {l.icon} {l.name}
              </option>
            ))}
          </select>

          <div className="ml-auto text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap">
            Tổng số:{' '}
            <strong data-testid="roster-count" className="text-cyan-300">
              {filtered.length}
            </strong>{' '}
            hồ sơ
          </div>
        </div>

        {/* Character Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#0b1224] p-12 text-center">
            <p className="text-sm text-slate-400">
              Không có nhân vật nào khớp với bộ lọc hiện tại.
            </p>
            {(search || factionFilter || casteFilter || locFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setFactionFilter('');
                  setCasteFilter('');
                  setLocFilter('');
                }}
                className="mt-3 px-3 py-1.5 rounded-md border border-slate-700 text-xs text-cyan-300 hover:border-cyan-400 cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((c) => {
              const fac = getFactionById(factions, c.factionId);
              const visCaste = getVisibleCaste(c, gmMode);
              const visScent = getVisibleScent(c, gmMode);
              const locPath = getLocPathString(locations, c.locationId);

              return (
                <article
                  key={c.id}
                  data-testid={`roster-card-${c.id}`}
                  className="rounded-xl bg-[#0c1428] border border-slate-800 hover:border-slate-600 transition-colors p-4 flex flex-col gap-3.5"
                >
                  {/* Top identity row */}
                  <div className="flex items-center gap-3.5">
                    <AvatarBadge character={c} gmMode={gmMode} size="lg" rounded="lg" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-[15px] font-bold text-slate-50 truncate">{c.name}</h3>
                        <span
                          className={`text-xs font-semibold shrink-0 ${getCasteTextClass(visCaste)}`}
                        >
                          {visCaste}
                        </span>
                      </div>
                      <div className="text-xs text-cyan-300 truncate mt-0.5">
                        {c.rank || 'Công dân Đế Quốc'}
                      </div>
                      <div className="text-xs text-slate-400 truncate mt-0.5">
                        {fac.icon} {fac.name} · {c.age} tuổi
                      </div>
                      {gmMode && c.isDisguised && (
                        <div className="text-[11px] text-purple-300 font-medium truncate mt-0.5">
                          Ngụy trang công khai: {c.publicCaste}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Clean Key Specs (Unboxed typographic rows) */}
                  <div className="border-t border-slate-800/80 pt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                    <div className="truncate">
                      <span className="text-slate-500">Mùi hương: </span>
                      <span className="text-pink-200 font-medium">{visScent}</span>
                    </div>
                    <div className="truncate font-mono tabular-nums">
                      <span className="text-slate-500 font-sans">Tinh thần: </span>
                      <span className="text-amber-300 font-semibold">Cấp {c.mentalGrade}</span>
                    </div>
                    <div className="col-span-2 truncate">
                      <span className="text-slate-500">Cơ giáp: </span>
                      <span className="text-slate-200">
                        {c.mechaTier && c.mechaTier !== 'Không có'
                          ? `${c.mechaName || 'Chưa đặt tên'} (Hạng ${c.mechaTier} · ${c.mechaSync}%)`
                          : 'Không sử dụng'}
                      </span>
                    </div>
                    <div className="col-span-2 truncate text-slate-400">
                      <span className="text-slate-500">Vị trí: </span>
                      <span>{locPath}</span>
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="mt-auto pt-2 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenDossier(c.id)}
                      className="flex-1 min-w-[96px] px-2.5 py-1.5 rounded-md bg-cyan-500/15 border border-cyan-500/40 hover:bg-cyan-500/25 text-cyan-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Hồ sơ{(c.gallery?.length || 0) > 0 ? ` (${c.gallery!.length})` : ''}</span>
                    </button>
                    <button
                      type="button"
                      data-testid={`roster-starnet-${c.id}`}
                      onClick={() => onOpenStarNet(c.id)}
                      aria-label={`Trang Tinh Võng của ${c.name}`}
                      title="Mở trang cá nhân Tinh Võng Đế Tinh"
                      className="px-2.5 py-1.5 rounded-md border border-slate-700 bg-[#080d1a] hover:border-cyan-400 text-slate-300 hover:text-cyan-200 text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Globe className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Tinh Võng</span>
                    </button>
                    <button
                      type="button"
                      data-testid={`roster-bedroom-${c.id}`}
                      onClick={() => onOpenBedroom(c.id)}
                      aria-label={`Phòng ngủ riêng của ${c.name}`}
                      title="Mở hoặc Tạo Phòng Ngủ Riêng"
                      className="px-2.5 py-1.5 rounded-md border border-slate-700 bg-[#080d1a] hover:border-cyan-400 text-slate-300 hover:text-cyan-200 text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <BedDouble className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Phòng</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCharEditor(c.id)}
                      aria-label={`Sửa ${c.name}`}
                      title="Chỉnh sửa hồ sơ"
                      className="p-1.5 rounded-md border border-slate-700 bg-[#080d1a] hover:border-slate-500 text-slate-300 hover:text-white transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onLocateOnMap(c.id)}
                      aria-label={`Định vị ${c.name} trên bản đồ`}
                      title="Định vị trên Bản đồ"
                      className="p-1.5 rounded-md border border-slate-700 bg-[#080d1a] hover:border-cyan-400 text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};
