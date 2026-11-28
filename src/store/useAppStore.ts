import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  AppSection,
  HistoryItem,
  LanguageCode,
  SavedTranslation,
  UserSettings,
} from '@/types';

export const DEFAULT_SETTINGS: UserSettings = {
  themeMode: 'dark',
  accent: 'indigo',
  fontScale: 'normal',
  experienceLevel: 'student',
  decimalPlaces: 4,
  angleUnit: 'rad',
  scientificNotation: false,
  showWordOfDay: true,
  speechRate: 0.96,
};

interface AppState {
  activeSection: AppSection;
  language: LanguageCode;
  theme: 'light' | 'dark';
  settings: UserSettings;
  favorites: string[];
  history: HistoryItem[];
  savedTranslations: SavedTranslation[];
  sidebarOpen: boolean;
  commandOpen: boolean;
  requestedSearch: { word: string; nonce: number } | null;
  requestedTranslation: { text: string; sourceLang: LanguageCode; nonce: number } | null;

  setActiveSection: (section: AppSection) => void;
  setLanguage: (lang: LanguageCode) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  resetSettings: () => void;
  setSidebarOpen: (open: boolean) => void;
  setCommandOpen: (open: boolean) => void;

  toggleFavorite: (word: string) => boolean;
  removeFavorite: (word: string) => void;
  clearFavorites: () => void;

  addHistory: (word: string, lang: LanguageCode) => void;
  clearHistory: () => void;

  toggleSavedTranslation: (
    item: Omit<SavedTranslation, 'id' | 'timestamp'>
  ) => boolean;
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

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      activeSection: 'dictionary',
      language: 'en',
      theme: 'dark',
      settings: DEFAULT_SETTINGS,
      favorites: [],
      history: [],
      savedTranslations: [],
      sidebarOpen: false,
      commandOpen: false,
      requestedSearch: null,
      requestedTranslation: null,

      setActiveSection: (section) => set({ activeSection: section }),
      setLanguage: (language) => set({ language }),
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

      toggleFavorite: (word) => {
        const clean = word.trim();
        if (!clean) return false;
        const exists = get().favorites.some(
          (w) => w.toLowerCase() === clean.toLowerCase()
        );
        if (exists) {
          set((s) => ({
            favorites: s.favorites.filter(
              (w) => w.toLowerCase() !== clean.toLowerCase()
            ),
          }));
          return false;
        }
        set((s) => ({ favorites: [...s.favorites, clean] }));
        return true;
      },

      removeFavorite: (word) =>
        set((s) => ({
          favorites: s.favorites.filter(
            (w) => w.toLowerCase() !== word.toLowerCase()
          ),
        })),

      clearFavorites: () => set({ favorites: [] }),

      addHistory: (word, lang) => {
        const clean = word.trim();
        if (!clean) return;
        set((s) => {
          const filtered = s.history.filter(
            (h) => h.word.toLowerCase() !== clean.toLowerCase()
          );
          return {
            history: [
              { word: clean, lang, timestamp: Date.now() },
              ...filtered,
            ].slice(0, 50),
          };
        });
      },

      clearHistory: () => set({ history: [] }),

      toggleSavedTranslation: (item) => {
        const existing = get().savedTranslations.find(
          (t) =>
            t.sourceText.trim().toLowerCase() ===
              item.sourceText.trim().toLowerCase() &&
            t.sourceLang === item.sourceLang &&
            t.targetLang === item.targetLang
        );
        if (existing) {
          set((s) => ({
            savedTranslations: s.savedTranslations.filter(
              (t) => t.id !== existing.id
            ),
          }));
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

      removeSavedTranslation: (id) =>
        set((s) => ({
          savedTranslations: s.savedTranslations.filter((t) => t.id !== id),
        })),

      openWordInDictionary: (word, lang) =>
        set((s) => ({
          activeSection: 'dictionary',
          language: lang ?? s.language,
          sidebarOpen: false,
          requestedSearch: { word: word.trim(), nonce: Date.now() },
        })),

      clearRequestedSearch: () => set({ requestedSearch: null }),

      openInTranslator: (text, sourceLang) =>
        set({
          activeSection: 'translate',
          requestedTranslation: { text: text.trim(), sourceLang, nonce: Date.now() },
        }),

      clearRequestedTranslation: () => set({ requestedTranslation: null }),
    }),
    {
      name: 'solverx-storage-v3',
      partialize: (state) => ({
        language: state.language,
        theme: state.theme,
        settings: state.settings,
        favorites: state.favorites,
        history: state.history,
        savedTranslations: state.savedTranslations,
      }),
    }
  )
);
