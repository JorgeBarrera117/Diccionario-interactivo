import type { DictionaryEntry, LanguageCode, WordMeaning } from '@/types';
import { fetchJson } from './api';

interface RawDictDevEntry {
  word?: string;
  phonetic?: string;
  phonetics?: Array<{ text?: string; audio?: string }>;
  meanings?: Array<{
    partOfSpeech?: string;
    synonyms?: string[];
    antonyms?: string[];
    definitions?: Array<{
      definition?: string;
      example?: string;
      synonyms?: string[];
      antonyms?: string[];
    }>;
  }>;
}

export function normalizeDictDevEntry(
  data: RawDictDevEntry | RawDictDevEntry[]
): DictionaryEntry {
  const entry = Array.isArray(data) ? data[0] : data;
  if (!entry || !entry.word) throw new Error('Palabra no encontrada.');

  const meanings: WordMeaning[] = (entry.meanings || []).map((m) => {
    const defSynonyms = (m.definitions || []).flatMap((d) => d.synonyms || []);
    const defAntonyms = (m.definitions || []).flatMap((d) => d.antonyms || []);
    return {
      partOfSpeech: m.partOfSpeech || '',
      definitions: (m.definitions || []).map((d) => ({
        definition: d.definition || '',
        examples: d.example ? [d.example] : [],
      })),
      synonyms: [...new Set([...(m.synonyms || []), ...defSynonyms])].slice(0, 12),
      antonyms: [...new Set([...(m.antonyms || []), ...defAntonyms])].slice(0, 12),
    };
  });

  const phoneticText =
    entry.phonetic || entry.phonetics?.find((p) => p.text)?.text || null;

  return {
    word: entry.word,
    phonetic: phoneticText,
    phonetics: entry.phonetics || [],
    meanings,
  };
}

interface WikiQueryResponse {
  query?: {
    pages?: Record<
      string,
      {
        title?: string;
        missing?: string;
        extract?: string;
      }
    >;
  };
}

const SKIP_SECTIONS = [
  'etimología',
  'traducciones',
  'véase también',
  'referencias',
  'pronunciación',
  'locuciones',
  'información adicional',
  'conjugación',
  'derivados',
  'compuestos',
  'enlaces externos',
];

function parseSpanishWiktionaryExtract(
  word: string,
  extract: string
): DictionaryEntry | null {
  // Isolate the == Español == section if present
  const esMatch = extract.match(/==\s*Español\s*==([\s\S]*?)(?=\n==\s*[^=]|$)/i);
  const section = esMatch ? esMatch[1] : extract;

  const lines = section.split('\n').map((l) => l.trim());
  const meanings: WordMeaning[] = [];
  let currentMeaning: WordMeaning | null = null;
  let expectingDefAfterNumber = false;
  let skipCurrentSub = false;

  for (const line of lines) {
    if (!line) continue;

    // Subheading like ==== Sustantivo femenino ==== or === Adjetivo ===
    const headingMatch = line.match(/^={3,5}\s*([^=]+?)\s*={3,5}$/);
    if (headingMatch) {
      const heading = headingMatch[1].trim();
      const lower = heading.toLowerCase();
      if (SKIP_SECTIONS.some((s) => lower.startsWith(s))) {
        skipCurrentSub = true;
        currentMeaning = null;
        continue;
      }
      skipCurrentSub = false;
      currentMeaning = {
        partOfSpeech: heading,
        definitions: [],
        synonyms: [],
        antonyms: [],
      };
      meanings.push(currentMeaning);
      expectingDefAfterNumber = false;
      continue;
    }

    if (skipCurrentSub || !currentMeaning) continue;

    // Standalone definition number line ("1", "2", "3"...)
    if (/^\d+$/.test(line)) {
      expectingDefAfterNumber = true;
      continue;
    }

    // Inline numbered definition ("1. Texto...")
    const inlineNum = line.match(/^\d+\.\s+(.+)/);
    if (inlineNum) {
      currentMeaning.definitions.push({
        definition: inlineNum[1].trim(),
        examples: [],
      });
      expectingDefAfterNumber = false;
      continue;
    }

    if (/^ejemplo[s]?:/i.test(line)) {
      const ex = line.replace(/^ejemplo[s]?:\s*/i, '').trim();
      const lastDef = currentMeaning.definitions[currentMeaning.definitions.length - 1];
      if (ex && lastDef) lastDef.examples.push(ex);
      continue;
    }

    if (/^sin[óo]nimo[s]?:/i.test(line)) {
      const list = line
        .replace(/^sin[óo]nimo[s]?:\s*/i, '')
        .replace(/\.$/, '')
        .split(/[,;]/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && s.length < 40);
      currentMeaning.synonyms.push(...list);
      continue;
    }

    if (/^ant[óo]nimo[s]?:/i.test(line)) {
      const list = line
        .replace(/^ant[óo]nimo[s]?:\s*/i, '')
        .replace(/\.$/, '')
        .split(/[,;]/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && s.length < 40);
      currentMeaning.antonyms.push(...list);
      continue;
    }

    if (
      /^(uso|ámbito|hiperónimo|hipónimo|relacionado|inflect|plural):/i.test(line) ||
      line.includes('¦')
    ) {
      continue;
    }

    if (expectingDefAfterNumber) {
      currentMeaning.definitions.push({
        definition: line,
        examples: [],
      });
      expectingDefAfterNumber = false;
    }
  }

  const validMeanings = meanings
    .filter((m) => m.definitions.length > 0)
    .map((m) => ({
      ...m,
      synonyms: [...new Set(m.synonyms)].slice(0, 12),
      antonyms: [...new Set(m.antonyms)].slice(0, 12),
    }));

  if (validMeanings.length === 0) return null;

  return {
    word,
    phonetic: null,
    phonetics: [],
    meanings: validMeanings,
  };
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .trim();
}

/**
 * Fetches Spanish definitions cleanly via official Spanish Wiktionary API
 * (native CORS, zero third-party proxies, zero 404/401 console spam).
 */
export async function fetchRAEWord(word: string): Promise<DictionaryEntry> {
  const cleanWord = word.toLowerCase().trim();
  const encoded = encodeURIComponent(cleanWord);

  // 1) Official Spanish Wiktionary Action API (native CORS: *)
  const wikiUrl = `https://es.wiktionary.org/w/api.php?action=query&titles=${encoded}&redirects=1&prop=extracts&explaintext=1&format=json&origin=*`;
  const data = await fetchJson<WikiQueryResponse>(wikiUrl);
  const pages = data?.query?.pages;
  if (pages) {
    const page = Object.values(pages)[0];
    if (page && page.missing === undefined && page.extract) {
      const parsed = parseSpanishWiktionaryExtract(page.title || cleanWord, page.extract);
      if (parsed) return parsed;
    }
  }

  // 2) Fallback: English Wiktionary REST definition endpoint (supports 'es' entries with CORS: *)
  return fetchWiktionaryRest(cleanWord, 'es');
}

interface EnWiktionaryRestSection {
  partOfSpeech?: string;
  definitions?: Array<{
    definition?: string;
    examples?: string[];
  }>;
}

export async function fetchWiktionaryRest(
  word: string,
  lang: LanguageCode
): Promise<DictionaryEntry> {
  const cleanWord = word.toLowerCase().trim();
  const encoded = encodeURIComponent(cleanWord);

  const data = await fetchJson<Record<string, EnWiktionaryRestSection[]>>(
    `https://en.wiktionary.org/api/rest_v1/page/definition/${encoded}`
  );

  const langSections = data?.[lang] ?? data?.en;
  if (!Array.isArray(langSections) || langSections.length === 0) {
    throw new Error(`No se encontró "${word}" en el diccionario.`);
  }

  const meanings: WordMeaning[] = langSections
    .map((sec) => ({
      partOfSpeech: sec.partOfSpeech || '',
      definitions: (sec.definitions || [])
        .map((d) => ({
          definition: stripHtmlTags(d.definition || ''),
          examples: (d.examples || []).map(stripHtmlTags).filter(Boolean).slice(0, 2),
        }))
        .filter((d) => d.definition.length > 0),
      synonyms: [],
      antonyms: [],
    }))
    .filter((m) => m.definitions.length > 0);

  if (meanings.length === 0) {
    throw new Error(`No se encontró "${word}" en el diccionario.`);
  }

  return {
    word: cleanWord,
    phonetic: null,
    phonetics: [],
    meanings,
  };
}
