import React from 'react';
import { ArrowRight, BookOpen, Edit3, MapPin, Plus } from 'lucide-react';
import type { Character, Faction, MapLocation } from '../types/world';
import { getLocById } from '../utils/worldLogic';

interface FactionsViewProps {
  factions: Faction[];
  locations: MapLocation[];
  characters: Character[];
  onOpenAddFaction: () => void;
  onOpenEditFaction: (factionId: string) => void;
  onJumpToLocation: (locId: string) => void;
  onOpenAppendix: () => void;
}

export const FactionsView: React.FC<FactionsViewProps> = ({
  factions,
  locations,
  characters,
  onOpenAddFaction,
  onOpenEditFaction,
  onJumpToLocation,
  onOpenAppendix,
}) => {
  return (
    <main className="flex-1 overflow-y-auto bg-[#060912] p-5 lg:p-7">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Factions Section */}
        <section>
          <div className="flex items-center justify-between gap-4 mb-5 flex-wrap">
            <div>
              <h1 className="text-xl font-bold text-slate-50">Các Thế Lực Đế Quốc Tinh Tế</h1>
              <p className="text-xs text-slate-400 mt-1">
                Quản lý Hoàng thất, Tứ Đại Gia Tộc, Học viện, Quân đội, phe ngầm và Trùng tộc
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAddFaction}
              className="px-3.5 py-2 rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm Thế lực mới</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {factions.map((fac) => {
              const memberCount = characters.filter((c) => c.factionId === fac.id).length;
              const locCount = locations.filter((l) => l.factionId === fac.id).length;
              const hqLoc = getLocById(locations, fac.hq);

              return (
                <article
                  key={fac.id}
                  className="rounded-xl bg-[#0c1428] border border-slate-800 p-4 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-lg shrink-0 bg-[#080d1a]"
                        style={{ border: `1.5px solid ${fac.color}` }}
                      >
                        {fac.icon}
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-sm font-bold text-slate-50 truncate">{fac.name}</h2>
                        <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                          <span style={{ color: fac.color }}>{memberCount} nhân vật</span>
                          <span className="mx-1.5 text-slate-600">·</span>
                          <span>{locCount} địa danh</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenEditFaction(fac.id)}
                      aria-label={`Sửa thế lực ${fac.name}`}
                      className="p-1.5 rounded border border-slate-700 text-slate-400 hover:text-cyan-300 hover:border-cyan-500 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed flex-1">
                    {fac.desc || 'Chưa có mô tả chi tiết.'}
                  </p>

                  {hqLoc && (
                    <div className="pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-xs">
                      <span className="text-slate-500">Đại bản doanh</span>
                      <button
                        type="button"
                        onClick={() => onJumpToLocation(hqLoc.id)}
                        className="text-cyan-300 hover:text-cyan-200 font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <MapPin className="w-3 h-3" />
                        <span>{hqLoc.name}</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {/* Iceberg Codex Section */}
        <section className="pt-6 border-t border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-amber-400" />
              <h2 className="text-lg font-bold text-amber-300">
                Tư liệu Vũ trụ &amp; Quy chuẩn Thế giới (Iceberg Codex)
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenAppendix}
              className="px-3 py-1.5 rounded-md border border-cyan-500/50 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>Mở Phụ lục Toàn tập</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <article className="rounded-xl bg-[#0c1428] border border-slate-800 p-4 space-y-2">
              <h3 className="text-xs font-bold text-cyan-300 uppercase tracking-wider">
                Hệ sinh thái EABO &amp; Phân hóa
              </h3>
              <ul className="text-xs text-slate-300 leading-relaxed space-y-1.5">
                <li>
                  <strong className="text-slate-100">Dưới 18 tuổi:</strong> Sống như Beta, tuyến thể
                  chưa phát triển.
                </li>
                <li>
                  <strong className="text-slate-100">18 tuổi (Thức tỉnh):</strong> Phân hóa thành
                  Alpha, Beta, Omega. Cá biệt có{' '}
                  <strong className="text-amber-200">Phân hóa muộn (20–25 tuổi)</strong> cực kỳ
                  nguy hiểm.
                </li>
                <li>
                  <strong className="text-amber-300">Enigma:</strong> Huyền thoại tối thượng, có thể
                  nghiền nát tuyến thể Alpha và cưỡng ép chuyển hóa thành Omega của mình.
                </li>
                <li>
                  <strong className="text-slate-100">Nghịch lý Sinh học:</strong> Omega vai u thịt
                  bắp mùi ngọt, hoặc Alpha/Enigma mảnh mai ốm yếu áp chế cả chiến trường.
                </li>
                <li>
                  <strong className="text-slate-100">Đánh dấu:</strong> Tạm thời (cắt cơn 3–7 ngày)
                  so với Vĩnh viễn (Khế ước linh hồn; một người chết, người kia sụp đổ tuyến thể).
                </li>
              </ul>
            </article>

            <article className="rounded-xl bg-[#0c1428] border border-slate-800 p-4 space-y-2">
              <h3 className="text-xs font-bold text-cyan-300 uppercase tracking-wider">
                Tinh thần lực &amp; Cơ giáp (Áp súc Không gian)
              </h3>
              <ul className="text-xs text-slate-300 leading-relaxed space-y-1.5">
                <li>
                  <strong className="text-slate-100">Phân cấp Tinh thần lực:</strong> F → S, SS,
                  SSS. Dùng quá giới hạn sẽ kích hoạt{' '}
                  <em className="text-rose-300">Hội chứng Bạo động Tinh thần</em>.
                </li>
                <li>
                  <strong className="text-slate-100">Phân hạng Cơ giáp:</strong> C &amp; B (Đại
                  trà), A (Tinh nhuệ),{' '}
                  <strong className="text-cyan-200">S-Tier (Áp súc Không gian)</strong> thu nhỏ
                  thành nhẫn, chìa khóa, mặt dây chuyền; Thần cấp SS/SSS (Thất truyền).
                </li>
                <li>
                  <strong className="text-slate-100">Nút thắt Cộng hưởng:</strong> Phi công SSS lái
                  cơ giáp C sẽ làm nổ mạch cơ giáp; người yếu kết nối cơ giáp S sẽ xuất huyết não
                  tử vong.
                </li>
              </ul>
            </article>

            <article className="rounded-xl bg-[#0c1428] border border-slate-800 p-4 space-y-2">
              <h3 className="text-xs font-bold text-cyan-300 uppercase tracking-wider">
                Hệ thống Đào tạo &amp; Thang Tình cảm
              </h3>
              <ul className="text-xs text-slate-300 leading-relaxed space-y-1.5">
                <li>
                  <strong className="text-slate-100">4 Khoa Quân sự:</strong> Chỉ Huy (Sa bàn), Cơ
                  Giáp (Tiền phong), Chế Tạo (Kỹ thuật Beta), Hỗ Trợ &amp; Y tế.
                </li>
                <li>
                  <strong className="text-slate-100">Thang Tình cảm 5 Giai đoạn:</strong>
                  <div className="mt-1 text-slate-400">
                    1. Lịch thiệp Xa cách → 2. Dò xét &amp; Thử thách → 3. Giằng xé &amp; Kéo đẩy →
                    4. Thói quen &amp; Đồng minh → 5. Tri kỷ Trăm năm (Tôn trọng tự do tuyệt đối).
                  </div>
                </li>
              </ul>
            </article>
          </div>
        </section>
      </div>
    </main>
  );
};
