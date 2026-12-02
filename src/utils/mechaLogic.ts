import type { Character, CustomMecha } from '../types/world';
import {
  BACKPACK_BY_ID,
  CORE_BY_ID,
  FRAME_BY_ID,
  HEAD_BY_ID,
  MECHA_BUILD_TIERS,
  OFFHAND_BY_ID,
  TIER_BY_ID,
  WEAPON_BY_ID,
} from '../data/mechaCatalog';

export interface ComputedMechaStats {
  armor: number;
  firepower: number;
  mobility: number;
  sync: number;
  thermal: number;
  output: number;
  overallPower: number;
  heightMeters: number;
  massTons: number;
  supportsSpatial: boolean;
  recommendedMental: string;
}

function clampStat(val: number): number {
  return Math.max(10, Math.min(100, Math.round(val)));
}

export function computeMechaStats(mecha: CustomMecha): ComputedMechaStats {
  const frame = FRAME_BY_ID[mecha.frameId] || FRAME_BY_ID.vanguard;
  const head = HEAD_BY_ID[mecha.headId] || HEAD_BY_ID['visor-tactical'];
  const backpack = BACKPACK_BY_ID[mecha.backpackId] || BACKPACK_BY_ID['twin-ion'];
  const weapon = WEAPON_BY_ID[mecha.rightWeaponId] || WEAPON_BY_ID['plasma-blade'];
  const offhand = OFFHAND_BY_ID[mecha.leftOffhandId] || OFFHAND_BY_ID['aegis-shield'];
  const core = CORE_BY_ID[mecha.coreId] || CORE_BY_ID['standard-alloy'];
  const tierInfo = TIER_BY_ID[mecha.tier] || MECHA_BUILD_TIERS[1];

  const tierBonus = tierInfo.statBonus * 0.45;

  const armor = clampStat(
    frame.stats.armor +
      head.stats.armor +
      backpack.stats.armor +
      weapon.stats.armor +
      offhand.stats.armor +
      core.stats.armor +
      tierBonus
  );
  const firepower = clampStat(
    frame.stats.firepower +
      head.stats.firepower +
      backpack.stats.firepower +
      weapon.stats.firepower +
      offhand.stats.firepower +
      core.stats.firepower +
      tierBonus
  );
  const mobility = clampStat(
    frame.stats.mobility +
      head.stats.mobility +
      backpack.stats.mobility +
      weapon.stats.mobility +
      offhand.stats.mobility +
      core.stats.mobility +
      tierBonus * 0.8
  );
  const sync = clampStat(
    frame.stats.sync +
      head.stats.sync +
      backpack.stats.sync +
      weapon.stats.sync +
      offhand.stats.sync +
      core.stats.sync +
      tierBonus
  );
  const thermal = clampStat(
    frame.stats.thermal +
      head.stats.thermal +
      backpack.stats.thermal +
      weapon.stats.thermal +
      offhand.stats.thermal +
      core.stats.thermal +
      tierBonus * 0.6
  );
  const output = clampStat(
    frame.stats.output +
      head.stats.output +
      backpack.stats.output +
      weapon.stats.output +
      offhand.stats.output +
      core.stats.output +
      tierBonus
  );

  const overallPower = Math.round(
    (armor + firepower + mobility + sync + thermal + output) / 6
  );

  const heightMeters = Number((frame.baseHeightM + (mecha.headId === 'crown-imperial' ? 0.4 : 0)).toFixed(1));
  const massTons = Number(
    Math.max(
      18,
      frame.baseMassT +
        (backpack.stats.massDelta || 0) +
        (weapon.stats.massDelta || 0) +
        (offhand.stats.massDelta || 0)
    ).toFixed(1)
  );

  return {
    armor,
    firepower,
    mobility,
    sync,
    thermal,
    output,
    overallPower,
    heightMeters,
    massTons,
    supportsSpatial: Boolean(tierInfo.supportsSpatial || mecha.coreId === 'spatial-singularity' || mecha.coreId === 'astral-relic'),
    recommendedMental: tierInfo.minMental,
  };
}

export function createNewCustomMecha(
  pilot: Character | null = null,
  overrides: Partial<CustomMecha> = {}
): CustomMecha {
  const id = `mecha-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const tier =
    pilot && pilot.mechaTier && pilot.mechaTier !== 'Không có' && TIER_BY_ID[pilot.mechaTier]
      ? pilot.mechaTier
      : 'A';

  return {
    id,
    name: pilot && pilot.mechaName && pilot.mechaName !== 'Không có'
      ? pilot.mechaName
      : 'Nguyên mẫu Cơ giáp Mới',
    codeName: `IMP-${Math.floor(100 + Math.random() * 899)}`,
    pilotId: pilot ? pilot.id : null,
    tier,
    frameId: 'vanguard',
    headId: 'visor-tactical',
    backpackId: 'twin-ion',
    rightWeaponId: 'plasma-blade',
    leftOffhandId: 'aegis-shield',
    coreId: tier === 'S' || tier.startsWith('SS') ? 'spatial-singularity' : 'quantum-sync',
    primaryColor: '#cbd5e1',
    secondaryColor: '#334155',
    energyColor: '#38bdf8',
    spatialForm: tier === 'S' || tier.startsWith('SS') ? 'Nhẫn Ấn Hợp kim' : '',
    loreNote: 'Cơ giáp tùy biến chế tạo tại Xưởng Cơ Khí Đế Tinh.',
    updatedAt: Date.now(),
    ...overrides,
  };
}

export function getDefaultSeedMechas(characters: Character[]): CustomMecha[] {
  const has = (id: string) => characters.some((c) => c.id === id);
  const now = Date.now();
  const seeds: CustomMecha[] = [
    {
      id: 'mecha-valkyrie-zero',
      name: 'Valkyrie Zero',
      codeName: 'RZ-001 · TIỀN TUYẾN',
      pilotId: has('char-xavier') ? 'char-xavier' : null,
      tier: 'S',
      frameId: 'seraph',
      headId: 'horn-valkyrie',
      backpackId: 'seraph-wings',
      rightWeaponId: 'kinetic-lance',
      leftOffhandId: 'aegis-shield',
      coreId: 'crimson-overdrive',
      primaryColor: '#cbd5e1',
      secondaryColor: '#334155',
      energyColor: '#22d3ee',
      spatialForm: 'Nhẫn Bạc Khắc Số La Mã',
      loreNote:
        'Cơ giáp chiến thần cấp S đã trấn giữ Tiền tuyến Vùng Đỏ suốt 6 năm, tích hợp lõi quá tải tinh thần lực cực hạn.',
      updatedAt: now,
    },
    {
      id: 'mecha-aurelia',
      name: 'Aurelia',
      codeName: 'IMP-01 · HOÀNG GIA',
      pilotId: has('char-henri') ? 'char-henri' : null,
      tier: 'S',
      frameId: 'command',
      headId: 'crown-imperial',
      backpackId: 'seraph-wings',
      rightWeaponId: 'scepter-link',
      leftOffhandId: 'aegis-shield',
      coreId: 'spatial-singularity',
      primaryColor: '#e2e8f0',
      secondaryColor: '#ca8a04',
      energyColor: '#38bdf8',
      spatialForm: 'Khuy măng sét Bạch kim',
      loreNote:
        'Cơ giáp biểu tượng của Hoàng thất Valois, vừa đóng vai trò chỉ huy hạm đội vừa đủ sức áp chế chiến trường cận chiến.',
      updatedAt: now - 1000,
    },
    {
      id: 'mecha-solstice',
      name: 'Solstice',
      codeName: 'LVG-09 · SA BÀN',
      pilotId: has('char-elodie') ? 'char-elodie' : null,
      tier: 'A',
      frameId: 'command',
      headId: 'visor-tactical',
      backpackId: 'twin-ion',
      rightWeaponId: 'rail-rifle',
      leftOffhandId: 'drone-bay',
      coreId: 'quantum-sync',
      primaryColor: '#1e3a5f',
      secondaryColor: '#60a5fa',
      energyColor: '#38bdf8',
      spatialForm: '',
      loreNote:
        'Cơ giáp hạng A của đội trưởng Khoa Chỉ Huy Học viện Prenn, tối ưu hóa cảm biến sa bàn và điều phối drone trinh sát.',
      updatedAt: now - 2000,
    },
    {
      id: 'mecha-rusty-fang',
      name: 'Rusty Fang',
      codeName: 'UND-77 · TRƯỜNG ĐẤU',
      pilotId: has('char-theo') ? 'char-theo' : null,
      tier: 'B',
      frameId: 'paladin',
      headId: 'visor-tactical',
      backpackId: 'heavy-reactor',
      rightWeaponId: 'twin-fangs',
      leftOffhandId: 'buckler-claw',
      coreId: 'standard-alloy',
      primaryColor: '#78350f',
      secondaryColor: '#475569',
      energyColor: '#fb923c',
      spatialForm: '',
      loreNote:
        'Cơ giáp hạng B được chắp vá và gia cố khớp cận chiến bằng tay bởi Cécile & Théo — nổi danh bất bại ở Đấu trường Ngầm.',
      updatedAt: now - 3000,
    },
    {
      id: 'mecha-nyx',
      name: 'Nyx',
      codeName: 'BLK-00 · ÁM ẢNH',
      pilotId: has('char-dimitri') ? 'char-dimitri' : null,
      tier: 'S',
      frameId: 'phantom',
      headId: 'stealth-mono',
      backpackId: 'stealth-fins',
      rightWeaponId: 'plasma-blade',
      leftOffhandId: 'beam-dagger',
      coreId: 'spatial-singularity',
      primaryColor: '#18181b',
      secondaryColor: '#4c1d95',
      energyColor: '#c084fc',
      spatialForm: 'Mặt dây chuyền Đá Obsidian',
      loreNote:
        'Cơ giáp tàng hình không đăng ký trong danh bạ Đế Quốc. Tốc độ chớp nhoáng, gần như biến mất hoàn toàn trước radar quang học.',
      updatedAt: now - 4000,
    },
  ];
  return seeds;
}

export function sanitizeMechas(raw: unknown): CustomMecha[] {
  if (!Array.isArray(raw)) return [];
  const valid: CustomMecha[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const m = item as Partial<CustomMecha>;
    if (typeof m.id !== 'string' || !m.id || typeof m.name !== 'string') continue;
    valid.push({
      id: m.id,
      name: m.name.trim() || 'Cơ giáp Tùy biến',
      codeName: typeof m.codeName === 'string' ? m.codeName : 'IMP-000',
      pilotId: typeof m.pilotId === 'string' ? m.pilotId : null,
      tier: typeof m.tier === 'string' && TIER_BY_ID[m.tier] ? m.tier : 'A',
      frameId: m.frameId && FRAME_BY_ID[m.frameId] ? m.frameId : 'vanguard',
      headId: m.headId && HEAD_BY_ID[m.headId] ? m.headId : 'visor-tactical',
      backpackId: m.backpackId && BACKPACK_BY_ID[m.backpackId] ? m.backpackId : 'twin-ion',
      rightWeaponId:
        m.rightWeaponId && WEAPON_BY_ID[m.rightWeaponId] ? m.rightWeaponId : 'plasma-blade',
      leftOffhandId:
        m.leftOffhandId && OFFHAND_BY_ID[m.leftOffhandId] ? m.leftOffhandId : 'aegis-shield',
      coreId: m.coreId && CORE_BY_ID[m.coreId] ? m.coreId : 'quantum-sync',
      primaryColor: typeof m.primaryColor === 'string' ? m.primaryColor : '#cbd5e1',
      secondaryColor: typeof m.secondaryColor === 'string' ? m.secondaryColor : '#334155',
      energyColor: typeof m.energyColor === 'string' ? m.energyColor : '#38bdf8',
      spatialForm: typeof m.spatialForm === 'string' ? m.spatialForm : '',
      loreNote: typeof m.loreNote === 'string' ? m.loreNote : '',
      updatedAt: typeof m.updatedAt === 'number' ? m.updatedAt : Date.now(),
    });
  }
  return valid;
}
