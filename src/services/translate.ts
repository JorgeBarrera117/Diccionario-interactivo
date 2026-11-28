import type { LanguageCode } from '@/types';
import { fetchJson } from './api';

const MEMORY_API = 'https://api.mymemory.translated.net/get';
const MAX_CHARS = 450;

interface MyMemoryResponse {
  responseStatus: number;
  responseDetails?: string;
  responseData?: {
    translatedText?: string;
  };
}

async function translateChunk(
  text: string,
  source: LanguageCode,
  target: LanguageCode
): Promise<string> {
  const url = `${MEMORY_API}?q=${encodeURIComponent(text)}&langpair=${source}|${target}`;
  const data = await fetchJson<MyMemoryResponse>(url);
  if (data.responseStatus !== 200) {
    throw new Error(data.responseDetails || 'Error en la traducción.');
  }
  const result = data.responseData?.translatedText;
  if (!result || !result.trim()) {
    throw new Error('No se pudo traducir. Intenta con palabras más simples.');
  }
  if (result.includes('QUERY LENGTH LIMIT EXCEEDED')) {
    throw new Error('Límite de 500 caracteres por solicitud.');
  }
  return result;
}

function splitIntoChunks(text: string): string[] {
  const sentences = text.match(/[^.!?\n]+[.!?\n]*\s*/g) || [text];
  const chunks: string[] = [];
  let current = '';
  for (const s of sentences) {
    if ((current + s).length > MAX_CHARS && current.length > 0) {
      chunks.push(current.trim());
      current = s;
    } else {
      current += s;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

function splitByLength(text: string): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += MAX_CHARS) {
    chunks.push(text.slice(i, i + MAX_CHARS));
  }
  return chunks;
}

export async function translateText(
  text: string,
  source: LanguageCode,
  target: LanguageCode
): Promise<string> {
  if (source === target) return text;
  if (text.length <= MAX_CHARS) {
    return translateChunk(text, source, target);
  }
  let chunks = splitIntoChunks(text);
  if (chunks.length === 1 && chunks[0].length > MAX_CHARS) {
    chunks = splitByLength(text);
  }
  const translated: string[] = [];
  for (const chunk of chunks) {
    translated.push(await translateChunk(chunk, source, target));
  }
  return translated.join(' ');
}
