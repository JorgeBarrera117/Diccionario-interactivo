export type AppSection =
  | 'dictionary'
  | 'translate'
  | 'math'
  | 'physics'
  | 'chemistry';

export type LanguageCode = 'en' | 'es' | 'fr' | 'de' | 'it' | 'pt';

export type ThemeMode = 'light' | 'dark' | 'system';
export type AccentColor = 'indigo' | 'emerald' | 'amber' | 'rose' | 'cyan';
export type FontScale = 'compact' | 'normal' | 'large';
export type AngleUnit = 'rad' | 'deg';
export type ExperienceLevel = 'student' | 'expert';

export interface UserSettings {
  themeMode: ThemeMode;
  accent: AccentColor;
  fontScale: FontScale;
  experienceLevel: ExperienceLevel;
  decimalPlaces: 2 | 4 | 6;
  angleUnit: AngleUnit;
  scientificNotation: boolean;
  showWordOfDay: boolean;
  speechRate: number;
  speechVoiceURI: string;
  startSection: AppSection;
  reduceMotion: boolean;
}

export interface CalcHistoryItem {
  latex: string;
  resultTex: string;
  numericVal?: number;
}

export interface HistoryItem {
  word: string;
  lang: LanguageCode;
  timestamp: number;
}

export interface SavedTranslation {
  id: string;
  sourceText: string;
  translatedText: string;
  sourceLang: LanguageCode;
  targetLang: LanguageCode;
  timestamp: number;
}

export interface WordDefinition {
  definition: string;
  examples: string[];
}

export interface WordMeaning {
  partOfSpeech: string;
  definitions: WordDefinition[];
  synonyms: string[];
  antonyms: string[];
}

export interface WordPhonetic {
  text?: string;
  audio?: string;
}

export interface DictionaryEntry {
  word: string;
  phonetic?: string | null;
  phonetics: WordPhonetic[];
  meanings: WordMeaning[];
}
