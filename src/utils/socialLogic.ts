import type {
  Character,
  CharacterGalleryImage,
  CharacterSocialProfile,
  Faction,
  MapLocation,
  SocialPost,
  SocialPostComment,
  SocialPostVisibility,
} from '../types/world';
import { getVisibleCaste } from './worldLogic';

export interface StarNetCoverTheme {
  id: string;
  label: string;
  gradientClass: string;
  accentHex: string;
}

export const STARNET_COVER_THEMES: StarNetCoverTheme[] = [
  {
    id: 'imperial-obsidian',
    label: 'Hắc Diện Đế Tinh',
    gradientClass: 'bg-gradient-to-br from-[#0b152c] via-[#132245] to-[#080d1a]',
    accentHex: '#22d3ee',
  },
  {
    id: 'gold-palace',
    label: 'Hoàng Kim Đế Cung',
    gradientClass: 'bg-gradient-to-br from-[#291e08] via-[#4a320b] to-[#120e07]',
    accentHex: '#f59e0b',
  },
  {
    id: 'cyan-orbital',
    label: 'Quỹ Đạo Quang Não',
    gradientClass: 'bg-gradient-to-br from-[#062433] via-[#0c3c52] to-[#071221]',
    accentHex: '#38bdf8',
  },
  {
    id: 'crimson-front',
    label: 'Huyết Chiến Tiền Tuyến',
    gradientClass: 'bg-gradient-to-br from-[#2c0913] via-[#4c1022] to-[#12070c]',
    accentHex: '#fb7185',
  },
  {
    id: 'nebula-violet',
    label: 'Tinh Vân Tử Đằng',
    gradientClass: 'bg-gradient-to-br from-[#1d0e36] via-[#34185c] to-[#0b0818]',
    accentHex: '#c084fc',
  },
  {
    id: 'undercity-slate',
    label: 'Tầng Dưới K-47',
    gradientClass: 'bg-gradient-to-br from-[#121926] via-[#1f2937] to-[#090d14]',
    accentHex: '#94a3b8',
  },
];

export const STARNET_ACCENT_SWATCHES = [
  { id: 'cyan', label: 'Quang Não', hex: '#22d3ee' },
  { id: 'amber', label: 'Hoàng Gia', hex: '#f59e0b' },
  { id: 'rose', label: 'Nhiệt Huyết', hex: '#fb7185' },
  { id: 'purple', label: 'Enigma', hex: '#c084fc' },
  { id: 'emerald', label: 'Sinh Học', hex: '#34d399' },
  { id: 'slate', label: 'Ẩn Danh', hex: '#94a3b8' },
];

export const VERIFICATION_BADGES = [
  'Hoàng Thất Đế Quốc',
  'Đại Gia Tộc',
  'Học viện Prenn',
  'Quân đội Tiền tuyến',
  'Học viện Lierre / Bouclier',
  'Mạng Ngầm K-47',
  'Không xác minh',
];

export const VISIBILITY_META: Record<
  SocialPostVisibility,
  { label: string; shortLabel: string; colorClass: string }
> = {
  public: {
    label: 'Công khai Đế Tinh',
    shortLabel: 'Đế Tinh',
    colorClass: 'text-cyan-300',
  },
  academy: {
    label: 'Nội bộ Học viện',
    shortLabel: 'Học viện',
    colorClass: 'text-amber-300',
  },
  undercity: {
    label: 'Mạng Ngầm K-47',
    shortLabel: 'K-47',
    colorClass: 'text-purple-300',
  },
};

export function slugifyHandle(name: string): string {
  const normalized = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
  return `@${normalized || 'imperial.citizen'}`;
}

export function normalizeHandle(raw: string, fallbackName: string): string {
  const trimmed = raw.trim().replace(/\s+/g, '');
  if (!trimmed) return slugifyHandle(fallbackName);
  return trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
}

export function formatCompactCount(count: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
  if (safe >= 1_000_000) {
    const m = safe / 1_000_000;
    return `${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)}M`;
  }
  if (safe >= 1_000) {
    const k = safe / 1_000;
    return `${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}K`;
  }
  return String(safe);
}

interface StarterSocialPreset {
  handle: string;
  verifiedBadge: string;
  bio: string;
  locationLabel: string;
  websiteOrLink: string;
  coverThemeId: string;
  accentColor: string;
  followersCount: number;
  followingCount: number;
  posts: SocialPost[];
}

const CANON_SOCIAL_PRESETS: Record<string, StarterSocialPreset> = {
  'char-henri': {
    handle: '@henri.de.valois',
    verifiedBadge: 'Hoàng Thất Đế Quốc',
    bio: 'Thái tử Đế Quốc · Hội trưởng Hội Học sinh Học viện Prenn. Trật tự của Đế Tinh bắt đầu từ kỷ luật tuyệt đối.',
    locationLabel: 'Khu Hoàng Gia · Thủ Đô Đế Tinh',
    websiteOrLink: 'starnet.imp/valois-crown',
    coverThemeId: 'gold-palace',
    accentColor: '#f59e0b',
    followersCount: 1842000,
    followingCount: 42,
    posts: [
      {
        id: 'post-henri-1',
        content:
          'Hoàn tất kiểm tra định kỳ đội hình Cơ Giáp năm 3 tại Đấu trường Prenn. Kỷ lục đồng bộ hôm nay tăng 4.2% — Đế Quốc không có chỗ cho sự chểnh mảng trước mùa di cư Trùng tộc.',
        images: [],
        locationTag: 'Đấu trường Cơ giáp Prenn',
        visibility: 'public',
        createdAt: '2 giờ trước',
        likes: 94210,
        reposts: 12450,
        pinned: true,
        comments: [
          {
            id: 'cmt-henri-1',
            authorCharId: 'char-cecile',
            authorName: 'Cécile Poirot',
            authorHandle: '@cecile.poirot',
            content: 'Báo cáo hiệu chuẩn cảm biến đã chuyển về văn phòng Hội Học sinh rồi thưa Điện hạ.',
            createdAt: '1 giờ trước',
          },
        ],
      },
      {
        id: 'post-henri-2',
        content:
          'Lịch duyệt nghi thức Khai Giảng Liên Học Viện đã được chốt. Đại diện Lierre và Bouclier sẽ có mặt tại Quảng trường Trung tâm lúc 08:00 giờ Đế Tinh.',
        images: [],
        locationTag: 'Văn phòng Hội Học sinh',
        visibility: 'academy',
        createdAt: '1 ngày trước',
        likes: 61800,
        reposts: 8320,
        comments: [],
      },
    ],
  },
  'char-elodie': {
    handle: '@elodie.lavigne',
    verifiedBadge: 'Học viện Prenn',
    bio: 'Khoa Cơ Giáp Chiến Đấu · Năm nhất. Tin vào mũi thương, thép lạnh và độ đồng bộ cơ giáp hơn là lời hứa quý tộc.',
    locationLabel: 'Ký túc xá Học viện Prenn',
    websiteOrLink: 'starnet.imp/lavigne-unit',
    coverThemeId: 'cyan-orbital',
    accentColor: '#22d3ee',
    followersCount: 4280,
    followingCount: 118,
    posts: [
      {
        id: 'post-elodie-1',
        content:
          'Ba tiếng liền trong phòng mô phỏng trọng lực 4G. Tay còn hơi run nhưng chuỗi phản công góc mù cuối cùng đã cắt xuống dưới 0.38 giây.',
        images: [],
        locationTag: 'Phòng Tập Mô Phỏng · Prenn',
        visibility: 'academy',
        createdAt: '3 giờ trước',
        likes: 642,
        reposts: 41,
        pinned: true,
        comments: [
          {
            id: 'cmt-elodie-1',
            authorCharId: 'char-theo',
            authorName: 'Théo Garnier',
            authorHandle: '@theo.garnier',
            content: 'Nhớ kiểm tra lại trục khớp vai trái trước bài sát hạch ngày mai đấy.',
            createdAt: '2 giờ trước',
          },
        ],
      },
    ],
  },
  'char-theo': {
    handle: '@theo.garnier',
    verifiedBadge: 'Đại Gia Tộc',
    bio: 'Kỹ thuật & Tinh Thần Lực · Gia tộc Garnier. Sửa cơ giáp bằng dữ liệu thực tế, không bằng cảm tính.',
    locationLabel: 'Xưởng Cơ Giáp & Phòng Thí Nghiệm',
    websiteOrLink: 'starnet.imp/garnier-labs',
    coverThemeId: 'imperial-obsidian',
    accentColor: '#38bdf8',
    followersCount: 28900,
    followingCount: 84,
    posts: [
      {
        id: 'post-theo-1',
        content:
          'Vừa cân chỉnh xong bộ khuếch đại Quang Não thế hệ mới cho lõi kết nối hạng A. Giảm nhiễu sóng tinh thần tới 17% khi hoạt động trong vùng áp suất cao.',
        images: [],
        locationTag: 'Tháp Quang Não Trung Tâm',
        visibility: 'public',
        createdAt: '5 giờ trước',
        likes: 3410,
        reposts: 520,
        pinned: true,
        comments: [],
      },
    ],
  },
  'char-cecile': {
    handle: '@cecile.poirot',
    verifiedBadge: 'Học viện Lierre / Bouclier',
    bio: 'Phân tích Chiến lược & Tình báo Tinh Cầu. Mọi nước cờ đều để lại dấu vết trên Tinh Võng.',
    locationLabel: 'Học viện Lierre · Khu Nghiên Cứu',
    websiteOrLink: 'starnet.imp/poirot-index',
    coverThemeId: 'nebula-violet',
    accentColor: '#c084fc',
    followersCount: 64200,
    followingCount: 63,
    posts: [
      {
        id: 'post-cecile-1',
        content:
          'Đọc xong báo cáo biến động thị trường thuốc ức chế quý III. Giá nguyên liệu tinh chế tăng bất thường ở ba khu đô thị tầng trên — trùng hợp đáng chú ý.',
        images: [],
        locationTag: 'Trung tâm Tài chính Đế Đô',
        visibility: 'public',
        createdAt: '4 giờ trước',
        likes: 5890,
        reposts: 1120,
        pinned: true,
        comments: [],
      },
    ],
  },
  'char-xavier': {
    handle: '@xavier.thibaut',
    verifiedBadge: 'Quân đội Tiền tuyến',
    bio: 'Trực chiến Tiền tuyến & Tuần tra Ngoại vi. Ít nói. Còn sống là còn nhiệm vụ.',
    locationLabel: 'Pháo đài Phòng thủ Ngoại vi',
    websiteOrLink: 'mil.starnet.imp/vanguard-7',
    coverThemeId: 'crimson-front',
    accentColor: '#fb7185',
    followersCount: 152400,
    followingCount: 19,
    posts: [
      {
        id: 'post-xavier-1',
        content:
          'Ca trực đêm tại vành đai vành ngoài yên ắng bất thường. Cảm biến sinh học không báo lỗi, nhưng trực giác chiến trường thì chưa bao giờ nói dối.',
        images: [],
        locationTag: 'Vành đai Tiền tuyến Đế Tinh',
        visibility: 'public',
        createdAt: '7 giờ trước',
        likes: 18400,
        reposts: 2100,
        pinned: true,
        comments: [],
      },
    ],
  },
  'char-freya': {
    handle: '@freya.lemaitre',
    verifiedBadge: 'Học viện Prenn',
    bio: 'Y khoa Sinh học & Hương liệu Học viện. Ghi chép mẫu pheromone ổn định và trà thảo mộc sau ca trực.',
    locationLabel: 'Khu Y Tế & Vườn Treo Thiên Hà',
    websiteOrLink: 'starnet.imp/lemaitre-bio',
    coverThemeId: 'cyan-orbital',
    accentColor: '#34d399',
    followersCount: 19400,
    followingCount: 205,
    posts: [
      {
        id: 'post-freya-1',
        content:
          'Mùa giao chuyển khí áp làm nhiều học viên chưa phân hóa dễ nhức đầu và rối loạn giấc ngủ. Nhớ kiểm tra định lượng vòng cổ ổn định mỗi tối nhé.',
        images: [],
        locationTag: 'Vườn Treo Thiên Hà',
        visibility: 'public',
        createdAt: '6 giờ trước',
        likes: 2740,
        reposts: 680,
        pinned: true,
        comments: [],
      },
    ],
  },
  'char-dimitri': {
    handle: '@k47.dimitri',
    verifiedBadge: 'Mạng Ngầm K-47',
    bio: 'Chợ đen linh kiện, thông tin không giấy phép và đường dây tầng dưới. Trả bằng điểm tín dụng sạch hoặc đừng nhắn.',
    locationLabel: 'Khu Tầng Dưới K-47',
    websiteOrLink: 'onion.k47/vieux-relay',
    coverThemeId: 'undercity-slate',
    accentColor: '#94a3b8',
    followersCount: 8650,
    followingCount: 12,
    posts: [
      {
        id: 'post-dimitri-1',
        content:
          'Lô tụ điện cơ giáp tháo máy vừa về kho đêm nay. Ai cần nâng tải không qua đăng kiểm Quang Não thì ghé cửa hông trước khi đổi ca tuần tra.',
        images: [],
        locationTag: 'Chợ Đen Tầng Dưới K-47',
        visibility: 'undercity',
        createdAt: '35 phút trước',
        likes: 418,
        reposts: 93,
        pinned: true,
        comments: [],
      },
    ],
  },
};

export function getCoverThemeById(themeId: string): StarNetCoverTheme {
  return (
    STARNET_COVER_THEMES.find((t) => t.id === themeId) || STARNET_COVER_THEMES[0]
  );
}

export function buildDefaultSocialProfile(
  char: Character,
  faction?: Faction,
  location?: MapLocation
): CharacterSocialProfile {
  const preset = CANON_SOCIAL_PRESETS[char.id];
  if (preset) {
    return {
      handle: preset.handle,
      displayName: char.name,
      verifiedBadge: preset.verifiedBadge,
      bio: preset.bio,
      locationLabel: location?.name || preset.locationLabel,
      websiteOrLink: preset.websiteOrLink,
      coverImage: '',
      coverThemeId: preset.coverThemeId,
      accentColor: preset.accentColor,
      followersCount: preset.followersCount,
      followingCount: preset.followingCount,
      posts: preset.posts.map((p) => ({
        ...p,
        images: [...p.images],
        comments: p.comments.map((c) => ({ ...c })),
      })),
    };
  }

  const publicCaste = getVisibleCaste(char, false);
  const badge =
    faction?.name.includes('Hoàng')
      ? 'Hoàng Thất Đế Quốc'
      : faction?.name.includes('Prenn')
        ? 'Học viện Prenn'
        : faction?.name.includes('Quân')
          ? 'Quân đội Tiền tuyến'
          : faction?.name.includes('Tầng Dưới') || faction?.name.includes('K-47')
            ? 'Mạng Ngầm K-47'
            : 'Không xác minh';

  const defaultBio = [
    char.rank || char.dept || faction?.name,
    publicCaste ? `Phân hóa: ${publicCaste}` : '',
    char.archetype ? char.archetype : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return {
    handle: slugifyHandle(char.name),
    displayName: char.name,
    verifiedBadge: badge,
    bio: defaultBio || 'Công dân Đế Tinh · Kết nối qua Mạng Quang Não.',
    locationLabel: location?.name || 'Thủ Đô Đế Tinh',
    websiteOrLink: `starnet.imp/${slugifyHandle(char.name).slice(1)}`,
    coverImage: '',
    coverThemeId:
      badge === 'Hoàng Thất Đế Quốc'
        ? 'gold-palace'
        : badge === 'Quân đội Tiền tuyến'
          ? 'crimson-front'
          : badge === 'Mạng Ngầm K-47'
            ? 'undercity-slate'
            : 'imperial-obsidian',
    accentColor: faction?.color || '#22d3ee',
    followersCount: 320,
    followingCount: 48,
    posts: [
      {
        id: `post-init-${char.id}`,
        content: `Đã đồng bộ tài khoản Tinh Võng cá nhân tại ${location?.name || 'Thủ Đô Đế Tinh'}.${char.mechaName ? ` Trạng thái cơ giáp ${char.mechaName}: sẵn sàng.` : ''}`,
        images: [],
        locationTag: location?.name || 'Thủ Đô Đế Tinh',
        visibility: 'public',
        createdAt: 'Vừa đồng bộ',
        likes: 14,
        reposts: 1,
        pinned: false,
        comments: [],
      },
    ],
  };
}

export function getResolvedSocialProfile(
  char: Character,
  faction?: Faction,
  location?: MapLocation
): CharacterSocialProfile {
  if (char.socialProfile) {
    return sanitizeSocialProfile(char.socialProfile, char, faction, location);
  }
  return buildDefaultSocialProfile(char, faction, location);
}

export function sanitizeGalleryImages(raw: unknown): CharacterGalleryImage[] {
  if (!Array.isArray(raw)) return [];
  const result: CharacterGalleryImage[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<CharacterGalleryImage>;
    const url = typeof rec.url === 'string' ? rec.url.trim() : '';
    if (!url) continue;
    result.push({
      id:
        typeof rec.id === 'string' && rec.id.trim()
          ? rec.id.trim()
          : `gal-${Date.now()}-${i}`,
      url,
      caption: typeof rec.caption === 'string' ? rec.caption.trim() : '',
      tag: typeof rec.tag === 'string' && rec.tag.trim() ? rec.tag.trim() : undefined,
      addedAt: typeof rec.addedAt === 'number' && Number.isFinite(rec.addedAt) ? rec.addedAt : Date.now(),
    });
  }
  return result;
}

export function sanitizeSocialProfile(
  raw: unknown,
  char: Character,
  faction?: Faction,
  location?: MapLocation
): CharacterSocialProfile {
  const fallback = buildDefaultSocialProfile(char, faction, location);
  if (!raw || typeof raw !== 'object') return fallback;
  const rec = raw as Partial<CharacterSocialProfile>;
  const rawPosts = Array.isArray(rec.posts) ? (rec.posts as unknown[]) : null;
  const posts: SocialPost[] = rawPosts
    ? rawPosts
        .filter((p): p is Partial<SocialPost> => Boolean(p && typeof p === 'object'))
        .map((p, idx) => {
          const vis: SocialPostVisibility =
            p.visibility === 'academy' || p.visibility === 'undercity'
              ? p.visibility
              : 'public';
          const rawComments = Array.isArray(p.comments) ? (p.comments as unknown[]) : [];
          const comments: SocialPostComment[] = rawComments
            .filter(
              (c): c is Partial<SocialPostComment> =>
                Boolean(
                  c &&
                    typeof c === 'object' &&
                    typeof (c as Partial<SocialPostComment>).content === 'string'
                )
            )
                .map((c, cIdx) => ({
                  id:
                    typeof c.id === 'string' && c.id.trim()
                      ? c.id.trim()
                      : `cmt-${idx}-${cIdx}`,
                  authorCharId: typeof c.authorCharId === 'string' ? c.authorCharId : undefined,
                  authorName:
                    typeof c.authorName === 'string' && c.authorName.trim()
                      ? c.authorName.trim()
                      : 'Cư dân Tinh Võng',
                  authorHandle:
                    typeof c.authorHandle === 'string' && c.authorHandle.trim()
                      ? c.authorHandle.trim()
                      : '@starnet.user',
                  content: (c.content || '').trim(),
                  createdAt: typeof c.createdAt === 'string' ? c.createdAt : 'Vừa xong',
                }))
                .filter((c) => c.content.length > 0);

          return {
            id: typeof p.id === 'string' && p.id.trim() ? p.id.trim() : `post-${idx}`,
            content: typeof p.content === 'string' ? p.content : '',
            images: Array.isArray(p.images)
              ? p.images.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
              : [],
            locationTag:
              typeof p.locationTag === 'string' && p.locationTag.trim()
                ? p.locationTag.trim()
                : undefined,
            visibility: vis,
            createdAt: typeof p.createdAt === 'string' && p.createdAt.trim() ? p.createdAt : 'Vừa xong',
            likes: typeof p.likes === 'number' && Number.isFinite(p.likes) ? Math.max(0, Math.floor(p.likes)) : 0,
            liked: Boolean(p.liked),
            reposts:
              typeof p.reposts === 'number' && Number.isFinite(p.reposts)
                ? Math.max(0, Math.floor(p.reposts))
                : 0,
            pinned: Boolean(p.pinned),
            comments,
          };
        })
        .filter((p) => p.content.trim().length > 0 || p.images.length > 0)
    : fallback.posts;

  return {
    handle:
      typeof rec.handle === 'string' && rec.handle.trim()
        ? normalizeHandle(rec.handle, char.name)
        : fallback.handle,
    displayName:
      typeof rec.displayName === 'string' && rec.displayName.trim()
        ? rec.displayName.trim()
        : fallback.displayName,
    verifiedBadge:
      typeof rec.verifiedBadge === 'string' ? rec.verifiedBadge : fallback.verifiedBadge,
    bio: typeof rec.bio === 'string' ? rec.bio : fallback.bio,
    locationLabel:
      typeof rec.locationLabel === 'string' ? rec.locationLabel : fallback.locationLabel,
    websiteOrLink:
      typeof rec.websiteOrLink === 'string' ? rec.websiteOrLink : fallback.websiteOrLink,
    coverImage: typeof rec.coverImage === 'string' ? rec.coverImage.trim() : '',
    coverThemeId:
      typeof rec.coverThemeId === 'string' &&
      STARNET_COVER_THEMES.some((t) => t.id === rec.coverThemeId)
        ? rec.coverThemeId
        : fallback.coverThemeId,
    accentColor:
      typeof rec.accentColor === 'string' && rec.accentColor.trim()
        ? rec.accentColor.trim()
        : fallback.accentColor,
    followersCount:
      typeof rec.followersCount === 'number' && Number.isFinite(rec.followersCount)
        ? Math.max(0, Math.floor(rec.followersCount))
        : fallback.followersCount,
    followingCount:
      typeof rec.followingCount === 'number' && Number.isFinite(rec.followingCount)
        ? Math.max(0, Math.floor(rec.followingCount))
        : fallback.followingCount,
    posts,
  };
}

export function addGalleryImages(
  existing: CharacterGalleryImage[] | undefined,
  items: { url: string; caption?: string; tag?: string }[]
): CharacterGalleryImage[] {
  const base = existing ? [...existing] : [];
  const now = Date.now();
  const additions: CharacterGalleryImage[] = [];
  items.forEach((item, idx) => {
    const cleanUrl = item.url.trim();
    if (!cleanUrl) return;
    additions.push({
      id: `gal-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      url: cleanUrl,
      caption: (item.caption || '').trim(),
      tag: item.tag?.trim() || undefined,
      addedAt: now + idx,
    });
  });
  return [...additions, ...base];
}

export function removeGalleryImage(
  existing: CharacterGalleryImage[] | undefined,
  imageId: string
): CharacterGalleryImage[] {
  return (existing || []).filter((img) => img.id !== imageId);
}

export function updateGalleryImageCaption(
  existing: CharacterGalleryImage[] | undefined,
  imageId: string,
  caption: string
): CharacterGalleryImage[] {
  return (existing || []).map((img) =>
    img.id === imageId ? { ...img, caption: caption.trim() } : img
  );
}

export function createSocialPost(
  profile: CharacterSocialProfile,
  draft: {
    content: string;
    images: string[];
    locationTag?: string;
    visibility: SocialPostVisibility;
    createdAt?: string;
  }
): CharacterSocialProfile {
  const cleanContent = draft.content.trim();
  const cleanImages = draft.images.map((u) => u.trim()).filter(Boolean);
  if (!cleanContent && cleanImages.length === 0) return profile;

  const newPost: SocialPost = {
    id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    content: cleanContent,
    images: cleanImages,
    locationTag: draft.locationTag?.trim() || undefined,
    visibility: draft.visibility,
    createdAt: draft.createdAt || 'Vừa xong',
    likes: 1,
    liked: true,
    reposts: 0,
    pinned: false,
    comments: [],
  };

  return {
    ...profile,
    posts: [newPost, ...profile.posts],
  };
}

export function togglePostLike(
  profile: CharacterSocialProfile,
  postId: string
): CharacterSocialProfile {
  return {
    ...profile,
    posts: profile.posts.map((post) => {
      if (post.id !== postId) return post;
      const nextLiked = !post.liked;
      return {
        ...post,
        liked: nextLiked,
        likes: Math.max(0, post.likes + (nextLiked ? 1 : -1)),
      };
    }),
  };
}

export function incrementPostRepost(
  profile: CharacterSocialProfile,
  postId: string
): CharacterSocialProfile {
  return {
    ...profile,
    posts: profile.posts.map((post) =>
      post.id === postId ? { ...post, reposts: post.reposts + 1 } : post
    ),
  };
}

export function togglePostPin(
  profile: CharacterSocialProfile,
  postId: string
): CharacterSocialProfile {
  const target = profile.posts.find((p) => p.id === postId);
  if (!target) return profile;
  const nextPinned = !target.pinned;
  return {
    ...profile,
    posts: profile.posts.map((post) => ({
      ...post,
      pinned: post.id === postId ? nextPinned : nextPinned ? false : post.pinned,
    })),
  };
}

export function deleteSocialPost(
  profile: CharacterSocialProfile,
  postId: string
): CharacterSocialProfile {
  return {
    ...profile,
    posts: profile.posts.filter((p) => p.id !== postId),
  };
}

export function addPostComment(
  profile: CharacterSocialProfile,
  postId: string,
  comment: {
    authorCharId?: string;
    authorName: string;
    authorHandle: string;
    content: string;
  }
): CharacterSocialProfile {
  const cleanContent = comment.content.trim();
  if (!cleanContent) return profile;

  const nextComment: SocialPostComment = {
    id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    authorCharId: comment.authorCharId,
    authorName: comment.authorName.trim() || 'Cư dân Tinh Võng',
    authorHandle: normalizeHandle(comment.authorHandle, comment.authorName),
    content: cleanContent,
    createdAt: 'Vừa xong',
  };

  return {
    ...profile,
    posts: profile.posts.map((post) =>
      post.id === postId
        ? { ...post, comments: [...post.comments, nextComment] }
        : post
    ),
  };
}

export function sortPostsPinnedFirst(posts: SocialPost[]): SocialPost[] {
  return [...posts].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
}

export interface UnifiedMediaItem {
  id: string;
  url: string;
  caption: string;
  source: 'gallery' | 'post';
  tag?: string;
}

export function collectCharacterMedia(
  char: Character,
  profile: CharacterSocialProfile
): UnifiedMediaItem[] {
  const items: UnifiedMediaItem[] = [];
  const seenUrls = new Set<string>();

  for (const post of sortPostsPinnedFirst(profile.posts)) {
    post.images.forEach((url, idx) => {
      if (!url || seenUrls.has(url)) return;
      seenUrls.add(url);
      items.push({
        id: `${post.id}-img-${idx}`,
        url,
        caption: post.content || post.locationTag || 'Ảnh bài đăng Tinh Võng',
        source: 'post',
        tag: post.locationTag,
      });
    });
  }

  for (const gal of char.gallery || []) {
    if (!gal.url || seenUrls.has(gal.url)) continue;
    seenUrls.add(gal.url);
    items.push({
      id: gal.id,
      url: gal.url,
      caption: gal.caption || 'Ảnh hồ sơ nhân vật',
      source: 'gallery',
      tag: gal.tag,
    });
  }

  return items;
}
