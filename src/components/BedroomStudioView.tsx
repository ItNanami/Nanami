import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BedDouble,
  ChevronDown,
  Copy,
  DoorOpen,
  Grid,
  Hand,
  Home,
  Layers,
  Lightbulb,
  LightbulbOff,
  MapPin,
  Moon,
  Package,
  Palette,
  Pencil,
  Plus,
  Power,
  RotateCw,
  Search,
  Sparkles,
  Trash2,
  User,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import type {
  BedroomTemplateId,
  Character,
  CharacterBedroom,
  Faction,
  FurnitureCategory,
  MapLocation,
  PlacedFurnitureItem,
  SmallPropCategory,
} from '../types/world';
import {
  BEDROOM_TEMPLATES,
  BEDROOM_TEMPLATE_BY_ID,
  FLOOR_THEMES,
  FURNITURE_BY_ID,
  FURNITURE_CATALOG,
  FURNITURE_CATEGORIES,
  LIGHTING_MOODS,
  WALL_THEMES,
  type FurnitureCatalogItem,
} from '../data/bedroomCatalog';
import {
  SMALL_PROP_BY_ID,
  SMALL_PROP_CATALOG,
  SMALL_PROP_CATEGORIES,
  getFurnitureStorageSpec,
} from '../data/smallPropsCatalog';
import {
  addSmallPropToFurniture,
  applyTemplateChange,
  clampItemToRoom,
  createBedroomFromTemplate,
  findFirstFreeSpot,
  getRotatedDimensions,
  hasFurnitureCollision,
  interactWithSmallProp,
  mountAvatarOnItem,
  removeSmallPropFromFurniture,
  standUpAvatar,
  suggestTemplateForCharacter,
  toggleFurnitureOpen,
  toggleFurniturePower,
  toggleRoomLights,
} from '../utils/bedroomLogic';
import {
  getCasteRingColor,
  getCasteTextClass,
  getFactionById,
  getInitials,
  getLocById,
  getVisibleCaste,
} from '../utils/worldLogic';
import { AvatarBadge } from './AvatarBadge';
import { BedroomFurnitureSvg } from './BedroomFurnitureSvg';
import { Bedroom3DCanvas } from './Bedroom3DCanvas';

interface BedroomStudioViewProps {
  characters: Character[];
  factions: Faction[];
  locations: MapLocation[];
  bedrooms: CharacterBedroom[];
  gmMode: boolean;
  initialCharId: string | null;
  onUpsertBedroom: (bedroom: CharacterBedroom) => void;
  onDeleteBedroom: (characterId: string) => void;
  onJumpToLocation: (locId: string) => void;
  onOpenDossier: (charId: string) => void;
  onToast: (msg: string) => void;
}

const AVATAR_HAIR_PALETTE = ['#1e293b', '#e2e8f0', '#7c2d12', '#312e81', '#831843', '#134e4a'];

function getAvatarHairColor(char: Character): string {
  if (char.id === 'char-elodie') return '#fef3c7';
  if (char.id === 'char-theo') return '#452719';
  let hash = 0;
  for (let i = 0; i < char.id.length; i += 1) {
    hash = (hash * 31 + char.id.charCodeAt(i)) | 0;
  }
  return AVATAR_HAIR_PALETTE[Math.abs(hash) % AVATAR_HAIR_PALETTE.length];
}

export const BedroomStudioView: React.FC<BedroomStudioViewProps> = ({
  characters,
  factions,
  locations,
  bedrooms,
  gmMode,
  initialCharId,
  onUpsertBedroom,
  onDeleteBedroom,
  onJumpToLocation,
  onOpenDossier,
  onToast,
}) => {
  const [selectedCharId, setSelectedCharId] = useState<string>(() => {
    if (initialCharId && characters.some((c) => c.id === initialCharId)) return initialCharId;
    if (bedrooms.length > 0 && characters.some((c) => c.id === bedrooms[0].characterId)) {
      return bedrooms[0].characterId;
    }
    return characters[0]?.id || '';
  });

  useEffect(() => {
    if (initialCharId && characters.some((c) => c.id === initialCharId)) {
      setSelectedCharId(initialCharId);
    }
  }, [initialCharId, characters]);

  const activeChar = useMemo(
    () => characters.find((c) => c.id === selectedCharId) || characters[0] || null,
    [characters, selectedCharId]
  );

  const activeBedroom = useMemo(
    () => (activeChar ? bedrooms.find((b) => b.characterId === activeChar.id) || null : null),
    [bedrooms, activeChar]
  );

  // Creation wizard state (when active character does not have a bedroom yet)
  const [draftTemplateId, setDraftTemplateId] = useState<BedroomTemplateId>('dorm-standard');
  const [draftRoomName, setDraftRoomName] = useState('');
  const [draftLocationId, setDraftLocationId] = useState('');
  const [draftStartEmpty, setDraftStartEmpty] = useState(false);

  useEffect(() => {
    if (!activeChar || activeBedroom) return;
    const suggested = suggestTemplateForCharacter(activeChar);
    const tpl = BEDROOM_TEMPLATE_BY_ID[suggested];
    setDraftTemplateId(suggested);
    setDraftRoomName(`${tpl.shortTag} của ${activeChar.name}`);
    setDraftLocationId(activeChar.locationId || tpl.defaultLocationId);
    setDraftStartEmpty(false);
  }, [activeChar, activeBedroom]);

  // Decorator workspace UI states
  const [editMode, setEditMode] = useState(false);
  const [rightTab, setRightTab] = useState<'catalog' | 'placed' | 'style'>('placed');
  const [categoryFilter, setCategoryFilter] = useState<FurnitureCategory | 'all'>('all');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [propPickerItemId, setPropPickerItemId] = useState<string | null>(null);
  const [propCategoryFilter, setPropCategoryFilter] = useState<SmallPropCategory | 'all'>('all');
  const [showGrid, setShowGrid] = useState(true);
  const [showAvatarInRoom, setShowAvatarInRoom] = useState(true);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDeleteRoom, setConfirmDeleteRoom] = useState(false);

  // Mobile drawers
  const [mobilePanel, setMobilePanel] = useState<'none' | 'chars' | 'tools'>('none');

  useEffect(() => {
    setSelectedItemId(null);
    setPropPickerItemId(null);
    setConfirmClear(false);
    setConfirmDeleteRoom(false);
  }, [selectedCharId]);

  useEffect(() => {
    if (propPickerItemId && propPickerItemId !== selectedItemId) {
      setPropPickerItemId(null);
    }
  }, [selectedItemId, propPickerItemId]);

  const template = activeBedroom ? BEDROOM_TEMPLATE_BY_ID[activeBedroom.templateId] : null;
  const floorTheme = activeBedroom
    ? FLOOR_THEMES.find((f) => f.id === activeBedroom.floorThemeId) || FLOOR_THEMES[0]
    : FLOOR_THEMES[0];
  const wallTheme = activeBedroom
    ? WALL_THEMES.find((w) => w.id === activeBedroom.wallThemeId) || WALL_THEMES[0]
    : WALL_THEMES[0];
  const lightingMood = activeBedroom
    ? LIGHTING_MOODS.find((m) => m.id === activeBedroom.lightingMood) || LIGHTING_MOODS[0]
    : LIGHTING_MOODS[0];

  const selectedItem = useMemo(
    () =>
      activeBedroom && selectedItemId
        ? activeBedroom.items.find((i) => i.id === selectedItemId) || null
        : null,
    [activeBedroom, selectedItemId]
  );

  const selectedItemCatalog = selectedItem ? FURNITURE_BY_ID[selectedItem.catalogId] : null;

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return FURNITURE_CATALOG.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (q && !`${item.name} ${item.desc}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [categoryFilter, catalogSearch]);

  const updateRoom = useCallback(
    (updater: (prev: CharacterBedroom) => CharacterBedroom) => {
      if (!activeBedroom) return;
      onUpsertBedroom({
        ...updater(activeBedroom),
        updatedAt: Date.now(),
      });
    },
    [activeBedroom, onUpsertBedroom]
  );

  const handleCreateBedroom = () => {
    if (!activeChar) return;
    const room = createBedroomFromTemplate(activeChar, draftTemplateId, {
      roomName: draftRoomName,
      linkedLocationId: draftLocationId,
      startEmpty: draftStartEmpty,
    });
    onUpsertBedroom(room);
    onToast(`Đã tạo ${room.roomName}. Bạn có thể kéo thả và trang trí nội thất ngay!`);
  };

  const handleAddFurniture = (catItem: FurnitureCatalogItem) => {
    if (!activeBedroom || !template) return;
    const spot = findFirstFreeSpot(activeBedroom.items, catItem, template.cols, template.rows, 0);
    if (!spot) {
      onToast(`Không còn đủ chỗ trống (${catItem.w}×${catItem.h}) cho [${catItem.name}]. Hãy xoay, di chuyển đồ khác hoặc đổi phòng lớn hơn!`);
      return;
    }
    const newItem: PlacedFurnitureItem = {
      id: `furn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      catalogId: catItem.id,
      x: spot.x,
      y: spot.y,
      rotation: 0,
      colorVariant: catItem.defaultColor,
      isOpen: false,
      isPoweredOn: true,
    };
    updateRoom((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
    }));
    setSelectedItemId(newItem.id);
    if (!editMode) {
      setEditMode(true);
      onToast(`Đã bật chế độ Chỉnh sửa và thêm [${catItem.name}] vào phòng.`);
    }
    if (mobilePanel === 'tools') setMobilePanel('none');
  };

  const handleRotateSelected = useCallback(() => {
    if (!activeBedroom || !template || !selectedItem || !selectedItemCatalog) return;
    const nextRot = ((selectedItem.rotation + 90) % 360) as 0 | 90 | 180 | 270;
    const nextDims = getRotatedDimensions(selectedItemCatalog.w, selectedItemCatalog.h, nextRot);
    const clamped = clampItemToRoom(
      selectedItem.x,
      selectedItem.y,
      nextDims.w,
      nextDims.h,
      template.cols,
      template.rows
    );

    let targetPos = clamped;
    if (
      hasFurnitureCollision(
        activeBedroom.items,
        { catalogId: selectedItem.catalogId, x: clamped.x, y: clamped.y, rotation: nextRot },
        template.cols,
        template.rows,
        selectedItem.id
      )
    ) {
      const alt = findFirstFreeSpot(
        activeBedroom.items.filter((i) => i.id !== selectedItem.id),
        selectedItemCatalog,
        template.cols,
        template.rows,
        nextRot
      );
      if (!alt) {
        onToast('Không đủ không gian để xoay món đồ này tại vị trí hiện tại.');
        return;
      }
      targetPos = alt;
    }

    updateRoom((prev) => ({
      ...prev,
      items: prev.items.map((it) =>
        it.id === selectedItem.id
          ? { ...it, rotation: nextRot, x: targetPos.x, y: targetPos.y }
          : it
      ),
    }));
  }, [activeBedroom, template, selectedItem, selectedItemCatalog, updateRoom, onToast]);

  const handleDuplicateSelected = useCallback(() => {
    if (!activeBedroom || !template || !selectedItem || !selectedItemCatalog) return;
    const spot = findFirstFreeSpot(
      activeBedroom.items,
      selectedItemCatalog,
      template.cols,
      template.rows,
      selectedItem.rotation
    );
    if (!spot) {
      onToast('Phòng không còn đủ chỗ trống để nhân bản món đồ này.');
      return;
    }
    const copy: PlacedFurnitureItem = {
      ...selectedItem,
      id: `furn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      x: spot.x,
      y: spot.y,
    };
    updateRoom((prev) => ({
      ...prev,
      items: [...prev.items, copy],
    }));
    setSelectedItemId(copy.id);
  }, [activeBedroom, template, selectedItem, selectedItemCatalog, updateRoom, onToast]);

  const handleDeleteSelected = useCallback(() => {
    if (!activeBedroom || !selectedItem) return;
    updateRoom((prev) => {
      const wasAnchored = prev.avatarAnchorItemId === selectedItem.id;
      return {
        ...prev,
        items: prev.items.filter((it) => it.id !== selectedItem.id),
        avatarAnchorItemId: wasAnchored ? null : prev.avatarAnchorItemId,
        avatarPose: wasAnchored ? 'stand' : prev.avatarPose,
      };
    });
    setSelectedItemId(null);
  }, [activeBedroom, selectedItem, updateRoom]);

  const handleToggleOpen = useCallback(
    (itemId: string) => {
      if (!activeBedroom) return;
      updateRoom((prev) => toggleFurnitureOpen(prev, itemId));
    },
    [activeBedroom, updateRoom]
  );

  const handleTogglePower = useCallback(
    (itemId: string) => {
      if (!activeBedroom) return;
      updateRoom((prev) => toggleFurniturePower(prev, itemId));
    },
    [activeBedroom, updateRoom]
  );

  const handleToggleRoomLights = useCallback(() => {
    if (!activeBedroom) return;
    const nextOn = activeBedroom.roomLightsOn === false;
    updateRoom((prev) => toggleRoomLights(prev));
    onToast(
      nextOn
        ? 'Đã bật đèn trần phòng ngủ — ánh sáng toàn phòng đã được khôi phục.'
        : 'Đã tắt đèn phòng — căn phòng tối xuống, chỉ còn ánh sáng từ các đèn phụ đang bật.'
    );
  }, [activeBedroom, updateRoom, onToast]);

  const handlePackSmallProp = useCallback(
    (itemId: string, propId: string) => {
      if (!activeBedroom) return;
      const propDef = SMALL_PROP_BY_ID[propId];
      const result = addSmallPropToFurniture(activeBedroom, itemId, propId);
      if (!result.added) {
        if (result.reason === 'full') {
          onToast('Ngăn chứa này đã đầy! Hãy lấy bớt đồ ra trước khi xếp thêm.');
        }
        return;
      }
      onUpsertBedroom({ ...result.bedroom, updatedAt: Date.now() });
      if (propDef) {
        onToast(`Đã xếp [${propDef.name}] vào ngăn chứa.`);
      }
    },
    [activeBedroom, onUpsertBedroom, onToast]
  );

  const handleRemoveSmallProp = useCallback(
    (itemId: string, storedPropId: string) => {
      if (!activeBedroom) return;
      updateRoom((prev) => removeSmallPropFromFurniture(prev, itemId, storedPropId));
    },
    [activeBedroom, updateRoom]
  );

  const handleInteractSmallProp = useCallback(
    (itemId: string, storedPropId: string) => {
      if (!activeBedroom) return;
      const result = interactWithSmallProp(activeBedroom, itemId, storedPropId);
      if (!result.propId) return;
      onUpsertBedroom({ ...result.bedroom, updatedAt: Date.now() });
      const propDef = SMALL_PROP_BY_ID[result.propId];
      if (propDef) {
        onToast(result.nextActive ? propDef.activeFeedback : propDef.resetFeedback);
      }
    },
    [activeBedroom, onUpsertBedroom, onToast]
  );

  const handleToggleMount = useCallback(
    (itemId: string) => {
      if (!activeBedroom || !template || !activeChar) return;
      const target = activeBedroom.items.find((it) => it.id === itemId);
      const cat = target ? FURNITURE_BY_ID[target.catalogId] : null;
      if (!target || !cat || !cat.mount) return;

      if (activeBedroom.avatarAnchorItemId === itemId) {
        updateRoom((prev) => standUpAvatar(prev, template.cols, template.rows));
        onToast(`${activeChar.name} đã đứng dậy.`);
      } else {
        setShowAvatarInRoom(true);
        updateRoom((prev) => mountAvatarOnItem(prev, itemId));
        onToast(`${activeChar.name}: ${cat.mount.activeStatusLabel}.`);
      }
    },
    [activeBedroom, template, activeChar, updateRoom, onToast]
  );

  const handleInteractItem = useCallback(
    (itemId: string) => {
      if (!activeBedroom) return;
      const target = activeBedroom.items.find((it) => it.id === itemId);
      const cat = target ? FURNITURE_BY_ID[target.catalogId] : null;
      if (!target || !cat) return;

      if (cat.openable) {
        handleToggleOpen(itemId);
      } else if (cat.mount) {
        handleToggleMount(itemId);
      } else if (cat.powerToggle) {
        handleTogglePower(itemId);
      }
    },
    [activeBedroom, handleToggleOpen, handleToggleMount, handleTogglePower]
  );

  const handleQuickSleepOrStand = useCallback(() => {
    if (!activeBedroom || !template || !activeChar) return;
    if (activeBedroom.avatarAnchorItemId) {
      updateRoom((prev) => standUpAvatar(prev, template.cols, template.rows));
      onToast(`${activeChar.name} đã đứng dậy.`);
      return;
    }

    const sleepTarget =
      activeBedroom.items.find((it) => FURNITURE_BY_ID[it.catalogId]?.mount?.pose === 'sleep') ||
      activeBedroom.items.find((it) => Boolean(FURNITURE_BY_ID[it.catalogId]?.mount));

    if (!sleepTarget) {
      onToast('Chưa có giường hoặc ghế trong phòng. Hãy thêm giường từ mục Nội thất!');
      return;
    }
    const sleepCat = FURNITURE_BY_ID[sleepTarget.catalogId];
    setShowAvatarInRoom(true);
    setSelectedItemId(sleepTarget.id);
    updateRoom((prev) => mountAvatarOnItem(prev, sleepTarget.id));
    if (sleepCat?.mount) {
      onToast(`${activeChar.name}: ${sleepCat.mount.activeStatusLabel}.`);
    }
  }, [activeBedroom, template, activeChar, updateRoom, onToast]);

  const handleNudgeSelected = useCallback(
    (dx: number, dy: number) => {
      if (!activeBedroom || !template || !selectedItem || !selectedItemCatalog) return;
      const dims = getRotatedDimensions(
        selectedItemCatalog.w,
        selectedItemCatalog.h,
        selectedItem.rotation
      );
      const next = clampItemToRoom(
        selectedItem.x + dx,
        selectedItem.y + dy,
        dims.w,
        dims.h,
        template.cols,
        template.rows
      );
      if (
        hasFurnitureCollision(
          activeBedroom.items,
          {
            catalogId: selectedItem.catalogId,
            x: next.x,
            y: next.y,
            rotation: selectedItem.rotation,
          },
          template.cols,
          template.rows,
          selectedItem.id
        )
      ) {
        return;
      }
      updateRoom((prev) => ({
        ...prev,
        items: prev.items.map((it) =>
          it.id === selectedItem.id ? { ...it, x: next.x, y: next.y } : it
        ),
      }));
    },
    [activeBedroom, template, selectedItem, selectedItemCatalog, updateRoom]
  );

  // Keyboard shortcuts: E/Escape always work; R/D/Delete/Arrows only work when editMode is ON!
  useEffect(() => {
    if (!activeBedroom || !selectedItemId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        handleInteractItem(selectedItemId);
      } else if (e.key === 'Escape') {
        setSelectedItemId(null);
      } else if (!editMode) {
        return;
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleRotateSelected();
      } else if (e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        handleDuplicateSelected();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteSelected();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleNudgeSelected(-1, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNudgeSelected(1, 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleNudgeSelected(0, -1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleNudgeSelected(0, 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeBedroom,
    selectedItemId,
    editMode,
    handleRotateSelected,
    handleInteractItem,
    handleDuplicateSelected,
    handleDeleteSelected,
    handleNudgeSelected,
  ]);

  const handleMoveItem = useCallback(
    (itemId: string, x: number, y: number) => {
      updateRoom((prev) => ({
        ...prev,
        items: prev.items.map((it) => (it.id === itemId ? { ...it, x, y } : it)),
      }));
    },
    [updateRoom]
  );

  const handleMoveAvatar = useCallback(
    (x: number, y: number) => {
      updateRoom((prev) => ({
        ...prev,
        avatarPos: { x, y },
        avatarAnchorItemId: null,
        avatarPose: 'stand',
      }));
    },
    [updateRoom]
  );

  const linkedLoc = activeBedroom ? getLocById(locations, activeBedroom.linkedLocationId) : null;
  const anchoredItem = activeBedroom?.avatarAnchorItemId
    ? activeBedroom.items.find((it) => it.id === activeBedroom.avatarAnchorItemId) || null
    : null;
  const anchoredCatalog = anchoredItem ? FURNITURE_BY_ID[anchoredItem.catalogId] : null;
  const activePoseStatus = anchoredCatalog?.mount?.activeStatusLabel || null;

  if (characters.length === 0) {
    return (
      <main className="flex-1 flex items-center justify-center bg-[#060912] p-8">
        <div className="max-w-md text-center rounded-xl border border-slate-800 bg-[#0b1224] p-8 space-y-3">
          <BedDouble className="w-10 h-10 text-cyan-400 mx-auto" />
          <h2 className="text-base font-bold text-slate-100">Chưa có nhân vật nào</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Hãy bấm nút <strong className="text-cyan-300">Thêm Nhân vật</strong> trên thanh tiêu đề để tạo nhân vật trước khi thiết kế phòng ngủ riêng.
          </p>
        </div>
      </main>
    );
  }

  // Reusable left character list panel
  const renderCharacterList = () => (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h2 className="text-xs font-bold text-slate-200 tracking-wide">
            Danh sách Phòng Nhân vật
          </h2>
          <p className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
            {bedrooms.length} / {characters.length} nhân vật đã có phòng
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMobilePanel('none')}
          aria-label="Đóng danh sách nhân vật"
          className="lg:hidden p-1.5 rounded-md border border-slate-700 text-slate-300"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {characters.map((c) => {
          const room = bedrooms.find((b) => b.characterId === c.id);
          const roomTpl = room ? BEDROOM_TEMPLATE_BY_ID[room.templateId] : null;
          const isSelected = activeChar?.id === c.id;
          const visCaste = getVisibleCaste(c, gmMode);

          return (
            <button
              key={c.id}
              type="button"
              data-testid={`bedroom-char-${c.id}`}
              onClick={() => {
                setSelectedCharId(c.id);
                setMobilePanel('none');
              }}
              className={`w-full text-left p-2.5 rounded-lg border transition-colors flex items-center gap-2.5 cursor-pointer ${
                isSelected
                  ? 'bg-cyan-500/12 border-cyan-500/60'
                  : 'bg-[#0b1326] border-slate-800/90 hover:border-slate-600'
              }`}
            >
              <AvatarBadge character={c} gmMode={gmMode} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-semibold text-slate-100 truncate">{c.name}</span>
                  <span className={`text-[10px] font-medium shrink-0 ${getCasteTextClass(visCaste)}`}>
                    {visCaste}
                  </span>
                </div>
                {room && roomTpl ? (
                  <div className="text-[11px] text-cyan-300/90 truncate mt-0.5 font-mono tabular-nums">
                    {roomTpl.shortTag} · {room.items.length} món
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-500 mt-0.5">Chưa tạo phòng riêng</div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  // Reusable right panel (Catalog + Room Style Customizer)
  const renderDecoratorPanel = () => {
    if (!activeBedroom || !template || !activeChar) return null;

    return (
      <div className="flex flex-col h-full">
        {/* Segmented Tab Switcher */}
        <div className="p-3 border-b border-slate-800 flex items-center gap-2">
          <div className="flex-1 grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#070b16] border border-slate-800">
            <button
              type="button"
              data-testid="bedroom-tab-catalog"
              onClick={() => setRightTab('catalog')}
              className={`py-1.5 px-1.5 rounded-md text-[11px] font-semibold transition-colors inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                rightTab === 'catalog'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Plus className="w-3 h-3 shrink-0" />
              <span>Kho đồ</span>
            </button>
            <button
              type="button"
              data-testid="bedroom-tab-placed"
              onClick={() => setRightTab('placed')}
              className={`py-1.5 px-1.5 rounded-md text-[11px] font-semibold transition-colors inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                rightTab === 'placed'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-3 h-3 shrink-0" />
              <span>Đã đặt ({activeBedroom.items.length})</span>
            </button>
            <button
              type="button"
              data-testid="bedroom-tab-style"
              onClick={() => setRightTab('style')}
              className={`py-1.5 px-1.5 rounded-md text-[11px] font-semibold transition-colors inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                rightTab === 'style'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Palette className="w-3 h-3 shrink-0" />
              <span>Phong cách</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => setMobilePanel('none')}
            aria-label="Đóng bảng trang trí"
            className="lg:hidden p-1.5 rounded-md border border-slate-700 text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {rightTab === 'catalog' ? (
          <div key="tab-catalog" className="tab-content-fade flex-1 flex flex-col overflow-hidden">
            {/* Search & Category filters */}
            <div className="p-3 border-b border-slate-800/80 space-y-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Tìm giường, tủ, đàn, bể sinh thái..."
                  aria-label="Tìm kiếm đồ nội thất"
                  className="w-full bg-[#070b16] border border-slate-700/80 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {FURNITURE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      categoryFilter === cat.id
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/50'
                        : 'bg-[#070b16] text-slate-400 border border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Furniture Grid */}
            <div className="flex-1 overflow-y-auto p-3">
              <p className="text-[11px] text-slate-500 mb-2.5">
                Nhấp để thêm vào phòng ({filteredCatalog.length} mẫu) · Nhấp đúp đồ 3D để mở ngăn hoặc sử dụng.
              </p>
              <div className="grid grid-cols-2 gap-2">
                {filteredCatalog.map((item) => {
                  const previewScale = Math.min(44 / (item.w * 20), 44 / (item.h * 20));
                  const previewTile = 20 * previewScale;
                  const svgW = item.w * previewTile;
                  const svgH = item.h * previewTile;
                  const actionHint = item.mount
                    ? 'Nằm/Ngồi'
                    : item.openable
                    ? 'Mở ngăn'
                    : item.powerToggle
                    ? 'Bật/Tắt'
                    : item.layer === 'floor'
                    ? 'Lớp thảm'
                    : '+ Thêm';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`catalog-item-${item.id}`}
                      onClick={() => handleAddFurniture(item)}
                      title={item.desc}
                      className="group text-left p-2 rounded-lg bg-[#0b1326] border border-slate-800 hover:border-cyan-500/70 hover:bg-[#101c36] transition-colors flex flex-col gap-1.5 cursor-pointer"
                    >
                      <div className="h-14 w-full rounded bg-[#070c19] border border-slate-800/80 flex items-center justify-center overflow-hidden">
                        <svg
                          width={svgW}
                          height={svgH}
                          viewBox={`0 0 ${svgW} ${svgH}`}
                          aria-hidden="true"
                        >
                          <BedroomFurnitureSvg
                            catalogId={item.id}
                            color={item.defaultColor}
                            w={item.w}
                            h={item.h}
                            tilePx={previewTile}
                          />
                        </svg>
                      </div>
                      <div className="text-[11px] font-semibold text-slate-100 leading-tight line-clamp-2 group-hover:text-cyan-200">
                        {item.name}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono tabular-nums mt-auto flex items-center justify-between gap-1">
                        <span>
                          {item.w}×{item.h} ô
                        </span>
                        <span className="truncate text-cyan-300/80">{actionHint}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : rightTab === 'placed' ? (
          /* Placed Items Interactive Inspector List */
          <div key="tab-placed" className="tab-content-fade flex-1 overflow-y-auto p-3 space-y-2">
            <p className="text-[11px] text-slate-500">
              Chọn món đồ trong phòng để căn chỉnh, kéo mở ngăn tủ, bật/tắt đèn hoặc cho nhân vật tương tác.
            </p>
            {activeBedroom.items.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                Phòng hiện đang trống. Hãy chuyển sang mục Kho đồ để thêm nội thất.
              </div>
            ) : (
              activeBedroom.items.map((it) => {
                const cat = FURNITURE_BY_ID[it.catalogId];
                if (!cat) return null;
                const isSel = selectedItemId === it.id;
                const isAnchoredHere = activeBedroom.avatarAnchorItemId === it.id;
                const storageSpec = getFurnitureStorageSpec(it.catalogId);
                const storedProps = it.storedProps || [];
                return (
                  <div
                    key={it.id}
                    className={`p-2.5 rounded-lg border transition-colors space-y-2 ${
                      isSel
                        ? 'bg-cyan-500/12 border-cyan-400/70'
                        : 'bg-[#0b1326] border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      data-testid={`placed-item-select-${it.catalogId}`}
                      onClick={() => setSelectedItemId(it.id)}
                      className="w-full text-left flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-100 truncate">
                          {cat.name}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono tabular-nums">
                          Ô ({it.x + 1}, {it.y + 1}) · {it.rotation}°
                          {storageSpec
                            ? ` · ${storedProps.length}/${storageSpec.capacity} đồ nhỏ`
                            : ''}
                          {it.customLabel ? ` · ${it.customLabel}` : ''}
                        </div>
                      </div>
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-slate-600 shrink-0"
                        style={{ backgroundColor: it.colorVariant || cat.defaultColor }}
                      />
                    </button>

                    {(cat.mount || cat.openable || cat.powerToggle || storageSpec) && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/80">
                        {cat.mount && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedItemId(it.id);
                              handleToggleMount(it.id);
                            }}
                            className={`px-2 py-1 rounded text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                              isAnchoredHere
                                ? 'bg-amber-500/20 text-amber-200 border border-amber-400/60'
                                : 'bg-[#070b16] text-slate-200 border border-slate-700 hover:border-amber-400/60'
                            }`}
                          >
                            <Moon className="w-3 h-3 text-amber-300" />
                            <span>{isAnchoredHere ? 'Đứng dậy' : cat.mount.actionLabel}</span>
                          </button>
                        )}
                        {cat.openable && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedItemId(it.id);
                              handleToggleOpen(it.id);
                            }}
                            className={`px-2 py-1 rounded text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                              it.isOpen
                                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/60'
                                : 'bg-[#070b16] text-slate-200 border border-slate-700 hover:border-cyan-400/60'
                            }`}
                          >
                            <DoorOpen className="w-3 h-3 text-cyan-300" />
                            <span>
                              {it.isOpen ? cat.openable.closeLabel : cat.openable.openLabel}
                            </span>
                          </button>
                        )}
                        {cat.powerToggle && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedItemId(it.id);
                              handleTogglePower(it.id);
                            }}
                            className={`px-2 py-1 rounded text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                              it.isPoweredOn !== false
                                ? 'bg-emerald-500/15 text-emerald-200 border border-emerald-500/40'
                                : 'bg-[#070b16] text-slate-400 border border-slate-700 hover:text-slate-200'
                            }`}
                          >
                            <Power className="w-3 h-3" />
                            <span>
                              {it.isPoweredOn === false
                                ? cat.powerToggle.onLabel
                                : cat.powerToggle.offLabel}
                            </span>
                          </button>
                        )}
                        {storageSpec && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedItemId(it.id);
                              setPropPickerItemId(it.id);
                            }}
                            className="px-2 py-1 rounded text-[11px] font-medium inline-flex items-center gap-1 bg-[#070b16] text-pink-200 border border-pink-500/40 hover:border-pink-400 cursor-pointer whitespace-nowrap"
                          >
                            <Package className="w-3 h-3 text-pink-300" />
                            <span>Xếp đồ</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Quick Small Props list inside card */}
                    {storageSpec && storedProps.length > 0 && (
                      <div className="pt-1.5 border-t border-slate-800/70 space-y-1">
                        {storedProps.map((sp) => {
                          const propDef = SMALL_PROP_BY_ID[sp.propId];
                          if (!propDef) return null;
                          return (
                            <div
                              key={sp.id}
                              className="flex items-center justify-between gap-1.5 px-2 py-1 rounded bg-[#070b16] border border-slate-800/90"
                            >
                              <span className="inline-flex items-center gap-1.5 min-w-0 text-[11px] text-slate-200 truncate">
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: propDef.accentColor }}
                                />
                                <span className="truncate">{propDef.name}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedItemId(it.id);
                                  handleInteractSmallProp(it.id, sp.id);
                                }}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-medium shrink-0 cursor-pointer ${
                                  sp.isActive
                                    ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
                                    : 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/40 hover:bg-cyan-500/25'
                                }`}
                              >
                                {sp.isActive ? propDef.resetLabel : propDef.actionLabel}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ) : (
          /* Style & Architecture Tab */
          <div key="tab-style" className="tab-content-fade flex-1 overflow-y-auto p-3.5 space-y-5 text-xs">
            {/* Room Name & Linked Map Location */}
            <div className="space-y-2.5">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-300">Tên Phòng Ngủ</span>
                <input
                  type="text"
                  value={activeBedroom.roomName}
                  onChange={(e) =>
                    updateRoom((prev) => ({ ...prev, roomName: e.target.value }))
                  }
                  className="w-full bg-[#070b16] border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-300">
                  Khu vực Bản đồ liên kết
                </span>
                <select
                  value={activeBedroom.linkedLocationId}
                  onChange={(e) =>
                    updateRoom((prev) => ({ ...prev, linkedLocationId: e.target.value }))
                  }
                  className="w-full bg-[#070b16] border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
                >
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Switch Room Type / Architecture */}
            <div className="space-y-2 border-t border-slate-800 pt-4">
              <div className="text-[11px] font-semibold text-slate-300">
                Loại phòng &amp; Mặt bằng
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {BEDROOM_TEMPLATES.map((tpl) => {
                  const isActive = activeBedroom.templateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      data-testid={`switch-template-${tpl.id}`}
                      onClick={() => {
                        if (isActive) return;
                        onUpsertBedroom(applyTemplateChange(activeBedroom, tpl.id, false));
                        onToast(`Đã chuyển sang kiểu phòng [${tpl.name}] và giữ nguyên đồ nội thất.`);
                      }}
                      className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-cyan-500/15 border-cyan-400 text-cyan-200'
                          : 'bg-[#070b16] border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="text-[11px] font-semibold truncate">{tpl.shortTag}</div>
                      <div className="text-[10px] text-slate-500 font-mono tabular-nums mt-0.5">
                        {tpl.cols}×{tpl.rows} · {tpl.areaSqm}m²
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Lighting Mood */}
            <div className="space-y-2 border-t border-slate-800 pt-4">
              <div className="text-[11px] font-semibold text-slate-300">Chế độ Ánh sáng</div>
              <div className="grid grid-cols-2 gap-1.5">
                {LIGHTING_MOODS.map((m) => {
                  const isActive = activeBedroom.lightingMood === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      data-testid={`lighting-mood-${m.id}`}
                      onClick={() =>
                        updateRoom((prev) => ({ ...prev, lightingMood: m.id }))
                      }
                      className={`p-2 rounded-lg border flex items-center gap-2 transition-colors cursor-pointer ${
                        isActive
                          ? 'border-cyan-400 bg-cyan-500/10 text-cyan-200'
                          : 'border-slate-800 bg-[#070b16] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-slate-500"
                        style={{ backgroundColor: m.lampGlow }}
                      />
                      <span className="text-[11px] truncate">{m.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Floor Material */}
            <div className="space-y-2 border-t border-slate-800 pt-4">
              <div className="text-[11px] font-semibold text-slate-300">Chất liệu Sàn nhà</div>
              <div className="grid grid-cols-2 gap-1.5">
                {FLOOR_THEMES.map((ft) => {
                  const isActive = activeBedroom.floorThemeId === ft.id;
                  return (
                    <button
                      key={ft.id}
                      type="button"
                      data-testid={`floor-theme-${ft.id}`}
                      onClick={() =>
                        updateRoom((prev) => ({ ...prev, floorThemeId: ft.id }))
                      }
                      className={`p-2 rounded-lg border flex items-center gap-2 transition-colors cursor-pointer ${
                        isActive
                          ? 'border-cyan-400 bg-cyan-500/10 text-cyan-200'
                          : 'border-slate-800 bg-[#070b16] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded border shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${ft.baseColor} 20%, ${ft.lineColor} 100%)`,
                          borderColor: ft.lineColor,
                        }}
                      />
                      <span className="text-[11px] truncate">{ft.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Wall & Trim Palette */}
            <div className="space-y-2 border-t border-slate-800 pt-4">
              <div className="text-[11px] font-semibold text-slate-300">Tông Tường &amp; Viền Đèn</div>
              <div className="grid grid-cols-2 gap-1.5">
                {WALL_THEMES.map((wt) => {
                  const isActive = activeBedroom.wallThemeId === wt.id;
                  return (
                    <button
                      key={wt.id}
                      type="button"
                      data-testid={`wall-theme-${wt.id}`}
                      onClick={() =>
                        updateRoom((prev) => ({ ...prev, wallThemeId: wt.id }))
                      }
                      className={`p-2 rounded-lg border flex items-center gap-2 transition-colors cursor-pointer ${
                        isActive
                          ? 'border-cyan-400 bg-cyan-500/10 text-cyan-200'
                          : 'border-slate-800 bg-[#070b16] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full shrink-0 border-2"
                        style={{ backgroundColor: wt.wallColor, borderColor: wt.trimColor }}
                      />
                      <span className="text-[11px] truncate">{wt.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scent Diffuser & Privacy Rule */}
            <div className="space-y-2.5 border-t border-slate-800 pt-4">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-300">
                  Mùi hương / Máy khuếch tán trong phòng
                </span>
                <input
                  type="text"
                  value={activeBedroom.scentDiffuser}
                  onChange={(e) =>
                    updateRoom((prev) => ({ ...prev, scentDiffuser: e.target.value }))
                  }
                  placeholder="Ví dụ: Tinh dầu Tuyết Tùng, Máy lọc Pheromone..."
                  className="w-full bg-[#070b16] border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-300">
                  Ghi chú Quy tắc &amp; Bí mật trong phòng
                </span>
                <textarea
                  rows={3}
                  value={activeBedroom.privacyNote}
                  onChange={(e) =>
                    updateRoom((prev) => ({ ...prev, privacyNote: e.target.value }))
                  }
                  placeholder="Ví dụ: Cấm Alpha chưa gõ cửa, ngăn kéo khóa cất thuốc ức chế..."
                  className="w-full bg-[#070b16] border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-400 resize-none"
                />
              </label>
            </div>

            {/* Danger Zone: Delete Room */}
            <div className="border-t border-slate-800 pt-4">
              {!confirmDeleteRoom ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteRoom(true)}
                  className="w-full py-2 px-3 rounded-lg border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 text-xs font-medium cursor-pointer"
                >
                  Xóa phòng ngủ này để tạo lại
                </button>
              ) : (
                <div className="p-2.5 rounded-lg bg-rose-950/35 border border-rose-500/50 space-y-2">
                  <p className="text-[11px] text-rose-200">
                    Xác nhận xóa phòng ngủ của {activeChar.name}?
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteBedroom(activeChar.id);
                        setConfirmDeleteRoom(false);
                      }}
                      className="flex-1 py-1.5 rounded bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      Xóa phòng
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteRoom(false)}
                      className="flex-1 py-1.5 rounded border border-slate-700 text-slate-300 text-xs cursor-pointer"
                    >
                      Hủy
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <main className="flex-1 flex overflow-hidden bg-[#060912] relative">
      {/* Desktop Left Character Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 border-r border-slate-800 bg-[#080e1d] flex-col overflow-hidden">
        {renderCharacterList()}
      </aside>

      {/* Mobile Character Drawer */}
      {mobilePanel === 'chars' && (
        <div
          onClick={() => setMobilePanel('none')}
          className="lg:hidden fixed inset-0 z-40 bg-slate-950/85 flex"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-72 max-w-[85vw] h-full bg-[#080e1d] border-r border-slate-800"
          >
            {renderCharacterList()}
          </div>
        </div>
      )}

      {/* Center Stage: Either Creation Setup OR Live Interactive 3D Bedroom Decorator */}
      <section className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Quick Bar (only shown on Creation Wizard when character has no bedroom yet) */}
        {!activeBedroom && (
          <div className="lg:hidden flex items-center justify-between gap-2 px-2.5 py-1.5 border-b border-slate-800 bg-[#090f1f]">
            <button
              type="button"
              onClick={() => setMobilePanel('chars')}
              className="px-2.5 py-1 rounded-md border border-slate-700 bg-[#070b16] text-xs text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-cyan-400" />
              <span className="truncate max-w-[160px]">{activeChar?.name || 'Chọn nhân vật'}</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>
          </div>
        )}

        {!activeBedroom && activeChar ? (
          /* ================= CREATION WIZARD FOR CHARACTER WITHOUT A BEDROOM ================= */
          <div
            data-testid="bedroom-creation-screen"
            className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8"
          >
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Character Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-800">
                <div className="flex items-center gap-3.5">
                  <AvatarBadge character={activeChar} gmMode={gmMode} size="lg" rounded="lg" />
                  <div>
                    <h1 className="text-lg sm:text-xl font-bold text-slate-50">
                      Tạo Phòng Ngủ Riêng cho {activeChar.name}
                    </h1>
                    <p className="text-xs text-slate-400 mt-1">
                      {getFactionById(factions, activeChar.factionId).name} ·{' '}
                      {activeChar.rank || 'Công dân Đế Quốc'} · Chọn loại hình phòng ở rồi tự do bày trí nội thất.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenDossier(activeChar.id)}
                  className="px-3 py-1.5 rounded-md border border-slate-700 hover:border-cyan-400 text-xs text-slate-300 cursor-pointer"
                >
                  Xem Hồ sơ NV
                </button>
              </div>

              {/* Step 1: Pick Room Template */}
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-100">
                    1. Chọn kiểu phòng ở
                  </h2>
                  <span className="text-xs text-slate-500">
                    Có thể chuyển đổi kiểu phòng bất cứ lúc nào sau khi tạo
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {BEDROOM_TEMPLATES.map((tpl) => {
                    const isSelected = draftTemplateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        data-testid={`create-template-${tpl.id}`}
                        onClick={() => {
                          setDraftTemplateId(tpl.id);
                          setDraftRoomName(`${tpl.shortTag} của ${activeChar.name}`);
                          setDraftLocationId(tpl.defaultLocationId);
                        }}
                        className={`p-4 rounded-xl border text-left transition-colors flex flex-col gap-2 cursor-pointer ${
                          isSelected
                            ? 'bg-cyan-500/12 border-cyan-400'
                            : 'bg-[#0b1224] border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="text-xs font-bold"
                            style={{ color: isSelected ? '#67e8f9' : tpl.accentColor }}
                          >
                            {tpl.shortTag}
                          </span>
                          <span className="text-[11px] font-mono tabular-nums text-slate-400">
                            {tpl.cols}×{tpl.rows} · {tpl.areaSqm}m²
                          </span>
                        </div>
                        <div className="text-sm font-bold text-slate-100 leading-snug">
                          {tpl.name}
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed flex-1">
                          {tpl.subtitle}
                        </p>
                        <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-500">
                          Gợi ý: {tpl.suggestedFor}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Room Details & Initial Layout */}
              <div className="rounded-xl border border-slate-800 bg-[#0b1224] p-5 space-y-4">
                <h2 className="text-sm font-bold text-slate-100">2. Thiết lập chi tiết phòng</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-slate-300">Tên phòng ngủ</span>
                    <input
                      type="text"
                      data-testid="create-bedroom-name-input"
                      value={draftRoomName}
                      onChange={(e) => setDraftRoomName(e.target.value)}
                      placeholder="Ví dụ: Phòng 304 · KTX Khu A"
                      className="w-full bg-[#070b16] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-slate-300">
                      Vị trí tọa lạc trên Bản đồ
                    </span>
                    <select
                      value={draftLocationId}
                      onChange={(e) => setDraftLocationId(e.target.value)}
                      className="w-full bg-[#070b16] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
                    >
                      {locations.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDraftStartEmpty(false)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                        !draftStartEmpty
                          ? 'bg-cyan-500/15 border-cyan-400 text-cyan-200'
                          : 'bg-[#070b16] border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Khởi tạo kèm nội thất gợi ý
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftStartEmpty(true)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                        draftStartEmpty
                          ? 'bg-cyan-500/15 border-cyan-400 text-cyan-200'
                          : 'bg-[#070b16] border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Phòng trống tự bày trí từ đầu
                    </button>
                  </div>

                  <button
                    type="button"
                    data-testid="create-bedroom-submit-btn"
                    onClick={handleCreateBedroom}
                    className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Home className="w-4 h-4" />
                    <span>Tạo Phòng Ngủ</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : activeBedroom && template && activeChar ? (
          /* ================= INTERACTIVE 3D BEDROOM DECORATOR STUDIO ================= */
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Unified Room Top Action Bar (single 42px row on mobile < lg, full header on desktop lg+) */}
            <div className="px-2 sm:px-4 py-1.5 sm:py-2.5 border-b border-slate-800 bg-[#0a1122] flex items-center justify-between gap-1 sm:gap-2 overflow-x-auto no-scrollbar shrink-0">
              {/* Mobile Character Switcher Trigger (< lg) */}
              <button
                type="button"
                data-testid="mobile-bedroom-char-btn"
                onClick={() => setMobilePanel('chars')}
                aria-label={`Đổi phòng nhân vật (hiện tại: ${activeChar.name})`}
                className="lg:hidden px-1.5 sm:px-2 py-1 rounded-md border border-slate-700/90 bg-[#070b16] hover:border-cyan-400 text-[11px] font-semibold text-slate-100 inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-cyan-400 shrink-0" />
                <span className="truncate max-w-[64px] sm:max-w-[130px]">
                  {activeChar.name.split(' ')[0]}
                </span>
                <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
              </button>

              {/* Desktop Room Identity Block */}
              <div className="hidden lg:flex flex-1 min-w-0 items-center gap-2.5">
                <AvatarBadge character={activeChar} gmMode={gmMode} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <h1
                      data-testid="active-bedroom-title"
                      className="text-sm font-bold text-slate-50 truncate"
                    >
                      {activeBedroom.roomName}
                    </h1>
                    <span className="hidden xl:inline text-[11px] font-mono tabular-nums text-cyan-300 shrink-0">
                      {template.shortTag} · {template.areaSqm}m² ·{' '}
                      <strong data-testid="bedroom-item-count">{activeBedroom.items.length}</strong> món
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400 truncate">
                    <span>{activeChar.name}</span>
                    {linkedLoc && (
                      <>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => onJumpToLocation(linkedLoc.id)}
                          className="text-cyan-300/90 hover:text-cyan-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <MapPin className="w-3 h-3" />
                          <span className="truncate max-w-[200px]">{linkedLoc.name}</span>
                        </button>
                      </>
                    )}
                    {activePoseStatus && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span
                          data-testid="avatar-activity-status"
                          className="text-amber-300 font-medium truncate"
                        >
                          {activePoseStatus}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                {/* Interact vs Edit Mode Toggle */}
                <div
                  role="group"
                  aria-label="Chế độ thao tác phòng ngủ"
                  className="inline-flex items-center p-0.5 rounded-lg bg-[#070b16] border border-slate-700/90 shrink-0"
                >
                  <button
                    type="button"
                    data-testid="bedroom-mode-interact"
                    aria-pressed={!editMode}
                    onClick={() => setEditMode(false)}
                    className={`px-1.5 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      !editMode
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/50'
                        : 'text-slate-400 border border-transparent hover:text-slate-200'
                    }`}
                  >
                    <Hand className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    <span>Tương tác</span>
                  </button>
                  <button
                    type="button"
                    data-testid="bedroom-mode-edit"
                    aria-pressed={editMode}
                    onClick={() => setEditMode(true)}
                    className={`px-1.5 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      editMode
                        ? 'bg-amber-500/20 text-amber-200 border border-amber-400/60'
                        : 'text-slate-400 border border-transparent hover:text-slate-200'
                    }`}
                  >
                    <Pencil className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    <span className="sm:hidden">Sửa</span>
                    <span className="hidden sm:inline">Chỉnh sửa</span>
                  </button>
                </div>

                {/* Master Room Lights Switch */}
                <button
                  type="button"
                  data-testid="room-lights-toggle-btn"
                  aria-pressed={activeBedroom.roomLightsOn !== false}
                  aria-label={activeBedroom.roomLightsOn !== false ? 'Tắt đèn phòng' : 'Bật đèn phòng'}
                  title={activeBedroom.roomLightsOn !== false ? 'Đèn: Bật' : 'Đèn: Tắt'}
                  onClick={handleToggleRoomLights}
                  className={`px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeBedroom.roomLightsOn !== false
                      ? 'border-amber-400/60 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                      : 'border-indigo-400/60 bg-indigo-950/70 text-indigo-200 hover:border-indigo-300'
                  }`}
                >
                  {activeBedroom.roomLightsOn !== false ? (
                    <Lightbulb className="w-3.5 h-3.5 text-amber-300" />
                  ) : (
                    <LightbulbOff className="w-3.5 h-3.5 text-indigo-300" />
                  )}
                  <span className="hidden 2xl:inline">
                    {activeBedroom.roomLightsOn !== false ? 'Đèn: Bật' : 'Đèn: Tắt'}
                  </span>
                </button>

                <select
                  aria-label="Chế độ ánh sáng phòng"
                  data-testid="lighting-mood-select"
                  value={activeBedroom.lightingMood}
                  onChange={(e) =>
                    updateRoom((prev) => ({
                      ...prev,
                      lightingMood: e.target.value as CharacterBedroom['lightingMood'],
                    }))
                  }
                  className="hidden md:block bg-[#070b16] border border-slate-700 hover:border-cyan-400/70 rounded-md px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-400 cursor-pointer"
                >
                  {LIGHTING_MOODS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setShowAvatarInRoom((v) => !v)}
                  aria-pressed={showAvatarInRoom}
                  title="Hiện/Ẩn nhân vật trong phòng"
                  aria-label="Hiện hoặc ẩn nhân vật trong phòng"
                  className={`hidden sm:inline-flex p-1.5 rounded-md border text-xs cursor-pointer ${
                    showAvatarInRoom
                      ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-700 bg-[#070b16] text-slate-400'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  data-testid="quick-sleep-btn"
                  aria-label={activeBedroom.avatarAnchorItemId ? 'Cho nhân vật đứng dậy' : 'Cho nhân vật đi ngủ'}
                  title={activeBedroom.avatarAnchorItemId ? 'Đứng dậy' : 'Cho đi ngủ'}
                  onClick={handleQuickSleepOrStand}
                  className={`px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeBedroom.avatarAnchorItemId
                      ? 'border-amber-400/60 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                      : 'border-slate-700 bg-[#070b16] hover:border-amber-400/60 text-slate-200'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5 text-amber-300" />
                  <span className="hidden xl:inline">
                    {activeBedroom.avatarAnchorItemId ? 'Đứng dậy' : 'Cho đi ngủ'}
                  </span>
                </button>

                {/* Edit-Mode-Only Room Layout Controls */}
                {editMode && (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowGrid((g) => !g)}
                      aria-pressed={showGrid}
                      title="Bật/Tắt lưới ô"
                      aria-label="Bật hoặc tắt lưới ô"
                      className={`p-1 sm:p-1.5 rounded-md border text-xs cursor-pointer shrink-0 ${
                        showGrid
                          ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200'
                          : 'border-slate-700 bg-[#070b16] text-slate-400'
                      }`}
                    >
                      <Grid className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      data-testid="reset-layout-btn"
                      onClick={() => {
                        onUpsertBedroom(
                          applyTemplateChange(activeBedroom, activeBedroom.templateId, true)
                        );
                        setSelectedItemId(null);
                        onToast('Đã áp dụng lại cách bày trí mẫu cho phòng.');
                      }}
                      title="Bày trí mẫu tự động"
                      aria-label="Bày trí mẫu tự động"
                      className="px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-md border border-slate-700 bg-[#070b16] hover:border-cyan-400 text-slate-200 text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Wand2 className="w-3.5 h-3.5 text-cyan-400" />
                      <span className="hidden sm:inline">Bày trí mẫu</span>
                    </button>

                    {!confirmClear ? (
                      <button
                        type="button"
                        data-testid="clear-room-btn"
                        onClick={() => setConfirmClear(true)}
                        className="hidden sm:inline-flex px-2.5 py-1.5 rounded-md border border-slate-700 bg-[#070b16] hover:border-rose-400 text-slate-300 hover:text-rose-200 text-xs cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Dọn trống
                      </button>
                    ) : (
                      <div className="flex items-center gap-1 bg-rose-950/60 border border-rose-500/60 rounded-md px-2 py-1 shrink-0">
                        <span className="text-[11px] text-rose-200">Xóa hết đồ?</span>
                        <button
                          type="button"
                          onClick={() => {
                            updateRoom((prev) => ({
                              ...prev,
                              items: [],
                              avatarAnchorItemId: null,
                              avatarPose: 'stand',
                            }));
                            setSelectedItemId(null);
                            setConfirmClear(false);
                          }}
                          className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[10px] font-semibold cursor-pointer"
                        >
                          Đồng ý
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClear(false)}
                          className="px-1.5 py-0.5 rounded text-slate-300 text-[10px] cursor-pointer"
                        >
                          Hủy
                        </button>
                      </div>
                    )}
                  </>
                )}

                {/* Mobile Furniture & Style Drawer Trigger (< lg) */}
                <button
                  type="button"
                  data-testid="mobile-bedroom-tools-btn"
                  onClick={() => setMobilePanel('tools')}
                  className="lg:hidden px-1.5 sm:px-2 py-1 rounded-md bg-cyan-500/20 border border-cyan-500/55 text-[11px] font-semibold text-cyan-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Palette className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span className="sm:hidden">Đồ đạc</span>
                  <span className="hidden sm:inline">Đồ &amp; Style</span>
                </button>
              </div>
            </div>

            {/* Interactive Three.js 3D Cutaway Room Stage (constant viewport size — floating HUD dock never resizes WebGL canvas) */}
            <div className="relative flex-1 flex flex-col min-h-0 overflow-hidden bg-[#060912]">
              <Bedroom3DCanvas
                bedroom={activeBedroom}
                template={template}
                floorTheme={floorTheme}
                wallTheme={wallTheme}
                lightingMood={lightingMood}
                selectedItemId={selectedItemId}
                editMode={editMode}
                showGrid={editMode && showGrid}
                showAvatar={showAvatarInRoom}
                avatarInitials={getInitials(activeChar.name)}
                avatarRingColor={getCasteRingColor(getVisibleCaste(activeChar, gmMode))}
                avatarHairColor={getAvatarHairColor(activeChar)}
                onSelectItem={setSelectedItemId}
                onMoveItem={handleMoveItem}
                onMoveAvatar={handleMoveAvatar}
                onInteractItem={handleInteractItem}
                onInteractSmallProp={handleInteractSmallProp}
                onDropAvatarOnItem={handleToggleMount}
              />

              {/* Subtle Room Atmosphere Footer Line (Desktop/Tablet sm+ only; hidden on phones to maximize 3D bedroom height) */}
              <div className="hidden sm:flex px-4 py-2 border-t border-slate-800/80 bg-[#080e1d] flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-slate-400">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 min-w-0">
                  <div className="truncate">
                    <span className="text-slate-500">Hương phòng: </span>
                    <span className="text-pink-200/90">
                      {activeBedroom.scentDiffuser || 'Không khí trung tính'}
                    </span>
                  </div>
                  <div className="truncate max-w-md hidden sm:block">
                    <span className="text-slate-500">Quy tắc: </span>
                    <span className="text-slate-300">
                      {activeBedroom.privacyNote || 'Khóa sinh trắc cá nhân'}
                    </span>
                  </div>
                </div>
                <span className="text-[11px] text-slate-500 hidden md:inline">
                  {editMode
                    ? 'Chế độ Chỉnh sửa: Kéo nội thất để di chuyển · Nhấp đúp để mở ngăn · Phím R xoay, Del xóa'
                    : 'Chế độ Tương tác (khóa di chuyển): Nhấp thẳng đồ nội thất hoặc đồ nhỏ trong ngăn kéo để sử dụng'}
                </span>
              </div>

              {/* Floating Selected Furniture Inspector Dock (zero backdrop-blur over WebGL, zero canvas resize on object switch) */}
              {selectedItem && selectedItemCatalog && (() => {
                const storageSpec = getFurnitureStorageSpec(selectedItemCatalog.id);
                const storedProps = selectedItem.storedProps || [];
                const pickerOpen = propPickerItemId === selectedItem.id;
                const filteredSmallProps =
                  propCategoryFilter === 'all'
                    ? SMALL_PROP_CATALOG
                    : SMALL_PROP_CATALOG.filter((p) => p.category === propCategoryFilter);

                return (
                  <div
                    data-testid="selected-furniture-dock"
                    className="dock-slide-up absolute bottom-2.5 sm:bottom-14 inset-x-2 sm:inset-x-3 z-20 max-w-4xl mx-auto px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-xl border border-slate-700/90 bg-[#0b1326]/96 shadow-[0_16px_42px_rgba(0,0,0,0.72)] space-y-1.5 sm:space-y-2"
                  >
                  <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2.5">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
                      <div>
                        <div className="text-xs font-bold text-cyan-200 truncate">
                          {selectedItemCatalog.name}
                        </div>
                        <div className="hidden sm:block text-[11px] text-slate-400 font-mono tabular-nums">
                          Vị trí ({selectedItem.x + 1}, {selectedItem.y + 1}) · Góc{' '}
                          {selectedItem.rotation}°
                          {!editMode && ' · Đã khóa di chuyển'}
                        </div>
                      </div>

                      {/* Edit-Only Color Swatches & Custom Label */}
                      {editMode && (
                        <>
                          <div className="flex items-center gap-1.5 pl-2 border-l border-slate-800">
                            <span className="text-[11px] text-slate-500">Màu:</span>
                            {selectedItemCatalog.swatches.map((hex) => {
                              const activeColor =
                                (selectedItem.colorVariant || selectedItemCatalog.defaultColor) ===
                                hex;
                              return (
                                <button
                                  key={hex}
                                  type="button"
                                  aria-label={`Đổi màu ${hex}`}
                                  onClick={() =>
                                    updateRoom((prev) => ({
                                      ...prev,
                                      items: prev.items.map((it) =>
                                        it.id === selectedItem.id
                                          ? { ...it, colorVariant: hex }
                                          : it
                                      ),
                                    }))
                                  }
                                  className={`w-5 h-5 rounded-full border-2 transition-transform cursor-pointer ${
                                    activeColor
                                      ? 'border-white scale-110'
                                      : 'border-slate-700 hover:scale-105'
                                  }`}
                                  style={{ backgroundColor: hex }}
                                />
                              );
                            })}
                          </div>

                          <input
                            type="text"
                            value={selectedItem.customLabel || ''}
                            onChange={(e) =>
                              updateRoom((prev) => ({
                                ...prev,
                                items: prev.items.map((it) =>
                                  it.id === selectedItem.id
                                    ? { ...it, customLabel: e.target.value }
                                    : it
                                ),
                              }))
                            }
                            placeholder="Ghi chú riêng (VD: Gối thơm)..."
                            aria-label="Ghi chú riêng cho món nội thất"
                            className="w-44 sm:w-48 bg-[#070b16] border border-slate-700/80 rounded-md px-2.5 py-1 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                          />
                        </>
                      )}
                    </div>

                    {/* Interactive Actions (always available) + Transform Actions (Edit Mode only) */}
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {selectedItemCatalog.mount && (
                        <button
                          type="button"
                          data-testid="mount-character-furniture-btn"
                          onClick={() => handleToggleMount(selectedItem.id)}
                          className={`px-2.5 py-1.5 rounded-md border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                            activeBedroom.avatarAnchorItemId === selectedItem.id
                              ? 'border-amber-400/70 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                              : 'border-amber-500/40 bg-amber-500/10 hover:border-amber-400 text-amber-200'
                          }`}
                        >
                          <Moon className="w-3.5 h-3.5 text-amber-300" />
                          <span>
                            {activeBedroom.avatarAnchorItemId === selectedItem.id
                              ? 'Đứng dậy'
                              : selectedItemCatalog.mount.actionLabel}
                          </span>
                        </button>
                      )}

                      {selectedItemCatalog.openable && (
                        <button
                          type="button"
                          data-testid="toggle-open-furniture-btn"
                          onClick={() => handleToggleOpen(selectedItem.id)}
                          className={`px-2.5 py-1.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                            selectedItem.isOpen
                              ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-200'
                              : 'border-slate-700 bg-[#070b16] hover:border-cyan-400 text-slate-200'
                          }`}
                        >
                          <DoorOpen className="w-3.5 h-3.5 text-cyan-400" />
                          <span>
                            {selectedItem.isOpen
                              ? selectedItemCatalog.openable.closeLabel
                              : selectedItemCatalog.openable.openLabel}
                          </span>
                        </button>
                      )}

                      {selectedItemCatalog.powerToggle && (
                        <button
                          type="button"
                          data-testid="toggle-power-furniture-btn"
                          onClick={() => handleTogglePower(selectedItem.id)}
                          className={`px-2.5 py-1.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                            selectedItem.isPoweredOn !== false
                              ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                              : 'border-slate-700 bg-[#070b16] hover:border-emerald-400 text-slate-300'
                          }`}
                        >
                          <Power className="w-3.5 h-3.5" />
                          <span>
                            {selectedItem.isPoweredOn === false
                              ? selectedItemCatalog.powerToggle.onLabel
                              : selectedItemCatalog.powerToggle.offLabel}
                          </span>
                        </button>
                      )}

                      {editMode ? (
                        <>
                          <button
                            type="button"
                            data-testid="rotate-furniture-btn"
                            onClick={handleRotateSelected}
                            className="px-2.5 py-1.5 rounded-md border border-slate-700 bg-[#070b16] hover:border-cyan-400 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <RotateCw className="w-3.5 h-3.5 text-cyan-400" />
                            <span>Xoay 90°</span>
                          </button>
                          <button
                            type="button"
                            data-testid="duplicate-furniture-btn"
                            onClick={handleDuplicateSelected}
                            className="px-2.5 py-1.5 rounded-md border border-slate-700 bg-[#070b16] hover:border-cyan-400 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <Copy className="w-3.5 h-3.5 text-slate-300" />
                            <span>Nhân bản</span>
                          </button>
                          <button
                            type="button"
                            data-testid="delete-furniture-btn"
                            onClick={handleDeleteSelected}
                            className="px-2.5 py-1.5 rounded-md border border-rose-500/50 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Xóa</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditMode(true)}
                          className="px-2.5 py-1.5 rounded-md border border-slate-700/80 bg-[#070b16] hover:border-amber-400/60 text-slate-300 hover:text-amber-200 text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Sửa vị trí</span>
                        </button>
                      )}

                      <button
                        type="button"
                        aria-label="Bỏ chọn đồ nội thất"
                        title="Đóng bảng chọn (Esc)"
                        onClick={() => setSelectedItemId(null)}
                        className="p-1.5 rounded-md border border-slate-700/80 bg-[#070b16] hover:border-slate-500 text-slate-400 hover:text-slate-100 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Small Props & Drawer Packing Strip */}
                  {storageSpec && (
                    <div
                      data-testid="drawer-props-panel"
                      className="pt-2 border-t border-slate-800/80 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[11px]">
                          <Package className="w-3.5 h-3.5 text-pink-300 shrink-0" />
                          <span className="font-semibold text-slate-200">
                            {storageSpec.label}
                          </span>
                          <span
                            data-testid="drawer-props-count"
                            className="font-mono tabular-nums text-slate-400"
                          >
                            ({storedProps.length}/{storageSpec.capacity})
                          </span>
                        </div>
                        <button
                          type="button"
                          data-testid="open-prop-picker-btn"
                          onClick={() =>
                            setPropPickerItemId(pickerOpen ? null : selectedItem.id)
                          }
                          disabled={storedProps.length >= storageSpec.capacity && !pickerOpen}
                          className={`px-2.5 py-1 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            pickerOpen
                              ? 'border-pink-400/70 bg-pink-500/20 text-pink-100'
                              : 'border-pink-500/40 bg-pink-500/10 text-pink-200 hover:border-pink-400'
                          }`}
                        >
                          <Plus className="w-3 h-3" />
                          <span>{pickerOpen ? 'Đóng kho đồ nhỏ' : 'Xếp đồ vào ngăn'}</span>
                        </button>
                      </div>

                      {/* Packed small props with 1-click interaction & remove */}
                      {storedProps.length === 0 ? (
                        <p className="text-[11px] text-slate-500 line-clamp-2">
                          Ngăn trống. Nhấn <strong className="text-pink-200">Xếp đồ vào ngăn</strong> để thêm ống tiêm, bánh ngọt hoặc đồ cá nhân.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5 max-h-20 sm:max-h-none overflow-y-auto pr-0.5">
                          {storedProps.map((sp) => {
                            const propDef = SMALL_PROP_BY_ID[sp.propId];
                            if (!propDef) return null;
                            return (
                              <div
                                key={sp.id}
                                className={`inline-flex items-center gap-1.5 pl-2 pr-1 py-0.5 sm:py-1 rounded-lg border text-[11px] ${
                                  sp.isActive
                                    ? 'bg-amber-500/12 border-amber-400/60 text-amber-100'
                                    : 'bg-[#070b16] border-slate-700/90 text-slate-200'
                                }`}
                              >
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: propDef.accentColor }}
                                />
                                <span className="font-medium">{propDef.name}</span>
                                <button
                                  type="button"
                                  data-testid={`interact-prop-${sp.propId}`}
                                  onClick={() =>
                                    handleInteractSmallProp(selectedItem.id, sp.id)
                                  }
                                  className={`px-2 py-0.5 rounded text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                                    sp.isActive
                                      ? 'bg-amber-500/25 text-amber-100 hover:bg-amber-500/35'
                                      : 'bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/30'
                                  }`}
                                >
                                  <Sparkles className="w-2.5 h-2.5" />
                                  <span>
                                    {sp.isActive ? propDef.resetLabel : propDef.actionLabel}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  data-testid={`remove-prop-${sp.propId}`}
                                  aria-label={`Lấy ${propDef.name} ra`}
                                  onClick={() =>
                                    handleRemoveSmallProp(selectedItem.id, sp.id)
                                  }
                                  className="p-0.5 rounded text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Floating Small Prop Picker Popover (anchored above bottom dock so 3D canvas never shrinks) */}
                      {pickerOpen && (
                        <div
                          data-testid="small-prop-picker"
                          className="popover-pop-up absolute bottom-full inset-x-0 sm:inset-x-auto sm:right-4 mb-2 z-30 sm:w-[min(94vw,540px)] p-2.5 sm:p-3 rounded-xl bg-[#091020] border border-pink-500/45 shadow-[0_18px_48px_rgba(0,0,0,0.78)] space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-pink-200 min-w-0">
                              <Package className="w-3.5 h-3.5 text-pink-300 shrink-0" />
                              <span className="truncate">
                                Xếp đồ nhỏ ({storedProps.length}/{storageSpec.capacity})
                              </span>
                            </div>
                            <button
                              type="button"
                              aria-label="Đóng kho đồ nhỏ"
                              onClick={() => setPropPickerItemId(null)}
                              className="p-1 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex flex-nowrap overflow-x-auto no-scrollbar items-center gap-1">
                            {SMALL_PROP_CATEGORIES.map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => setPropCategoryFilter(cat.id)}
                                className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                                  propCategoryFilter === cat.id
                                    ? 'bg-pink-500/20 text-pink-200 border border-pink-400/60'
                                    : 'bg-[#0b1326] text-slate-400 border border-slate-800 hover:text-slate-200'
                                }`}
                              >
                                {cat.label}
                              </button>
                            ))}
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-40 sm:max-h-48 overflow-y-auto pr-1">
                            {filteredSmallProps.map((prop) => {
                              const isFull = storedProps.length >= storageSpec.capacity;
                              return (
                                <button
                                  key={prop.id}
                                  type="button"
                                  data-testid={`pack-prop-${prop.id}`}
                                  disabled={isFull}
                                  title={prop.desc}
                                  onClick={() => {
                                    handlePackSmallProp(selectedItem.id, prop.id);
                                    if (storedProps.length + 1 >= storageSpec.capacity) {
                                      setPropPickerItemId(null);
                                    }
                                  }}
                                  className="text-left px-2.5 py-1.5 rounded-md bg-[#0b1326] border border-slate-800 hover:border-pink-400/70 hover:bg-[#111c36] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer flex items-center gap-2"
                                >
                                  <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0"
                                    style={{ backgroundColor: prop.accentColor }}
                                  />
                                  <span className="text-[11px] font-medium text-slate-100 leading-tight">
                                    {prop.name}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
            </div>
          </div>
        ) : null}
      </section>

      {/* Desktop Right Decorator Panel (visible when active character has a bedroom) */}
      {activeBedroom && (
        <aside className="hidden lg:flex w-80 xl:w-[340px] shrink-0 border-l border-slate-800 bg-[#080e1d] flex-col overflow-hidden">
          {renderDecoratorPanel()}
        </aside>
      )}

      {/* Mobile Decorator Drawer (62vh bottom sheet on phones so live 3D bedroom stays visible above) */}
      {mobilePanel === 'tools' && activeBedroom && (
        <div
          onClick={() => setMobilePanel('none')}
          className="lg:hidden fixed inset-0 z-40 bg-slate-950/60 flex items-end sm:items-stretch justify-center sm:justify-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:w-80 sm:max-w-[90vw] h-[62vh] sm:h-full rounded-t-2xl sm:rounded-none bg-[#080e1d] border-t sm:border-t-0 sm:border-l border-slate-700 overflow-hidden flex flex-col bottom-sheet-enter shadow-2xl"
          >
            <div className="sm:hidden pt-2 pb-0.5 bg-[#0a1224] flex items-center justify-between px-3 border-b border-slate-800/60 shrink-0">
              <span className="text-[11px] font-semibold text-cyan-300">Tùy chỉnh Nội thất &amp; Phong cách</span>
              <button
                type="button"
                aria-label="Đóng bảng nội thất"
                onClick={() => setMobilePanel('none')}
                className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {renderDecoratorPanel()}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
