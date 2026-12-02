import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BadgeCheck,
  Camera,
  Check,
  FileText,
  Globe,
  Heart,
  ImagePlus,
  Link2,
  MapPin,
  MessageCircle,
  Pin,
  Repeat2,
  Send,
  SlidersHorizontal,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type {
  Character,
  CharacterSocialProfile,
  Faction,
  MapLocation,
  SocialPostVisibility,
} from '../types/world';
import {
  compressImageFile,
  getCasteTextClass,
  getFactionById,
  getLocById,
  getVisibleCaste,
  getVisibleScent,
} from '../utils/worldLogic';
import {
  STARNET_ACCENT_SWATCHES,
  STARNET_COVER_THEMES,
  VERIFICATION_BADGES,
  VISIBILITY_META,
  addGalleryImages,
  addPostComment,
  collectCharacterMedia,
  createSocialPost,
  deleteSocialPost,
  formatCompactCount,
  getCoverThemeById,
  getResolvedSocialProfile,
  incrementPostRepost,
  normalizeHandle,
  sortPostsPinnedFirst,
  togglePostLike,
  togglePostPin,
} from '../utils/socialLogic';
import { AvatarBadge } from './AvatarBadge';
import { ImageLightbox, type LightboxImageItem } from './ImageLightbox';

interface StarNetViewProps {
  characters: Character[];
  factions: Faction[];
  locations: MapLocation[];
  gmMode: boolean;
  initialCharId: string | null;
  onUpdateCharacter: (updated: Character) => void;
  onOpenDossier: (charId: string) => void;
  onToast: (msg: string) => void;
}

type ProfileTab = 'posts' | 'media' | 'about';

export const StarNetView: React.FC<StarNetViewProps> = ({
  characters,
  factions,
  locations,
  gmMode,
  initialCharId,
  onUpdateCharacter,
  onOpenDossier,
  onToast,
}) => {
  const [selectedCharId, setSelectedCharId] = useState<string>(
    () => initialCharId || characters[0]?.id || ''
  );
  const [activeTab, setActiveTab] = useState<ProfileTab>('posts');
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [accountSearch, setAccountSearch] = useState('');

  // Composer state
  const postFileInputRef = useRef<HTMLInputElement | null>(null);
  const coverFileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaQuickUploadRef = useRef<HTMLInputElement | null>(null);
  const [postContent, setPostContent] = useState('');
  const [postImages, setPostImages] = useState<string[]>([]);
  const [postUrlDraft, setPostUrlDraft] = useState('');
  const [showPostUrlInput, setShowPostUrlInput] = useState(false);
  const [postLocation, setPostLocation] = useState('');
  const [postVisibility, setPostVisibility] = useState<SocialPostVisibility>('public');
  const [isCompressing, setIsCompressing] = useState(false);

  // Per-post interactive states
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [commentAuthorId, setCommentAuthorId] = useState<string>('custom');
  const [commentCustomName, setCommentCustomName] = useState('Cư dân Đế Tinh');
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<string | null>(null);

  // Lightbox state
  const [lightboxItems, setLightboxItems] = useState<LightboxImageItem[]>([]);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  // Sync external target character jump
  useEffect(() => {
    if (initialCharId && characters.some((c) => c.id === initialCharId)) {
      setSelectedCharId(initialCharId);
      setActiveTab('posts');
      setCustomizerOpen(false);
    }
  }, [initialCharId, characters]);

  // Fallback if selected character was deleted
  useEffect(() => {
    if (characters.length === 0) return;
    if (!characters.some((c) => c.id === selectedCharId)) {
      setSelectedCharId(characters[0].id);
    }
  }, [characters, selectedCharId]);

  const activeChar = useMemo(
    () => characters.find((c) => c.id === selectedCharId) || characters[0] || null,
    [characters, selectedCharId]
  );

  const activeFaction = useMemo(
    () => (activeChar ? getFactionById(factions, activeChar.factionId) : undefined),
    [activeChar, factions]
  );

  const activeLocation = useMemo(
    () => (activeChar ? getLocById(locations, activeChar.locationId) || undefined : undefined),
    [activeChar, locations]
  );

  const profile = useMemo<CharacterSocialProfile | null>(() => {
    if (!activeChar) return null;
    return getResolvedSocialProfile(activeChar, activeFaction, activeLocation);
  }, [activeChar, activeFaction, activeLocation]);

  // Customizer local draft synced when opening or switching character
  const [customDraft, setCustomDraft] = useState<CharacterSocialProfile | null>(null);
  useEffect(() => {
    if (profile) {
      setCustomDraft(profile);
    }
  }, [activeChar?.id, customizerOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reset composer location tag when switching character
  useEffect(() => {
    setPostLocation(activeLocation?.name || '');
    setPostContent('');
    setPostImages([]);
    setPostUrlDraft('');
    setShowPostUrlInput(false);
    setOpenCommentsPostId(null);
    setConfirmDeletePostId(null);
    const other = characters.find((c) => c.id !== activeChar?.id);
    setCommentAuthorId(other ? other.id : 'custom');
  }, [activeChar?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const filteredAccounts = useMemo(() => {
    const q = accountSearch.trim().toLowerCase();
    return characters.filter((c) => {
      if (!q) return true;
      const fac = getFactionById(factions, c.factionId);
      const loc = getLocById(locations, c.locationId) || undefined;
      const prof = getResolvedSocialProfile(c, fac, loc);
      return `${c.name} ${prof.displayName} ${prof.handle} ${fac.name}`
        .toLowerCase()
        .includes(q);
    });
  }, [characters, factions, locations, accountSearch]);

  // Cross-character highlights for the right rail
  const imperialHighlights = useMemo(() => {
    const feed: {
      char: Character;
      profile: CharacterSocialProfile;
      postId: string;
      content: string;
      createdAt: string;
      likes: number;
      imageCount: number;
    }[] = [];

    for (const c of characters) {
      const fac = getFactionById(factions, c.factionId);
      const loc = getLocById(locations, c.locationId) || undefined;
      const p = getResolvedSocialProfile(c, fac, loc);
      const latest = sortPostsPinnedFirst(p.posts)[0];
      if (!latest) continue;
      if (latest.visibility === 'undercity' && !gmMode && c.id !== activeChar?.id) continue;
      feed.push({
        char: c,
        profile: p,
        postId: latest.id,
        content: latest.content,
        createdAt: latest.createdAt,
        likes: latest.likes,
        imageCount: latest.images.length,
      });
    }
    return feed.slice(0, 6);
  }, [characters, factions, locations, gmMode, activeChar?.id]);

  if (!activeChar || !profile) {
    return (
      <main className="flex-1 flex items-center justify-center bg-[#060912] p-6 text-slate-400 text-sm">
        Chưa có nhân vật nào trong Đế Tinh để hiển thị trang Tinh Võng.
      </main>
    );
  }

  const commitProfile = (nextProfile: CharacterSocialProfile) => {
    onUpdateCharacter({
      ...activeChar,
      socialProfile: nextProfile,
    });
  };

  const handleUploadPostFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setIsCompressing(true);
    try {
      const compressedList: string[] = [];
      for (const file of files.slice(0, 8)) {
        const dataUrl = await compressImageFile(file, 960, 0.78);
        compressedList.push(dataUrl);
      }
      setPostImages((prev) => [...prev, ...compressedList].slice(0, 9));
    } catch {
      onToast('Không thể đọc hoặc nén một số tệp hình ảnh.');
    } finally {
      setIsCompressing(false);
      if (postFileInputRef.current) postFileInputRef.current.value = '';
    }
  };

  const handleAddPostImageUrl = () => {
    const clean = postUrlDraft.trim();
    if (!clean) return;
    setPostImages((prev) => [...prev, clean].slice(0, 9));
    setPostUrlDraft('');
    setShowPostUrlInput(false);
  };

  const handlePublishPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!postContent.trim() && postImages.length === 0) return;
    const next = createSocialPost(profile, {
      content: postContent,
      images: postImages,
      locationTag: postLocation,
      visibility: postVisibility,
      createdAt: 'Vừa xong',
    });
    commitProfile(next);
    setPostContent('');
    setPostImages([]);
    setPostUrlDraft('');
    setShowPostUrlInput(false);
    setActiveTab('posts');
    onToast(`Đã đăng bài lên Tinh Võng của ${profile.displayName}.`);
  };

  const handleUploadCoverFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressing(true);
    try {
      const dataUrl = await compressImageFile(file, 1280, 0.8);
      if (customizerOpen && customDraft) {
        setCustomDraft({ ...customDraft, coverImage: dataUrl });
      }
      commitProfile({ ...profile, coverImage: dataUrl });
      onToast('Đã cập nhật ảnh bìa Tinh Võng.');
    } catch {
      onToast('Không thể xử lý ảnh bìa đã chọn.');
    } finally {
      setIsCompressing(false);
      if (coverFileInputRef.current) coverFileInputRef.current.value = '';
    }
  };

  const handleSaveCustomProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customDraft) return;
    const updated: CharacterSocialProfile = {
      ...profile,
      displayName: customDraft.displayName.trim() || activeChar.name,
      handle: normalizeHandle(customDraft.handle, activeChar.name),
      verifiedBadge: customDraft.verifiedBadge,
      bio: customDraft.bio.trim(),
      locationLabel: customDraft.locationLabel.trim(),
      websiteOrLink: customDraft.websiteOrLink.trim(),
      coverImage: customDraft.coverImage.trim(),
      coverThemeId: customDraft.coverThemeId,
      accentColor: customDraft.accentColor,
      followersCount: Math.max(0, Math.floor(Number(customDraft.followersCount) || 0)),
      followingCount: Math.max(0, Math.floor(Number(customDraft.followingCount) || 0)),
    };
    commitProfile(updated);
    setCustomizerOpen(false);
    onToast(`Đã lưu tùy chỉnh trang Tinh Võng của ${updated.displayName}.`);
  };

  const handleQuickAddMediaToGallery = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setIsCompressing(true);
    try {
      const items: { url: string; caption: string; tag: string }[] = [];
      for (const file of files.slice(0, 8)) {
        const dataUrl = await compressImageFile(file, 960, 0.78);
        items.push({
          url: dataUrl,
          caption: file.name.replace(/\.[^.]+$/, ''),
          tag: 'Tinh Võng',
        });
      }
      onUpdateCharacter({
        ...activeChar,
        gallery: addGalleryImages(activeChar.gallery, items),
      });
      onToast(`Đã tải lên ${items.length} ảnh vào thư viện của ${activeChar.name}.`);
    } catch {
      onToast('Không thể nén ảnh tải lên.');
    } finally {
      setIsCompressing(false);
      if (mediaQuickUploadRef.current) mediaQuickUploadRef.current.value = '';
    }
  };

  const handleSubmitComment = (postId: string) => {
    const clean = commentText.trim();
    if (!clean) return;
    let authorCharId: string | undefined;
    let authorName = commentCustomName.trim() || 'Cư dân Đế Tinh';
    let authorHandle = '@imperial.netizen';

    if (commentAuthorId !== 'custom') {
      const speaker = characters.find((c) => c.id === commentAuthorId);
      if (speaker) {
        const spFac = getFactionById(factions, speaker.factionId);
        const spLoc = getLocById(locations, speaker.locationId) || undefined;
        const spProf = getResolvedSocialProfile(speaker, spFac, spLoc);
        authorCharId = speaker.id;
        authorName = spProf.displayName;
        authorHandle = spProf.handle;
      }
    }

    const next = addPostComment(profile, postId, {
      authorCharId,
      authorName,
      authorHandle,
      content: clean,
    });
    commitProfile(next);
    setCommentText('');
  };

  const openLightboxWithImages = (items: LightboxImageItem[], idx: number) => {
    setLightboxItems(items);
    setLightboxIdx(idx);
  };

  const coverTheme = getCoverThemeById(profile.coverThemeId);
  const sortedPosts = sortPostsPinnedFirst(profile.posts);
  const unifiedMedia = collectCharacterMedia(activeChar, profile);
  const visCaste = getVisibleCaste(activeChar, gmMode);
  const visScent = getVisibleScent(activeChar, gmMode);
  const visibleRels = (activeChar.relationships || []).filter(
    (r) => gmMode || !r.type.includes('Bí mật')
  );

  const inputCls =
    'w-full bg-[#070b16] border border-slate-700/80 rounded-md px-2.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400';

  return (
    <main className="flex-1 min-h-0 overflow-hidden bg-[#060912] flex flex-col lg:flex-row">
      {/* Mobile Account Strip */}
      <div className="lg:hidden shrink-0 border-b border-slate-800 bg-[#090f1e] px-3 py-2.5 flex items-center gap-2 overflow-x-auto">
        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider shrink-0">
          Tài khoản:
        </span>
        {characters.map((c) => {
          const isSelected = c.id === activeChar.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCharId(c.id)}
              className={`px-2.5 py-1 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isSelected
                  ? 'border-cyan-400/70 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-[#0b1224] text-slate-300 hover:border-slate-600'
              }`}
            >
              <AvatarBadge character={c} gmMode={gmMode} size="xs" />
              <span>{c.name}</span>
            </button>
          );
        })}
      </div>

      {/* Desktop Left Sidebar: Character StarNet Directory */}
      <aside className="hidden lg:flex w-72 shrink-0 border-r border-slate-800 bg-[#080e1c] flex-col min-h-0">
        <div className="p-4 border-b border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              <span>Danh bạ Tinh Võng</span>
            </h2>
            <span className="text-[11px] font-mono tabular-nums text-slate-400">
              {characters.length}
            </span>
          </div>
          <input
            type="text"
            value={accountSearch}
            onChange={(e) => setAccountSearch(e.target.value)}
            placeholder="Tìm tên hoặc @handle..."
            aria-label="Tìm tài khoản Tinh Võng"
            className={inputCls}
          />
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
          {filteredAccounts.map((c) => {
            const fac = getFactionById(factions, c.factionId);
            const loc = getLocById(locations, c.locationId) || undefined;
            const p = getResolvedSocialProfile(c, fac, loc);
            const isSelected = c.id === activeChar.id;
            return (
              <button
                key={c.id}
                type="button"
                data-testid={`starnet-account-${c.id}`}
                onClick={() => setSelectedCharId(c.id)}
                className={`w-full text-left p-2.5 rounded-lg border transition-colors flex items-center gap-2.5 cursor-pointer ${
                  isSelected
                    ? 'bg-cyan-500/12 border-cyan-500/60'
                    : 'bg-[#0b1224]/70 border-slate-800/80 hover:border-slate-600'
                }`}
              >
                <AvatarBadge character={c} gmMode={gmMode} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-semibold text-slate-100 truncate">
                      {p.displayName}
                    </span>
                    {p.verifiedBadge !== 'Không xác minh' && (
                      <BadgeCheck
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: p.accentColor }}
                      />
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate font-mono">{p.handle}</div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5 font-mono tabular-nums">
                    {p.posts.length} bài · {formatCompactCount(p.followersCount)} theo dõi
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Center Column: Active Character's StarNet Profile & Feed */}
      <section className="flex-1 min-w-0 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-3 sm:px-5 lg:px-6 py-4 sm:py-6 space-y-5">
          {/* Profile Card */}
          <div className="rounded-xl bg-[#0b1224] border border-slate-800 overflow-hidden shadow-xl">
            {/* Cover Banner */}
            <div className={`relative h-36 sm:h-48 w-full overflow-hidden ${coverTheme.gradientClass}`}>
              {profile.coverImage ? (
                <img
                  src={profile.coverImage}
                  alt={`Ảnh bìa của ${profile.displayName}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className="absolute inset-0 opacity-30"
                  style={{
                    backgroundImage: `radial-gradient(circle at 22% 30%, ${profile.accentColor}66 0%, transparent 55%), radial-gradient(circle at 80% 70%, ${profile.accentColor}40 0%, transparent 50%)`,
                  }}
                />
              )}

              {/* Subtle bottom scrim for legibility */}
              <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0b1224] to-transparent pointer-events-none" />

              {/* Quick Cover Photo Upload Trigger */}
              <input
                ref={coverFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadCoverFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => coverFileInputRef.current?.click()}
                disabled={isCompressing}
                className="absolute top-3 right-3 px-2.5 py-1.5 rounded-md bg-slate-950/75 hover:bg-slate-900 border border-slate-700/80 hover:border-cyan-400 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 backdrop-blur-sm cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-cyan-400" />
                <span>Đổi ảnh bìa</span>
              </button>
            </div>

            {/* Identity & Actions */}
            <div className="px-4 sm:px-6 pb-5">
              <div className="flex flex-wrap items-end justify-between gap-3 -mt-10 sm:-mt-12 relative z-10">
                <div className="p-1 rounded-xl bg-[#0b1224] border border-slate-800 shadow-lg">
                  <AvatarBadge character={activeChar} gmMode={gmMode} size="lg" rounded="lg" />
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="button"
                    data-testid="starnet-customize-btn"
                    onClick={() => setCustomizerOpen((v) => !v)}
                    className={`px-3 py-1.5 rounded-md border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      customizerOpen
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                        : 'bg-[#080d1a] border-slate-700 hover:border-cyan-400 text-slate-100'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>{customizerOpen ? 'Đóng Tùy chỉnh' : 'Tùy chỉnh Trang'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenDossier(activeChar.id)}
                    className="px-3 py-1.5 rounded-md border border-slate-700 bg-[#080d1a] hover:border-slate-500 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Hồ sơ gốc</span>
                  </button>
                </div>
              </div>

              {/* Name, Handle, Verification */}
              <div className="mt-3 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1
                    data-testid="starnet-display-name"
                    className="text-lg sm:text-xl font-bold text-slate-50 tracking-tight"
                  >
                    {profile.displayName}
                  </h1>
                  {profile.verifiedBadge && profile.verifiedBadge !== 'Không xác minh' && (
                    <span
                      className="inline-flex items-center gap-1 text-xs font-medium"
                      style={{ color: profile.accentColor }}
                    >
                      <BadgeCheck className="w-4 h-4 shrink-0" />
                      <span>{profile.verifiedBadge}</span>
                    </span>
                  )}
                </div>

                <div className="text-xs text-slate-400 font-mono flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span data-testid="starnet-handle">{profile.handle}</span>
                  <span aria-hidden="true" className="text-slate-700">·</span>
                  <span className={`font-sans font-medium ${getCasteTextClass(visCaste)}`}>
                    {visCaste}
                  </span>
                  {activeFaction && (
                    <>
                      <span aria-hidden="true" className="text-slate-700">·</span>
                      <span className="font-sans text-slate-300">
                        {activeFaction.icon} {activeFaction.name}
                      </span>
                    </>
                  )}
                </div>

                {profile.bio && (
                  <p
                    data-testid="starnet-bio"
                    className="text-xs sm:text-sm text-slate-200 leading-relaxed pt-1"
                  >
                    {profile.bio}
                  </p>
                )}

                {/* Meta Line: Location, Website */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-slate-400">
                  {profile.locationLabel && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      <span>{profile.locationLabel}</span>
                    </span>
                  )}
                  {profile.websiteOrLink && (
                    <span className="inline-flex items-center gap-1 text-cyan-300/90 font-mono">
                      <Link2 className="w-3.5 h-3.5 text-slate-500" />
                      <span>{profile.websiteOrLink}</span>
                    </span>
                  )}
                </div>

                {/* Metrics Row */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-2 text-xs font-mono tabular-nums">
                  <span>
                    <strong data-testid="starnet-followers" className="text-slate-100">
                      {formatCompactCount(profile.followersCount)}
                    </strong>{' '}
                    <span className="text-slate-400 font-sans">Người theo dõi</span>
                  </span>
                  <span>
                    <strong className="text-slate-100">
                      {formatCompactCount(profile.followingCount)}
                    </strong>{' '}
                    <span className="text-slate-400 font-sans">Đang theo dõi</span>
                  </span>
                  <span>
                    <strong className="text-slate-100">{profile.posts.length}</strong>{' '}
                    <span className="text-slate-400 font-sans">Bài đăng</span>
                  </span>
                  <span>
                    <strong className="text-slate-100">{unifiedMedia.length}</strong>{' '}
                    <span className="text-slate-400 font-sans">Hình ảnh</span>
                  </span>
                </div>
              </div>

              {/* Inline Profile Customizer */}
              {customizerOpen && customDraft && (
                <form
                  onSubmit={handleSaveCustomProfile}
                  data-testid="starnet-customizer-form"
                  className="mt-4 pt-4 border-t border-slate-800 space-y-3.5"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-bold text-cyan-300 uppercase tracking-wider">
                      Tùy chỉnh Trang Cá Nhân Tinh Võng
                    </h2>
                    <button
                      type="button"
                      onClick={() => setCustomizerOpen(false)}
                      className="text-xs text-slate-400 hover:text-white cursor-pointer"
                    >
                      Đóng
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="sn-display-name" className="block text-[11px] text-slate-400 mb-1">
                        Tên hiển thị
                      </label>
                      <input
                        id="sn-display-name"
                        type="text"
                        value={customDraft.displayName}
                        onChange={(e) =>
                          setCustomDraft({ ...customDraft, displayName: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="sn-handle" className="block text-[11px] text-slate-400 mb-1">
                        Định danh @handle
                      </label>
                      <input
                        id="sn-handle"
                        type="text"
                        value={customDraft.handle}
                        onChange={(e) =>
                          setCustomDraft({ ...customDraft, handle: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="sn-verified" className="block text-[11px] text-slate-400 mb-1">
                        Cấp xác minh Quang Não
                      </label>
                      <select
                        id="sn-verified"
                        value={customDraft.verifiedBadge}
                        onChange={(e) =>
                          setCustomDraft({ ...customDraft, verifiedBadge: e.target.value })
                        }
                        className={inputCls}
                      >
                        {VERIFICATION_BADGES.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="sn-location" className="block text-[11px] text-slate-400 mb-1">
                        Khu vực hiển thị
                      </label>
                      <input
                        id="sn-location"
                        type="text"
                        value={customDraft.locationLabel}
                        onChange={(e) =>
                          setCustomDraft({ ...customDraft, locationLabel: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="sn-link" className="block text-[11px] text-slate-400 mb-1">
                        Liên kết Quang Não
                      </label>
                      <input
                        id="sn-link"
                        type="text"
                        value={customDraft.websiteOrLink}
                        onChange={(e) =>
                          setCustomDraft({ ...customDraft, websiteOrLink: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="sn-followers" className="block text-[11px] text-slate-400 mb-1">
                          Người theo dõi
                        </label>
                        <input
                          id="sn-followers"
                          type="number"
                          min={0}
                          value={customDraft.followersCount}
                          onChange={(e) =>
                            setCustomDraft({
                              ...customDraft,
                              followersCount: Number(e.target.value),
                            })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label htmlFor="sn-following" className="block text-[11px] text-slate-400 mb-1">
                          Đang theo dõi
                        </label>
                        <input
                          id="sn-following"
                          type="number"
                          min={0}
                          value={customDraft.followingCount}
                          onChange={(e) =>
                            setCustomDraft({
                              ...customDraft,
                              followingCount: Number(e.target.value),
                            })
                          }
                          className={inputCls}
                        />
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="sn-bio" className="block text-[11px] text-slate-400 mb-1">
                        Tiểu sử / Trạng thái Tinh Võng
                      </label>
                      <textarea
                        id="sn-bio"
                        rows={2}
                        value={customDraft.bio}
                        onChange={(e) => setCustomDraft({ ...customDraft, bio: e.target.value })}
                        className={inputCls}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="sn-cover-url" className="block text-[11px] text-slate-400 mb-1">
                        Ảnh bìa tùy chỉnh (dán URL ảnh hoặc tải ảnh ở góc phải banner)
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="sn-cover-url"
                          type="text"
                          value={
                            customDraft.coverImage.startsWith('data:')
                              ? ''
                              : customDraft.coverImage
                          }
                          onChange={(e) =>
                            setCustomDraft({ ...customDraft, coverImage: e.target.value })
                          }
                          placeholder={
                            customDraft.coverImage.startsWith('data:')
                              ? 'Đang dùng ảnh bìa tải lên từ máy (dán URL mới để thay)'
                              : 'https://...'
                          }
                          className={inputCls}
                        />
                        {customDraft.coverImage && (
                          <button
                            type="button"
                            onClick={() => setCustomDraft({ ...customDraft, coverImage: '' })}
                            className="px-2.5 py-1.5 rounded-md border border-slate-700 hover:border-rose-400 text-xs text-slate-300 hover:text-rose-300 shrink-0 cursor-pointer"
                          >
                            Xóa ảnh bìa
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Cover Themes & Accent Swatches */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <div className="text-[11px] text-slate-400 mb-1.5">
                        Nền Đế Tinh (khi không dùng ảnh bìa)
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {STARNET_COVER_THEMES.map((t) => {
                          const active = customDraft.coverThemeId === t.id;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() =>
                                setCustomDraft({
                                  ...customDraft,
                                  coverThemeId: t.id,
                                  coverImage: '',
                                })
                              }
                              className={`p-1.5 rounded-md border text-[11px] text-left transition-colors cursor-pointer ${
                                active
                                  ? 'border-cyan-400 text-cyan-200 bg-[#080d1a]'
                                  : 'border-slate-800 text-slate-400 hover:border-slate-600'
                              }`}
                            >
                              <div className={`h-4 rounded-sm mb-1 ${t.gradientClass}`} />
                              <div className="truncate">{t.label}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] text-slate-400 mb-1.5">Màu nhấn tài khoản</div>
                      <div className="flex flex-wrap gap-2">
                        {STARNET_ACCENT_SWATCHES.map((sw) => {
                          const active = customDraft.accentColor === sw.hex;
                          return (
                            <button
                              key={sw.id}
                              type="button"
                              onClick={() =>
                                setCustomDraft({ ...customDraft, accentColor: sw.hex })
                              }
                              className={`px-2.5 py-1.5 rounded-md border text-xs inline-flex items-center gap-1.5 cursor-pointer ${
                                active
                                  ? 'border-cyan-400 bg-slate-800/80 text-white'
                                  : 'border-slate-800 bg-[#070b16] text-slate-300 hover:border-slate-600'
                              }`}
                            >
                              <span
                                className="w-3 h-3 rounded-full shrink-0"
                                style={{ backgroundColor: sw.hex }}
                              />
                              <span>{sw.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setCustomizerOpen(false)}
                      className="px-3 py-1.5 rounded-md border border-slate-700 text-xs text-slate-300 hover:text-white cursor-pointer"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      data-testid="starnet-save-custom-btn"
                      className="px-3.5 py-1.5 rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Lưu Trang Cá Nhân</span>
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Segmented Profile Tabs */}
            <div
              role="tablist"
              aria-label="Mục trang cá nhân Tinh Võng"
              className="border-t border-slate-800 bg-[#091022] px-4 sm:px-6 flex items-center gap-5 overflow-x-auto"
            >
              {(
                [
                  { id: 'posts', label: `Bài đăng (${profile.posts.length})` },
                  { id: 'media', label: `Ảnh đã đăng (${unifiedMedia.length})` },
                  { id: 'about', label: 'Hồ sơ & Liên kết' },
                ] as { id: ProfileTab; label: string }[]
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    data-testid={`starnet-tab-${tab.id}`}
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-3 text-xs sm:text-sm font-semibold border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'border-cyan-400 text-cyan-300'
                        : 'border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* TAB 1: POSTS FEED & COMPOSER */}
          {activeTab === 'posts' && (
            <div className="space-y-4">
              {/* Post Composer */}
              <form
                onSubmit={handlePublishPost}
                data-testid="starnet-post-composer"
                className="rounded-xl bg-[#0b1224] border border-slate-800 p-4 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <AvatarBadge character={activeChar} gmMode={gmMode} size="sm" />
                  <div className="flex-1 min-w-0 space-y-2.5">
                    <textarea
                      rows={3}
                      value={postContent}
                      onChange={(e) => setPostContent(e.target.value)}
                      placeholder={`Đăng trạng thái mới lên Tinh Võng với tư cách ${profile.displayName}...`}
                      aria-label="Nội dung bài đăng Tinh Võng"
                      className="w-full bg-[#070b16] border border-slate-800 rounded-lg px-3 py-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 resize-y"
                    />

                    {/* Attached Photos Preview */}
                    {postImages.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {postImages.map((imgUrl, idx) => (
                          <div
                            key={`${idx}-${imgUrl.slice(0, 24)}`}
                            className="relative group aspect-[4/3] rounded-lg overflow-hidden border border-slate-700 bg-[#070b16]"
                          >
                            <img
                              src={imgUrl}
                              alt={`Ảnh đính kèm ${idx + 1}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setPostImages((prev) => prev.filter((_, i) => i !== idx))
                              }
                              aria-label={`Gỡ ảnh đính kèm ${idx + 1}`}
                              className="absolute top-1.5 right-1.5 p-1 rounded-md bg-slate-950/85 border border-slate-700 text-slate-200 hover:text-rose-300 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Optional URL Image Adder */}
                    {showPostUrlInput && (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={postUrlDraft}
                          onChange={(e) => setPostUrlDraft(e.target.value)}
                          placeholder="Dán đường dẫn URL ảnh rồi nhấn Thêm..."
                          aria-label="URL ảnh đính kèm bài đăng"
                          className={inputCls}
                        />
                        <button
                          type="button"
                          onClick={handleAddPostImageUrl}
                          className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-cyan-200 text-xs font-semibold shrink-0 cursor-pointer"
                        >
                          Thêm ảnh
                        </button>
                      </div>
                    )}

                    {/* Composer Toolbar */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
                      <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
                        <input
                          ref={postFileInputRef}
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={handleUploadPostFiles}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => postFileInputRef.current?.click()}
                          disabled={isCompressing}
                          className="px-2.5 py-1.5 rounded-md border border-slate-700/80 bg-[#070b16] hover:border-cyan-400 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <ImagePlus className="w-3.5 h-3.5 text-cyan-400" />
                          <span>{isCompressing ? 'Đang nén...' : 'Tải ảnh'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowPostUrlInput((v) => !v)}
                          className="px-2.5 py-1.5 rounded-md border border-slate-700/80 bg-[#070b16] hover:border-cyan-400 text-slate-300 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                        >
                          <Link2 className="w-3.5 h-3.5 text-cyan-400" />
                          <span>URL ảnh</span>
                        </button>
                        <input
                          type="text"
                          value={postLocation}
                          onChange={(e) => setPostLocation(e.target.value)}
                          placeholder="Địa điểm..."
                          aria-label="Địa điểm check-in"
                          className="bg-[#070b16] border border-slate-800 rounded-md px-2 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 w-28 sm:w-32 focus:outline-none focus:border-cyan-400"
                        />
                        <select
                          value={postVisibility}
                          onChange={(e) =>
                            setPostVisibility(e.target.value as SocialPostVisibility)
                          }
                          aria-label="Phạm vi hiển thị bài đăng"
                          className="bg-[#070b16] border border-slate-800 rounded-md px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
                        >
                          <option value="public">Công khai</option>
                          <option value="academy">Nội bộ Học viện</option>
                          <option value="undercity">Mạng Ngầm K-47</option>
                        </select>
                      </div>

                      <button
                        type="submit"
                        data-testid="starnet-publish-btn"
                        disabled={!postContent.trim() && postImages.length === 0}
                        className="ml-auto px-3.5 py-1.5 rounded-md bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Đăng bài</span>
                      </button>
                    </div>
                  </div>
                </div>
              </form>

              {/* Posts List */}
              {sortedPosts.length === 0 ? (
                <div className="rounded-xl bg-[#0b1224] border border-slate-800 p-8 text-center text-xs text-slate-400">
                  Chưa có bài đăng nào trên Tinh Võng của {profile.displayName}. Hãy viết dòng trạng thái hoặc đăng ảnh đầu tiên ở khung phía trên.
                </div>
              ) : (
                sortedPosts.map((post) => {
                  const visMeta = VISIBILITY_META[post.visibility];
                  const isCommentsOpen = openCommentsPostId === post.id;
                  const postLightboxItems: LightboxImageItem[] = post.images.map((url, idx) => ({
                    id: `${post.id}-${idx}`,
                    url,
                    caption: post.content,
                    tag: post.locationTag || profile.displayName,
                  }));

                  return (
                    <article
                      key={post.id}
                      data-testid={`starnet-post-${post.id}`}
                      className="rounded-xl bg-[#0b1224] border border-slate-800 p-4 sm:p-5 space-y-3"
                    >
                      {post.pinned && (
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                          <Pin className="w-3.5 h-3.5" />
                          <span>Bài đăng đã ghim trên trang cá nhân</span>
                        </div>
                      )}

                      {/* Post Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <AvatarBadge character={activeChar} gmMode={gmMode} size="sm" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <strong className="text-xs sm:text-sm text-slate-100 truncate">
                                {profile.displayName}
                              </strong>
                              {profile.verifiedBadge !== 'Không xác minh' && (
                                <BadgeCheck
                                  className="w-3.5 h-3.5 shrink-0"
                                  style={{ color: profile.accentColor }}
                                />
                              )}
                              <span className="text-xs text-slate-500 font-mono truncate">
                                {profile.handle}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-1.5">
                              <span>{post.createdAt}</span>
                              {post.locationTag && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{post.locationTag}</span>
                                </>
                              )}
                              <span aria-hidden="true">·</span>
                              <span className={visMeta.colorClass}>{visMeta.label}</span>
                            </div>
                          </div>
                        </div>

                        {/* Pin & Delete controls */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => commitProfile(togglePostPin(profile, post.id))}
                            title={post.pinned ? 'Bỏ ghim bài viết' : 'Ghim lên đầu trang'}
                            aria-label={post.pinned ? 'Bỏ ghim bài viết' : 'Ghim bài viết'}
                            className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                              post.pinned
                                ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                                : 'border-transparent text-slate-500 hover:text-slate-200 hover:border-slate-700'
                            }`}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>

                          {confirmDeletePostId === post.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  commitProfile(deleteSocialPost(profile, post.id));
                                  setConfirmDeletePostId(null);
                                  onToast('Đã xóa bài đăng Tinh Võng.');
                                }}
                                className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold cursor-pointer"
                              >
                                Xóa
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeletePostId(null)}
                                className="px-2 py-1 rounded border border-slate-700 text-[11px] text-slate-300 cursor-pointer"
                              >
                                Hủy
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePostId(post.id)}
                              title="Xóa bài đăng"
                              aria-label="Xóa bài đăng"
                              className="p-1.5 rounded-md border border-transparent text-slate-500 hover:text-rose-400 hover:border-slate-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Post Body */}
                      {post.content && (
                        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
                          {post.content}
                        </p>
                      )}

                      {/* Post Multi-Image Grid */}
                      {post.images.length > 0 && (
                        <div
                          className={`grid gap-2 ${
                            post.images.length === 1
                              ? 'grid-cols-1'
                              : post.images.length === 2
                                ? 'grid-cols-2'
                                : 'grid-cols-2 sm:grid-cols-3'
                          }`}
                        >
                          {post.images.map((url, idx) => (
                            <button
                              key={`${post.id}-img-${idx}`}
                              type="button"
                              onClick={() => openLightboxWithImages(postLightboxItems, idx)}
                              className={`relative overflow-hidden rounded-lg border border-slate-800 bg-[#070b16] hover:border-cyan-500/70 transition-colors cursor-pointer ${
                                post.images.length === 1 ? 'max-h-[420px]' : 'aspect-[4/3]'
                              }`}
                            >
                              <img
                                src={url}
                                alt={`Ảnh bài đăng ${idx + 1}`}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Post Interaction Bar */}
                      <div className="pt-2 border-t border-slate-800/80 flex items-center gap-5 text-xs font-mono tabular-nums">
                        <button
                          type="button"
                          aria-label="Thích bài viết"
                          onClick={() => commitProfile(togglePostLike(profile, post.id))}
                          className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                            post.liked
                              ? 'text-rose-400'
                              : 'text-slate-400 hover:text-rose-300'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${post.liked ? 'fill-rose-400' : ''}`} />
                          <span>{formatCompactCount(post.likes)}</span>
                        </button>

                        <button
                          type="button"
                          aria-label="Bình luận bài viết"
                          onClick={() =>
                            setOpenCommentsPostId(isCommentsOpen ? null : post.id)
                          }
                          className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                            isCommentsOpen
                              ? 'text-cyan-300'
                              : 'text-slate-400 hover:text-cyan-300'
                          }`}
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>{post.comments.length}</span>
                        </button>

                        <button
                          type="button"
                          aria-label="Chia sẻ lại bài viết"
                          onClick={() => {
                            commitProfile(incrementPostRepost(profile, post.id));
                            onToast('Đã chia sẻ lại bài đăng trên Tinh Võng.');
                          }}
                          className="inline-flex items-center gap-1.5 text-slate-400 hover:text-emerald-300 transition-colors cursor-pointer"
                        >
                          <Repeat2 className="w-4 h-4" />
                          <span>{formatCompactCount(post.reposts)}</span>
                        </button>
                      </div>

                      {/* Comments Drawer */}
                      {(isCommentsOpen || post.comments.length > 0) && (
                        <div className="pt-2 border-t border-slate-800/60 space-y-2.5">
                          {post.comments.map((cmt) => {
                            const authorChar = cmt.authorCharId
                              ? characters.find((c) => c.id === cmt.authorCharId)
                              : undefined;
                            return (
                              <div
                                key={cmt.id}
                                className="flex items-start gap-2.5 rounded-lg bg-[#080e1f] border border-slate-800/80 px-3 py-2 text-xs"
                              >
                                {authorChar ? (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedCharId(authorChar.id)}
                                    className="shrink-0 cursor-pointer"
                                    title={`Mở trang Tinh Võng của ${authorChar.name}`}
                                  >
                                    <AvatarBadge
                                      character={authorChar}
                                      gmMode={gmMode}
                                      size="xs"
                                    />
                                  </button>
                                ) : (
                                  <div className="w-6 h-6 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                                    {cmt.authorName.slice(0, 1).toUpperCase()}
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-x-1.5">
                                    <strong className="text-slate-100">{cmt.authorName}</strong>
                                    <span className="text-[11px] text-slate-500 font-mono">
                                      {cmt.authorHandle}
                                    </span>
                                    <span className="text-[11px] text-slate-600">
                                      · {cmt.createdAt}
                                    </span>
                                  </div>
                                  <p className="text-slate-300 mt-0.5 leading-relaxed">
                                    {cmt.content}
                                  </p>
                                </div>
                              </div>
                            );
                          })}

                          {isCommentsOpen && (
                            <div className="rounded-lg bg-[#080e1f] border border-slate-800 p-2.5 space-y-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] text-slate-400">Bình luận với tên:</span>
                                <select
                                  value={commentAuthorId}
                                  onChange={(e) => setCommentAuthorId(e.target.value)}
                                  aria-label="Chọn nhân vật bình luận"
                                  className="bg-[#070b16] border border-slate-700 rounded px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
                                >
                                  {characters.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {c.name}
                                    </option>
                                  ))}
                                  <option value="custom">Cư dân Tinh Võng (Tự nhập)</option>
                                </select>
                                {commentAuthorId === 'custom' && (
                                  <input
                                    type="text"
                                    value={commentCustomName}
                                    onChange={(e) => setCommentCustomName(e.target.value)}
                                    placeholder="Tên tài khoản..."
                                    className="bg-[#070b16] border border-slate-700 rounded px-2 py-1 text-xs text-slate-200 w-36 focus:outline-none focus:border-cyan-400"
                                  />
                                )}
                              </div>
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  value={commentText}
                                  onChange={(e) => setCommentText(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleSubmitComment(post.id);
                                    }
                                  }}
                                  placeholder="Viết bình luận Tinh Võng..."
                                  aria-label="Nội dung bình luận"
                                  className={inputCls}
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSubmitComment(post.id)}
                                  disabled={!commentText.trim()}
                                  className="px-3 py-1.5 rounded-md bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 text-xs font-semibold shrink-0 cursor-pointer"
                                >
                                  Gửi
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 2: UNIFIED MEDIA GRID */}
          {activeTab === 'media' && (
            <div className="rounded-xl bg-[#0b1224] border border-slate-800 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-100">
                    Kho Ảnh Tinh Võng &amp; Hồ Sơ ({unifiedMedia.length})
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Tổng hợp tất cả hình ảnh từ bài đăng Tinh Võng và thư viện ảnh hồ sơ của {activeChar.name}.
                  </p>
                </div>

                <div>
                  <input
                    ref={mediaQuickUploadRef}
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleQuickAddMediaToGallery}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => mediaQuickUploadRef.current?.click()}
                    disabled={isCompressing}
                    className="px-3 py-1.5 rounded-md bg-cyan-500/15 border border-cyan-500/50 hover:bg-cyan-500/25 text-cyan-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isCompressing ? 'Đang xử lý...' : 'Tải thêm nhiều ảnh'}</span>
                  </button>
                </div>
              </div>

              {unifiedMedia.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-800 bg-[#070b16] p-8 text-center text-xs text-slate-400">
                  Chưa có hình ảnh nào. Hãy đăng bài kèm ảnh ở tab Bài đăng hoặc tải trực tiếp nhiều ảnh bằng nút phía trên.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {unifiedMedia.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        openLightboxWithImages(
                          unifiedMedia.map((m) => ({
                            id: m.id,
                            url: m.url,
                            caption: m.caption,
                            tag: m.source === 'post' ? 'Bài đăng Tinh Võng' : 'Thư viện Hồ sơ',
                          })),
                          idx
                        )
                      }
                      className="group relative aspect-square rounded-lg overflow-hidden border border-slate-800 hover:border-cyan-400 bg-[#070b16] text-left cursor-pointer"
                    >
                      <img
                        src={item.url}
                        alt={item.caption}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent p-2">
                        <div className="text-[11px] text-slate-100 truncate font-medium">
                          {item.caption}
                        </div>
                        <div className="text-[10px] text-cyan-300/90">
                          {item.source === 'post' ? 'Bài đăng Tinh Võng' : 'Ảnh Hồ sơ'}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ABOUT & CONNECTIONS */}
          {activeTab === 'about' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#0b1224] border border-slate-800 p-4 sm:p-5 space-y-3 text-xs">
                <h2 className="text-sm font-bold text-cyan-300">
                  Thông tin Quang Não Công khai
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg bg-[#080e1f] border border-slate-800/80 p-3 space-y-1.5">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Giới tính EABO</span>
                      <strong className={getCasteTextClass(visCaste)}>{visCaste}</strong>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Mùi hương</span>
                      <strong className="text-pink-300">{visScent}</strong>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Tinh thần lực</span>
                      <strong className="text-amber-300 font-mono">
                        Cấp {activeChar.mentalGrade}
                      </strong>
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#080e1f] border border-slate-800/80 p-3 space-y-1.5">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Chức vụ</span>
                      <strong className="text-slate-100 text-right">
                        {activeChar.rank || 'Công dân Đế Quốc'}
                      </strong>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Cơ giáp</span>
                      <strong className="text-cyan-200 text-right">
                        {activeChar.mechaName || 'Không'} ({activeChar.mechaTier})
                      </strong>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Vị trí</span>
                      <strong className="text-slate-200 text-right">
                        {activeLocation?.name || 'Đế Tinh'}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#0b1224] border border-slate-800 p-4 sm:p-5 space-y-3 text-xs">
                <h2 className="text-sm font-bold text-cyan-300 flex items-center gap-1.5">
                  <Users className="w-4 h-4" />
                  <span>Liên kết Tài khoản Tinh Võng ({visibleRels.length})</span>
                </h2>
                {visibleRels.length === 0 ? (
                  <p className="text-slate-400">
                    Chưa có liên kết quan hệ công khai nào với tài khoản khác.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {visibleRels.map((rel, idx) => {
                      const target = characters.find((c) => c.id === rel.targetId);
                      if (!target) return null;
                      const tFac = getFactionById(factions, target.factionId);
                      const tLoc = getLocById(locations, target.locationId) || undefined;
                      const tProf = getResolvedSocialProfile(target, tFac, tLoc);
                      return (
                        <button
                          key={`${rel.targetId}-${idx}`}
                          type="button"
                          onClick={() => {
                            setSelectedCharId(target.id);
                            setActiveTab('posts');
                          }}
                          className="text-left p-3 rounded-lg bg-[#080e1f] border border-slate-800 hover:border-cyan-500/60 transition-colors flex items-center gap-3 cursor-pointer"
                        >
                          <AvatarBadge character={target} gmMode={gmMode} size="sm" />
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-slate-100 truncate">
                              {tProf.displayName}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono truncate">
                              {tProf.handle}
                            </div>
                            <div className="text-[11px] text-cyan-300 truncate mt-0.5">
                              {rel.type}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Desktop Right Rail: Imperial StarNet Highlights */}
      <aside className="hidden xl:flex w-80 shrink-0 border-l border-slate-800 bg-[#080e1c] flex-col min-h-0">
        <div className="p-4 border-b border-slate-800">
          <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
            Tiêu điểm Tinh Võng Đế Quốc
          </h2>
          <p className="text-[11px] text-slate-400 mt-1">
            Bài đăng gần nhất từ các nhân vật trên toàn mạng Quang Não.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {imperialHighlights.map((entry) => {
            const isCurrent = entry.char.id === activeChar.id;
            return (
              <button
                key={`${entry.char.id}-${entry.postId}`}
                type="button"
                onClick={() => {
                  setSelectedCharId(entry.char.id);
                  setActiveTab('posts');
                }}
                className={`w-full text-left p-3 rounded-lg border transition-colors space-y-1.5 cursor-pointer ${
                  isCurrent
                    ? 'bg-cyan-500/10 border-cyan-500/50'
                    : 'bg-[#0b1224] border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-2">
                  <AvatarBadge character={entry.char} gmMode={gmMode} size="xs" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-100 truncate">
                      {entry.profile.displayName}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono truncate">
                      {entry.profile.handle} · {entry.createdAt}
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                  {entry.content || '(Đã đăng hình ảnh mới)'}
                </p>
                <div className="text-[11px] text-slate-500 font-mono tabular-nums flex items-center gap-3">
                  <span>{formatCompactCount(entry.likes)} thích</span>
                  {entry.imageCount > 0 && <span>{entry.imageCount} ảnh</span>}
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Lightbox */}
      <ImageLightbox
        images={lightboxItems}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={setLightboxIdx}
      />
    </main>
  );
};
