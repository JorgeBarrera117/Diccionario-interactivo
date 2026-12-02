import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Search,
  Mic,
  MicOff,
  Volume2,
  Heart,
  Sparkles,
  AlertCircle,
  Loader2,
  X,
  ArrowLeft,
  ArrowRight,
  Languages,
  MoreVertical,
  Copy,
  Lightbulb,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Eye,
  Trash2,
  Check,
  RotateCcw,
  Trophy,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/store/useAppStore';
import {
  LANGUAGES,
  fetchDictionary,
  fetchWordImage,
  fetchWikiSuggestions,
  getDailyWord,
} from '@/services/dictionary';
import { getSuggestions } from '@/data/wordlist';
import {
  isVoiceSearchSupported,
  speakText,
  startVoiceRecognition,
} from '@/lib/speech';
import type { DictionaryEntry, LanguageCode } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ActionMenu,
  ActionMenuItem,
  ContentModal,
  DisclosureAccordion,
} from '@/components/ui/disclosure';
import { cn } from '@/lib/utils';

const POS_META: Record<
  string,
  { label: string; hint: string; variant: 'noun' | 'verb' | 'adj' | 'adv' | 'secondary' }
> = {
  noun: { label: 'Sustantivo', hint: 'personas, animales o cosas', variant: 'noun' },
  verb: { label: 'Verbo', hint: 'acciones o procesos', variant: 'verb' },
  adjective: { label: 'Adjetivo', hint: 'cualidades o características', variant: 'adj' },
  adverb: { label: 'Adverbio', hint: 'modo, lugar o tiempo', variant: 'adv' },
  preposition: { label: 'Preposición', hint: 'relaciona palabras', variant: 'secondary' },
  conjunction: { label: 'Conjunción', hint: 'une palabras u oraciones', variant: 'secondary' },
  pronoun: { label: 'Pronombre', hint: 'sustituye al nombre', variant: 'secondary' },
  interjection: { label: 'Interjección', hint: 'expresa emociones', variant: 'secondary' },
  determiner: { label: 'Determinante', hint: 'artículo o posesivo', variant: 'secondary' },
};

const QUICK_SAMPLES: Record<LanguageCode, string[]> = {
  en: ['serendipity', 'resilience', 'eloquent', 'luminous', 'algorithm'],
  es: ['perspicacia', 'resiliencia', 'efímero', 'armonía', 'libro'],
  fr: ['maison', 'amour', 'soleil', 'livre'],
  de: ['haus', 'liebe', 'sonne', 'buch'],
  it: ['casa', 'amore', 'sole', 'libro'],
  pt: ['casa', 'amor', 'sol', 'livro'],
};

const PLACEHOLDERS: Record<LanguageCode, string> = {
  en: 'Escribe una palabra en inglés...',
  es: 'Escribe una palabra en español...',
  fr: 'Escribe una palabra en francés...',
  de: 'Escribe una palabra en alemán...',
  it: 'Escribe una palabra en italiano...',
  pt: 'Escribe una palabra en portugués...',
};

export function DictionaryView() {
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const showWordOfDay = useAppStore((s) => s.settings.showWordOfDay);
  const speechRate = useAppStore((s) => s.settings.speechRate);
  const experienceLevel = useAppStore((s) => s.settings.experienceLevel);
  const favorites = useAppStore((s) => s.favorites);
  const favoriteLangs = useAppStore((s) => s.favoriteLangs);
  const favoriteEntries = useAppStore((s) => s.favoriteEntries);
  const history = useAppStore((s) => s.history);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const cacheFavoriteEntry = useAppStore((s) => s.cacheFavoriteEntry);
  const removeFavorite = useAppStore((s) => s.removeFavorite);
  const addHistory = useAppStore((s) => s.addHistory);
  const requestedSearch = useAppStore((s) => s.requestedSearch);
  const clearRequestedSearch = useAppStore((s) => s.clearRequestedSearch);
  const openInTranslator = useAppStore((s) => s.openInTranslator);

  const [query, setQuery] = useState('');
  const [entry, setEntry] = useState<DictionaryEntry | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(-1);

  const [dailyWord, setDailyWord] = useState(() => getDailyWord(language));
  const [dailyDef, setDailyDef] = useState('Cargando definición...');
  const [wodOpen, setWodOpen] = useState(false);

  // Dictionary Favorites & Study Flashcards dedicated workspace state
  const [favOpen, setFavOpen] = useState(false);
  const [favFilter, setFavFilter] = useState('');
  const [favLangFilter, setFavLangFilter] = useState<LanguageCode | 'all'>('all');
  const [favSort, setFavSort] = useState<'recent' | 'alpha'>('recent');
  const [studyMode, setStudyMode] = useState(false);
  const [studyDeck, setStudyDeck] = useState<string[]>([]);
  const [cardIdx, setCardIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [cardDef, setCardDef] = useState('');
  const [knownWords, setKnownWords] = useState<string[]>([]);
  const [reviewWords, setReviewWords] = useState<string[]>([]);
  const [studyDone, setStudyDone] = useState(false);

  // Dedicated saved-word reader inside Favorites (separate from Dictionary search)
  const [selectedFavWord, setSelectedFavWord] = useState<string | null>(null);
  const [favEntryLang, setFavEntryLang] = useState<LanguageCode>(language);
  const [favEntry, setFavEntry] = useState<DictionaryEntry | null>(null);
  const [favImageUrl, setFavImageUrl] = useState<string | null>(null);
  const [favImageFailed, setFavImageFailed] = useState(false);
  const [favLoading, setFavLoading] = useState(false);
  const [favError, setFavError] = useState<string | null>(null);

  const openFavoriteDetail = useCallback(
    async (rawWord: string, langOverride?: LanguageCode) => {
      const clean = rawWord.trim();
      if (!clean) return;
      const lower = clean.toLowerCase();
      const targetLang = langOverride ?? favoriteLangs[lower] ?? language;
      const cached = favoriteEntries[lower] ?? null;

      setStudyMode(false);
      setSelectedFavWord(clean);
      setFavEntryLang(targetLang);
      setFavError(null);
      setFavImageUrl(null);
      setFavImageFailed(false);

      // Show locally cached favorite immediately (100% offline-ready)
      if (cached) {
        setFavEntry(cached);
        setFavLoading(false);
      } else {
        setFavEntry(null);
        setFavLoading(true);
      }

      try {
        const [dictEntry, img] = await Promise.all([
          fetchDictionary(clean, targetLang),
          fetchWordImage(clean, targetLang),
        ]);
        setFavEntry(dictEntry);
        setFavImageUrl(img);
        cacheFavoriteEntry(clean, dictEntry);
      } catch (err) {
        if (!cached) {
          setFavEntry(null);
          const msg = err instanceof Error ? err.message : 'Error al cargar la definición.';
          if (
            msg.includes('404') ||
            msg.toLowerCase().includes('not found') ||
            msg.includes('no encontrada')
          ) {
            setFavError(`No se encontró "${clean}" en ${targetLang.toUpperCase()}.`);
          } else {
            setFavError(msg);
          }
        }
      } finally {
        setFavLoading(false);
      }
    },
    [language, favoriteLangs, favoriteEntries, cacheFavoriteEntry]
  );

  const favAvailableLangs = useMemo(() => {
    const set = new Set<LanguageCode>();
    favorites.forEach((w) => {
      set.add(favoriteLangs[w.toLowerCase()] ?? language);
    });
    return Array.from(set);
  }, [favorites, favoriteLangs, language]);

  const sortedFavorites = useMemo(() => {
    const base = favSort === 'recent' ? [...favorites].reverse() : [...favorites].sort((a, b) => a.localeCompare(b));
    if (favLangFilter === 'all') return base;
    return base.filter((w) => (favoriteLangs[w.toLowerCase()] ?? language) === favLangFilter);
  }, [favorites, favSort, favLangFilter, favoriteLangs, language]);

  const filteredFavorites = useMemo(
    () =>
      sortedFavorites.filter((w) =>
        w.toLowerCase().includes(favFilter.trim().toLowerCase())
      ),
    [sortedFavorites, favFilter]
  );

  const activeDeck = studyDeck.length > 0 ? studyDeck : sortedFavorites;
  const safeCardIdx = activeDeck.length > 0 ? Math.min(cardIdx, activeDeck.length - 1) : 0;
  const activeFlashWord = activeDeck[safeCardIdx] ?? '';
  const activeFlashLang =
    favoriteLangs[activeFlashWord.toLowerCase()] ?? language;

  const startStudySession = (deck: string[]) => {
    setStudyDeck(deck);
    setCardIdx(0);
    setRevealed(false);
    setKnownWords([]);
    setReviewWords([]);
    setStudyDone(false);
    setStudyMode(true);
  };

  const recordFlashcardOutcome = (known: boolean) => {
    if (!activeFlashWord) return;
    if (known) {
      setKnownWords((prev) => (prev.includes(activeFlashWord) ? prev : [...prev, activeFlashWord]));
    } else {
      setReviewWords((prev) => (prev.includes(activeFlashWord) ? prev : [...prev, activeFlashWord]));
    }
    if (safeCardIdx + 1 >= activeDeck.length) {
      setStudyDone(true);
      setRevealed(false);
    } else {
      setCardIdx(safeCardIdx + 1);
      setRevealed(false);
    }
  };

  useEffect(() => {
    if (!favOpen || !studyMode || !activeFlashWord || !revealed) return;
    const cached = favoriteEntries[activeFlashWord.toLowerCase()];
    const cachedDef = cached?.meanings[0]?.definitions[0]?.definition;
    if (cachedDef) {
      setCardDef(cachedDef);
      return;
    }
    let cancelled = false;
    setCardDef('Buscando definición...');
    fetchDictionary(activeFlashWord, activeFlashLang)
      .then((res) => {
        if (!cancelled) {
          cacheFavoriteEntry(activeFlashWord, res);
          setCardDef(
            res.meanings[0]?.definitions[0]?.definition || 'Sin definición disponible.'
          );
        }
      })
      .catch(() => {
        if (!cancelled) setCardDef('No se encontró definición en el idioma guardado.');
      });
    return () => {
      cancelled = true;
    };
  }, [favOpen, studyMode, activeFlashWord, activeFlashLang, revealed, favoriteEntries, cacheFavoriteEntry]);

  const [listening, setListening] = useState(false);
  const stopVoiceRef = useRef<(() => void) | null>(null);
  const queryCounterRef = useRef(0);
  const dropdownTimerRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const runSearch = useCallback(
    async (rawWord: string, langOverride?: LanguageCode) => {
      const clean = rawWord.trim();
      if (!clean) return;
      const targetLang = langOverride ?? language;

      setQuery(clean);
      setShowDropdown(false);
      setSuggestions([]);
      setSelectedIdx(-1);
      setError(null);
      setLoading(true);
      setImageFailed(false);
      setImageUrl(null);
      addHistory(clean, targetLang);

      try {
        const [dictEntry, img] = await Promise.all([
          fetchDictionary(clean, targetLang),
          fetchWordImage(clean, targetLang),
        ]);
        setEntry(dictEntry);
        setImageUrl(img);
      } catch (err) {
        setEntry(null);
        const msg = err instanceof Error ? err.message : 'Error al buscar la palabra.';
        if (
          msg.includes('404') ||
          msg.toLowerCase().includes('not found') ||
          msg.includes('no encontrada')
        ) {
          setError(`No se encontró "${clean}" en el diccionario (${targetLang.toUpperCase()}).`);
        } else {
          setError(msg);
        }
      } finally {
        setLoading(false);
      }
    },
    [language, addHistory]
  );

  useEffect(() => {
    if (requestedSearch?.word) {
      const targetWord = requestedSearch.word;
      clearRequestedSearch();
      setFavOpen(false);
      void runSearch(targetWord, language);
    }
  }, [requestedSearch, language, clearRequestedSearch, runSearch]);

  useEffect(() => {
    let cancelled = false;
    const word = getDailyWord(language);
    setDailyWord(word);
    setDailyDef('Cargando definición...');

    fetchDictionary(word, language)
      .then((res) => {
        if (cancelled) return;
        setDailyDef(
          res.meanings[0]?.definitions[0]?.definition || 'Sin definición disponible.'
        );
      })
      .catch(() => {
        if (!cancelled) setDailyDef('Explora esta palabra para ver su definición completa.');
      });

    return () => {
      cancelled = true;
    };
  }, [language]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const handleInputChange = (val: string) => {
    setQuery(val);
    const trimmed = val.trim();
    if (!trimmed) {
      setSuggestions([]);
      setShowDropdown(false);
      setEntry(null);
      setError(null);
      return;
    }

    const local = getSuggestions(trimmed, language);
    setSuggestions(local);
    setShowDropdown(local.length > 0);
    setSelectedIdx(-1);

    if (dropdownTimerRef.current) window.clearTimeout(dropdownTimerRef.current);
    const id = ++queryCounterRef.current;

    dropdownTimerRef.current = window.setTimeout(async () => {
      const remote = await fetchWikiSuggestions(trimmed, language);
      if (id !== queryCounterRef.current) return;
      const merged = [...new Set([...local, ...remote])].slice(0, 10);
      setSuggestions(merged);
      setShowDropdown(merged.length > 0);
    }, 280);
  };

  const handleVoiceToggle = () => {
    if (listening) {
      stopVoiceRef.current?.();
      setListening(false);
      return;
    }
    if (!isVoiceSearchSupported()) {
      toast.error('Tu navegador no soporta reconocimiento de voz.');
      return;
    }
    setListening(true);
    toast.info('Escuchando... pronuncia una palabra');
    stopVoiceRef.current = startVoiceRecognition(
      language,
      (transcript) => {
        setListening(false);
        void runSearch(transcript);
      },
      () => setListening(false),
      (msg) => {
        setListening(false);
        toast.error(msg);
      }
    );
  };

  const handlePronounce = (wordEntry: DictionaryEntry, langCode: LanguageCode = language) => {
    const audioUrl = wordEntry.phonetics.find((p) => p.audio)?.audio;
    if (audioUrl) {
      const audio = new Audio(audioUrl);
      audio.play().catch(() => {
        speakText(wordEntry.word, langCode, speechRate);
      });
      return;
    }
    const ok = speakText(wordEntry.word, langCode, speechRate);
    if (!ok) toast.error('Tu navegador no soporta síntesis de voz.');
  };

  const handleToggleFav = (
    word: string,
    langCode: LanguageCode = language,
    entryData?: DictionaryEntry
  ) => {
    const prevLang = favoriteLangs[word.toLowerCase()] ?? langCode;
    const prevEntry = favoriteEntries[word.toLowerCase()] ?? entryData;
    const added = toggleFavorite(word, langCode, entryData);
    if (added) {
      toast.success(`"${word}" guardada en favoritos (disponible offline)`);
    } else {
      toast.info(`"${word}" eliminada de favoritos`, {
        action: {
          label: 'Deshacer',
          onClick: () => {
            toggleFavorite(word, prevLang, prevEntry);
          },
        },
      });
    }
  };

  const isFav = (word: string) =>
    favorites.some((w) => w.toLowerCase() === word.toLowerCase());

  const currentLangObj = LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0];

  const renderWordEntryCard = (
    wordEntry: DictionaryEntry,
    imgSrc: string | null,
    imgBroken: boolean,
    onImgBroken: () => void,
    onRelatedClick: (relatedWord: string) => void,
    entryLang: LanguageCode = language
  ) => {
    const entryLangObj = LANGUAGES.find((l) => l.code === entryLang) ?? currentLangObj;
    return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border p-5 sm:p-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {wordEntry.word}
            </h1>
            <Badge>{entryLangObj.name}</Badge>
          </div>

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {wordEntry.phonetic && (
              <span className="font-mono text-sm">{wordEntry.phonetic}</span>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handlePronounce(wordEntry, entryLang)}
              className="h-9 gap-1.5 px-2.5 text-xs"
            >
              <Volume2 className="h-3.5 w-3.5 text-primary" />
              Escuchar
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant={isFav(wordEntry.word) ? 'secondary' : 'outline'}
            size="icon"
            onClick={() => handleToggleFav(wordEntry.word, entryLang, wordEntry)}
            aria-label={isFav(wordEntry.word) ? 'Quitar de favoritos' : 'Guardar en favoritos'}
            title={isFav(wordEntry.word) ? 'Guardada' : 'Guardar'}
          >
            <Heart
              className={cn(
                'h-4 w-4',
                isFav(wordEntry.word) && 'fill-rose-500 text-rose-500'
              )}
            />
          </Button>

          <ActionMenu
            align="right"
            widthClass="w-52"
            triggerLabel="Más acciones de palabra"
            trigger={
              <Button variant="outline" size="icon" title="Más acciones">
                <MoreVertical className="h-4 w-4" />
              </Button>
            }
          >
            {(close) => (
              <div className="space-y-0.5">
                <ActionMenuItem
                  icon={<Languages className="h-3.5 w-3.5 text-primary" />}
                  label="Traducir palabra"
                  onClick={() => {
                    close();
                    openInTranslator(wordEntry.word, entryLang);
                  }}
                />
                <ActionMenuItem
                  icon={<Copy className="h-3.5 w-3.5" />}
                  label="Copiar palabra"
                  onClick={() => {
                    close();
                    void navigator.clipboard.writeText(wordEntry.word);
                    toast.success('Palabra copiada');
                  }}
                />
              </div>
            )}
          </ActionMenu>
        </div>
      </div>

      <CardContent className="divide-y divide-border p-0">
        {wordEntry.meanings.map((meaning, mIdx) => {
          const posKey = meaning.partOfSpeech.toLowerCase().trim();
          const pos = POS_META[posKey] ?? {
            label: meaning.partOfSpeech || 'Definición',
            hint: '',
            variant: 'secondary' as const,
          };
          const hasRelated =
            meaning.synonyms.length > 0 || meaning.antonyms.length > 0;

          return (
            <section key={`${meaning.partOfSpeech}-${mIdx}`} className="space-y-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={pos.variant}>{pos.label}</Badge>
                {pos.hint && (
                  <span className="text-xs text-muted-foreground">{pos.hint}</span>
                )}
              </div>

              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                {mIdx === 0 && imgSrc && !imgBroken && (
                  <img
                    src={imgSrc}
                    alt={wordEntry.word}
                    loading="lazy"
                    onError={onImgBroken}
                    className="h-32 w-full shrink-0 rounded-xl border border-border object-cover sm:w-40"
                  />
                )}

                <ol className="flex-1 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-foreground">
                  {meaning.definitions.map((def, dIdx) => (
                    <li key={dIdx} className="space-y-1.5 pl-1">
                      <p>{def.definition}</p>
                      {def.examples.map((ex, eIdx) => (
                        <blockquote
                          key={eIdx}
                          className="border-l-2 border-primary/40 pl-3 text-xs italic text-muted-foreground"
                        >
                          “{ex}”
                        </blockquote>
                      ))}
                    </li>
                  ))}
                </ol>
              </div>

              {hasRelated && (
                <DisclosureAccordion
                  key={`${experienceLevel}-${wordEntry.word}-${mIdx}`}
                  defaultOpen={experienceLevel === 'student' && mIdx === 0}
                  title="Sinónimos y Antónimos"
                  badge={
                    <Badge variant="secondary" className="text-[10px]">
                      {meaning.synonyms.length + meaning.antonyms.length}
                    </Badge>
                  }
                  className="bg-muted/20"
                >
                  <div className="space-y-3">
                    {meaning.synonyms.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Sinónimos ({meaning.synonyms.length})
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {meaning.synonyms.map((syn) => (
                            <button
                              key={syn}
                              type="button"
                              onClick={() => onRelatedClick(syn)}
                              className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300 cursor-pointer"
                            >
                              {syn}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {meaning.antonyms.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Antónimos ({meaning.antonyms.length})
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {meaning.antonyms.map((ant) => (
                            <button
                              key={ant}
                              type="button"
                              onClick={() => onRelatedClick(ant)}
                              className="rounded-full border border-rose-500/25 bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-500/20 dark:text-rose-300 cursor-pointer"
                            >
                              {ant}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </DisclosureAccordion>
              )}
            </section>
          );
        })}
      </CardContent>
    </Card>
    );
  };

  /* Dedicated Full-Space Favorites & Study Sub-View inside Dictionary */
  if (favOpen) {
    const activeFavIndex = selectedFavWord
      ? sortedFavorites.findIndex(
          (w) => w.toLowerCase() === selectedFavWord.toLowerCase()
        )
      : -1;

    return (
      <div className="animate-section-in mx-auto max-w-5xl space-y-5">
        {/* Top Sub-View Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex flex-wrap items-center gap-3">
            {selectedFavWord ? (
              <Button
                variant="outline"
                size="sm"
                className="h-9 gap-1.5 rounded-xl text-xs"
                onClick={() => {
                  setSelectedFavWord(null);
                  setFavEntry(null);
                  setFavError(null);
                }}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Volver a Favoritos
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="h-9 gap-1.5 rounded-xl text-xs"
                onClick={() => {
                  setFavOpen(false);
                  setStudyMode(false);
                  setSelectedFavWord(null);
                }}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Volver al Diccionario
              </Button>
            )}

            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-base font-semibold text-foreground sm:text-lg">
                <Heart className="h-4 w-4 shrink-0 fill-rose-500 text-rose-500" />
                {selectedFavWord
                  ? selectedFavWord
                  : studyMode
                    ? 'Tarjetas de estudio'
                    : 'Palabras favoritas'}
              </h2>
              <p className="text-xs text-muted-foreground">
                {selectedFavWord
                  ? activeFavIndex >= 0
                    ? `Palabra guardada ${activeFavIndex + 1} de ${sortedFavorites.length}`
                    : 'Vista de lectura en Favoritos'
                  : studyMode && favorites.length > 0
                    ? `Tarjeta ${safeCardIdx + 1} de ${favorites.length}`
                    : `${favorites.length} ${favorites.length === 1 ? 'palabra guardada' : 'palabras guardadas'}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {selectedFavWord && sortedFavorites.length > 1 && activeFavIndex >= 0 && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1 rounded-xl text-xs"
                  onClick={() => {
                    const prev =
                      sortedFavorites[
                        (activeFavIndex - 1 + sortedFavorites.length) %
                          sortedFavorites.length
                      ];
                    void openFavoriteDetail(prev);
                  }}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Anterior</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1 rounded-xl text-xs"
                  onClick={() => {
                    const next =
                      sortedFavorites[
                        (activeFavIndex + 1) % sortedFavorites.length
                      ];
                    void openFavoriteDetail(next);
                  }}
                >
                  <span className="hidden sm:inline">Siguiente</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </>
            )}

            {!selectedFavWord && favorites.length > 0 && (
              <Button
                variant={studyMode ? 'default' : 'outline'}
                size="sm"
                className="h-9 gap-1.5 text-xs"
                onClick={() => {
                  if (studyMode) {
                    setStudyMode(false);
                    setStudyDone(false);
                  } else {
                    startStudySession(sortedFavorites);
                  }
                }}
              >
                <GraduationCap className="h-4 w-4" />
                {studyMode ? 'Ver lista completa' : 'Tarjetas de estudio'}
              </Button>
            )}
          </div>
        </div>

        {/* Dedicated Saved-Word Reader View (stays inside Favorites!) */}
        {selectedFavWord ? (
          <div className="mx-auto max-w-3xl space-y-4">
            {favLoading && (
              <Card>
                <CardContent className="flex items-center justify-center gap-3 py-16 text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  <span className="text-sm">Cargando significado de “{selectedFavWord}”...</span>
                </CardContent>
              </Card>
            )}

            {!favLoading && favError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{favError}</span>
              </div>
            )}

            {!favLoading &&
              favEntry &&
              renderWordEntryCard(
                favEntry,
                favImageUrl,
                favImageFailed,
                () => setFavImageFailed(true),
                (related) => void openFavoriteDetail(related, favEntryLang),
                favEntryLang
              )}
          </div>
        ) : favorites.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <Heart className="mx-auto mb-3 h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm font-medium text-foreground">
                Aún no tienes palabras favoritas
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Busca cualquier palabra en el Diccionario y pulsa el corazón para guardarla aquí.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => setFavOpen(false)}
              >
                Ir a buscar palabras
              </Button>
            </CardContent>
          </Card>
        ) : studyMode ? (
          studyDone ? (
            /* Peak-End Session Completion Summary */
            <Card className="mx-auto max-w-2xl">
              <CardContent className="space-y-6 p-6 text-center sm:p-10">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#34c759]/15 text-[#248a3d] dark:bg-[#30d158]/15 dark:text-[#30d158]">
                  <Trophy className="h-7 w-7" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-xl font-semibold tracking-tight text-foreground">
                    ¡Sesión completada!
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Repasaste {activeDeck.length}{' '}
                    {activeDeck.length === 1 ? 'palabra' : 'palabras'} ·{' '}
                    <strong className="font-semibold text-foreground">
                      {Math.round((knownWords.length / Math.max(1, activeDeck.length)) * 100)}% dominadas
                    </strong>
                  </p>
                </div>

                <div className="mx-auto grid max-w-sm grid-cols-2 gap-3">
                  <div className="rounded-[12px] border border-border bg-muted/45 p-3">
                    <div className="font-mono text-2xl font-bold text-[#248a3d] dark:text-[#30d158]">
                      {knownWords.length}
                    </div>
                    <div className="text-xs text-muted-foreground">Dominadas</div>
                  </div>
                  <div className="rounded-[12px] border border-border bg-muted/45 p-3">
                    <div className="font-mono text-2xl font-bold text-[#c95f00] dark:text-[#ff9f0a]">
                      {reviewWords.length}
                    </div>
                    <div className="text-xs text-muted-foreground">Por repasar</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {reviewWords.length > 0 && (
                    <Button onClick={() => startStudySession(reviewWords)}>
                      <RotateCcw className="h-4 w-4" />
                      Repasar {reviewWords.length} pendientes
                    </Button>
                  )}
                  <Button
                    variant={reviewWords.length > 0 ? 'outline' : 'default'}
                    onClick={() => startStudySession(sortedFavorites)}
                  >
                    <RotateCcw className="h-4 w-4" />
                    Practicar todo de nuevo
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setStudyMode(false);
                      setStudyDone(false);
                    }}
                  >
                    Volver a la lista
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="mx-auto max-w-2xl">
              <CardContent className="space-y-6 p-6 text-center sm:p-10">
                {/* Progress Strip (Peak-End visibility) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <span className="font-medium text-foreground">
                        Tarjeta {safeCardIdx + 1} de {activeDeck.length}
                      </span>
                      <Badge variant="secondary" className="font-mono text-[10px] uppercase">
                        {activeFlashLang}
                      </Badge>
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => speakText(activeFlashWord, activeFlashLang, speechRate)}
                    >
                      <Volume2 className="h-3.5 w-3.5 text-primary" />
                      Escuchar
                    </Button>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-300"
                      style={{
                        width: `${Math.round(((safeCardIdx + (revealed ? 0.5 : 0)) / Math.max(1, activeDeck.length)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="py-5">
                  <div className="font-serif text-4xl font-semibold text-foreground sm:text-5xl">
                    {activeFlashWord}
                  </div>
                  {revealed ? (
                    <p className="mx-auto mt-6 max-w-lg rounded-[14px] border border-border bg-muted/45 p-5 text-sm leading-relaxed text-foreground sm:text-base">
                      {cardDef}
                    </p>
                  ) : (
                    <p className="mt-4 text-xs text-muted-foreground">
                      Intenta recordar su significado antes de revelar la definición.
                    </p>
                  )}
                </div>

                {!revealed ? (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Button
                      variant="outline"
                      disabled={safeCardIdx === 0}
                      onClick={() => {
                        setCardIdx((i) => Math.max(0, i - 1));
                        setRevealed(false);
                      }}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Anterior
                    </Button>
                    <Button onClick={() => setRevealed(true)}>
                      <Eye className="h-4 w-4" />
                      Revelar definición
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Button
                      variant="outline"
                      onClick={() => recordFlashcardOutcome(false)}
                    >
                      <RotateCcw className="h-4 w-4 text-[#c95f00] dark:text-[#ff9f0a]" />
                      Repasar luego
                    </Button>
                    <Button onClick={() => recordFlashcardOutcome(true)}>
                      <Check className="h-4 w-4" />
                      ¡La sabía!
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="relative min-w-0 flex-1 max-w-md">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={favFilter}
                  onChange={(e) => setFavFilter(e.target.value)}
                  placeholder="Filtrar palabras guardadas..."
                  className="h-10 pl-10 pr-9"
                />
                {favFilter && (
                  <button
                    type="button"
                    onClick={() => setFavFilter('')}
                    aria-label="Limpiar filtro"
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Serial Position / Recency Segmented Sort */}
              <div className="inline-flex rounded-[10px] bg-muted/85 p-0.5 text-xs dark:bg-[#141416]">
                <button
                  type="button"
                  onClick={() => setFavSort('recent')}
                  className={cn(
                    'rounded-[8px] px-3 py-1.5 font-medium transition-colors cursor-pointer',
                    favSort === 'recent'
                      ? 'bg-card text-foreground shadow-[var(--apple-shadow-card)] dark:bg-[#3a3a3c]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Recientes
                </button>
                <button
                  type="button"
                  onClick={() => setFavSort('alpha')}
                  className={cn(
                    'rounded-[8px] px-3 py-1.5 font-medium transition-colors cursor-pointer',
                    favSort === 'alpha'
                      ? 'bg-card text-foreground shadow-[var(--apple-shadow-card)] dark:bg-[#3a3a3c]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  A–Z
                </button>
              </div>
            </div>

            {favAvailableLangs.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFavLangFilter('all')}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                    favLangFilter === 'all'
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground'
                  )}
                >
                  Todos ({favorites.length})
                </button>
                {favAvailableLangs.map((code) => {
                  const langObj = LANGUAGES.find((l) => l.code === code);
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setFavLangFilter(code)}
                      className={cn(
                        'rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                        favLangFilter === code
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {langObj ? `${langObj.short} · ${langObj.name}` : code.toUpperCase()}
                    </button>
                  );
                })}
              </div>
            )}

            {filteredFavorites.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-sm text-muted-foreground">
                  No hay palabras que coincidan con “{favFilter}”.
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredFavorites.map((word) => {
                  const wordLang = favoriteLangs[word.toLowerCase()] ?? language;
                  return (
                    <Card
                      key={word}
                      className="group transition-colors hover:border-foreground/20"
                    >
                      <CardContent className="flex items-center justify-between gap-2 p-4">
                        <button
                          type="button"
                          onClick={() => void openFavoriteDetail(word, wordLang)}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <span className="truncate font-serif text-lg font-semibold text-foreground transition-colors group-hover:text-primary">
                              {word}
                            </span>
                            <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-muted-foreground">
                              {wordLang}
                            </span>
                          </div>
                          <span className="text-[11px] text-muted-foreground">
                            Ver significado →
                          </span>
                        </button>

                        <div className="flex shrink-0 items-center gap-0.5">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => speakText(word, wordLang, speechRate)}
                            title="Escuchar"
                          >
                            <Volume2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setFavOpen(false);
                              openInTranslator(word, wordLang);
                            }}
                            title="Traducir"
                          >
                            <Languages className="h-4 w-4 text-primary" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="hover:text-red-500"
                            onClick={() => {
                              removeFavorite(word);
                              toast.info(`"${word}" eliminada de favoritos`, {
                                action: {
                                  label: 'Deshacer',
                                  onClick: () => toggleFavorite(word, wordLang),
                                },
                              });
                            }}
                            title="Eliminar"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="animate-section-in mx-auto max-w-3xl space-y-5">
      {/* Primary Typing Hero: Search Bar */}
      <div ref={containerRef} className="space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (selectedIdx >= 0 && suggestions[selectedIdx]) {
              void runSearch(suggestions[selectedIdx]);
            } else {
              void runSearch(query);
            }
          }}
          className="flex flex-col gap-2 sm:flex-row sm:items-stretch"
        >
          {/* Custom Cross-Platform Language Selector (zero OS select glitches) */}
          <ActionMenu
            align="left"
            widthClass="w-52"
            className="w-full sm:w-42 shrink-0"
            triggerLabel="Idioma del diccionario"
            trigger={
              <span className="flex h-11 w-full items-center justify-between gap-2 rounded-[14px] border border-border bg-card px-3.5 text-sm font-medium text-foreground shadow-[var(--apple-shadow-card)] transition-colors hover:bg-muted/70 sm:h-14">
                <span className="truncate">
                  <span className="font-mono text-xs font-semibold text-primary">
                    {currentLangObj.short}
                  </span>{' '}
                  · {currentLangObj.native}
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
              </span>
            }
          >
            {(close) => (
              <div className="space-y-0.5">
                {LANGUAGES.map((l) => (
                  <ActionMenuItem
                    key={l.code}
                    label={`${l.short} · ${l.native}`}
                    hint={l.name}
                    active={l.code === language}
                    onClick={() => {
                      setLanguage(l.code);
                      setEntry(null);
                      setError(null);
                      close();
                    }}
                  />
                ))}
              </div>
            )}
          </ActionMenu>

          <div className="relative min-w-0 flex-1">
            <div className="flex h-12 w-full items-center rounded-2xl border border-border bg-card px-3 shadow-2xs transition-all focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/25 sm:h-14 sm:px-4">
              <Search className="h-4 w-4 shrink-0 text-muted-foreground sm:h-4.5 sm:w-4.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => handleInputChange(e.target.value)}
                onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
                onKeyDown={(e) => {
                  if (!showDropdown || suggestions.length === 0) return;
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setSelectedIdx((prev) => Math.min(prev + 1, suggestions.length - 1));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setSelectedIdx((prev) => Math.max(prev - 1, -1));
                  } else if (e.key === 'Escape') {
                    setShowDropdown(false);
                  }
                }}
                placeholder={PLACEHOLDERS[language]}
                autoComplete="off"
                className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none sm:px-3 sm:text-base"
              />

              {query && (
                <button
                  type="button"
                  onClick={() => handleInputChange('')}
                  aria-label="Limpiar búsqueda"
                  className="shrink-0 rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={handleVoiceToggle}
                aria-label="Buscar por voz"
                title="Buscar por voz"
                className={cn(
                  'ml-0.5 shrink-0 rounded-xl p-2 transition-colors cursor-pointer sm:ml-1',
                  listening
                    ? 'animate-pulse bg-red-500/15 text-red-600 dark:text-red-400'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>

              <Button type="submit" size="sm" className="ml-1 shrink-0 rounded-xl px-3 sm:ml-1.5 sm:px-4">
                Buscar
              </Button>
            </div>

            {/* Autocomplete Dropdown anchored directly under search input */}
            {showDropdown && suggestions.length > 0 && (
              <ul
                role="listbox"
                className="absolute top-full right-0 left-0 z-30 mt-1.5 max-h-64 overflow-y-auto rounded-[14px] border border-border bg-[var(--bg-menu)] p-1.5 shadow-[var(--apple-shadow-menu)]"
              >
                {suggestions.map((word, idx) => (
                  <li key={word}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        void runSearch(word);
                      }}
                      className={cn(
                        'flex w-full items-center justify-between rounded-[9px] px-3 py-2 text-left text-[13px] transition-colors cursor-pointer',
                        idx === selectedIdx
                          ? 'bg-primary text-primary-foreground font-medium'
                          : 'text-foreground hover:bg-muted'
                      )}
                    >
                      <span className="truncate">{word}</span>
                      <ArrowRight
                        className={cn(
                          'h-3.5 w-3.5 shrink-0',
                          idx === selectedIdx ? 'text-primary-foreground/80' : 'text-muted-foreground'
                        )}
                      />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </form>

        {/* Compact Progressive-Disclosure Action Bar */}
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            {showWordOfDay && (
              <button
                type="button"
                onClick={() => setWodOpen(true)}
                className="inline-flex h-8 max-w-[165px] items-center gap-1.5 rounded-[9px] border border-border bg-card px-2.5 text-xs font-medium text-foreground shadow-[var(--apple-shadow-card)] transition-colors active:scale-[0.98] hover:bg-muted/70 sm:max-w-none cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span className="hidden text-muted-foreground sm:inline">Palabra del día:</span>
                <span className="truncate font-serif font-semibold text-foreground">{dailyWord}</span>
              </button>
            )}

            <ActionMenu
              align="left"
              widthClass="w-56"
              triggerLabel="Palabras sugeridas"
              trigger={
                <span className="inline-flex h-8 items-center gap-1 rounded-[9px] border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground cursor-pointer">
                  <Lightbulb className="h-3.5 w-3.5 text-primary" />
                  <span className="hidden sm:inline">Sugerencias ({currentLangObj.short})</span>
                  <span className="sm:hidden">{currentLangObj.short}</span>
                </span>
              }
            >
              {(close) => (
                <div className="space-y-0.5">
                  <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Ejemplos en {currentLangObj.name}
                  </div>
                  {QUICK_SAMPLES[language].map((sample) => (
                    <ActionMenuItem
                      key={sample}
                      icon={<BookOpen className="h-3.5 w-3.5 text-primary" />}
                      label={sample}
                      onClick={() => {
                        close();
                        void runSearch(sample);
                      }}
                    />
                  ))}
                </div>
              )}
            </ActionMenu>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setStudyMode(false);
              setStudyDone(false);
              setRevealed(false);
              setSelectedFavWord(null);
              setFavOpen(true);
            }}
            className="h-8 shrink-0 gap-1 px-2.5 text-xs"
          >
            <Heart
              className={cn(
                'h-3.5 w-3.5',
                favorites.length > 0 ? 'fill-rose-500 text-rose-500' : 'text-primary'
              )}
            />
            Favoritos
            {favorites.length > 0 && (
              <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                {favorites.length}
              </Badge>
            )}
          </Button>
        </div>

      </div>

      {/* Loading State */}
      {loading && (
        <Card>
          <CardContent className="flex items-center justify-center gap-3 py-14 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span className="text-sm">Consultando definición...</span>
          </CardContent>
        </Card>
      )}

      {/* Error State */}
      {!loading && error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[14px] border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Word Result */}
      {!loading &&
        entry &&
        renderWordEntryCard(
          entry,
          imageUrl,
          imageFailed,
          () => setImageFailed(true),
          (related) => void runSearch(related)
        )}

      {/* Actionable Empty State (Active User + Pareto + Recognition) */}
      {!loading && !entry && !error && (
        <div className="space-y-5 py-8 text-center">
          <div>
            <Search className="mx-auto mb-2 h-6 w-6 text-muted-foreground/50" />
            <p className="text-sm font-medium text-foreground">
              Escribe o toca una palabra en {currentLangObj.name}
            </p>
          </div>

          {history.length > 0 && (
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <Clock className="h-3 w-3 text-primary" />
                Recientes
              </div>
              <div className="flex flex-wrap justify-center gap-1.5">
                {history.slice(0, 5).map((item) => (
                  <button
                    key={`${item.word}-${item.timestamp}`}
                    type="button"
                    onClick={() => {
                      if (item.lang !== language) setLanguage(item.lang);
                      void runSearch(item.word, item.lang);
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-muted/70 active:scale-[0.98] cursor-pointer"
                  >
                    <span>{item.word}</span>
                    <span className="font-mono text-[10px] uppercase text-muted-foreground">
                      {item.lang}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <Lightbulb className="h-3 w-3 text-primary" />
              Probar ahora
            </div>
            <div className="flex flex-wrap justify-center gap-1.5">
              {QUICK_SAMPLES[language].slice(0, 4).map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => void runSearch(sample)}
                  className="inline-flex h-9 items-center rounded-full border border-border bg-muted/50 px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-muted active:scale-[0.98] cursor-pointer"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Word of the Day Modal */}
      <ContentModal
        open={wodOpen}
        onClose={() => setWodOpen(false)}
        title={language === 'es' ? 'Palabra del día' : 'Word of the Day'}
        subtitle={`Idioma activo: ${currentLangObj.name}`}
        icon={<Sparkles className="h-4 w-4" />}
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-serif text-3xl font-semibold text-foreground">
                {dailyWord}
              </h3>
              <button
                type="button"
                onClick={() => speakText(dailyWord, language, speechRate)}
                className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Escuchar pronunciación
              </button>
            </div>
            <Button
              variant={isFav(dailyWord) ? 'secondary' : 'outline'}
              size="icon"
              onClick={() => handleToggleFav(dailyWord)}
              aria-label="Guardar palabra del día"
            >
              <Heart
                className={cn(
                  'h-4 w-4',
                  isFav(dailyWord) && 'fill-rose-500 text-rose-500'
                )}
              />
            </Button>
          </div>

          <p className="rounded-xl border border-border bg-muted/30 p-4 text-sm leading-relaxed text-foreground">
            {dailyDef}
          </p>

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setWodOpen(false);
                openInTranslator(dailyWord, language);
              }}
            >
              <Languages className="h-3.5 w-3.5" />
              Traducir
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setWodOpen(false);
                void runSearch(dailyWord);
              }}
            >
              Ver definición completa
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </ContentModal>
    </div>
  );
}
