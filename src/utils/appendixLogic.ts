import type {
  AbbreviationItem,
  AppendixCategoryId,
  AppendixEntry,
} from '../data/appendixData';

/**
 * Normalizes Vietnamese text by removing diacritics (including đ/Đ) and lowercasing,
 * enabling forgiving instant search (e.g. "bao dong" matches "Bạo động", "trung toc" matches "Trùng Tộc").
 */
export function stripVietnameseAccents(input: string): string {
  return input
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function filterAppendixEntries(
  entries: AppendixEntry[],
  categoryFilter: AppendixCategoryId | 'all',
  query: string
): AppendixEntry[] {
  const q = stripVietnameseAccents(query);
  return entries.filter((entry) => {
    if (categoryFilter !== 'all' && entry.categoryId !== categoryFilter) {
      return false;
    }
    if (!q) return true;
    const haystack = stripVietnameseAccents(
      [
        entry.term,
        entry.enTerm || '',
        entry.symbol || '',
        entry.summary,
        ...entry.details,
        entry.example || '',
        entry.gmNote || '',
        ...(entry.keywords || []),
      ].join(' ')
    );
    return haystack.includes(q);
  });
}

export function filterAbbreviations(
  items: AbbreviationItem[],
  query: string
): AbbreviationItem[] {
  const q = stripVietnameseAccents(query);
  if (!q) return items;
  return items.filter((item) => {
    const haystack = stripVietnameseAccents(`${item.code} ${item.full} ${item.meaning}`);
    return haystack.includes(q);
  });
}

export function countEntriesByCategory(
  entries: AppendixEntry[]
): Record<AppendixCategoryId, number> {
  const counts: Record<AppendixCategoryId, number> = {
    eabo: 0,
    mecha: 0,
    geography: 0,
    society: 0,
    psychology: 0,
    chronos: 0,
    bedroom: 0,
    'ui-guide': 0,
  };
  for (const e of entries) {
    counts[e.categoryId] += 1;
  }
  return counts;
}

export function findAppendixEntryById(
  entries: AppendixEntry[],
  id: string
): AppendixEntry | undefined {
  return entries.find((e) => e.id === id);
}
