import type { DictionaryEntry, LanguageCode } from '@/types';
import { fetchJson } from './api';
import {
  fetchRAEWord,
  fetchWiktionaryRest,
  normalizeDictDevEntry,
} from './rae';

const DICT_API_BASE = 'https://api.dictionaryapi.dev/api/v2/entries';

export const LANGUAGES: Array<{
  code: LanguageCode;
  name: string;
  native: string;
  short: string;
  bcp47: string;
}> = [
  { code: 'en', name: 'Inglés', native: 'English', short: 'EN', bcp47: 'en-US' },
  { code: 'es', name: 'Español', native: 'Español', short: 'ES', bcp47: 'es-ES' },
  { code: 'fr', name: 'Francés', native: 'Français', short: 'FR', bcp47: 'fr-FR' },
  { code: 'de', name: 'Alemán', native: 'Deutsch', short: 'DE', bcp47: 'de-DE' },
  { code: 'it', name: 'Italiano', native: 'Italiano', short: 'IT', bcp47: 'it-IT' },
  { code: 'pt', name: 'Portugués', native: 'Português', short: 'PT', bcp47: 'pt-PT' },
];

export const EN_DAILY_WORDS = [
  'serendipity', 'ephemeral', 'resilience', 'eloquent', 'ambiguous',
  'benevolent', 'candid', 'diligent', 'empathy', 'frugal',
  'gratitude', 'hypothetical', 'inevitable', 'juxtapose', 'kinetic',
  'luminous', 'meticulous', 'nostalgia', 'optimistic', 'persevere',
  'quintessential', 'rejuvenate', 'spontaneous', 'tenacious', 'ubiquitous',
  'vivid', 'whimsical', 'yearning', 'zealous', 'enigma',
  'harmony', 'insight', 'journey', 'kindness', 'laughter',
  'melody', 'notion', 'ocean', 'peace', 'quest',
  'silence', 'twilight', 'unity', 'valor', 'wisdom',
  'adventure', 'beautiful', 'courage', 'discover', 'explore',
];

export const ES_DAILY_WORDS = [
  'serendipia', 'efímero', 'resiliencia', 'elocuente', 'ambiguo',
  'benevolente', 'cándido', 'diligente', 'empatía', 'frugal',
  'gratitud', 'hipotético', 'inevitable', 'yuxtaposición', 'cinético',
  'luminoso', 'meticuloso', 'nostalgia', 'optimista', 'perseverar',
  'esencial', 'rejuvenecer', 'espontáneo', 'tenaz', 'ubicuo',
  'vívido', 'caprichoso', 'anhelo', 'celoso', 'enigma',
  'armonía', 'perspicacia', 'viaje', 'bondad', 'risa',
  'melodía', 'noción', 'océano', 'paz', 'búsqueda',
  'silencio', 'crepúsculo', 'unidad', 'valor', 'sabiduría',
  'aventura', 'hermoso', 'coraje', 'descubrir', 'explorar',
];

export function getDailyWord(lang: LanguageCode): string {
  const list = lang === 'es' ? ES_DAILY_WORDS : EN_DAILY_WORDS;
  const start = new Date(new Date().getFullYear(), 0, 0).getTime();
  const diff = Math.floor((Date.now() - start) / 86400000);
  return list[Math.abs(diff) % list.length];
}

const entryCache = new Map<string, DictionaryEntry>();

export async function fetchDictionary(
  word: string,
  lang: LanguageCode
): Promise<DictionaryEntry> {
  const key = `${lang}:${word.trim().toLowerCase()}`;
  const cached = entryCache.get(key);
  if (cached) return cached;

  let entry: DictionaryEntry;
  if (lang === 'es') {
    entry = await fetchRAEWord(word);
  } else if (lang === 'en') {
    const raw = await fetchJson<Parameters<typeof normalizeDictDevEntry>[0]>(
      `${DICT_API_BASE}/en/${encodeURIComponent(word.trim().toLowerCase())}`
    );
    entry = normalizeDictDevEntry(raw);
  } else {
    entry = await fetchWiktionaryRest(word, lang);
  }

  entryCache.set(key, entry);
  return entry;
}

export async function fetchWordImage(
  word: string,
  lang: LanguageCode = 'es'
): Promise<string | null> {
  const enc = encodeURIComponent(word.trim());
  try {
    const data = await fetchJson<{
      query?: { pages?: Record<string, { thumbnail?: { source?: string } }> };
    }>(
      `https://${lang}.wikipedia.org/w/api.php?action=query&titles=${enc}&redirects=1&prop=pageimages&pithumbsize=400&format=json&origin=*`
    );
    const pages = data?.query?.pages;
    if (pages) {
      for (const page of Object.values(pages)) {
        if (page?.thumbnail?.source) return page.thumbnail.source;
      }
    }
  } catch {
    // No thumbnail available
  }
  return null;
}

export async function fetchWikiSuggestions(
  query: string,
  lang: LanguageCode
): Promise<string[]> {
  try {
    const res = await fetch(
      `https://${lang}.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(query)}&limit=8&format=json&origin=*`
    );
    if (!res.ok) return [];
    const data = (await res.json()) as [string, string[]];
    return Array.isArray(data?.[1]) ? data[1].map((s) => s.toLowerCase()) : [];
  } catch {
    return [];
  }
}
