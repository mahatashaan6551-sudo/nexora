import { SearchFilter, SearchHistoryItem } from '../types';
import { isSupabaseConfigured, supabase } from './supabase';

const HISTORY_STORAGE_KEY = 'nexora_search_history';
const MAX_HISTORY_ITEMS = 10;

export function loadLocalSearchHistory(): SearchHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export function saveLocalSearchHistory(items: SearchHistoryItem[]): void {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items.slice(0, MAX_HISTORY_ITEMS)));
  } catch (err) {
    console.warn('Failed to save search history locally:', err);
  }
}

export async function fetchSearchHistory(userId: string | null): Promise<SearchHistoryItem[]> {
  const localItems = loadLocalSearchHistory();

  if (userId && isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('search_history')
        .select('id, query, filter, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(MAX_HISTORY_ITEMS);

      if (!error && Array.isArray(data)) {
        const mapped: SearchHistoryItem[] = data.map((row) => ({
          id: String(row.id),
          query: String(row.query),
          filter: (row.filter as SearchFilter) || 'All',
          createdAt: row.created_at || new Date().toISOString(),
        }));
        return mapped;
      }
    } catch {
      // Fallback gracefully to local history if table isn't provisioned yet
    }
  }

  return localItems;
}

export async function recordSearchHistoryEntry(
  userId: string | null,
  query: string,
  filter: SearchFilter,
  currentItems: SearchHistoryItem[]
): Promise<SearchHistoryItem[]> {
  const trimmed = query.trim();
  if (!trimmed) return currentItems;

  const newEntry: SearchHistoryItem = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    query: trimmed,
    filter,
    createdAt: new Date().toISOString(),
  };

  // Deduplicate case-insensitively while preserving newest at top
  const deduped = [
    newEntry,
    ...currentItems.filter((item) => item.query.toLowerCase() !== trimmed.toLowerCase()),
  ].slice(0, MAX_HISTORY_ITEMS);

  saveLocalSearchHistory(deduped);

  if (userId && isSupabaseConfigured && supabase) {
    try {
      // Remove duplicate older query if present, then insert fresh
      await supabase
        .from('search_history')
        .delete()
        .eq('user_id', userId)
        .ilike('query', trimmed);

      await supabase.from('search_history').insert({
        user_id: userId,
        query: trimmed,
        filter,
      });
    } catch {
      // Fallback already persisted in localStorage
    }
  }

  return deduped;
}

export async function clearAllSearchHistory(userId: string | null): Promise<SearchHistoryItem[]> {
  try {
    localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {}

  if (userId && isSupabaseConfigured && supabase) {
    try {
      await supabase.from('search_history').delete().eq('user_id', userId);
    } catch {}
  }

  return [];
}

export async function removeSingleSearchHistoryItem(
  userId: string | null,
  id: string,
  currentItems: SearchHistoryItem[]
): Promise<SearchHistoryItem[]> {
  const next = currentItems.filter((item) => item.id !== id);
  saveLocalSearchHistory(next);

  if (userId && isSupabaseConfigured && supabase) {
    try {
      await supabase.from('search_history').delete().eq('user_id', userId).eq('id', id);
    } catch {}
  }

  return next;
}
