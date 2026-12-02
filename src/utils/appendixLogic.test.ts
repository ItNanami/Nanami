import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ABBREVIATIONS_LIST,
  APPENDIX_CATEGORIES,
  APPENDIX_ENTRIES,
} from '../data/appendixData';
import {
  countEntriesByCategory,
  filterAbbreviations,
  filterAppendixEntries,
  findAppendixEntryById,
  stripVietnameseAccents,
} from './appendixLogic';

test('stripVietnameseAccents normalizes Vietnamese diacritics and đ/Đ reliably', () => {
  assert.equal(stripVietnameseAccents('Đế Tinh Quang Não'), 'de tinh quang nao');
  assert.equal(stripVietnameseAccents('Bạo động Tinh thần'), 'bao dong tinh than');
  assert.equal(stripVietnameseAccents('Ký Túc Xá Phân Loại'), 'ky tuc xa phan loai');
});

test('filterAppendixEntries matches diacritic-insensitive queries and respects category filters', () => {
  const rampageMatches = filterAppendixEntries(APPENDIX_ENTRIES, 'all', 'bao dong');
  assert.ok(rampageMatches.some((e) => e.id === 'mental-rampage'));

  const mechaOnly = filterAppendixEntries(APPENDIX_ENTRIES, 'mecha', '');
  assert.ok(mechaOnly.length >= 4);
  assert.ok(mechaOnly.every((e) => e.categoryId === 'mecha'));

  const crossCategoryMiss = filterAppendixEntries(APPENDIX_ENTRIES, 'bedroom', 'trung vuong');
  assert.equal(crossCategoryMiss.length, 0);

  const abbrMatches = filterAbbreviations(ABBREVIATIONS_LIST, 'toan tri');
  assert.ok(abbrMatches.some((a) => a.code === 'GM'));
});

test('All 8 appendix categories are populated, IDs are unique, and every cross-link resolves', () => {
  const counts = countEntriesByCategory(APPENDIX_ENTRIES);
  for (const cat of APPENDIX_CATEGORIES) {
    assert.ok(
      counts[cat.id] >= 2,
      `Category "${cat.id}" should have at least 2 entries, found ${counts[cat.id]}`
    );
  }

  const seenIds = new Set<string>();
  for (const entry of APPENDIX_ENTRIES) {
    assert.ok(!seenIds.has(entry.id), `Duplicate appendix entry id: ${entry.id}`);
    seenIds.add(entry.id);
    for (const relId of entry.relatedIds || []) {
      const target = findAppendixEntryById(APPENDIX_ENTRIES, relId);
      assert.ok(
        target,
        `Broken relatedIds reference "${relId}" inside entry "${entry.id}"`
      );
    }
  }
});
