import React, { useEffect, useRef, useState } from 'react';
import {
  BedDouble,
  Cpu,
  Edit3,
  Globe,
  ImagePlus,
  Link2,
  Lock,
  MapPin,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { Character, Faction, MapLocation } from '../types/world';
import { STAGE_LABELS } from '../data/defaultWorld';
import {
  compressImageFile,
  getCasteTextClass,
  getFactionById,
  getLocPathString,
  getRelationshipColor,
  getVisibleCaste,
  getVisibleScent,
} from '../utils/worldLogic';
import { addGalleryImages, removeGalleryImage } from '../utils/socialLogic';
import { AvatarBadge } from './AvatarBadge';
import { ImageLightbox, type LightboxImageItem } from './ImageLightbox';

interface DossierModalProps {
  character: Character | null;
  characters: Character[];
  factions: Faction[];
  locations: MapLocation[];
  gmMode: boolean;
  onClose: () => void;
  onEdit: (charId: string) => void;
  onSelectOtherChar: (charId: string) => void;
  onLocateOnMap: (charId: string) => void;
  onOpenBedroom: (charId: string) => void;
  onOpenMecha: (charId: string) => void;
  onOpenStarNet: (charId: string) => void;
  onUpdateCharacter: (updated: Character) => void;
  onToast: (msg: string) => void;
}

export const DossierModal: React.FC<DossierModalProps> = ({
  character,
  characters,
  factions,
  locations,
  gmMode,
  onClose,
  onEdit,
  onSelectOtherChar,
  onLocateOnMap,
  onOpenBedroom,
  onOpenMecha,
  onOpenStarNet,
  onUpdateCharacter,
  onToast,
}) => {
  const galleryFileRef = useRef<HTMLInputElement | null>(null);
  const [showUrlBar, setShowUrlBar] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const [captionDraft, setCaptionDraft] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [confirmDeleteImgId, setConfirmDeleteImgId] = useState<string | null>(null);

  useEffect(() => {
    setShowUrlBar(false);
    setUrlDraft('');
    setCaptionDraft('');
    setLightboxIdx(null);
    setConfirmDeleteImgId(null);
  }, [character?.id]);

  useEffect(() => {
    if (!character) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && lightboxIdx === null) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [character, onClose, lightboxIdx]);

  if (!character) return null;

  const fac = getFactionById(factions, character.factionId);
  const visCaste = getVisibleCaste(character, gmMode);
  const visScent = getVisibleScent(character, gmMode);
  const locPath = getLocPathString(locations, character.locationId);
  const gallery = character.gallery || [];

  const visibleRels = (character.relationships || []).filter(
    (r) => gmMode || !r.type.includes('Bí mật')
  );

  const lightboxItems: LightboxImageItem[] = gallery.map((img) => ({
    id: img.id,
    url: img.url,
    caption: img.caption || character.name,
    tag: img.tag || 'Ảnh hồ sơ',
  }));

  const handleUploadGalleryFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setIsUploading(true);
    try {
      const additions: { url: string; caption: string }[] = [];
      for (const file of files.slice(0, 10)) {
        const compressed = await compressImageFile(file, 960, 0.78);
        additions.push({
          url: compressed,
          caption: captionDraft.trim() || file.name.replace(/\.[^.]+$/, ''),
        });
      }
      onUpdateCharacter({
        ...character,
        gallery: addGalleryImages(character.gallery, additions),
      });
      setCaptionDraft('');
      onToast(`Đã thêm ${additions.length} ảnh vào hồ sơ của ${character.name}.`);
    } catch {
      onToast('Không thể đọc hoặc nén một số tệp hình ảnh.');
    } finally {
      setIsUploading(false);
      if (galleryFileRef.current) galleryFileRef.current.value = '';
    }
  };

  const handleAddGalleryUrl = () => {
    const clean = urlDraft.trim();
    if (!clean) return;
    onUpdateCharacter({
      ...character,
      gallery: addGalleryImages(character.gallery, [
        { url: clean, caption: captionDraft.trim() || `Ảnh hồ sơ ${character.name}` },
      ]),
    });
    setUrlDraft('');
    setCaptionDraft('');
    setShowUrlBar(false);
    onToast(`Đã thêm ảnh vào hồ sơ của ${character.name}.`);
  };

  const handleSetAsAvatar = (url: string) => {
    onUpdateCharacter({ ...character, avatar: url });
    onToast(`Đã đặt làm ảnh đại diện mới cho ${character.name}.`);
  };

  const handleRemoveImage = (imageId: string) => {
    onUpdateCharacter({
      ...character,
      gallery: removeGalleryImage(character.gallery, imageId),
    });
    setConfirmDeleteImgId(null);
    onToast('Đã xóa ảnh khỏi hồ sơ nhân vật.');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dossier-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90vh] bg-[#0a1122] border border-slate-700 rounded-xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 bg-[#0e172d] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 id="dossier-modal-title" className="text-base font-bold text-slate-50 truncate">
              {character.name}
              {character.alias && (
                <span className="text-slate-400 font-normal"> ({character.alias})</span>
              )}
            </h2>
            <div className="text-xs text-cyan-300 truncate mt-0.5">
              {fac.icon} {fac.name}
              {character.rank ? ` · ${character.rank}` : ''}
              {character.dept ? ` · ${character.dept}` : ''}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              data-testid="dossier-open-starnet"
              onClick={() => {
                onClose();
                onOpenStarNet(character.id);
              }}
              className="px-2.5 py-1.5 rounded-md border border-cyan-500/60 bg-cyan-500/15 hover:bg-cyan-500/25 text-xs font-semibold text-cyan-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-cyan-300" />
              <span>Tinh Võng</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenMecha(character.id);
              }}
              className="px-2.5 py-1.5 rounded-md border border-slate-700 hover:border-cyan-400 text-xs text-slate-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <Cpu className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Cơ giáp</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenBedroom(character.id);
              }}
              className="px-2.5 py-1.5 rounded-md border border-slate-700 hover:border-cyan-400 text-xs text-slate-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <BedDouble className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Phòng ngủ</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onLocateOnMap(character.id);
              }}
              className="px-2.5 py-1.5 rounded-md border border-slate-700 hover:border-cyan-400 text-xs text-slate-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Định vị</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(character.id);
              }}
              className="px-3 py-1.5 rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Chỉnh sửa</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hồ sơ nhân vật"
              className="p-1.5 rounded-md border border-slate-700 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6">
            {/* Left column: Avatar + EABO specs */}
            <div className="space-y-4">
              <div className="flex justify-center">
                <AvatarBadge character={character} gmMode={gmMode} size="xl" rounded="lg" />
              </div>

              <div className="rounded-lg bg-[#0f182e] border border-slate-800 p-3.5 space-y-2 text-xs">
                <div className="font-semibold text-cyan-300 pb-1 border-b border-slate-800">
                  Thông số Sinh lý EABO
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Giới tính EABO</span>
                  <strong className={getCasteTextClass(visCaste)}>{visCaste}</strong>
                </div>
                {gmMode && character.isDisguised && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Vỏ bọc công khai</span>
                    <strong className="text-purple-300">{character.publicCaste}</strong>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Phân hóa</span>
                  <span className="text-slate-200 text-right">{character.diffStatus}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Hình thể</span>
                  <span className="text-slate-200 font-mono tabular-nums">
                    {character.bodySex} · {character.age} tuổi
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Mùi Pheromone</span>
                  <strong className="text-pink-300 text-right">{visScent}</strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Tuyến thể</span>
                  <span className="text-slate-200 text-right">{character.markStatus}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Thuốc ức chế</span>
                  <span className="text-slate-200 text-right">
                    {character.suppressant || 'Không'}
                  </span>
                </div>
              </div>
            </div>

            {/* Right column: Location, Mecha, Psychology, Gallery, Relationships */}
            <div className="space-y-4">
              <section className="rounded-lg bg-[#0f182e] border border-slate-800 p-4 space-y-1.5 text-xs">
                <h3 className="font-semibold text-cyan-300">Vị trí &amp; Hình thái</h3>
                <div>
                  <span className="text-slate-400">Đang đóng tại: </span>
                  <strong className="text-slate-100">{locPath}</strong>
                </div>
                <div className="text-slate-300">
                  <span className="text-slate-400">Nghịch lý / Hình thái: </span>
                  {character.morphology}
                </div>
              </section>

              <section className="rounded-lg bg-[#0f182e] border border-slate-800 p-4 space-y-2 text-xs">
                <h3 className="font-semibold text-cyan-300">Tinh thần lực &amp; Cơ giáp</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <span className="text-slate-400">Tinh thần lực: </span>
                    <strong className="text-amber-300 font-mono text-sm">
                      Cấp {character.mentalGrade}
                    </strong>{' '}
                    <span className="text-slate-300">({character.mentalState})</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Cơ giáp: </span>
                    <strong className="text-slate-100">{character.mechaName || 'Không'}</strong>
                    <span className="text-cyan-300 font-mono"> · {character.mechaTier}</span>
                  </div>
                  <div className="font-mono tabular-nums">
                    <span className="text-slate-400 font-sans">Đồng bộ Nơ-ron: </span>
                    <strong className="text-slate-100">{character.mechaSync}%</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Áp súc Không gian: </span>
                    <strong className="text-slate-200">
                      {character.spatialItem || 'Không có'}
                    </strong>
                  </div>
                </div>
              </section>

              <section className="rounded-lg bg-[#0f182e] border border-slate-800 p-4 space-y-2.5 text-xs">
                <h3 className="font-semibold text-cyan-300">Tâm lý &amp; Tiểu sử</h3>
                <div className="text-slate-300">
                  <strong className="text-cyan-200">{character.archetype}</strong>
                  {character.quirk && (
                    <span className="text-slate-400"> · Thói quen: {character.quirk}</span>
                  )}
                </div>
                <p className="text-slate-200 leading-relaxed">
                  {character.bio || 'Chưa có tiểu sử.'}
                </p>

                <div className="mt-2 p-3 rounded-lg bg-purple-950/35 border border-purple-500/35">
                  <div className="flex items-center gap-1.5 font-semibold text-purple-300 mb-1">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Bí mật / Cốt lõi ẩn giấu</span>
                  </div>
                  <p className={gmMode ? 'text-purple-100 leading-relaxed' : 'text-slate-500 italic'}>
                    {gmMode
                      ? character.darkCore || 'Không có bí mật.'
                      : '[DỮ LIỆU BỊ MÃ HÓA — Bật Chế độ GM trên thanh công cụ để soi bí mật]'}
                  </p>
                </div>
              </section>

              {/* Multi-Image Character Gallery Section */}
              <section
                data-testid="dossier-gallery-section"
                className="rounded-lg bg-[#0f182e] border border-slate-800 p-4 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-cyan-300 font-mono tabular-nums">
                    Thư viện Ảnh Hồ sơ ({gallery.length})
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      ref={galleryFileRef}
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleUploadGalleryFiles}
                      className="hidden"
                    />
                    <button
                      type="button"
                      data-testid="dossier-upload-images-btn"
                      onClick={() => galleryFileRef.current?.click()}
                      disabled={isUploading}
                      className="px-2.5 py-1 rounded-md bg-cyan-500/15 border border-cyan-500/50 hover:bg-cyan-500/25 text-cyan-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>{isUploading ? 'Đang nén...' : 'Tải nhiều ảnh'}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="dossier-toggle-url-btn"
                      onClick={() => setShowUrlBar((v) => !v)}
                      className="px-2.5 py-1 rounded-md border border-slate-700 bg-[#091022] hover:border-cyan-400 text-slate-300 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Link2 className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Thêm URL</span>
                    </button>
                  </div>
                </div>

                {showUrlBar && (
                  <div className="rounded-lg bg-[#091022] border border-slate-800 p-2.5 space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={urlDraft}
                        onChange={(e) => setUrlDraft(e.target.value)}
                        placeholder="Dán đường dẫn URL hình ảnh..."
                        aria-label="URL ảnh hồ sơ"
                        className="w-full bg-[#070b16] border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                      />
                      <input
                        type="text"
                        value={captionDraft}
                        onChange={(e) => setCaptionDraft(e.target.value)}
                        placeholder="Chú thích ảnh (tùy chọn)..."
                        aria-label="Chú thích ảnh hồ sơ"
                        className="w-full bg-[#070b16] border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowUrlBar(false)}
                        className="px-2.5 py-1 rounded border border-slate-700 text-slate-300 cursor-pointer"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        data-testid="dossier-add-url-submit"
                        onClick={handleAddGalleryUrl}
                        disabled={!urlDraft.trim()}
                        className="px-3 py-1 rounded bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-semibold cursor-pointer"
                      >
                        Lưu ảnh
                      </button>
                    </div>
                  </div>
                )}

                {gallery.length === 0 ? (
                  <p className="text-slate-500">
                    Chưa có ảnh bổ sung nào (ngoại hình, chiến phục, khoảnh khắc đời thường...). Nhấn Tải nhiều ảnh hoặc Thêm URL để lưu lên hồ sơ.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {gallery.map((img, idx) => (
                      <div
                        key={img.id}
                        data-testid={`dossier-gallery-item-${idx}`}
                        className="group rounded-lg overflow-hidden border border-slate-800 bg-[#091022] flex flex-col"
                      >
                        <button
                          type="button"
                          onClick={() => setLightboxIdx(idx)}
                          className="relative aspect-[4/3] w-full overflow-hidden bg-[#060912] cursor-pointer"
                        >
                          <img
                            src={img.url}
                            alt={img.caption || `Ảnh ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                          />
                        </button>
                        <div className="p-2 flex items-center justify-between gap-1.5">
                          <span className="text-[11px] text-slate-300 truncate flex-1">
                            {img.caption || `Ảnh #${idx + 1}`}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleSetAsAvatar(img.url)}
                              title="Đặt làm ảnh đại diện chính"
                              aria-label="Đặt làm ảnh đại diện chính"
                              className="p-1 rounded text-slate-400 hover:text-amber-300 cursor-pointer"
                            >
                              <Star className="w-3.5 h-3.5" />
                            </button>
                            {confirmDeleteImgId === img.id ? (
                              <button
                                type="button"
                                onClick={() => handleRemoveImage(img.id)}
                                className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-semibold cursor-pointer"
                              >
                                Xóa
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteImgId(img.id)}
                                title="Xóa ảnh"
                                aria-label="Xóa ảnh"
                                className="p-1 rounded text-slate-400 hover:text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-lg bg-[#0f182e] border border-slate-800 p-4 space-y-2.5 text-xs">
                <h3 className="font-semibold text-cyan-300">
                  Mối quan hệ ({visibleRels.length})
                </h3>
                {visibleRels.length === 0 ? (
                  <p className="text-slate-500">
                    Chưa thiết lập liên kết quan hệ công khai với nhân vật nào.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {visibleRels.map((r, idx) => {
                      const target = characters.find((x) => x.id === r.targetId);
                      if (!target) return null;
                      return (
                        <button
                          key={`${r.targetId}-${idx}`}
                          type="button"
                          onClick={() => onSelectOtherChar(target.id)}
                          className="w-full text-left flex items-start gap-3 p-2.5 rounded-lg bg-[#091022] border border-slate-800 hover:border-cyan-500/60 transition-colors cursor-pointer"
                        >
                          <AvatarBadge character={target} gmMode={gmMode} size="sm" />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center flex-wrap gap-2">
                              <strong className="text-slate-100">{target.name}</strong>
                              <span
                                className="font-medium"
                                style={{ color: getRelationshipColor(r.type) }}
                              >
                                {r.type}
                              </span>
                              {r.stage > 0 && (
                                <span className="text-pink-300">{STAGE_LABELS[r.stage]}</span>
                              )}
                            </div>
                            {r.bioReaction && (
                              <div className="text-[11px] text-pink-200/90">
                                Phản ứng sinh học: {r.bioReaction}
                              </div>
                            )}
                            {r.note && <div className="text-slate-400">{r.note}</div>}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox for Gallery */}
      <ImageLightbox
        images={lightboxItems}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={setLightboxIdx}
      />
    </div>
  );
};
