import type { LanguageCode } from '@/types';
import { LANGUAGES } from '@/services/dictionary';
import { useAppStore } from '@/store/useAppStore';

export function getAvailableVoices(lang?: LanguageCode): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  const all = window.speechSynthesis.getVoices();
  if (!lang) return all;
  const prefix = lang.toLowerCase();
  const matching = all.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  return matching.length > 0 ? matching : all;
}

export function speakText(
  text: string,
  lang: LanguageCode,
  rate = 1.0,
  voiceURI?: string
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const langInfo = LANGUAGES.find((l) => l.code === lang);
  utterance.lang = langInfo?.bcp47 ?? 'es-ES';
  utterance.rate = rate;

  const preferredURI =
    voiceURI !== undefined
      ? voiceURI
      : useAppStore.getState().settings.speechVoiceURI;
  if (preferredURI) {
    const match = window.speechSynthesis
      .getVoices()
      .find((v) => v.voiceURI === preferredURI);
    if (match && match.lang.toLowerCase().startsWith(lang.toLowerCase())) {
      utterance.voice = match;
    }
  }

  window.speechSynthesis.speak(utterance);
  return true;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

export function isVoiceSearchSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function startVoiceRecognition(
  lang: LanguageCode,
  onTranscript: (text: string) => void,
  onEnd: () => void,
  onError: (msg: string) => void
): (() => void) | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) {
    onError('Tu navegador no soporta búsqueda por voz.');
    return null;
  }

  const recognition = new Ctor();
  const langInfo = LANGUAGES.find((l) => l.code === lang);
  recognition.lang = langInfo?.bcp47 ?? 'es-ES';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript?.trim();
    if (transcript) onTranscript(transcript);
  };
  recognition.onerror = (event) => {
    if (event.error !== 'aborted') {
      onError(
        event.error === 'not-allowed'
          ? 'Permiso de micrófono denegado.'
          : 'No se pudo reconocer la voz. Intenta de nuevo.'
      );
    }
  };
  recognition.onend = onEnd;
  recognition.start();

  return () => recognition.stop();
}
