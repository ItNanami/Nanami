export type ViewMode =
  | 'map'
  | 'map3d'
  | 'roster'
  | 'starnet'
  | 'bedrooms'
  | 'mecha'
  | 'relations'
  | 'factions'
  | 'appendix';

export type DangerLevel = 'safe' | 'semi' | 'lawless' | 'red';

export type Season = 'Xuân' | 'Hè' | 'Thu' | 'Đông';

export interface ChronosState {
  day: number;
  season: Season;
  phase: string;
  fortune: number | null;
}

export interface Faction {
  id: string;
  name: string;
  icon: string;
  color: string;
  hq: string;
  desc: string;
}

export interface MapLocation {
  id: string;
  parentId: string | null;
  layer: 1 | 2 | 3 | 4;
  name: string;
  subtitle: string;
  icon: string;
  factionId: string;
  danger: DangerLevel;
  x: number;
  y: number;
  zoneLabel: string;
  routesTo: string[];
  desc: string;
  imageUrl?: string;
}

export type FloorplanRoomKind =
  | 'dorm'
  | 'security'
  | 'medical'
  | 'common'
  | 'tactical'
  | 'vip'
  | 'corridor';

export interface FloorplanRoom {
  id: string;
  code: string;
  name: string;
  kind: FloorplanRoomKind;
  x: number;
  y: number;
  w: number;
  h: number;
  accessRule: string;
  desc: string;
  features?: string[];
}

export interface FloorplanDoor {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  locked?: boolean;
}

export interface FloorplanBlueprint {
  locationId: string;
  code: string;
  title: string;
  subtitle: string;
  scaleLabel: string;
  accentColor: string;
  width: number;
  height: number;
  rooms: FloorplanRoom[];
  doors: FloorplanDoor[];
}

export interface Relationship {
  targetId: string;
  type: string;
  stage: number; // 0..5
  bioReaction: string;
  note: string;
}

export type BedroomTemplateId =
  | 'dorm-standard'
  | 'dorm-vip'
  | 'upper-apartment'
  | 'noble-suite'
  | 'undercity-loft'
  | 'flagship-cabin';

export type FurnitureCategory =
  | 'bed'
  | 'desk'
  | 'storage'
  | 'lounge'
  | 'decor'
  | 'eabo';

export type BedroomLightingMood =
  | 'starlight'
  | 'daylight'
  | 'sunset'
  | 'cozy'
  | 'neon';

export type CharacterAvatarPose = 'stand' | 'sleep' | 'sit' | 'relax';

export type SmallPropCategory = 'medical' | 'food' | 'tech' | 'personal';

export interface StoredSmallProp {
  id: string;
  propId: string;
  isActive?: boolean;
}

export interface PlacedFurnitureItem {
  id: string;
  catalogId: string;
  x: number;
  y: number;
  rotation: 0 | 90 | 180 | 270;
  colorVariant?: string;
  customLabel?: string;
  isOpen?: boolean;
  isPoweredOn?: boolean;
  storedProps?: StoredSmallProp[];
}

export interface CharacterBedroom {
  id: string;
  characterId: string;
  roomName: string;
  templateId: BedroomTemplateId;
  linkedLocationId: string;
  floorThemeId: string;
  wallThemeId: string;
  lightingMood: BedroomLightingMood;
  roomLightsOn?: boolean;
  scentDiffuser: string;
  privacyNote: string;
  items: PlacedFurnitureItem[];
  avatarPos?: { x: number; y: number };
  avatarPose?: CharacterAvatarPose;
  avatarAnchorItemId?: string | null;
  updatedAt: number;
}

export interface CharacterGalleryImage {
  id: string;
  url: string;
  caption: string;
  tag?: string;
  addedAt: number;
}

export type SocialPostVisibility = 'public' | 'academy' | 'undercity';

export interface SocialPostComment {
  id: string;
  authorCharId?: string;
  authorName: string;
  authorHandle: string;
  content: string;
  createdAt: string;
}

export interface SocialPost {
  id: string;
  content: string;
  images: string[];
  locationTag?: string;
  visibility: SocialPostVisibility;
  createdAt: string;
  likes: number;
  liked?: boolean;
  reposts: number;
  pinned?: boolean;
  comments: SocialPostComment[];
}

export interface CharacterSocialProfile {
  handle: string;
  displayName: string;
  verifiedBadge: string;
  bio: string;
  locationLabel: string;
  websiteOrLink: string;
  coverImage: string;
  coverThemeId: string;
  accentColor: string;
  followersCount: number;
  followingCount: number;
  posts: SocialPost[];
}

export interface Character {
  id: string;
  name: string;
  alias: string;
  age: number;
  bodySex: string;
  factionId: string;
  rank: string;
  dept: string;
  locationId: string;
  roomId?: string;
  avatar: string;
  diffStatus: string;
  trueCaste: string;
  isDisguised: boolean;
  publicCaste: string;
  publicScent: string;
  scent: string;
  morphology: string;
  markStatus: string;
  suppressant: string;
  mentalGrade: string;
  mentalState: string;
  mechaName: string;
  mechaTier: string;
  mechaSync: number;
  spatialItem: string;
  archetype: string;
  quirk: string;
  bio: string;
  darkCore: string;
  relationships: Relationship[];
  gallery?: CharacterGalleryImage[];
  socialProfile?: CharacterSocialProfile;
}

export type MechaFrameId =
  | 'vanguard'
  | 'paladin'
  | 'phantom'
  | 'command'
  | 'sniper'
  | 'seraph';

export type MechaHeadId =
  | 'visor-tactical'
  | 'crown-imperial'
  | 'stealth-mono'
  | 'horn-valkyrie'
  | 'dome-recon';

export type MechaBackpackId =
  | 'twin-ion'
  | 'seraph-wings'
  | 'heavy-reactor'
  | 'stealth-fins'
  | 'rail-pods';

export type MechaWeaponId =
  | 'plasma-blade'
  | 'kinetic-lance'
  | 'rail-rifle'
  | 'twin-fangs'
  | 'heavy-cannon'
  | 'scepter-link';

export type MechaOffhandId =
  | 'aegis-shield'
  | 'buckler-claw'
  | 'beam-dagger'
  | 'drone-bay'
  | 'stabilizer-pod'
  | 'gauntlet-amp';

export type MechaCoreId =
  | 'standard-alloy'
  | 'quantum-sync'
  | 'spatial-singularity'
  | 'crimson-overdrive'
  | 'astral-relic';

export interface CustomMecha {
  id: string;
  name: string;
  codeName: string;
  pilotId: string | null;
  tier: string; // 'C' | 'B' | 'A' | 'S' | 'SS/SSS (Thần Cấp)'
  frameId: MechaFrameId;
  headId: MechaHeadId;
  backpackId: MechaBackpackId;
  rightWeaponId: MechaWeaponId;
  leftOffhandId: MechaOffhandId;
  coreId: MechaCoreId;
  primaryColor: string;
  secondaryColor: string;
  energyColor: string;
  spatialForm: string;
  loreNote: string;
  updatedAt: number;
}

export interface WorldData {
  chronos: ChronosState;
  factions: Faction[];
  locations: MapLocation[];
  characters: Character[];
  bedrooms?: CharacterBedroom[];
  mechas?: CustomMecha[];
}

export interface SynergyEvaluation {
  status: 'none' | 'optimal' | 'warning' | 'danger';
  title: string;
  detail: string;
}
