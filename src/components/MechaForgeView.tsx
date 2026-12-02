import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Cpu,
  Eye,
  Grid,
  Palette,
  Plus,
  ShieldAlert,
  Sliders,
  Trash2,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import type { Character, CustomMecha, Faction } from '../types/world';
import {
  ENERGY_SWATCHES,
  MECHA_BACKPACKS,
  MECHA_BUILD_TIERS,
  MECHA_CORES,
  MECHA_FRAMES,
  MECHA_HEADS,
  MECHA_OFFHANDS,
  MECHA_PAINT_PRESETS,
  MECHA_WEAPONS,
  PRIMARY_SWATCHES,
  SECONDARY_SWATCHES,
} from '../data/mechaCatalog';
import { computeMechaStats, createNewCustomMecha } from '../utils/mechaLogic';
import {
  checkMechaSynergy,
  getFactionById,
  getVisibleCaste,
} from '../utils/worldLogic';
import { AvatarBadge } from './AvatarBadge';
import { MechaBlueprintSvg, MechaRadarChartSvg } from './MechaBlueprintSvg';

interface MechaForgeViewProps {
  mechas: CustomMecha[];
  characters: Character[];
  factions: Faction[];
  gmMode: boolean;
  initialPilotId?: string | null;
  onUpsertMecha: (mecha: CustomMecha) => void;
  onDeleteMecha: (mechaId: string) => void;
  onSyncMechaToPilot: (pilotId: string, mecha: CustomMecha, computedSync: number) => void;
  onOpenDossier: (charId: string) => void;
  onToast: (msg: string) => void;
}

type ConfigTab = 'parts' | 'core-paint' | 'pilot';

export const MechaForgeView: React.FC<MechaForgeViewProps> = ({
  mechas,
  characters,
  factions,
  gmMode,
  initialPilotId,
  onUpsertMecha,
  onDeleteMecha,
  onSyncMechaToPilot,
  onOpenDossier,
  onToast,
}) => {
  const [selectedMechaId, setSelectedMechaId] = useState<string>(() => {
    if (initialPilotId) {
      const byPilot = mechas.find((m) => m.pilotId === initialPilotId);
      if (byPilot) return byPilot.id;
    }
    return mechas[0]?.id || '';
  });
  const [configTab, setConfigTab] = useState<ConfigTab>('parts');
  const [blueprintMode, setBlueprintMode] = useState(false);
  const [showCallouts, setShowCallouts] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<'none' | 'hangar' | 'config'>('none');

  useEffect(() => {
    if (!initialPilotId) return;
    const match = mechas.find((m) => m.pilotId === initialPilotId);
    if (match) setSelectedMechaId(match.id);
  }, [initialPilotId, mechas]);

  const activeMecha = useMemo(
    () => mechas.find((m) => m.id === selectedMechaId) || mechas[0] || null,
    [mechas, selectedMechaId]
  );

  useEffect(() => {
    setConfirmDelete(false);
  }, [activeMecha?.id]);

  const activePilot = useMemo(
    () =>
      activeMecha?.pilotId
        ? characters.find((c) => c.id === activeMecha.pilotId) || null
        : null,
    [activeMecha, characters]
  );

  const stats = useMemo(
    () => (activeMecha ? computeMechaStats(activeMecha) : null),
    [activeMecha]
  );

  const synergy = useMemo(() => {
    if (!activeMecha || !activePilot) return null;
    return checkMechaSynergy(activePilot.mentalGrade, activeMecha.tier);
  }, [activeMecha, activePilot]);

  const updateMecha = (patch: Partial<CustomMecha>) => {
    if (!activeMecha) return;
    onUpsertMecha({
      ...activeMecha,
      ...patch,
      updatedAt: Date.now(),
    });
  };

  const handleCreateNewMecha = () => {
    const created = createNewCustomMecha(null, {
      name: `Cơ giáp Mẫu #${mechas.length + 1}`,
    });
    onUpsertMecha(created);
    setSelectedMechaId(created.id);
    setConfigTab('parts');
    setMobilePanel('none');
    onToast(`Đã khởi tạo khung cơ giáp mới [${created.name}].`);
  };

  const handleDuplicateMecha = () => {
    if (!activeMecha) return;
    const copy = createNewCustomMecha(null, {
      ...activeMecha,
      id: `mecha-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${activeMecha.name} (Bản sao)`,
      pilotId: null,
      updatedAt: Date.now(),
    });
    onUpsertMecha(copy);
    setSelectedMechaId(copy.id);
    onToast(`Đã nhân bản cơ giáp [${activeMecha.name}].`);
  };

  const renderHangarSidebar = () => (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-bold text-slate-200 tracking-wide">
            Kho Cơ Giáp (Hangar)
          </h2>
          <p className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
            {mechas.length} cỗ cơ giáp đã thiết kế
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMobilePanel('none')}
          aria-label="Đóng kho cơ giáp"
          className="lg:hidden p-1.5 rounded-md border border-slate-700 text-slate-300"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-2.5 border-b border-slate-800/80">
        <button
          type="button"
          data-testid="mecha-create-btn"
          onClick={handleCreateNewMecha}
          className="w-full py-2 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tạo Cơ giáp mới</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {mechas.map((m) => {
          const isSelected = activeMecha?.id === m.id;
          const pilot = m.pilotId ? characters.find((c) => c.id === m.pilotId) : null;
          return (
            <button
              key={m.id}
              type="button"
              data-testid={`hangar-item-${m.id}`}
              onClick={() => {
                setSelectedMechaId(m.id);
                setMobilePanel('none');
              }}
              className={`w-full text-left p-2.5 rounded-lg border transition-colors flex items-center gap-2.5 cursor-pointer ${
                isSelected
                  ? 'bg-cyan-500/12 border-cyan-500/60'
                  : 'bg-[#0b1326] border-slate-800/90 hover:border-slate-600'
              }`}
            >
              <span
                className="w-8 h-8 rounded-md shrink-0 flex items-center justify-center border"
                style={{
                  background: `linear-gradient(135deg, ${m.primaryColor} 45%, ${m.secondaryColor} 100%)`,
                  borderColor: m.energyColor,
                }}
                aria-hidden="true"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: m.energyColor }}
                />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-bold text-slate-100 truncate">{m.name}</span>
                  <span className="text-[10px] font-mono tabular-nums font-semibold text-cyan-300 shrink-0">
                    {m.tier.startsWith('SS') ? 'SS+' : m.tier}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                  {pilot ? `Phi công: ${pilot.name}` : 'Chưa gán phi công'}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderConfiguratorPanel = () => {
    if (!activeMecha || !stats) return null;

    return (
      <div className="flex flex-col h-full">
        {/* Segmented Tabs */}
        <div className="p-3 border-b border-slate-800 flex items-center gap-2">
          <div className="flex-1 grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#070b16] border border-slate-800">
            <button
              type="button"
              data-testid="mecha-tab-parts"
              onClick={() => setConfigTab('parts')}
              className={`py-1.5 px-1.5 rounded-md text-[11px] font-semibold transition-colors inline-flex items-center justify-center gap-1 cursor-pointer ${
                configTab === 'parts'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Wrench className="w-3 h-3" />
              <span>Bộ phận</span>
            </button>
            <button
              type="button"
              data-testid="mecha-tab-paint"
              onClick={() => setConfigTab('core-paint')}
              className={`py-1.5 px-1.5 rounded-md text-[11px] font-semibold transition-colors inline-flex items-center justify-center gap-1 cursor-pointer ${
                configTab === 'core-paint'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Palette className="w-3 h-3" />
              <span>Lõi &amp; Sơn</span>
            </button>
            <button
              type="button"
              data-testid="mecha-tab-pilot"
              onClick={() => setConfigTab('pilot')}
              className={`py-1.5 px-1.5 rounded-md text-[11px] font-semibold transition-colors inline-flex items-center justify-center gap-1 cursor-pointer ${
                configTab === 'pilot'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <UserCheck className="w-3 h-3" />
              <span>Phi công</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => setMobilePanel('none')}
            aria-label="Đóng bảng tùy chỉnh cơ giáp"
            className="lg:hidden p-1.5 rounded-md border border-slate-700 text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-5 text-xs">
          {configTab === 'parts' && (
            <>
              {/* Frame Selector */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-slate-300">
                  1. Khung Cơ giáp (Frame)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {MECHA_FRAMES.map((frame) => {
                    const active = activeMecha.frameId === frame.id;
                    return (
                      <button
                        key={frame.id}
                        type="button"
                        data-testid={`mecha-frame-${frame.id}`}
                        onClick={() => updateMecha({ frameId: frame.id })}
                        title={frame.desc}
                        className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-cyan-500/15 border-cyan-400 text-cyan-100'
                            : 'bg-[#070b16] border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="text-[11px] font-bold leading-snug">{frame.name}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5 truncate">{frame.tag}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Head Unit */}
              <div className="space-y-1.5 border-t border-slate-800 pt-4">
                <label className="block space-y-1.5">
                  <span className="text-[11px] font-semibold text-slate-300">
                    2. Đầu &amp; Hệ thống Cảm biến
                  </span>
                  <select
                    data-testid="mecha-head-select"
                    value={activeMecha.headId}
                    onChange={(e) =>
                      updateMecha({ headId: e.target.value as CustomMecha['headId'] })
                    }
                    className="w-full bg-[#070b16] border border-slate-700/80 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                  >
                    {MECHA_HEADS.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} ({h.tag})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Backpack / Wings */}
              <div className="space-y-1.5">
                <label className="block space-y-1.5">
                  <span className="text-[11px] font-semibold text-slate-300">
                    3. Động cơ Phản lực &amp; Cánh đẩy
                  </span>
                  <select
                    data-testid="mecha-backpack-select"
                    value={activeMecha.backpackId}
                    onChange={(e) =>
                      updateMecha({
                        backpackId: e.target.value as CustomMecha['backpackId'],
                      })
                    }
                    className="w-full bg-[#070b16] border border-slate-700/80 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                  >
                    {MECHA_BACKPACKS.map((bp) => (
                      <option key={bp.id} value={bp.id}>
                        {bp.name} ({bp.tag})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Right Arm Primary Weapon */}
              <div className="space-y-2 border-t border-slate-800 pt-4">
                <div className="text-[11px] font-semibold text-slate-300">
                  4. Vũ khí Chính (Tay phải)
                </div>
                <div className="space-y-1.5">
                  {MECHA_WEAPONS.map((wp) => {
                    const active = activeMecha.rightWeaponId === wp.id;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        data-testid={`mecha-weapon-${wp.id}`}
                        onClick={() => updateMecha({ rightWeaponId: wp.id })}
                        className={`w-full p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-cyan-500/15 border-cyan-400 text-cyan-100'
                            : 'bg-[#070b16] border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold">{wp.name}</span>
                          <span className="text-[10px] text-slate-500 shrink-0">{wp.tag}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Left Arm Offhand */}
              <div className="space-y-2 border-t border-slate-800 pt-4">
                <div className="text-[11px] font-semibold text-slate-300">
                  5. Trang bị Phụ / Khiên (Tay trái)
                </div>
                <div className="space-y-1.5">
                  {MECHA_OFFHANDS.map((oh) => {
                    const active = activeMecha.leftOffhandId === oh.id;
                    return (
                      <button
                        key={oh.id}
                        type="button"
                        data-testid={`mecha-offhand-${oh.id}`}
                        onClick={() => updateMecha({ leftOffhandId: oh.id })}
                        className={`w-full p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-cyan-500/15 border-cyan-400 text-cyan-100'
                            : 'bg-[#070b16] border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold">{oh.name}</span>
                          <span className="text-[10px] text-slate-500 shrink-0">{oh.tag}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {configTab === 'core-paint' && (
            <>
              {/* Mecha Tier */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-slate-300">
                  Phân hạng Cơ giáp (Tier)
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {MECHA_BUILD_TIERS.map((t) => {
                    const active = activeMecha.tier === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        data-testid={`mecha-tier-${t.id}`}
                        onClick={() => updateMecha({ tier: t.id })}
                        className={`py-2 px-2 rounded-lg border text-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-cyan-500/15 border-cyan-400 text-cyan-200 font-bold'
                            : 'bg-[#070b16] border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="text-[11px]">{t.shortLabel}</div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          Min {t.minMental}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Neural Core */}
              <div className="space-y-2 border-t border-slate-800 pt-4">
                <div className="text-[11px] font-semibold text-slate-300">
                  Lõi Năng lượng &amp; Kết nối Nơ-ron
                </div>
                <div className="space-y-1.5">
                  {MECHA_CORES.map((core) => {
                    const active = activeMecha.coreId === core.id;
                    return (
                      <button
                        key={core.id}
                        type="button"
                        data-testid={`mecha-core-${core.id}`}
                        onClick={() => updateMecha({ coreId: core.id })}
                        className={`w-full p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-cyan-500/15 border-cyan-400 text-cyan-100'
                            : 'bg-[#070b16] border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold">{core.name}</span>
                          <span className="text-[10px] text-slate-500 shrink-0">{core.tag}</span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                          {core.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Paint Presets */}
              <div className="space-y-2 border-t border-slate-800 pt-4">
                <div className="text-[11px] font-semibold text-slate-300">
                  Bộ phối màu Đế Quốc (Presets)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {MECHA_PAINT_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      data-testid={`mecha-paint-${preset.id}`}
                      onClick={() =>
                        updateMecha({
                          primaryColor: preset.primary,
                          secondaryColor: preset.secondary,
                          energyColor: preset.energy,
                        })
                      }
                      className="p-2 rounded-lg border border-slate-800 bg-[#070b16] hover:border-cyan-500/60 flex items-center gap-2 text-left cursor-pointer"
                    >
                      <span className="flex items-center -space-x-1 shrink-0">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-slate-900"
                          style={{ backgroundColor: preset.primary }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-slate-900"
                          style={{ backgroundColor: preset.secondary }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-slate-900"
                          style={{ backgroundColor: preset.energy }}
                        />
                      </span>
                      <span className="text-[11px] text-slate-200 truncate">{preset.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Fine Color Swatches */}
              <div className="space-y-3 border-t border-slate-800 pt-4">
                {[
                  {
                    label: 'Màu Giáp chính',
                    value: activeMecha.primaryColor,
                    swatches: PRIMARY_SWATCHES,
                    key: 'primaryColor' as const,
                  },
                  {
                    label: 'Màu Khung phụ & Khớp',
                    value: activeMecha.secondaryColor,
                    swatches: SECONDARY_SWATCHES,
                    key: 'secondaryColor' as const,
                  },
                  {
                    label: 'Màu Quang năng & Kính ngắm',
                    value: activeMecha.energyColor,
                    swatches: ENERGY_SWATCHES,
                    key: 'energyColor' as const,
                  },
                ].map((group) => (
                  <div key={group.key} className="space-y-1.5">
                    <div className="text-[11px] text-slate-400">{group.label}</div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {group.swatches.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          aria-label={`${group.label} ${hex}`}
                          onClick={() => updateMecha({ [group.key]: hex })}
                          className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                            group.value === hex
                              ? 'border-white scale-110'
                              : 'border-slate-700 hover:scale-105'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {configTab === 'pilot' && (
            <>
              {/* Identity Fields */}
              <div className="space-y-2.5">
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-300">Tên Cơ giáp</span>
                  <input
                    type="text"
                    data-testid="mecha-name-input"
                    value={activeMecha.name}
                    onChange={(e) => updateMecha({ name: e.target.value })}
                    placeholder="VD: Valkyrie Zero, Aegis Dawn..."
                    className="w-full bg-[#070b16] border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-300">
                    Mã số Đăng ký / Khung hiệu
                  </span>
                  <input
                    type="text"
                    value={activeMecha.codeName}
                    onChange={(e) => updateMecha({ codeName: e.target.value })}
                    placeholder="VD: RZ-001 · TIỀN TUYẾN"
                    className="w-full bg-[#070b16] border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-100 focus:outline-none focus:border-cyan-400"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-300">
                    Vật chứa Áp súc Không gian {stats.supportsSpatial ? '(Đã kích hoạt)' : '(Cần Hạng S+)'}
                  </span>
                  <input
                    type="text"
                    value={activeMecha.spatialForm}
                    onChange={(e) => updateMecha({ spatialForm: e.target.value })}
                    placeholder={
                      stats.supportsSpatial
                        ? 'VD: Nhẫn Bạc, Mặt dây chuyền, Khuy măng sét...'
                        : 'Nâng lên Hạng S hoặc dùng Lõi Auclair để thu gọn...'
                    }
                    className="w-full bg-[#070b16] border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                  />
                </label>
              </div>

              {/* Pilot Assignment & Live Synergy */}
              <div className="space-y-2.5 border-t border-slate-800 pt-4">
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-300">
                    Gán Phi công Điều khiển
                  </span>
                  <select
                    data-testid="mecha-pilot-select"
                    value={activeMecha.pilotId || ''}
                    onChange={(e) =>
                      updateMecha({ pilotId: e.target.value || null })
                    }
                    className="w-full bg-[#070b16] border border-slate-700/80 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                  >
                    <option value="">Chưa gán phi công (Mẫu trưng bày)</option>
                    {characters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} — Tinh thần lực {c.mentalGrade} ({getVisibleCaste(c, gmMode)})
                      </option>
                    ))}
                  </select>
                </label>

                {activePilot && synergy && (
                  <div
                    data-testid="mecha-synergy-box"
                    className={`p-3 rounded-lg border space-y-2 ${
                      synergy.status === 'danger'
                        ? 'bg-rose-950/35 border-rose-500/60'
                        : synergy.status === 'warning'
                        ? 'bg-amber-950/35 border-amber-500/60'
                        : 'bg-emerald-950/25 border-emerald-500/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <AvatarBadge character={activePilot} gmMode={gmMode} size="sm" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-100 truncate">
                            {activePilot.name}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {getFactionById(factions, activePilot.factionId).name} · Cấp{' '}
                            <strong className="text-slate-200">{activePilot.mentalGrade}</strong>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenDossier(activePilot.id)}
                        className="text-[11px] text-cyan-300 hover:underline shrink-0 cursor-pointer"
                      >
                        Hồ sơ
                      </button>
                    </div>

                    <div
                      className={`text-xs font-bold flex items-center gap-1.5 ${
                        synergy.status === 'danger'
                          ? 'text-rose-300'
                          : synergy.status === 'warning'
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                      }`}
                    >
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      <span>{synergy.title}</span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {synergy.detail}
                    </p>

                    <button
                      type="button"
                      data-testid="mecha-sync-pilot-btn"
                      onClick={() =>
                        onSyncMechaToPilot(activePilot.id, activeMecha, stats.sync)
                      }
                      className="w-full py-2 px-3 rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Đồng bộ vào Hồ sơ Phi công</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Lore Notes */}
              <div className="space-y-1.5 border-t border-slate-800 pt-4">
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-300">
                    Lịch sử chế tạo &amp; Ghi chú chiến trường
                  </span>
                  <textarea
                    rows={4}
                    value={activeMecha.loreNote}
                    onChange={(e) => updateMecha({ loreNote: e.target.value })}
                    placeholder="Ghi lại lịch sử ra đời, vết sẹo trận mạc hoặc chỉnh sửa riêng..."
                    className="w-full bg-[#070b16] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-400 resize-none"
                  />
                </label>
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <main className="flex-1 flex overflow-hidden bg-[#060912] relative">
      {/* Desktop Left Hangar Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 border-r border-slate-800 bg-[#080e1d] flex-col overflow-hidden">
        {renderHangarSidebar()}
      </aside>

      {/* Mobile Hangar Drawer */}
      {mobilePanel === 'hangar' && (
        <div
          onClick={() => setMobilePanel('none')}
          className="lg:hidden fixed inset-0 z-40 bg-slate-950/70 flex"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-72 max-w-[85vw] h-full bg-[#080e1d] border-r border-slate-800"
          >
            {renderHangarSidebar()}
          </div>
        </div>
      )}

      {/* Center Stage: Live Mecha Blueprint & Combat Telemetry */}
      <section className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Quick Bar (only shown when hangar is empty) */}
        {!activeMecha && (
          <div className="lg:hidden flex items-center justify-between gap-2 px-2.5 py-1.5 border-b border-slate-800 bg-[#090f1f]">
            <button
              type="button"
              onClick={() => setMobilePanel('hangar')}
              className="px-2.5 py-1 rounded-md border border-slate-700 bg-[#070b16] text-xs text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Cpu className="w-3.5 h-3.5 text-cyan-400" />
              <span className="truncate max-w-[140px]">Kho Cơ giáp</span>
            </button>
          </div>
        )}

        {!activeMecha || !stats ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="max-w-md text-center rounded-xl border border-slate-800 bg-[#0b1326] p-8 space-y-4">
              <Cpu className="w-10 h-10 text-cyan-400 mx-auto" />
              <h1 className="text-base font-bold text-slate-100">
                Kho Cơ Giáp đang trống
              </h1>
              <p className="text-xs text-slate-400 leading-relaxed">
                Khởi tạo nguyên mẫu cơ giáp đầu tiên để tùy biến khung giáp, vũ khí, lõi năng lượng và màu sơn theo ý thích.
              </p>
              <button
                type="button"
                onClick={handleCreateNewMecha}
                className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tạo Cơ giáp mới</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-y-auto">
            {/* Unified Top Telemetry & Mode Ribbon */}
            <div className="px-2.5 sm:px-4 py-1.5 sm:py-2.5 border-b border-slate-800 bg-[#0a1122] flex items-center justify-between gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobilePanel('hangar')}
                  aria-label="Mở danh sách Kho Cơ giáp"
                  className="lg:hidden px-2 py-1 rounded-md border border-slate-700 bg-[#070b16] text-[11px] font-semibold text-slate-200 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Cpu className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>Kho</span>
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <h1
                      data-testid="active-mecha-title"
                      className="text-xs sm:text-base font-bold text-slate-50 truncate"
                    >
                      {activeMecha.name}
                    </h1>
                    <span className="hidden sm:inline text-[11px] font-mono tabular-nums text-cyan-300 shrink-0">
                      {activeMecha.tier} · {stats.heightMeters}m · {stats.massTons} tấn
                    </span>
                  </div>
                  <div className="hidden sm:block text-[11px] text-slate-400 truncate mt-0.5">
                    {activePilot
                      ? `Phi công: ${activePilot.name} (Tinh thần lực ${activePilot.mentalGrade})`
                      : 'Chưa chỉ định phi công'}
                    {stats.supportsSpatial && activeMecha.spatialForm
                      ? ` · Áp súc: ${activeMecha.spatialForm}`
                      : ''}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="mecha-blueprint-toggle"
                  onClick={() => setBlueprintMode((v) => !v)}
                  aria-pressed={blueprintMode}
                  className={`px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-md border text-[11px] sm:text-xs font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    blueprintMode
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-700 bg-[#070b16] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  <span>Bản vẽ</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowCallouts((v) => !v)}
                  aria-pressed={showCallouts}
                  aria-label="Hiện hoặc ẩn chú thích kỹ thuật"
                  className={`px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-md border text-[11px] sm:text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                    showCallouts
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-700 bg-[#070b16] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Chú thích</span>
                </button>

                <button
                  type="button"
                  onClick={handleDuplicateMecha}
                  title="Nhân bản cơ giáp này"
                  aria-label="Nhân bản cơ giáp"
                  className="hidden sm:inline-flex px-2.5 py-1.5 rounded-md border border-slate-700 bg-[#070b16] hover:border-cyan-400 text-slate-300 text-xs items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Nhân bản</span>
                </button>

                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    aria-label={`Xóa cơ giáp ${activeMecha.name}`}
                    className="p-1.5 rounded-md border border-slate-700 bg-[#070b16] hover:border-rose-400 text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <div className="flex items-center gap-1 bg-rose-950/60 border border-rose-500/60 rounded-md px-2 py-1">
                    <span className="text-[11px] text-rose-200">Xóa?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteMecha(activeMecha.id);
                        setConfirmDelete(false);
                      }}
                      className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[10px] font-semibold cursor-pointer"
                    >
                      Đồng ý
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-1.5 py-0.5 rounded text-slate-300 text-[10px] cursor-pointer"
                    >
                      Hủy
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setMobilePanel('config')}
                  className="lg:hidden px-2 py-1 rounded-md bg-cyan-500/20 border border-cyan-500/55 text-[11px] font-semibold text-cyan-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5 shrink-0" />
                  <span>Tùy chỉnh</span>
                </button>
              </div>
            </div>

            {/* Live Blueprint Canvas */}
            <div className="flex-1 flex items-center justify-center p-3 sm:p-5 bg-[radial-gradient(circle_at_50%_40%,#0d1a34_0%,#060912_75%)]">
              <div className="w-full max-w-[700px]">
                <MechaBlueprintSvg
                  mecha={activeMecha}
                  stats={stats}
                  blueprintMode={blueprintMode}
                  showCallouts={showCallouts}
                />
              </div>
            </div>

            {/* Bottom Combat Telemetry & Radar Tray */}
            <div className="px-4 py-3.5 border-t border-slate-800 bg-[#090f1f] shrink-0">
              <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center gap-5">
                <MechaRadarChartSvg stats={stats} accentColor={activeMecha.energyColor} />

                <div className="flex-1 w-full grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-2.5">
                  {[
                    { label: 'Hỏa lực', val: stats.firepower },
                    { label: 'Giáp bảo vệ', val: stats.armor },
                    { label: 'Cơ động', val: stats.mobility },
                    { label: 'Đồng bộ Nơ-ron', val: stats.sync },
                    { label: 'Công suất Lõi', val: stats.output },
                    { label: 'Tản nhiệt', val: stats.thermal },
                  ].map((s) => (
                    <div key={s.label} className="space-y-1">
                      <div className="flex items-baseline justify-between text-[11px]">
                        <span className="text-slate-400">{s.label}</span>
                        <span className="font-mono tabular-nums font-bold text-slate-100">
                          {s.val}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-200"
                          style={{
                            width: `${s.val}%`,
                            backgroundColor: activeMecha.energyColor,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="w-full md:w-44 shrink-0 border-t md:border-t-0 md:border-l border-slate-800 pt-3 md:pt-0 md:pl-4 space-y-1.5 text-xs">
                  <div className="flex items-baseline justify-between md:block">
                    <span className="text-[11px] text-slate-400">Chỉ số Tổng hợp</span>
                    <div
                      data-testid="mecha-overall-power"
                      className="text-2xl font-mono tabular-nums font-bold text-slate-50"
                    >
                      {stats.overallPower}
                      <span className="text-xs font-normal text-slate-500 ml-1">/100</span>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Yêu cầu tối thiểu:{' '}
                    <strong className="text-cyan-300 font-mono">
                      Cấp {stats.recommendedMental}+
                    </strong>
                  </div>
                  {synergy && (
                    <div
                      className={`text-[11px] font-semibold ${
                        synergy.status === 'danger'
                          ? 'text-rose-300'
                          : synergy.status === 'warning'
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                      }`}
                    >
                      {synergy.status === 'danger'
                        ? '✖ Quá tải Nơ-ron'
                        : synergy.status === 'warning'
                        ? '▲ Lệch ngưỡng'
                        : '● Cộng hưởng Tối ưu'}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Desktop Right Configurator Sidebar */}
      {activeMecha && (
        <aside className="hidden lg:flex w-80 xl:w-[350px] shrink-0 border-l border-slate-800 bg-[#080e1d] flex-col overflow-hidden">
          {renderConfiguratorPanel()}
        </aside>
      )}

      {/* Mobile Configurator Drawer (62vh bottom sheet on phones) */}
      {mobilePanel === 'config' && activeMecha && (
        <div
          onClick={() => setMobilePanel('none')}
          className="lg:hidden fixed inset-0 z-40 bg-slate-950/60 flex items-end sm:items-stretch justify-center sm:justify-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:w-80 sm:max-w-[90vw] h-[62vh] sm:h-full rounded-t-2xl sm:rounded-none bg-[#080e1d] border-t sm:border-t-0 sm:border-l border-slate-700 overflow-hidden flex flex-col bottom-sheet-enter shadow-2xl"
          >
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {renderConfiguratorPanel()}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
