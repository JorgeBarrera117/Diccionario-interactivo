import type { LanguageCode } from '@/types';
import { LANGUAGES } from '@/services/dictionary';

export function speakText(
  text: string,
  lang: LanguageCode,
  rate = 0.96
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const langInfo = LANGUAGES.find((l) => l.code === lang);
  utterance.lang = langInfo?.bcp47 ?? 'en-US';
  utterance.rate = rate;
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
  recognition.lang = langInfo?.bcp47 ?? 'en-US';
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
