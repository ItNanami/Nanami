import React, { useCallback, useEffect, useRef, useState } from 'react';
import type {
  Character,
  CharacterBedroom,
  ChronosState,
  CustomMecha,
  Faction,
  MapLocation,
  ViewMode,
  WorldData,
} from './types/world';
import { getDefaultWorld, STORAGE_KEY } from './data/defaultWorld';
import {
  deleteCharacterCascade,
  deleteLocationCascade,
  getLocById,
  migrateWorldDefaults,
  upsertCharacterWithRelations,
  validateImportWorldData,
} from './utils/worldLogic';
import { getDefaultSeedBedrooms } from './utils/bedroomLogic';
import { getDefaultSeedMechas } from './utils/mechaLogic';
import { getFloorplanForLocation } from './data/floorplans';
import { TopHeader } from './components/TopHeader';
import { MapView } from './components/MapView';
import { Map3DView } from './components/Map3DView';
import { RosterView } from './components/RosterView';
import { StarNetView } from './components/StarNetView';
import { BedroomStudioView } from './components/BedroomStudioView';
import { MechaForgeView } from './components/MechaForgeView';
import { RelationshipView } from './components/RelationshipView';
import { FactionsView } from './components/FactionsView';
import { AppendixView } from './components/AppendixView';
import { DossierModal } from './components/DossierModal';
import { CharacterEditorModal } from './components/CharacterEditorModal';
import { LocationModal } from './components/LocationModal';
import { FactionModal } from './components/FactionModal';
import { ChronosModal } from './components/ChronosModal';
import { DataIOModal } from './components/DataIOModal';

function ensureSeededBedrooms(world: WorldData): WorldData {
  const withBedrooms = Array.isArray(world.bedrooms)
    ? world
    : { ...world, bedrooms: getDefaultSeedBedrooms(world.characters) };
  if (Array.isArray(withBedrooms.mechas)) return withBedrooms;
  return {
    ...withBedrooms,
    mechas: getDefaultSeedMechas(withBedrooms.characters),
  };
}

function loadInitialWorld(): WorldData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = validateImportWorldData(JSON.parse(raw));
      if (parsed) {
        return ensureSeededBedrooms(
          migrateWorldDefaults(parsed, getDefaultWorld().locations)
        );
      }
    }
  } catch (err) {
    console.error('Failed to load world from localStorage:', err);
  }
  return ensureSeededBedrooms(getDefaultWorld());
}

export function App() {
  const [world, setWorld] = useState<WorldData>(loadInitialWorld);
  const [activeView, setActiveView] = useState<ViewMode>('map');
  const [gmMode, setGmMode] = useState(false);

  // Map navigation state
  const [currentLayerParentId, setCurrentLayerParentId] = useState<string | null>(null);
  const [selectedLocId, setSelectedLocId] = useState<string | null>(null);
  const [bedroomTargetCharId, setBedroomTargetCharId] = useState<string | null>(null);
  const [mechaTargetPilotId, setMechaTargetPilotId] = useState<string | null>(null);
  const [starnetTargetCharId, setStarnetTargetCharId] = useState<string | null>(null);
  const [map3dTargetLocId, setMap3dTargetLocId] = useState<string | null>(null);

  // Modals state
  const [dossierCharId, setDossierCharId] = useState<string | null>(null);
  const [charModalOpen, setCharModalOpen] = useState(false);
  const [editingCharId, setEditingCharId] = useState<string | null>(null);
  const [presetCharLocId, setPresetCharLocId] = useState<string | null>(null);

  const [locModalOpen, setLocModalOpen] = useState(false);
  const [editingLocId, setEditingLocId] = useState<string | null>(null);
  const [pendingLocDraft, setPendingLocDraft] = useState<{
    x: number;
    y: number;
    parentId: string | null;
    layer: 1 | 2 | 3 | 4;
  }>({ x: 800, y: 500, parentId: null, layer: 1 });

  const [factionModalOpen, setFactionModalOpen] = useState(false);
  const [editingFactionId, setEditingFactionId] = useState<string | null>(null);

  const [chronosModalOpen, setChronosModalOpen] = useState(false);
  const [dataIOModalOpen, setDataIOModalOpen] = useState(false);

  // Toast notification
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3200);
  }, []);

  // Debounced world persistence to localStorage (avoids synchronous JSON serialization stalls during 60fps transitions)
  const latestWorldRef = useRef<WorldData>(world);
  latestWorldRef.current = world;
  const saveDirtyRef = useRef(false);

  useEffect(() => {
    saveDirtyRef.current = true;
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(latestWorldRef.current));
        saveDirtyRef.current = false;
      } catch {
        showToast('Bộ nhớ trình duyệt gần đầy! Hãy xuất file JSON để sao lưu.');
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [world, showToast]);

  useEffect(() => {
    const flushSave = () => {
      if (!saveDirtyRef.current) return;
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(latestWorldRef.current));
        saveDirtyRef.current = false;
      } catch {
        // Ignore quota errors on unload
      }
    };
    window.addEventListener('beforeunload', flushSave);
    return () => {
      window.removeEventListener('beforeunload', flushSave);
      flushSave();
    };
  }, []);

  const handleToggleGmMode = () => {
    setGmMode((prev) => {
      const next = !prev;
      showToast(
        next
          ? 'Đã bật Chế độ GM: Hiển thị thân phận thật, Trùng tộc ngụy trang và bí mật.'
          : 'Đã bật Chế độ Công khai: Ẩn thông tin ngụy trang và hồ sơ mật.'
      );
      return next;
    });
  };

  // Character CRUD handlers
  const openAddCharacter = (presetLoc: string | null = null) => {
    setEditingCharId(null);
    setPresetCharLocId(presetLoc || selectedLocId);
    setCharModalOpen(true);
  };

  const openEditCharacter = (charId: string | null, presetLoc: string | null = null) => {
    if (!charId) {
      openAddCharacter(presetLoc);
      return;
    }
    setEditingCharId(charId);
    setPresetCharLocId(null);
    setCharModalOpen(true);
  };

  const handleSaveCharacter = (savedChar: Character, twoWayTargets: string[]) => {
    setWorld((prev) => ({
      ...prev,
      characters: upsertCharacterWithRelations(prev.characters, savedChar, twoWayTargets),
    }));
    setCharModalOpen(false);
    showToast(`Đã lưu hồ sơ nhân vật ${savedChar.name}.`);
  };

  const handleDeleteCharacter = (charId: string) => {
    const target = world.characters.find((c) => c.id === charId);
    setWorld((prev) => ({
      ...prev,
      characters: deleteCharacterCascade(prev.characters, charId),
      bedrooms: (prev.bedrooms || []).filter((b) => b.characterId !== charId),
      mechas: (prev.mechas || []).map((m) =>
        m.pilotId === charId ? { ...m, pilotId: null } : m
      ),
    }));
    setCharModalOpen(false);
    if (dossierCharId === charId) setDossierCharId(null);
    showToast(`Đã xóa hồ sơ ${target?.name || 'nhân vật'}.`);
  };

  const handleUpdateCharacter = (updated: Character) => {
    setWorld((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => (c.id === updated.id ? updated : c)),
    }));
  };

  const handleOpenCharacterStarNet = (charId: string) => {
    setStarnetTargetCharId(charId);
    setActiveView('starnet');
  };

  const handleOpenCharacterBedroom = (charId: string) => {
    setBedroomTargetCharId(charId);
    setActiveView('bedrooms');
  };

  const handleOpenCharacterMecha = (charId: string) => {
    setMechaTargetPilotId(charId);
    setActiveView('mecha');
  };

  const handleUpsertMecha = (mecha: CustomMecha) => {
    setWorld((prev) => {
      const current = prev.mechas || [];
      const exists = current.some((m) => m.id === mecha.id);
      return {
        ...prev,
        mechas: exists
          ? current.map((m) => (m.id === mecha.id ? mecha : m))
          : [mecha, ...current],
      };
    });
  };

  const handleDeleteMecha = (mechaId: string) => {
    const target = (world.mechas || []).find((m) => m.id === mechaId);
    setWorld((prev) => ({
      ...prev,
      mechas: (prev.mechas || []).filter((m) => m.id !== mechaId),
    }));
    showToast(`Đã xóa cơ giáp [${target?.name || ''}].`);
  };

  const handleSyncMechaToPilot = (
    pilotId: string,
    mecha: CustomMecha,
    computedSync: number
  ) => {
    const pilot = world.characters.find((c) => c.id === pilotId);
    if (!pilot) return;
    setWorld((prev) => ({
      ...prev,
      characters: prev.characters.map((c) =>
        c.id === pilotId
          ? {
              ...c,
              mechaName: mecha.name,
              mechaTier: mecha.tier,
              mechaSync: computedSync,
              spatialItem: mecha.spatialForm,
            }
          : c
      ),
    }));
    showToast(`Đã đồng bộ cơ giáp [${mecha.name}] vào hồ sơ của ${pilot.name}.`);
  };

  const handleUpsertBedroom = (room: CharacterBedroom) => {
    setWorld((prev) => {
      const current = prev.bedrooms || [];
      const exists = current.some((b) => b.characterId === room.characterId);
      return {
        ...prev,
        bedrooms: exists
          ? current.map((b) => (b.characterId === room.characterId ? room : b))
          : [...current, room],
      };
    });
  };

  const handleDeleteBedroom = (characterId: string) => {
    const target = world.characters.find((c) => c.id === characterId);
    setWorld((prev) => ({
      ...prev,
      bedrooms: (prev.bedrooms || []).filter((b) => b.characterId !== characterId),
    }));
    showToast(`Đã xóa phòng ngủ riêng của ${target?.name || 'nhân vật'}.`);
  };

  const handleMoveCharToLoc = (charId: string, locId: string, roomId?: string) => {
    const char = world.characters.find((c) => c.id === charId);
    const loc = getLocById(world.locations, locId);
    if (!char || !loc) return;
    setWorld((prev) => ({
      ...prev,
      characters: prev.characters.map((c) =>
        c.id === charId
          ? {
              ...c,
              locationId: locId,
              roomId: roomId !== undefined ? roomId : c.locationId === locId ? c.roomId : undefined,
            }
          : c
      ),
    }));
    if (roomId) {
      const bp = getFloorplanForLocation(loc);
      const room = bp.rooms.find((r) => r.id === roomId);
      showToast(
        `Đã đặt ${char.name} vào [${room ? `${room.code} · ${room.name}` : loc.name}].`
      );
    } else {
      showToast(`Đã điều chuyển ${char.name} đến [${loc.name}].`);
    }
  };

  const handleLocateCharOnMap = (charId: string) => {
    const char = world.characters.find((c) => c.id === charId);
    if (!char || !char.locationId) {
      showToast('Nhân vật này chưa được gán vị trí trên bản đồ.');
      return;
    }
    const loc = getLocById(world.locations, char.locationId);
    if (!loc) return;
    setActiveView('map');
    setCurrentLayerParentId(loc.parentId);
    setSelectedLocId(loc.id);
  };

  // Location CRUD handlers
  const handleJumpToLocation = (locId: string) => {
    const loc = getLocById(world.locations, locId);
    if (!loc) return;
    setActiveView('map');
    setCurrentLayerParentId(loc.parentId);
    setSelectedLocId(loc.id);
  };

  const handleOpenAddLocAt = (x: number, y: number, parentId: string | null) => {
    const parent = getLocById(world.locations, parentId);
    const nextLayer = (parent ? Math.min(4, parent.layer + 1) : 1) as 1 | 2 | 3 | 4;
    setEditingLocId(null);
    setPendingLocDraft({ x, y, parentId, layer: nextLayer });
    setLocModalOpen(true);
  };

  const handleOpenEditLoc = (locId: string) => {
    const loc = getLocById(world.locations, locId);
    if (!loc) return;
    setEditingLocId(loc.id);
    setPendingLocDraft({ x: loc.x, y: loc.y, parentId: loc.parentId, layer: loc.layer });
    setLocModalOpen(true);
  };

  const handleSaveLocation = (savedLoc: MapLocation) => {
    setWorld((prev) => {
      const exists = prev.locations.some((l) => l.id === savedLoc.id);
      return {
        ...prev,
        locations: exists
          ? prev.locations.map((l) => (l.id === savedLoc.id ? savedLoc : l))
          : [...prev.locations, savedLoc],
      };
    });
    setLocModalOpen(false);
    setSelectedLocId(savedLoc.id);
    showToast(`Đã lưu địa danh [${savedLoc.name}].`);
  };

  const handleDeleteLocation = (locId: string) => {
    const target = getLocById(world.locations, locId);
    setWorld((prev) => {
      const res = deleteLocationCascade(prev.locations, prev.characters, locId);
      return { ...prev, locations: res.locations, characters: res.characters };
    });
    setLocModalOpen(false);
    if (selectedLocId === locId) setSelectedLocId(null);
    if (currentLayerParentId === locId) setCurrentLayerParentId(target?.parentId || null);
    showToast(`Đã xóa địa danh [${target?.name || ''}].`);
  };

  const handleUpdateLocCoords = (locId: string, x: number, y: number) => {
    setWorld((prev) => ({
      ...prev,
      locations: prev.locations.map((l) => (l.id === locId ? { ...l, x, y } : l)),
    }));
  };

  const handleUpdateLocImage = (locId: string, imageUrl: string | undefined) => {
    const target = getLocById(world.locations, locId);
    setWorld((prev) => ({
      ...prev,
      locations: prev.locations.map((l) => (l.id === locId ? { ...l, imageUrl } : l)),
    }));
    showToast(
      imageUrl
        ? `Đã cập nhật ảnh minh họa riêng cho [${target?.name || 'khu vực'}].`
        : `Đã khôi phục ảnh minh họa mặc định cho [${target?.name || 'khu vực'}].`
    );
  };

  // Faction CRUD handlers
  const handleSaveFaction = (savedFac: Faction) => {
    setWorld((prev) => {
      const exists = prev.factions.some((f) => f.id === savedFac.id);
      return {
        ...prev,
        factions: exists
          ? prev.factions.map((f) => (f.id === savedFac.id ? savedFac : f))
          : [...prev.factions, savedFac],
      };
    });
    setFactionModalOpen(false);
    showToast(`Đã lưu thế lực [${savedFac.name}].`);
  };

  const handleDeleteFaction = (factionId: string) => {
    const target = world.factions.find((f) => f.id === factionId);
    setWorld((prev) => ({
      ...prev,
      factions: prev.factions.filter((f) => f.id !== factionId),
    }));
    setFactionModalOpen(false);
    showToast(`Đã xóa thế lực [${target?.name || ''}].`);
  };

  // Chronos & Data I/O handlers
  const handleUpdateChronos = (next: ChronosState) => {
    setWorld((prev) => ({ ...prev, chronos: next }));
  };

  const handleImportWorld = (imported: WorldData) => {
    setWorld(ensureSeededBedrooms(imported));
    setCurrentLayerParentId(null);
    setSelectedLocId(null);
    showToast('Đã nhập thành công tệp sao lưu Quang Não.');
  };

  const handleClearCharacters = () => {
    setWorld((prev) => ({ ...prev, characters: [], bedrooms: [] }));
    showToast('Đã xóa toàn bộ nhân vật mẫu (giữ nguyên bản đồ).');
  };

  const handleResetDefault = () => {
    setWorld(ensureSeededBedrooms(getDefaultWorld()));
    setCurrentLayerParentId(null);
    setSelectedLocId(null);
    showToast('Đã khôi phục toàn bộ dữ liệu Đế Tinh Quang Não về mặc định.');
  };

  const dossierChar = dossierCharId
    ? world.characters.find((c) => c.id === dossierCharId) || null
    : null;
  const editingChar = editingCharId
    ? world.characters.find((c) => c.id === editingCharId) || null
    : null;
  const editingLoc = editingLocId ? getLocById(world.locations, editingLocId) : null;
  const editingFaction = editingFactionId
    ? world.factions.find((f) => f.id === editingFactionId) || null
    : null;

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#060912] text-slate-100">
      <TopHeader
        activeView={activeView}
        onChangeView={setActiveView}
        chronos={world.chronos}
        gmMode={gmMode}
        onToggleGmMode={handleToggleGmMode}
        onOpenChronos={() => setChronosModalOpen(true)}
        onOpenAddChar={() => openAddCharacter(null)}
        onOpenDataIO={() => setDataIOModalOpen(true)}
        stats={{
          locations: world.locations.length,
          characters: world.characters.length,
          factions: world.factions.length,
        }}
      />

      {activeView === 'map' && (
        <MapView
          locations={world.locations}
          factions={world.factions}
          characters={world.characters}
          gmMode={gmMode}
          currentLayerParentId={currentLayerParentId}
          selectedLocId={selectedLocId}
          onNavigateLayer={(pid) => {
            setCurrentLayerParentId(pid);
            setSelectedLocId(null);
          }}
          onSelectLoc={setSelectedLocId}
          onMoveCharToLoc={handleMoveCharToLoc}
          onUpdateLocCoords={handleUpdateLocCoords}
          onUpdateLocImage={handleUpdateLocImage}
          onOpenAddLocAt={handleOpenAddLocAt}
          onOpenEditLoc={handleOpenEditLoc}
          onOpenDossier={(cid) => setDossierCharId(cid)}
          onOpenCharEditor={openEditCharacter}
          onOpenIn3D={(locId) => {
            setMap3dTargetLocId(locId);
            setActiveView('map3d');
          }}
          onToast={showToast}
        />
      )}

      {activeView === 'map3d' && (
        <Map3DView
          locations={world.locations}
          characters={world.characters}
          factions={world.factions}
          gmMode={gmMode}
          initialTargetLocId={map3dTargetLocId}
          onConsumeInitialTarget={() => setMap3dTargetLocId(null)}
          onJumpToLocation={handleJumpToLocation}
          onOpenDossier={(cid) => setDossierCharId(cid)}
        />
      )}

      {activeView === 'roster' && (
        <RosterView
          characters={world.characters}
          factions={world.factions}
          locations={world.locations}
          gmMode={gmMode}
          onOpenDossier={(cid) => setDossierCharId(cid)}
          onOpenCharEditor={(cid) => openEditCharacter(cid)}
          onLocateOnMap={handleLocateCharOnMap}
          onOpenBedroom={handleOpenCharacterBedroom}
          onOpenStarNet={handleOpenCharacterStarNet}
        />
      )}

      {activeView === 'starnet' && (
        <StarNetView
          characters={world.characters}
          factions={world.factions}
          locations={world.locations}
          gmMode={gmMode}
          initialCharId={starnetTargetCharId}
          onUpdateCharacter={handleUpdateCharacter}
          onOpenDossier={(cid) => setDossierCharId(cid)}
          onToast={showToast}
        />
      )}

      {activeView === 'bedrooms' && (
        <BedroomStudioView
          characters={world.characters}
          factions={world.factions}
          locations={world.locations}
          bedrooms={world.bedrooms || []}
          gmMode={gmMode}
          initialCharId={bedroomTargetCharId}
          onUpsertBedroom={handleUpsertBedroom}
          onDeleteBedroom={handleDeleteBedroom}
          onJumpToLocation={handleJumpToLocation}
          onOpenDossier={(cid) => setDossierCharId(cid)}
          onToast={showToast}
        />
      )}

      {activeView === 'mecha' && (
        <MechaForgeView
          mechas={world.mechas || []}
          characters={world.characters}
          factions={world.factions}
          gmMode={gmMode}
          initialPilotId={mechaTargetPilotId}
          onUpsertMecha={handleUpsertMecha}
          onDeleteMecha={handleDeleteMecha}
          onSyncMechaToPilot={handleSyncMechaToPilot}
          onOpenDossier={(cid) => setDossierCharId(cid)}
          onToast={showToast}
        />
      )}

      {activeView === 'relations' && (
        <RelationshipView
          characters={world.characters}
          factions={world.factions}
          gmMode={gmMode}
          onOpenDossier={(cid) => setDossierCharId(cid)}
          onOpenCharEditor={(cid) => openEditCharacter(cid)}
        />
      )}

      {activeView === 'factions' && (
        <FactionsView
          factions={world.factions}
          locations={world.locations}
          characters={world.characters}
          onOpenAddFaction={() => {
            setEditingFactionId(null);
            setFactionModalOpen(true);
          }}
          onOpenEditFaction={(fid) => {
            setEditingFactionId(fid);
            setFactionModalOpen(true);
          }}
          onJumpToLocation={handleJumpToLocation}
          onOpenAppendix={() => setActiveView('appendix')}
        />
      )}

      {activeView === 'appendix' && (
        <AppendixView gmMode={gmMode} onToggleGmMode={handleToggleGmMode} />
      )}

      {/* Modals */}
      <DossierModal
        character={dossierChar}
        characters={world.characters}
        factions={world.factions}
        locations={world.locations}
        gmMode={gmMode}
        onClose={() => setDossierCharId(null)}
        onEdit={(cid) => openEditCharacter(cid)}
        onSelectOtherChar={(cid) => setDossierCharId(cid)}
        onLocateOnMap={handleLocateCharOnMap}
        onOpenBedroom={handleOpenCharacterBedroom}
        onOpenMecha={handleOpenCharacterMecha}
        onOpenStarNet={handleOpenCharacterStarNet}
        onUpdateCharacter={handleUpdateCharacter}
        onToast={showToast}
      />

      <CharacterEditorModal
        isOpen={charModalOpen}
        editingChar={editingChar}
        presetLocId={presetCharLocId}
        characters={world.characters}
        factions={world.factions}
        locations={world.locations}
        onClose={() => setCharModalOpen(false)}
        onSave={handleSaveCharacter}
        onDelete={handleDeleteCharacter}
      />

      <LocationModal
        isOpen={locModalOpen}
        editingLoc={editingLoc}
        parentId={pendingLocDraft.parentId}
        layer={pendingLocDraft.layer}
        coords={{ x: pendingLocDraft.x, y: pendingLocDraft.y }}
        factions={world.factions}
        onClose={() => setLocModalOpen(false)}
        onSave={handleSaveLocation}
        onDelete={handleDeleteLocation}
      />

      <FactionModal
        isOpen={factionModalOpen}
        editingFaction={editingFaction}
        locations={world.locations}
        onClose={() => setFactionModalOpen(false)}
        onSave={handleSaveFaction}
        onDelete={handleDeleteFaction}
      />

      <ChronosModal
        isOpen={chronosModalOpen}
        chronos={world.chronos}
        onClose={() => setChronosModalOpen(false)}
        onUpdate={handleUpdateChronos}
      />

      <DataIOModal
        isOpen={dataIOModalOpen}
        world={world}
        onClose={() => setDataIOModalOpen(false)}
        onImportWorld={handleImportWorld}
        onClearCharacters={handleClearCharacters}
        onResetDefault={handleResetDefault}
        onToast={showToast}
      />

      {/* Toast Notification */}
      {toastMsg && (
        <div
          key={toastMsg}
          role="status"
          aria-live="polite"
          className="toast-slide-in pointer-events-none fixed bottom-5 right-5 z-[60] bg-[#0d1830] border border-cyan-500/70 text-slate-100 px-4 py-2.5 rounded-lg text-xs font-medium shadow-2xl max-w-sm"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}

export default App;
