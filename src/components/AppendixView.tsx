import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Eye,
  Search,
  X,
} from 'lucide-react';
import {
  ABBREVIATIONS_LIST,
  APPENDIX_CATEGORIES,
  APPENDIX_ENTRIES,
  CASTE_LEGEND_ITEMS,
  DANGER_LEGEND_ITEMS,
  RELATIONSHIP_EDGE_LEGEND,
  SYNERGY_MATRIX_ROWS,
  type AppendixCategoryId,
} from '../data/appendixData';
import { FORTUNE_TABLE } from '../data/defaultWorld';
import {
  countEntriesByCategory,
  filterAbbreviations,
  filterAppendixEntries,
  findAppendixEntryById,
} from '../utils/appendixLogic';

interface AppendixViewProps {
  gmMode: boolean;
  onToggleGmMode: () => void;
}

const SYNERGY_STATUS_STYLES: Record<
  'optimal' | 'warning' | 'danger',
  { text: string; label: string }
> = {
  optimal: { text: 'text-emerald-300', label: 'An toàn / Tối ưu' },
  warning: { text: 'text-amber-300', label: 'Cảnh báo Quá tải' },
  danger: { text: 'text-rose-300', label: 'Cực kỳ Nguy hiểm' },
};

export const AppendixView: React.FC<AppendixViewProps> = ({
  gmMode,
  onToggleGmMode,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<AppendixCategoryId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const categoryCounts = useMemo(
    () => countEntriesByCategory(APPENDIX_ENTRIES),
    []
  );

  const filteredEntries = useMemo(
    () => filterAppendixEntries(APPENDIX_ENTRIES, selectedCategory, searchQuery),
    [selectedCategory, searchQuery]
  );

  const filteredAbbreviations = useMemo(
    () => filterAbbreviations(ABBREVIATIONS_LIST, searchQuery),
    [searchQuery]
  );

  const visibleCategories = useMemo(() => {
    const trimmed = searchQuery.trim();
    return APPENDIX_CATEGORIES.filter((cat) => {
      if (selectedCategory !== 'all' && cat.id !== selectedCategory) return false;
      if (!trimmed) return true;
      const hasEntryMatch = filteredEntries.some((e) => e.categoryId === cat.id);
      const hasAbbrMatch = cat.id === 'ui-guide' && filteredAbbreviations.length > 0;
      return hasEntryMatch || hasAbbrMatch;
    });
  }, [selectedCategory, searchQuery, filteredEntries, filteredAbbreviations]);

  const handleJumpToEntry = (targetId: string) => {
    const target = findAppendixEntryById(APPENDIX_ENTRIES, targetId);
    if (!target) return;
    setSearchQuery('');
    if (selectedCategory !== 'all' && selectedCategory !== target.categoryId) {
      setSelectedCategory(target.categoryId);
    }
    setHighlightedId(targetId);
    window.requestAnimationFrame(() => {
      const el = document.getElementById(`appendix-entry-${targetId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
    window.setTimeout(() => {
      setHighlightedId((curr) => (curr === targetId ? null : curr));
    }, 2400);
  };

  const handleJumpToAbbreviations = () => {
    setSearchQuery('');
    setSelectedCategory('ui-guide');
    window.requestAnimationFrame(() => {
      const el = document.getElementById('appendix-abbreviations');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  };

  const fortuneRows = useMemo(
    () =>
      Object.entries(FORTUNE_TABLE)
        .map(([roll, info]) => ({ roll: Number(roll), ...info }))
        .sort((a, b) => b.roll - a.roll),
    []
  );

  const isSearching = searchQuery.trim().length > 0;

  return (
    <main className="flex-1 flex overflow-hidden bg-[#060912]">
      {/* Desktop Table of Contents Sidebar */}
      <aside
        aria-label="Mục lục Phụ lục"
        className="hidden lg:flex w-72 shrink-0 border-r border-slate-800 bg-[#080e1d] flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2 text-slate-100 font-bold text-sm">
            <BookOpen className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Mục lục Phụ lục</span>
          </div>
          <p className="text-xs text-slate-400 mt-1 font-mono tabular-nums">
            {APPENDIX_CATEGORIES.length} chuyên mục · {APPENDIX_ENTRIES.length} khái niệm ·{' '}
            {ABBREVIATIONS_LIST.length} viết tắt
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          <button
            type="button"
            data-testid="appendix-cat-all"
            onClick={() => setSelectedCategory('all')}
            aria-current={selectedCategory === 'all' ? 'true' : undefined}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-between gap-2 cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/40'
                : 'text-slate-300 hover:bg-slate-800/70 border border-transparent'
            }`}
          >
            <span>Tất cả chuyên mục</span>
            <span className="font-mono tabular-nums text-[11px] text-slate-400">
              {APPENDIX_ENTRIES.length}
            </span>
          </button>

          <div className="pt-2 pb-1 px-3 text-[11px] font-medium text-slate-500">
            Các chương tra cứu
          </div>

          {APPENDIX_CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                data-testid={`appendix-cat-${cat.id}`}
                onClick={() => setSelectedCategory(cat.id)}
                aria-current={isActive ? 'true' : undefined}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                  isActive
                    ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/40 font-semibold'
                    : 'text-slate-300 hover:bg-slate-800/70 border border-transparent'
                }`}
              >
                <span className="truncate">
                  <span className="font-mono tabular-nums text-slate-500 mr-2">
                    {cat.order}.
                  </span>
                  {cat.shortTitle}
                </span>
                <span className="font-mono tabular-nums text-[11px] text-slate-500 shrink-0">
                  {categoryCounts[cat.id]}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800 space-y-2">
          <button
            type="button"
            onClick={handleJumpToAbbreviations}
            className="w-full px-3 py-2 rounded-lg border border-slate-700/80 bg-[#0b1326] hover:border-cyan-500/60 text-xs text-slate-200 font-medium flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>Tra bảng Viết tắt &amp; Ký hiệu</span>
            <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
          </button>
        </div>
      </aside>

      {/* Main Encyclopedia Viewport */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-8">
          {/* Header & Search Bar */}
          <header className="space-y-4 pb-6 border-b border-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <div className="text-xs text-cyan-400 font-medium">
                  Cẩm nang Tra cứu Toàn tập · Đế Tinh Quang Não
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-50 tracking-tight text-balance">
                  Phụ Lục Khái Niệm, Chú Thích &amp; Quy Chuẩn Thế Giới
                </h1>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Giải thích chi tiết hệ sinh thái EABO, Tinh thần lực, Cơ giáp, cấu trúc bản đồ 4 tầng,
                  thang tình cảm, lịch Chronos 1D10, phòng ngủ riêng và toàn bộ ký hiệu trong ứng dụng.
                </p>
              </div>

              <button
                type="button"
                onClick={onToggleGmMode}
                className={`px-3 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-2 self-start sm:self-end shrink-0 transition-colors cursor-pointer ${
                  gmMode
                    ? 'border-purple-500/70 bg-purple-500/15 text-purple-200'
                    : 'border-slate-700 bg-[#0b1326] text-slate-300 hover:border-slate-500'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{gmMode ? 'Đang hiện chú thích GM' : 'Bật chú thích GM'}</span>
              </button>
            </div>

            {/* Search Input */}
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  data-testid="appendix-search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm khái niệm, chú thích, ký hiệu hoặc viết tắt (VD: Enigma, bạo động, 1D10, KTX, áp súc)..."
                  aria-label="Tìm kiếm trong phụ lục"
                  className="w-full bg-[#0b1326] border border-slate-700/90 rounded-lg pl-10 pr-10 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Xóa từ khóa tìm kiếm"
                    className="p-1 rounded text-slate-400 hover:text-slate-100 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div
                data-testid="appendix-result-count"
                className="text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap shrink-0"
              >
                {filteredEntries.length} mục khớp
                {isSearching && filteredAbbreviations.length > 0
                  ? ` · ${filteredAbbreviations.length} viết tắt`
                  : ''}
              </div>
            </div>

            {/* Mobile Category Switcher */}
            <div
              role="tablist"
              aria-label="Chọn chuyên mục phụ lục"
              className="lg:hidden flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'all'}
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/50'
                    : 'bg-[#0b1326] text-slate-400 border border-slate-800'
                }`}
              >
                Tất cả ({APPENDIX_ENTRIES.length})
              </button>
              {APPENDIX_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/50'
                      : 'bg-[#0b1326] text-slate-400 border border-slate-800'
                  }`}
                >
                  {cat.order}. {cat.shortTitle}
                </button>
              ))}
            </div>
          </header>

          {/* Empty State */}
          {visibleCategories.length === 0 ? (
            <section className="rounded-xl border border-slate-800 bg-[#0b1326] p-8 text-center space-y-3">
              <Compass className="w-8 h-8 text-slate-500 mx-auto" />
              <h2 className="text-base font-bold text-slate-100">
                Không tìm thấy khái niệm phù hợp với &ldquo;{searchQuery}&rdquo;
              </h2>
              <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                Hãy thử từ khóa ngắn hơn (có dấu hoặc không dấu) như <strong>Enigma</strong>,{' '}
                <strong>tuyến thể</strong>, <strong>cơ giáp</strong>, <strong>Vùng Đỏ</strong>,{' '}
                <strong>1D10</strong> hoặc chuyển bộ lọc sang Tất cả chuyên mục.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold cursor-pointer"
              >
                Xem toàn bộ Phụ lục
              </button>
            </section>
          ) : (
            <div className="space-y-12">
              {visibleCategories.map((cat) => {
                const catEntries = filteredEntries.filter((e) => e.categoryId === cat.id);
                const showChapterVisuals = !isSearching;

                return (
                  <section
                    key={cat.id}
                    data-testid={`appendix-section-${cat.id}`}
                    className="space-y-5"
                  >
                    {/* Section Heading */}
                    <div className="pb-3 border-b border-slate-800/90 space-y-1">
                      <div className="text-xs font-mono tabular-nums text-cyan-400">
                        Chương {cat.order} · {catEntries.length} mục giải thích
                      </div>
                      <h2 className="text-lg sm:text-xl font-bold text-slate-50">
                        {cat.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-400">{cat.subtitle}</p>
                    </div>

                    {/* Visual Reference Tables tailored per chapter */}
                    {showChapterVisuals && cat.id === 'eabo' && (
                      <div className="rounded-xl border border-slate-800 bg-[#0b1326] overflow-hidden">
                        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
                          <h3 className="text-xs font-bold text-slate-200">
                            Bảng Tóm tắt Phân tầng EABO &amp; Màu Vòng Avatar
                          </h3>
                          <span className="text-[11px] text-slate-500">Đồng bộ toàn ứng dụng</span>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-slate-800/80 text-slate-400 bg-[#080f1f]">
                                <th className="py-2.5 px-4 font-semibold">Vòng màu</th>
                                <th className="py-2.5 px-4 font-semibold">Phân loại</th>
                                <th className="py-2.5 px-4 font-semibold">Đặc trưng cốt lõi</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/70">
                              {CASTE_LEGEND_ITEMS.map((item) => (
                                <tr key={item.label} className="hover:bg-slate-800/30">
                                  <td className="py-2.5 px-4 whitespace-nowrap">
                                    <span
                                      className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#070b16] text-[10px] font-bold font-mono text-slate-100"
                                      style={{ border: `2px solid ${item.color}` }}
                                    >
                                      {item.code}
                                    </span>
                                  </td>
                                  <td
                                    className="py-2.5 px-4 font-semibold whitespace-nowrap"
                                    style={{ color: item.color }}
                                  >
                                    {item.label}
                                  </td>
                                  <td className="py-2.5 px-4 text-slate-300 leading-relaxed">
                                    {item.desc}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {showChapterVisuals && cat.id === 'mecha' && (
                      <div className="rounded-xl border border-slate-800 bg-[#0b1326] overflow-hidden">
                        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
                          <h3 className="text-xs font-bold text-slate-200">
                            Ma trận Nút thắt Cộng hưởng (Tinh Thần Lực × Hạng Cơ Giáp)
                          </h3>
                          <span className="text-[11px] text-slate-500">Quy tắc tự kiểm tra trong Hồ sơ</span>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-slate-800/80 text-slate-400 bg-[#080f1f]">
                                <th className="py-2.5 px-4 font-semibold">Tinh thần lực</th>
                                <th className="py-2.5 px-4 font-semibold">Hạng Cơ giáp</th>
                                <th className="py-2.5 px-4 font-semibold">Trạng thái</th>
                                <th className="py-2.5 px-4 font-semibold">Hệ quả thực chiến</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/70">
                              {SYNERGY_MATRIX_ROWS.map((row) => {
                                const st = SYNERGY_STATUS_STYLES[row.status];
                                return (
                                  <tr key={`${row.mental}-${row.mecha}`} className="hover:bg-slate-800/30">
                                    <td className="py-2.5 px-4 font-mono tabular-nums font-semibold text-slate-100 whitespace-nowrap">
                                      {row.mental}
                                    </td>
                                    <td className="py-2.5 px-4 font-mono tabular-nums text-cyan-200 whitespace-nowrap">
                                      {row.mecha}
                                    </td>
                                    <td className={`py-2.5 px-4 font-semibold whitespace-nowrap ${st.text}`}>
                                      {row.result}
                                    </td>
                                    <td className="py-2.5 px-4 text-slate-300 leading-relaxed">
                                      {row.detail}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {showChapterVisuals && cat.id === 'geography' && (
                      <div className="rounded-xl border border-slate-800 bg-[#0b1326] p-4 space-y-3">
                        <h3 className="text-xs font-bold text-slate-200">
                          Chú giải Ký hiệu Mức độ Nguy hiểm trên Bản đồ Đa tầng
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {DANGER_LEGEND_ITEMS.map((item) => (
                            <div
                              key={item.label}
                              className="p-3 rounded-lg bg-[#080f1f] border border-slate-800/90 flex items-start gap-3"
                            >
                              <span
                                className="text-sm font-bold leading-none mt-0.5 shrink-0"
                                style={{ color: item.color }}
                                aria-hidden="true"
                              >
                                {item.code}
                              </span>
                              <div className="min-w-0">
                                <div
                                  className="text-xs font-bold"
                                  style={{ color: item.color }}
                                >
                                  {item.label}
                                </div>
                                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                                  {item.desc}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {showChapterVisuals && cat.id === 'psychology' && (
                      <div className="rounded-xl border border-slate-800 bg-[#0b1326] p-4 space-y-3">
                        <h3 className="text-xs font-bold text-slate-200">
                          Chú giải Màu Đường nối trong Mạng lưới Quan hệ
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {RELATIONSHIP_EDGE_LEGEND.map((item) => (
                            <div
                              key={item.label}
                              className="p-3 rounded-lg bg-[#080f1f] border border-slate-800/90 space-y-1.5"
                            >
                              <div className="flex items-center gap-2">
                                <span
                                  className="w-6 h-0.5 rounded-full shrink-0"
                                  style={{ backgroundColor: item.color }}
                                  aria-hidden="true"
                                />
                                <span
                                  className="text-xs font-semibold truncate"
                                  style={{ color: item.color }}
                                >
                                  {item.label}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 leading-relaxed">
                                {item.desc}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {showChapterVisuals && cat.id === 'chronos' && (
                      <div className="rounded-xl border border-slate-800 bg-[#0b1326] overflow-hidden">
                        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
                          <h3 className="text-xs font-bold text-slate-200">
                            Bảng Tra cứu Khí Vận 1D10 Đầy Đủ (10 → 1)
                          </h3>
                          <span className="text-[11px] font-mono tabular-nums text-amber-300">
                            Đồng bộ với Chronos
                          </span>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-slate-800/80 text-slate-400 bg-[#080f1f]">
                                <th className="py-2 px-4 font-semibold w-20">Điểm</th>
                                <th className="py-2 px-4 font-semibold w-40">Bậc Khí Vận</th>
                                <th className="py-2 px-4 font-semibold">Ý nghĩa &amp; Biến cố trong ngày</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/70">
                              {fortuneRows.map((row) => {
                                const toneClass =
                                  row.roll >= 9
                                    ? 'text-emerald-300'
                                    : row.roll >= 7
                                    ? 'text-cyan-300'
                                    : row.roll >= 5
                                    ? 'text-slate-200'
                                    : row.roll >= 2
                                    ? 'text-amber-300'
                                    : 'text-rose-300';
                                return (
                                  <tr key={row.roll} className="hover:bg-slate-800/30">
                                    <td
                                      className={`py-2 px-4 font-mono tabular-nums font-bold ${toneClass}`}
                                    >
                                      {row.roll}
                                    </td>
                                    <td className={`py-2 px-4 font-semibold whitespace-nowrap ${toneClass}`}>
                                      {row.label.replace(/^\d+\s*-\s*/, '')}
                                    </td>
                                    <td className="py-2 px-4 text-slate-300 leading-relaxed">
                                      {row.desc}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Glossary Entries */}
                    <div className="space-y-4">
                      {catEntries.map((entry) => {
                        const isHighlighted = highlightedId === entry.id;
                        return (
                          <article
                            key={entry.id}
                            id={`appendix-entry-${entry.id}`}
                            data-testid={`appendix-entry-${entry.id}`}
                            className={`rounded-xl bg-[#0b1326] border p-5 space-y-3 transition-colors duration-200 ${
                              isHighlighted
                                ? 'border-cyan-400 bg-cyan-950/20'
                                : 'border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            {/* Clean Unboxed Metadata Kicker + Term Title */}
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400">
                                <span className="font-mono tabular-nums text-cyan-400">
                                  {cat.order}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{cat.shortTitle}</span>
                                {entry.symbol && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono text-slate-300">
                                      Ký hiệu: {entry.symbol}
                                    </span>
                                  </>
                                )}
                              </div>

                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <h3 className="text-base font-bold text-slate-50">
                                  {entry.term}
                                </h3>
                                {entry.enTerm && (
                                  <span className="text-xs text-slate-400 font-mono">
                                    {entry.enTerm}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Concise Lead Definition */}
                            <p className="text-sm text-slate-200 leading-relaxed">
                              {entry.summary}
                            </p>

                            {/* Detailed Points */}
                            <ul className="space-y-1.5 text-[13px] text-slate-300 leading-relaxed list-disc pl-5 marker:text-cyan-500/80">
                              {entry.details.map((line, idx) => (
                                <li key={idx}>{line}</li>
                              ))}
                            </ul>

                            {/* Example & GM Note */}
                            {(entry.example || (entry.gmNote && gmMode)) && (
                              <div className="pt-2.5 border-t border-slate-800/80 space-y-1.5 text-xs">
                                {entry.example && (
                                  <p className="text-slate-400 leading-relaxed">
                                    <strong className="text-slate-200">Ví dụ:</strong>{' '}
                                    {entry.example}
                                  </p>
                                )}
                                {entry.gmNote && gmMode && (
                                  <p className="text-purple-200/90 leading-relaxed">
                                    <strong className="text-purple-300">Chú thích GM:</strong>{' '}
                                    {entry.gmNote}
                                  </p>
                                )}
                              </div>
                            )}

                            {/* Cross-Links to Related Terms */}
                            {entry.relatedIds && entry.relatedIds.length > 0 && (
                              <div className="pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                                <span className="text-slate-500 shrink-0">Xem liên quan:</span>
                                {entry.relatedIds.map((relId) => {
                                  const rel = findAppendixEntryById(APPENDIX_ENTRIES, relId);
                                  if (!rel) return null;
                                  return (
                                    <button
                                      key={relId}
                                      type="button"
                                      data-testid={`related-link-${entry.id}-${relId}`}
                                      onClick={() => handleJumpToEntry(relId)}
                                      className="text-cyan-300 hover:text-cyan-200 hover:underline transition-colors cursor-pointer text-left"
                                    >
                                      {rel.term}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>

                    {/* Abbreviations Quick Reference inside Chapter 08 */}
                    {cat.id === 'ui-guide' && filteredAbbreviations.length > 0 && (
                      <div
                        id="appendix-abbreviations"
                        data-testid="appendix-abbreviations-table"
                        className="rounded-xl border border-slate-800 bg-[#0b1326] overflow-hidden"
                      >
                        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
                          <h3 className="text-xs font-bold text-slate-200">
                            Từ điển Viết tắt &amp; Ký hiệu Phổ biến
                          </h3>
                          <span className="text-[11px] font-mono tabular-nums text-slate-400">
                            {filteredAbbreviations.length} ký hiệu
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-px bg-slate-800/60">
                          {filteredAbbreviations.map((abbr) => (
                            <div
                              key={abbr.code}
                              className="p-3.5 bg-[#0b1326] flex items-start gap-3"
                            >
                              <span className="font-mono tabular-nums text-xs font-bold text-cyan-300 w-24 shrink-0">
                                {abbr.code}
                              </span>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-slate-100">
                                  {abbr.full}
                                </div>
                                <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                                  {abbr.meaning}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </main>
  );
};
