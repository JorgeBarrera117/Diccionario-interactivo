import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  AppSection,
  HistoryItem,
  LanguageCode,
  SavedTranslation,
  UserSettings,
} from '@/types';

const SUPPORTED_LANGS: LanguageCode[] = ['es', 'en', 'fr', 'de', 'it', 'pt'];

function detectInitialLanguage(): LanguageCode {
  if (typeof navigator !== 'undefined' && navigator.language) {
    const base = navigator.language.slice(0, 2).toLowerCase() as LanguageCode;
    if (SUPPORTED_LANGS.includes(base)) return base;
  }
  return 'es';
}

export const DEFAULT_SETTINGS: UserSettings = {
  themeMode: 'system',
  accent: 'indigo',
  fontScale: 'normal',
  experienceLevel: 'student',
  decimalPlaces: 4,
  angleUnit: 'rad',
  scientificNotation: false,
  showWordOfDay: true,
  speechRate: 1.0,
};

interface AppState {
  activeSection: AppSection;
  language: LanguageCode;
  translateSourceLang: LanguageCode;
  translateTargetLang: LanguageCode;
  theme: 'light' | 'dark';
  settings: UserSettings;
  favorites: string[];
  favoriteLangs: Record<string, LanguageCode>;
  history: HistoryItem[];
  savedTranslations: SavedTranslation[];
  sidebarOpen: boolean;
  commandOpen: boolean;
  settingsOpen: boolean;
  requestedSearch: { word: string; nonce: number } | null;
  requestedTranslation: { text: string; sourceLang: LanguageCode; nonce: number } | null;

  setActiveSection: (section: AppSection) => void;
  setLanguage: (lang: LanguageCode) => void;
  setTranslatePair: (source: LanguageCode, target: LanguageCode) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  resetSettings: () => void;
  setSidebarOpen: (open: boolean) => void;
  setCommandOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;

  toggleFavorite: (word: string, lang?: LanguageCode) => boolean;
  removeFavorite: (word: string) => void;
  clearFavorites: () => void;

  addHistory: (word: string, lang: LanguageCode) => void;
  clearHistory: () => void;
  restoreHistory: (items: HistoryItem[]) => void;

  toggleSavedTranslation: (
    item: Omit<SavedTranslation, 'id' | 'timestamp'>
  ) => boolean;
  restoreSavedTranslation: (item: SavedTranslation) => void;
  removeSavedTranslation: (id: string) => void;

  openWordInDictionary: (word: string, lang?: LanguageCode) => void;
  clearRequestedSearch: () => void;
  openInTranslator: (text: string, sourceLang: LanguageCode) => void;
  clearRequestedTranslation: () => void;
}

function resolveTheme(mode: UserSettings['themeMode']): 'light' | 'dark' {
  if (mode === 'light' || mode === 'dark') return mode;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }
  return 'dark';
}

const initialLang = detectInitialLanguage();

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      activeSection: 'dictionary',
      language: initialLang,
      translateSourceLang: initialLang === 'en' ? 'en' : 'es',
      translateTargetLang: initialLang === 'en' ? 'es' : 'en',
      theme: resolveTheme(DEFAULT_SETTINGS.themeMode),
      settings: DEFAULT_SETTINGS,
      favorites: [],
      favoriteLangs: {},
      history: [],
      savedTranslations: [],
      sidebarOpen: false,
      commandOpen: false,
      settingsOpen: false,
      requestedSearch: null,
      requestedTranslation: null,

      setActiveSection: (section) => set({ activeSection: section, settingsOpen: false }),
      setLanguage: (language) => set({ language }),
      setTranslatePair: (translateSourceLang, translateTargetLang) =>
        set({ translateSourceLang, translateTargetLang }),
      setTheme: (theme) =>
        set((s) => ({
          theme,
          settings: { ...s.settings, themeMode: theme },
        })),
      toggleTheme: () =>
        set((s) => {
          const next = s.theme === 'light' ? 'dark' : 'light';
          return {
            theme: next,
            settings: { ...s.settings, themeMode: next },
          };
        }),
      updateSettings: (patch) =>
        set((s) => {
          const merged = { ...s.settings, ...patch };
          const nextTheme =
            patch.themeMode !== undefined
              ? resolveTheme(patch.themeMode)
              : s.theme;
          return { settings: merged, theme: nextTheme };
        }),
      resetSettings: () =>
        set({
          settings: DEFAULT_SETTINGS,
          theme: resolveTheme(DEFAULT_SETTINGS.themeMode),
        }),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      setCommandOpen: (commandOpen) => set({ commandOpen }),
      setSettingsOpen: (settingsOpen) => set({ settingsOpen, sidebarOpen: false }),

      toggleFavorite: (word, lang) => {
        const clean = word.trim();
        if (!clean) return false;
        const lower = clean.toLowerCase();
        const exists = get().favorites.some(
          (w) => w.toLowerCase() === lower
        );
        if (exists) {
          set((s) => {
            const nextLangs = { ...s.favoriteLangs };
            delete nextLangs[lower];
            return {
              favorites: s.favorites.filter((w) => w.toLowerCase() !== lower),
              favoriteLangs: nextLangs,
            };
          });
          return false;
        }
        const effectiveLang = lang ?? get().language;
        set((s) => ({
          favorites: [...s.favorites, clean],
          favoriteLangs: { ...s.favoriteLangs, [lower]: effectiveLang },
        }));
        return true;
      },

      removeFavorite: (word) =>
        set((s) => {
          const lower = word.toLowerCase();
          const nextLangs = { ...s.favoriteLangs };
          delete nextLangs[lower];
          return {
            favorites: s.favorites.filter((w) => w.toLowerCase() !== lower),
            favoriteLangs: nextLangs,
          };
        }),

      clearFavorites: () => set({ favorites: [], favoriteLangs: {} }),

      addHistory: (word, lang) => {
        const clean = word.trim();
        if (!clean) return;
        set((s) => {
          const filtered = s.history.filter(
            (h) => h.word.toLowerCase() !== clean.toLowerCase()
          );
          return {
            history: [{ word: clean, lang, timestamp: Date.now() }, ...filtered].slice(
              0,
              40
            ),
          };
        });
      },

      clearHistory: () => set({ history: [] }),

      restoreHistory: (items) => set({ history: items.slice(0, 40) }),

      toggleSavedTranslation: (item) => {
        const current = get().savedTranslations;
        const exists = current.find(
          (t) =>
            t.sourceText.trim().toLowerCase() === item.sourceText.trim().toLowerCase() &&
            t.sourceLang === item.sourceLang &&
            t.targetLang === item.targetLang
        );
        if (exists) {
          set({
            savedTranslations: current.filter((t) => t.id !== exists.id),
          });
          return false;
        }
        const entry: SavedTranslation = {
          ...item,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: Date.now(),
        };
        set((s) => ({
          savedTranslations: [entry, ...s.savedTranslations].slice(0, 100),
        }));
        return true;
      },

      restoreSavedTranslation: (item) =>
        set((s) => {
          if (s.savedTranslations.some((t) => t.id === item.id)) return s;
          return {
            savedTranslations: [item, ...s.savedTranslations].slice(0, 100),
          };
        }),

      removeSavedTranslation: (id) =>
        set((s) => ({
          savedTranslations: s.savedTranslations.filter((t) => t.id !== id),
        })),

      openWordInDictionary: (word, lang) =>
        set((s) => ({
          activeSection: 'dictionary',
          language: lang ?? s.language,
          sidebarOpen: false,
          settingsOpen: false,
          requestedSearch: { word: word.trim(), nonce: Date.now() },
        })),

      clearRequestedSearch: () => set({ requestedSearch: null }),

      openInTranslator: (text, sourceLang) =>
        set({
          activeSection: 'translate',
          settingsOpen: false,
          requestedTranslation: { text: text.trim(), sourceLang, nonce: Date.now() },
        }),

      clearRequestedTranslation: () => set({ requestedTranslation: null }),
    }),
    {
      name: 'solverx-storage-v3',
      partialize: (state) => ({
        language: state.language,
        translateSourceLang: state.translateSourceLang,
        translateTargetLang: state.translateTargetLang,
        theme: state.theme,
        settings: state.settings,
        favorites: state.favorites,
        favoriteLangs: state.favoriteLangs,
        history: state.history,
        savedTranslations: state.savedTranslations,
      }),
    }
  )
);
