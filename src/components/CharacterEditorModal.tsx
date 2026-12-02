import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Dices,
  ImagePlus,
  Link2,
  Plus,
  Star,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import type { Character, Faction, MapLocation, Relationship } from '../types/world';
import {
  ARCHETYPES,
  DEPARTMENTS,
  DIFF_STATUSES,
  MARK_STATUSES,
  MECHA_TIERS,
  MENTAL_GRADES,
  MENTAL_STATES,
  MORPHOLOGIES,
  RELATIONSHIP_TYPES,
  STAGE_LABELS,
  TRUE_CASTES,
} from '../data/defaultWorld';
import {
  checkMechaSynergy,
  compressImageFile,
  findDuplicateScent,
  pickUniqueRandomScent,
} from '../utils/worldLogic';
import { addGalleryImages, removeGalleryImage } from '../utils/socialLogic';

interface CharacterEditorModalProps {
  isOpen: boolean;
  editingChar: Character | null;
  presetLocId: string | null;
  characters: Character[];
  factions: Faction[];
  locations: MapLocation[];
  onClose: () => void;
  onSave: (char: Character, twoWayTargets: string[]) => void;
  onDelete: (charId: string) => void;
}

const TABS = [
  '1. Cơ bản & Vị trí',
  '2. Sinh lý EABO & Ngụy trang',
  '3. Tinh thần lực & Cơ giáp',
  '4. Tâm lý & Mối quan hệ',
  '5. Thư viện Ảnh',
];

function createEmptyDraft(presetLocId: string | null, firstFactionId: string): Character {
  return {
    id: `char-${Date.now()}`,
    name: '',
    alias: '',
    age: 20,
    bodySex: 'Nam',
    factionId: firstFactionId || 'prenn',
    rank: '',
    dept: 'Khoa Cơ Giáp',
    locationId: presetLocId || 'prenn-co-giap',
    avatar: '',
    diffStatus: 'Đã phân hóa (18 tuổi)',
    trueCaste: 'Alpha',
    isDisguised: false,
    publicCaste: 'Beta',
    publicScent: '',
    scent: '',
    morphology: 'Tương xứng tiêu chuẩn',
    markStatus: 'Chưa đánh dấu',
    suppressant: 'Thuốc ức chế hợp pháp',
    mentalGrade: 'A',
    mentalState: 'Ổn định',
    mechaName: '',
    mechaTier: 'B',
    mechaSync: 80,
    spatialItem: '',
    archetype: 'Trụ cột Kiệt sức (ISTJ/ESTJ)',
    quirk: '',
    bio: '',
    darkCore: '',
    relationships: [],
  };
}

export const CharacterEditorModal: React.FC<CharacterEditorModalProps> = ({
  isOpen,
  editingChar,
  presetLocId,
  characters,
  factions,
  locations,
  onClose,
  onSave,
  onDelete,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeTab, setActiveTab] = useState(0);
  const [draft, setDraft] = useState<Character>(() =>
    createEmptyDraft(presetLocId, factions[0]?.id || 'prenn')
  );
  const [avatarUrlInput, setAvatarUrlInput] = useState('');
  const [twoWayTargets, setTwoWayTargets] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const galleryFileRef = useRef<HTMLInputElement | null>(null);
  const [galUrlInput, setGalUrlInput] = useState('');
  const [galCaptionInput, setGalCaptionInput] = useState('');
  const [isGalCompressing, setIsGalCompressing] = useState(false);

  // Relationship sub-form state
  const [relTargetId, setRelTargetId] = useState('');
  const [relType, setRelType] = useState(RELATIONSHIP_TYPES[0]);
  const [relStage, setRelStage] = useState(0);
  const [relBio, setRelBio] = useState('');
  const [relNote, setRelNote] = useState('');
  const [relTwoWay, setRelTwoWay] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(0);
    setErrorMsg('');
    setConfirmDelete(false);
    setTwoWayTargets([]);

    if (editingChar) {
      setDraft(JSON.parse(JSON.stringify(editingChar)));
      setAvatarUrlInput(
        editingChar.avatar && !editingChar.avatar.startsWith('data:') ? editingChar.avatar : ''
      );
    } else {
      const defaultFaction = factions.some((f) => f.id === 'prenn')
        ? 'prenn'
        : factions[0]?.id || '';
      const validPresetLoc =
        presetLocId && locations.some((l) => l.id === presetLocId)
          ? presetLocId
          : locations.some((l) => l.id === 'prenn-co-giap')
          ? 'prenn-co-giap'
          : locations[0]?.id || '';
      setDraft(createEmptyDraft(validPresetLoc, defaultFaction));
      setAvatarUrlInput('');
    }

    const otherChars = characters.filter((c) => c.id !== editingChar?.id);
    setRelTargetId(otherChars[0]?.id || '');
    setRelType(RELATIONSHIP_TYPES[0]);
    setRelStage(0);
    setRelBio('');
    setRelNote('');
    setRelTwoWay(true);
  }, [isOpen, editingChar, presetLocId, factions, locations, characters]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const otherCharacters = useMemo(
    () => characters.filter((c) => c.id !== editingChar?.id),
    [characters, editingChar]
  );

  const duplicateScentChar = useMemo(
    () => findDuplicateScent(characters, draft.scent, editingChar?.id),
    [characters, draft.scent, editingChar]
  );

  const synergy = useMemo(
    () => checkMechaSynergy(draft.mentalGrade, draft.mechaTier),
    [draft.mentalGrade, draft.mechaTier]
  );

  if (!isOpen) return null;

  const updateField = <K extends keyof Character>(key: K, value: Character[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    if (key === 'name' && errorMsg) setErrorMsg('');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      updateField('avatar', compressed);
      setAvatarUrlInput('');
    } catch {
      setErrorMsg('Không thể tải hoặc nén tệp hình ảnh đã chọn.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleGalleryFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setIsGalCompressing(true);
    try {
      const additions: { url: string; caption: string }[] = [];
      for (const file of files.slice(0, 10)) {
        const compressed = await compressImageFile(file, 960, 0.78);
        additions.push({
          url: compressed,
          caption: galCaptionInput.trim() || file.name.replace(/\.[^.]+$/, ''),
        });
      }
      setDraft((prev) => ({
        ...prev,
        gallery: addGalleryImages(prev.gallery, additions),
      }));
      setGalCaptionInput('');
    } catch {
      setErrorMsg('Không thể đọc hoặc nén tệp ảnh thư viện đã chọn.');
    } finally {
      setIsGalCompressing(false);
      if (galleryFileRef.current) galleryFileRef.current.value = '';
    }
  };

  const handleAddGalleryUrl = () => {
    const clean = galUrlInput.trim();
    if (!clean) return;
    setDraft((prev) => ({
      ...prev,
      gallery: addGalleryImages(prev.gallery, [
        { url: clean, caption: galCaptionInput.trim() || 'Ảnh hồ sơ nhân vật' },
      ]),
    }));
    setGalUrlInput('');
    setGalCaptionInput('');
  };

  const handleRollScent = () => {
    const picked = pickUniqueRandomScent(characters, undefined, editingChar?.id);
    updateField('scent', picked);
  };

  const handleAddRelationship = () => {
    if (!relTargetId) return;
    const newRel: Relationship = {
      targetId: relTargetId,
      type: relType,
      stage: relStage,
      bioReaction: relBio.trim(),
      note: relNote.trim(),
    };
    setDraft((prev) => {
      const existsIdx = prev.relationships.findIndex((r) => r.targetId === relTargetId);
      const nextRels =
        existsIdx >= 0
          ? prev.relationships.map((r, i) => (i === existsIdx ? newRel : r))
          : [...prev.relationships, newRel];
      return { ...prev, relationships: nextRels };
    });
    if (relTwoWay) {
      setTwoWayTargets((prev) => (prev.includes(relTargetId) ? prev : [...prev, relTargetId]));
    }
    setRelBio('');
    setRelNote('');
  };

  const handleRemoveRelationship = (targetId: string) => {
    setDraft((prev) => ({
      ...prev,
      relationships: prev.relationships.filter((r) => r.targetId !== targetId),
    }));
    setTwoWayTargets((prev) => prev.filter((id) => id !== targetId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = draft.name.trim();
    if (!trimmedName) {
      setErrorMsg('Vui lòng nhập tên đầy đủ của nhân vật.');
      setActiveTab(0);
      return;
    }
    const cleanChar: Character = {
      ...draft,
      name: trimmedName,
      alias: draft.alias.trim(),
      age: Math.max(1, Math.min(300, Number(draft.age) || 20)),
      mechaSync: Math.max(0, Math.min(100, Number(draft.mechaSync) || 0)),
      scent: draft.scent.trim() || (draft.trueCaste === 'Beta' ? 'Không mùi' : ''),
    };
    onSave(cleanChar, twoWayTargets);
  };

  const inputCls =
    'w-full bg-[#070b16] border border-slate-700/80 rounded-md px-2.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400';
  const labelCls = 'block text-[11px] font-medium text-slate-400 mb-1';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="char-editor-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92vh] bg-[#0a1122] border border-slate-700 rounded-xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-800 bg-[#0e172d] flex items-center justify-between gap-4">
          <h2 id="char-editor-title" className="text-base font-bold text-cyan-300">
            {editingChar ? `Chỉnh sửa Hồ sơ: ${editingChar.name}` : 'Khởi tạo Hồ sơ Nhân vật Mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng biểu mẫu nhân vật"
            className="p-1.5 rounded-md border border-slate-700 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {errorMsg && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-lg bg-rose-950/50 border border-rose-500/60 text-rose-200 text-xs flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-[210px_1fr] gap-6">
            {/* Left Avatar Uploader */}
            <div className="space-y-3">
              <div className="w-44 h-44 mx-auto rounded-xl border-2 border-dashed border-cyan-500/60 bg-[#070b16] overflow-hidden flex items-center justify-center">
                {draft.avatar ? (
                  <img
                    src={draft.avatar}
                    alt="Xem trước ảnh đại diện"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-12 h-12 text-slate-600" />
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full px-3 py-1.5 rounded-md bg-cyan-500/15 border border-cyan-500/50 hover:bg-cyan-500/25 text-cyan-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Tải ảnh (Tự nén)</span>
              </button>

              <input
                type="text"
                value={avatarUrlInput}
                onChange={(e) => {
                  const v = e.target.value;
                  setAvatarUrlInput(v);
                  updateField('avatar', v.trim());
                }}
                placeholder="Hoặc dán URL ảnh..."
                aria-label="URL ảnh đại diện"
                className={inputCls}
              />

              {draft.avatar && (
                <button
                  type="button"
                  onClick={() => {
                    updateField('avatar', '');
                    setAvatarUrlInput('');
                  }}
                  className="w-full px-3 py-1.5 rounded-md border border-slate-700 text-slate-300 hover:border-rose-500 hover:text-rose-300 text-xs inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa ảnh</span>
                </button>
              )}

              <div className="rounded-lg bg-[#0f182e] border border-slate-800 p-3 text-[11px] text-slate-400 leading-relaxed">
                <div className="font-semibold text-cyan-300 mb-1">Gợi ý Đặt tên Đế quốc</div>
                Sử dụng tên phương Tây / Pháp / Đức / Hy Lạp (VD:{' '}
                <em className="text-slate-300">
                  Élodie Lavigne, Xavier Thibaut, Reinhardt, Cécile Poirot
                </em>
                ).
              </div>
            </div>

            {/* Right 4-Tab Form */}
            <div>
              <div role="tablist" className="flex flex-wrap gap-1.5 pb-3 mb-4 border-b border-slate-800">
                {TABS.map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === idx}
                    onClick={() => setActiveTab(idx)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      activeTab === idx
                        ? 'bg-cyan-500/20 border border-cyan-500/60 text-cyan-200'
                        : 'bg-[#0f182e] border border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* TAB 0: BASIC */}
              {activeTab === 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="char-f-name" className={labelCls}>
                      Tên đầy đủ *
                    </label>
                    <input
                      id="char-f-name"
                      type="text"
                      value={draft.name}
                      onChange={(e) => updateField('name', e.target.value)}
                      placeholder="VD: Élodie Lavigne"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="char-f-alias" className={labelCls}>
                      Bí danh / Đấu danh
                    </label>
                    <input
                      id="char-f-alias"
                      type="text"
                      value={draft.alias}
                      onChange={(e) => updateField('alias', e.target.value)}
                      placeholder="VD: Iron Hound (Trường đấu ngầm)"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="char-f-age" className={labelCls}>
                      Tuổi
                    </label>
                    <input
                      id="char-f-age"
                      type="number"
                      min={1}
                      max={300}
                      value={draft.age}
                      onChange={(e) => updateField('age', Number(e.target.value))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="char-f-sex" className={labelCls}>
                      Giới tính Hình thể (Nam/Nữ)
                    </label>
                    <select
                      id="char-f-sex"
                      value={draft.bodySex}
                      onChange={(e) => updateField('bodySex', e.target.value)}
                      className={inputCls}
                    >
                      <option value="Nam">Nam</option>
                      <option value="Nữ">Nữ</option>
                      <option value="Phi nhị nguyên / Khác">Phi nhị nguyên / Khác</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="char-f-faction" className={labelCls}>
                      Thế lực trực thuộc
                    </label>
                    <select
                      id="char-f-faction"
                      value={draft.factionId}
                      onChange={(e) => updateField('factionId', e.target.value)}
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
                    <label htmlFor="char-f-rank" className={labelCls}>
                      Chức vụ / Cấp bậc / Ngành
                    </label>
                    <input
                      id="char-f-rank"
                      type="text"
                      value={draft.rank}
                      onChange={(e) => updateField('rank', e.target.value)}
                      placeholder="VD: Học viên Năm 3 / Đại tá Hạm đội"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="char-f-dept" className={labelCls}>
                      Khoa / Ban trực thuộc
                    </label>
                    <select
                      id="char-f-dept"
                      value={draft.dept}
                      onChange={(e) => updateField('dept', e.target.value)}
                      className={inputCls}
                    >
                      {DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="char-f-location" className={labelCls}>
                      Vị trí Hiện tại trên Bản đồ
                    </label>
                    <select
                      id="char-f-location"
                      value={draft.locationId}
                      onChange={(e) => updateField('locationId', e.target.value)}
                      className={inputCls}
                    >
                      <option value="">-- Chưa đặt vị trí --</option>
                      {locations.map((l) => (
                        <option key={l.id} value={l.id}>
                          {'— '.repeat(l.layer - 1)}
                          {l.icon} {l.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* TAB 1: EABO PHYSIOLOGY */}
              {activeTab === 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="char-f-diff" className={labelCls}>
                      Trạng thái Phân hóa
                    </label>
                    <select
                      id="char-f-diff"
                      value={draft.diffStatus}
                      onChange={(e) => updateField('diffStatus', e.target.value)}
                      className={inputCls}
                    >
                      {DIFF_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="char-f-caste" className={labelCls}>
                      Giới tính Sinh lý THỰC TẾ
                    </label>
                    <select
                      id="char-f-caste"
                      value={draft.trueCaste}
                      onChange={(e) => updateField('trueCaste', e.target.value)}
                      className={inputCls}
                    >
                      {TRUE_CASTES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Disguise Panel */}
                  <div className="sm:col-span-2 rounded-lg bg-purple-950/25 border border-purple-500/35 p-3 space-y-3">
                    <label className="flex items-center gap-2 text-xs text-purple-200 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.isDisguised}
                        onChange={(e) => updateField('isDisguised', e.target.checked)}
                        className="accent-purple-400"
                      />
                      <span>
                        Đang che giấu thân phận (Dùng xịt ngụy trang / Ngụy trang sinh học hoàn hảo)
                      </span>
                    </label>
                    {draft.isDisguised && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="char-f-pubcaste" className={labelCls}>
                            Giới tính Công khai bên ngoài
                          </label>
                          <select
                            id="char-f-pubcaste"
                            value={draft.publicCaste}
                            onChange={(e) => updateField('publicCaste', e.target.value)}
                            className={inputCls}
                          >
                            <option value="Beta">Beta</option>
                            <option value="Alpha">Alpha</option>
                            <option value="Omega">Omega</option>
                          </select>
                        </div>
                        <div>
                          <label htmlFor="char-f-pubscent" className={labelCls}>
                            Mùi hương Công khai / Giả lập
                          </label>
                          <input
                            id="char-f-pubscent"
                            type="text"
                            value={draft.publicScent}
                            onChange={(e) => updateField('publicScent', e.target.value)}
                            placeholder="VD: Không mùi (Xịt ngụy trang)"
                            className={inputCls}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label htmlFor="char-f-scent" className={labelCls}>
                      Mùi hương Pheromone Độc bản (1 nốt mùi)
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        id="char-f-scent"
                        type="text"
                        value={draft.scent}
                        onChange={(e) => updateField('scent', e.target.value)}
                        placeholder="VD: Rượu Rum Ủ Lâu Năm"
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={handleRollScent}
                        title="Gieo mùi hương độc bản chưa ai trùng"
                        className="px-2.5 py-1.5 rounded-md border border-amber-500/60 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Dices className="w-3.5 h-3.5" />
                        <span>Gieo</span>
                      </button>
                    </div>
                    {duplicateScentChar && (
                      <p className="text-[11px] text-amber-400 mt-1">
                        Cảnh báo trùng mùi hương với nhân vật: {duplicateScentChar.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="char-f-morph" className={labelCls}>
                      Đặc điểm Hình thể / Nghịch lý Tạo hóa
                    </label>
                    <select
                      id="char-f-morph"
                      value={draft.morphology}
                      onChange={(e) => updateField('morphology', e.target.value)}
                      className={inputCls}
                    >
                      {MORPHOLOGIES.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="char-f-mark" className={labelCls}>
                      Trạng thái Tuyến thể &amp; Đánh dấu
                    </label>
                    <select
                      id="char-f-mark"
                      value={draft.markStatus}
                      onChange={(e) => updateField('markStatus', e.target.value)}
                      className={inputCls}
                    >
                      {MARK_STATUSES.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="char-f-supp" className={labelCls}>
                      Thuốc ức chế &amp; Trạng thái Sinh lý
                    </label>
                    <input
                      id="char-f-supp"
                      type="text"
                      value={draft.suppressant}
                      onChange={(e) => updateField('suppressant', e.target.value)}
                      placeholder="VD: Thuốc ức chế hợp pháp / Chợ đen"
                      className={inputCls}
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: MENTAL POWER & MECHA */}
              {activeTab === 2 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="char-f-mgrade" className={labelCls}>
                      Cấp bậc Tinh thần lực
                    </label>
                    <select
                      id="char-f-mgrade"
                      value={draft.mentalGrade}
                      onChange={(e) => updateField('mentalGrade', e.target.value)}
                      className={inputCls}
                    >
                      {MENTAL_GRADES.map((g) => (
                        <option key={g} value={g}>
                          Cấp {g}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="char-f-mstate" className={labelCls}>
                      Tình trạng Tinh thần lực
                    </label>
                    <select
                      id="char-f-mstate"
                      value={draft.mentalState}
                      onChange={(e) => updateField('mentalState', e.target.value)}
                      className={inputCls}
                    >
                      {MENTAL_STATES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="char-f-mname" className={labelCls}>
                      Tên Cơ giáp sở hữu
                    </label>
                    <input
                      id="char-f-mname"
                      type="text"
                      value={draft.mechaName}
                      onChange={(e) => updateField('mechaName', e.target.value)}
                      placeholder="VD: Aurelia / Không có"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="char-f-mtier" className={labelCls}>
                      Phân cấp Cơ giáp
                    </label>
                    <select
                      id="char-f-mtier"
                      value={draft.mechaTier}
                      onChange={(e) => updateField('mechaTier', e.target.value)}
                      className={inputCls}
                    >
                      {MECHA_TIERS.map((t) => (
                        <option key={t} value={t}>
                          {t === 'Không có' ? 'Không sở hữu Cơ giáp' : `Hạng ${t}`}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="char-f-msync" className={labelCls}>
                      Tỷ lệ Đồng bộ Nơ-ron (%)
                    </label>
                    <input
                      id="char-f-msync"
                      type="number"
                      min={0}
                      max={100}
                      value={draft.mechaSync}
                      onChange={(e) => updateField('mechaSync', Number(e.target.value))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="char-f-spatial" className={labelCls}>
                      Vật phẩm Áp súc Không gian (nếu Hạng S+)
                    </label>
                    <input
                      id="char-f-spatial"
                      type="text"
                      value={draft.spatialItem}
                      onChange={(e) => updateField('spatialItem', e.target.value)}
                      placeholder="VD: Nhẫn bạc / Chìa khóa / Khuy măng sét"
                      className={inputCls}
                    />
                  </div>

                  {/* Synergy Evaluation Box */}
                  {synergy.status !== 'none' && (
                    <div
                      data-testid="mecha-synergy-alert"
                      className={`sm:col-span-2 rounded-lg p-3 border text-xs flex items-start gap-2.5 ${
                        synergy.status === 'danger'
                          ? 'bg-rose-950/40 border-rose-500/60 text-rose-200'
                          : synergy.status === 'warning'
                          ? 'bg-amber-950/35 border-amber-500/50 text-amber-200'
                          : 'bg-emerald-950/30 border-emerald-500/45 text-emerald-200'
                      }`}
                    >
                      {synergy.status === 'optimal' ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                      ) : (
                        <AlertTriangle
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            synergy.status === 'danger' ? 'text-rose-400' : 'text-amber-400'
                          }`}
                        />
                      )}
                      <div>
                        <div className="font-bold">{synergy.title}</div>
                        <div className="opacity-90 mt-0.5">{synergy.detail}</div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: PSYCHOLOGY & RELATIONSHIPS */}
              {activeTab === 3 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="char-f-arch" className={labelCls}>
                        Hình mẫu Tâm lý / MBTI
                      </label>
                      <select
                        id="char-f-arch"
                        value={draft.archetype}
                        onChange={(e) => updateField('archetype', e.target.value)}
                        className={inputCls}
                      >
                        {ARCHETYPES.map((a) => (
                          <option key={a} value={a}>
                            {a}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="char-f-quirk" className={labelCls}>
                        Thói quen Đời thường (Mundane Quirk)
                      </label>
                      <input
                        id="char-f-quirk"
                        type="text"
                        value={draft.quirk}
                        onChange={(e) => updateField('quirk', e.target.value)}
                        placeholder="VD: Sưu tầm đồng hồ cổ / Nghiện dịch vị caramel"
                        className={inputCls}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="char-f-bio" className={labelCls}>
                        Tiểu sử Công khai &amp; Năng lực
                      </label>
                      <textarea
                        id="char-f-bio"
                        rows={3}
                        value={draft.bio}
                        onChange={(e) => updateField('bio', e.target.value)}
                        placeholder="Mô tả lai lịch, ngoại hình, phong cách chiến đấu..."
                        className={inputCls}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="char-f-dark" className="block text-[11px] font-medium text-purple-300 mb-1">
                        Cốt lõi Ẩn giấu / Bí mật / Vết thương tâm lý (Ẩn ở chế độ Công khai)
                      </label>
                      <textarea
                        id="char-f-dark"
                        rows={2}
                        value={draft.darkCore}
                        onChange={(e) => updateField('darkCore', e.target.value)}
                        placeholder="VD: Bí mật giao dịch chợ đen, chấn thương sau trận tập kích Trùng tộc..."
                        className={inputCls}
                      />
                    </div>
                  </div>

                  {/* Relationship Builder */}
                  <div className="pt-3 border-t border-slate-800 space-y-3">
                    <div className="text-xs font-semibold text-cyan-300">
                      Quản lý Mối quan hệ Nhân vật ({draft.relationships.length})
                    </div>

                    {draft.relationships.length > 0 && (
                      <div className="space-y-1.5">
                        {draft.relationships.map((r) => {
                          const target = characters.find((c) => c.id === r.targetId);
                          return (
                            <div
                              key={r.targetId}
                              className="flex items-center justify-between gap-2 p-2 rounded-md bg-[#0f182e] border border-slate-800 text-xs"
                            >
                              <div className="min-w-0">
                                <strong className="text-slate-100">
                                  {target ? target.name : r.targetId}
                                </strong>
                                <span className="mx-1.5 text-slate-500">·</span>
                                <span className="text-cyan-300">{r.type}</span>
                                {r.stage > 0 && (
                                  <span className="ml-1.5 text-pink-300">GĐ {r.stage}</span>
                                )}
                                {r.note && (
                                  <div className="text-[11px] text-slate-400 truncate">{r.note}</div>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveRelationship(r.targetId)}
                                aria-label={`Xóa liên kết với ${target?.name || r.targetId}`}
                                className="p-1 rounded text-slate-400 hover:text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {otherCharacters.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        Cần có ít nhất một nhân vật khác để tạo liên kết quan hệ.
                      </p>
                    ) : (
                      <div className="rounded-lg bg-[#080e1f] border border-slate-800 p-3 space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label htmlFor="rel-target" className={labelCls}>
                              Đối tượng Liên kết
                            </label>
                            <select
                              id="rel-target"
                              value={relTargetId}
                              onChange={(e) => setRelTargetId(e.target.value)}
                              className={inputCls}
                            >
                              {otherCharacters.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label htmlFor="rel-type" className={labelCls}>
                              Loại Quan hệ
                            </label>
                            <select
                              id="rel-type"
                              value={relType}
                              onChange={(e) => setRelType(e.target.value)}
                              className={inputCls}
                            >
                              {RELATIONSHIP_TYPES.map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label htmlFor="rel-stage" className={labelCls}>
                              Giai đoạn Tình cảm (5 Stage)
                            </label>
                            <select
                              id="rel-stage"
                              value={relStage}
                              onChange={(e) => setRelStage(Number(e.target.value))}
                              className={inputCls}
                            >
                              {STAGE_LABELS.map((s, idx) => (
                                <option key={s} value={idx}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label htmlFor="rel-bio" className={labelCls}>
                              Phản ứng Sinh học / Pheromone
                            </label>
                            <input
                              id="rel-bio"
                              type="text"
                              value={relBio}
                              onChange={(e) => setRelBio(e.target.value)}
                              placeholder="VD: An thần tức thì / Không mùi"
                              className={inputCls}
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={relNote}
                            onChange={(e) => setRelNote(e.target.value)}
                            placeholder="Ghi chú chi tiết về mối quan hệ này..."
                            aria-label="Ghi chú mối quan hệ"
                            className={`${inputCls} flex-1 min-w-[180px]`}
                          />
                          <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer whitespace-nowrap">
                            <input
                              type="checkbox"
                              checked={relTwoWay}
                              onChange={(e) => setRelTwoWay(e.target.checked)}
                              className="accent-cyan-400"
                            />
                            <span>Hai chiều</span>
                          </label>
                          <button
                            type="button"
                            onClick={handleAddRelationship}
                            className="px-3 py-1.5 rounded-md bg-cyan-500/20 border border-cyan-500/60 hover:bg-cyan-500/30 text-cyan-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Thêm Liên kết</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: MULTI-IMAGE GALLERY */}
              {activeTab === 4 && (
                <div className="space-y-4">
                  <div className="rounded-lg bg-[#080e1f] border border-slate-800 p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-cyan-300">
                          Đăng nhiều hình ảnh lên hồ sơ ({(draft.gallery || []).length})
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Chọn cùng lúc nhiều ảnh từ máy (tự nén nhẹ) hoặc dán đường dẫn URL kèm chú thích.
                        </p>
                      </div>
                      <div>
                        <input
                          ref={galleryFileRef}
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={handleGalleryFilesChange}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => galleryFileRef.current?.click()}
                          disabled={isGalCompressing}
                          className="px-3 py-1.5 rounded-md bg-cyan-500/20 border border-cyan-500/60 hover:bg-cyan-500/30 text-cyan-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <ImagePlus className="w-3.5 h-3.5" />
                          <span>{isGalCompressing ? 'Đang nén ảnh...' : 'Chọn nhiều ảnh từ máy'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2">
                      <input
                        type="text"
                        value={galUrlInput}
                        onChange={(e) => setGalUrlInput(e.target.value)}
                        placeholder="Hoặc dán URL hình ảnh..."
                        aria-label="URL hình ảnh thư viện"
                        className={inputCls}
                      />
                      <input
                        type="text"
                        value={galCaptionInput}
                        onChange={(e) => setGalCaptionInput(e.target.value)}
                        placeholder="Chú thích ảnh (tùy chọn)..."
                        aria-label="Chú thích ảnh thư viện"
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={handleAddGalleryUrl}
                        disabled={!galUrlInput.trim()}
                        className="px-3 py-1.5 rounded-md border border-slate-700 bg-[#0f182e] hover:border-cyan-400 disabled:opacity-40 text-cyan-200 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        <span>Thêm URL</span>
                      </button>
                    </div>
                  </div>

                  {(draft.gallery || []).length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-800 bg-[#070b16] p-8 text-center text-xs text-slate-500">
                      Chưa có ảnh nào trong thư viện của nhân vật này.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {(draft.gallery || []).map((img, idx) => (
                        <div
                          key={img.id}
                          className="rounded-lg overflow-hidden border border-slate-800 bg-[#091022] flex flex-col"
                        >
                          <div className="aspect-[4/3] bg-[#060912] overflow-hidden">
                            <img
                              src={img.url}
                              alt={img.caption || `Ảnh ${idx + 1}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="p-2 flex items-center justify-between gap-1.5">
                            <span className="text-[11px] text-slate-300 truncate flex-1">
                              {img.caption || `Ảnh #${idx + 1}`}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateField('avatar', img.url)}
                              title="Đặt làm ảnh đại diện"
                              aria-label="Đặt làm ảnh đại diện"
                              className="p-1 rounded text-slate-400 hover:text-amber-300 cursor-pointer"
                            >
                              <Star className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((prev) => ({
                                  ...prev,
                                  gallery: removeGalleryImage(prev.gallery, img.id),
                                }))
                              }
                              title="Xóa ảnh"
                              aria-label="Xóa ảnh"
                              className="p-1 rounded text-slate-400 hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-[#080d1a] flex items-center justify-between gap-3">
          <div>
            {editingChar && (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-rose-300">Xác nhận xóa vĩnh viễn?</span>
                  <button
                    type="button"
                    onClick={() => onDelete(editingChar.id)}
                    className="px-2.5 py-1.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Đồng ý Xóa
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2.5 py-1.5 rounded-md border border-slate-700 text-xs text-slate-300 cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="px-3 py-1.5 rounded-md border border-rose-500/50 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa Nhân vật</span>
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
              Lưu Hồ sơ
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
