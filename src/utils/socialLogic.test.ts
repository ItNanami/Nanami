import test from 'node:test';
import assert from 'node:assert/strict';
import { getDefaultWorld } from '../data/defaultWorld';
import {
  addGalleryImages,
  addPostComment,
  buildDefaultSocialProfile,
  collectCharacterMedia,
  createSocialPost,
  deleteSocialPost,
  formatCompactCount,
  normalizeHandle,
  removeGalleryImage,
  sanitizeGalleryImages,
  sanitizeSocialProfile,
  slugifyHandle,
  sortPostsPinnedFirst,
  togglePostLike,
  togglePostPin,
} from './socialLogic';

test('slugifyHandle & normalizeHandle strip accents and ensure @ prefix', () => {
  assert.equal(slugifyHandle('Élodie Lavigne'), '@elodie.lavigne');
  assert.equal(slugifyHandle('Đặng Bảo Long'), '@dang.bao.long');
  assert.equal(normalizeHandle('valois.crown', 'Henri'), '@valois.crown');
  assert.equal(normalizeHandle('@k47.ghost', 'Ghost'), '@k47.ghost');
  assert.equal(normalizeHandle('   ', 'Théo Garnier'), '@theo.garnier');
});

test('formatCompactCount formats thousands and millions cleanly', () => {
  assert.equal(formatCompactCount(42), '42');
  assert.equal(formatCompactCount(4280), '4.3K');
  assert.equal(formatCompactCount(2000), '2K');
  assert.equal(formatCompactCount(1842000), '1.8M');
});

test('buildDefaultSocialProfile seeds canon Star Empire data and works for custom characters', () => {
  const world = getDefaultWorld();
  const henri = world.characters.find((c) => c.id === 'char-henri');
  assert.ok(henri, 'Canon Henri should exist');
  const henriProfile = buildDefaultSocialProfile(henri);
  assert.equal(henriProfile.handle, '@henri.de.valois');
  assert.equal(henriProfile.verifiedBadge, 'Hoàng Thất Đế Quốc');
  assert.ok(henriProfile.posts.length >= 2);

  const customChar = {
    ...henri,
    id: 'char-custom-99',
    name: 'Linh Vũ',
    mechaName: 'Aegis-09',
  };
  const customProfile = buildDefaultSocialProfile(customChar);
  assert.equal(customProfile.handle, '@linh.vu');
  assert.equal(customProfile.posts.length, 1);
  assert.match(customProfile.posts[0].content, /Aegis-09/);
});

test('gallery multi-image add, remove, and sanitize preserve valid entries only', () => {
  const added = addGalleryImages([], [
    { url: 'data:image/jpeg;base64,AAA', caption: 'Chiến phục Prenn', tag: 'Học viện' },
    { url: '   ', caption: 'Invalid empty' },
    { url: 'https://example.com/mech.jpg', caption: 'Đấu trường' },
  ]);
  assert.equal(added.length, 2);
  assert.equal(added[0].caption, 'Chiến phục Prenn');

  const removed = removeGalleryImage(added, added[0].id);
  assert.equal(removed.length, 1);
  assert.equal(removed[0].url, 'https://example.com/mech.jpg');

  const sanitized = sanitizeGalleryImages([
    { id: 'g1', url: 'https://a.test/1.png', caption: 'ok', addedAt: 100 },
    { id: 'bad', url: '', caption: 'skip' },
    null,
  ]);
  assert.equal(sanitized.length, 1);
  assert.equal(sanitized[0].id, 'g1');
});

test('social post lifecycle: create with multiple images, like, exclusive pin, comment, delete', () => {
  const world = getDefaultWorld();
  const elodie = world.characters.find((c) => c.id === 'char-elodie')!;
  let profile = buildDefaultSocialProfile(elodie);
  const initialCount = profile.posts.length;

  profile = createSocialPost(profile, {
    content: 'Ảnh tập luyện cuối ngày tại khu mô phỏng!',
    images: ['data:image/jpeg;base64,IMG1', 'data:image/jpeg;base64,IMG2'],
    locationTag: 'Phòng Tập Prenn',
    visibility: 'academy',
  });
  assert.equal(profile.posts.length, initialCount + 1);
  const newPost = profile.posts[0];
  assert.equal(newPost.images.length, 2);
  assert.equal(newPost.liked, true);
  assert.equal(newPost.likes, 1);

  // Toggle like off then back on
  profile = togglePostLike(profile, newPost.id);
  assert.equal(profile.posts[0].liked, false);
  assert.equal(profile.posts[0].likes, 0);

  // Pinning newPost unpins previous pinned post
  profile = togglePostPin(profile, newPost.id);
  const pinnedPosts = profile.posts.filter((p) => p.pinned);
  assert.equal(pinnedPosts.length, 1);
  assert.equal(pinnedPosts[0].id, newPost.id);
  assert.equal(sortPostsPinnedFirst(profile.posts)[0].id, newPost.id);

  // Add comment
  profile = addPostComment(profile, newPost.id, {
    authorCharId: 'char-theo',
    authorName: 'Théo Garnier',
    authorHandle: 'theo.garnier',
    content: 'Độ đồng bộ tốt lắm!',
  });
  assert.equal(profile.posts[0].comments.length, 1);
  assert.equal(profile.posts[0].comments[0].authorHandle, '@theo.garnier');

  // Collect unified media deduplicates and includes both post & gallery images
  const charWithGallery = {
    ...elodie,
    gallery: addGalleryImages([], [
      { url: 'data:image/jpeg;base64,IMG1', caption: 'Duplicate of post img' },
      { url: 'data:image/jpeg;base64,GAL3', caption: 'Gallery exclusive' },
    ]),
  };
  const unified = collectCharacterMedia(charWithGallery, profile);
  assert.equal(unified.length, 3);

  // Delete post
  profile = deleteSocialPost(profile, newPost.id);
  assert.equal(profile.posts.length, initialCount);

  // Sanitize handles partial corrupt data gracefully
  const repaired = sanitizeSocialProfile({ followersCount: -50, posts: [{ content: '', images: [] }] }, elodie);
  assert.equal(repaired.followersCount, 0);
  assert.equal(repaired.posts.length, 0);
});
