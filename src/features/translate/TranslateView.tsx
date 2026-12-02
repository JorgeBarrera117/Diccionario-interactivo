import { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Copy,
  Check,
  Heart,
  Volume2,
  X,
  Languages,
  AlertCircle,
  Trash2,
  MoreVertical,
  ChevronDown,
  Search,
  ClipboardPaste,
  Mic,
  MicOff,
  BookOpen,
} from 'lucide-react';
import { toast } from 'sonner';
import { LANGUAGES } from '@/services/dictionary';
import { translateText } from '@/services/translate';
import {
  isVoiceSearchSupported,
  speakText,
  startVoiceRecognition,
} from '@/lib/speech';
import { useAppStore } from '@/store/useAppStore';
import type { LanguageCode } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ActionMenu, ActionMenuItem } from '@/components/ui/disclosure';
import { cn } from '@/lib/utils';

const QUICK_PAIRS: Array<{ src: LanguageCode; tgt: LanguageCode; label: string }> = [
  { src: 'en', tgt: 'es', label: 'Inglés → Español' },
  { src: 'es', tgt: 'en', label: 'Español → Inglés' },
  { src: 'es', tgt: 'fr', label: 'Español → Francés' },
  { src: 'es', tgt: 'pt', label: 'Español → Portugués' },
  { src: 'de', tgt: 'es', label: 'Alemán → Español' },
  { src: 'it', tgt: 'es', label: 'Italiano → Español' },
];

export function TranslateView() {
  const sourceLang = useAppStore((s) => s.translateSourceLang);
  const targetLang = useAppStore((s) => s.translateTargetLang);
  const setTranslatePair = useAppStore((s) => s.setTranslatePair);
  const setSourceLang = (next: LanguageCode) => setTranslatePair(next, targetLang);
  const setTargetLang = (next: LanguageCode) => setTranslatePair(sourceLang, next);

  const [sourceText, setSourceText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [savedFilter, setSavedFilter] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [listening, setListening] = useState(false);
  const stopVoiceRef = useRef<(() => void) | null>(null);

  const savedTranslations = useAppStore((s) => s.savedTranslations);
  const toggleSavedTranslation = useAppStore((s) => s.toggleSavedTranslation);
  const restoreSavedTranslation = useAppStore((s) => s.restoreSavedTranslation);
  const removeSavedTranslation = useAppStore((s) => s.removeSavedTranslation);
  const requestedTranslation = useAppStore((s) => s.requestedTranslation);
  const clearRequestedTranslation = useAppStore((s) => s.clearRequestedTranslation);
  const openWordInDictionary = useAppStore((s) => s.openWordInDictionary);
  const speechRate = useAppStore((s) => s.settings.speechRate);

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
    toast.info('Escuchando... dicta el texto a traducir');
    stopVoiceRef.current = startVoiceRecognition(
      sourceLang,
      (transcript) => {
        setListening(false);
        setSourceText((prev) =>
          prev.trim() ? `${prev.trim()} ${transcript}`.slice(0, 5000) : transcript.slice(0, 5000)
        );
      },
      () => setListening(false),
      (msg) => {
        setListening(false);
        toast.error(msg);
      }
    );
  };

  const singleTranslatedWord = useMemo(() => {
    const clean = translatedText.trim();
    if (!clean || clean.includes(' ') || clean.includes('\n') || clean.length > 36) {
      return null;
    }
    return clean.replace(/[.,;:!?¡¿"'()]/g, '');
  }, [translatedText]);

  const filteredSaved = useMemo(() => {
    const q = savedFilter.trim().toLowerCase();
    if (!q) return savedTranslations;
    return savedTranslations.filter(
      (t) =>
        t.sourceText.toLowerCase().includes(q) ||
        t.translatedText.toLowerCase().includes(q)
    );
  }, [savedTranslations, savedFilter]);

  useEffect(() => {
    if (requestedTranslation?.text) {
      const nextTarget = requestedTranslation.sourceLang === 'es' ? 'en' : 'es';
      setTranslatePair(requestedTranslation.sourceLang, nextTarget);
      setSourceText(requestedTranslation.text);
      setSavedOpen(false);
      clearRequestedTranslation();
    }
  }, [requestedTranslation, clearRequestedTranslation, setTranslatePair]);

  const wordCount = sourceText.trim()
    ? sourceText.trim().split(/\s+/).length
    : 0;

  useEffect(() => {
    const trimmed = sourceText.trim();
    if (!trimmed) {
      setTranslatedText('');
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    const timer = window.setTimeout(async () => {
      try {
        const res = await translateText(trimmed, sourceLang, targetLang);
        if (!cancelled) setTranslatedText(res);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Error al traducir.');
          setTranslatedText('');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 480);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [sourceText, sourceLang, targetLang]);

  const handleSwap = () => {
    const nextSrc = targetLang;
    const nextTgt = sourceLang;
    setTranslatePair(nextSrc, nextTgt);
    if (translatedText && !error) {
      setSourceText(translatedText);
    }
  };

  const handleCopy = async () => {
    if (!translatedText) return;
    await navigator.clipboard.writeText(translatedText);
    setCopied(true);
    toast.success('Traducción copiada al portapapeles');
    window.setTimeout(() => setCopied(false), 1800);
  };

  const isCurrentSaved = savedTranslations.some(
    (t) =>
      t.sourceText.trim().toLowerCase() === sourceText.trim().toLowerCase() &&
      t.sourceLang === sourceLang &&
      t.targetLang === targetLang
  );

  const handleToggleSave = () => {
    if (!sourceText.trim() || !translatedText) return;
    const added = toggleSavedTranslation({
      sourceText: sourceText.trim(),
      translatedText,
      sourceLang,
      targetLang,
    });
    if (added) toast.success('Traducción guardada');
    else toast.info('Traducción eliminada de guardadas');
  };

  /* Dedicated Full-Space Saved Translations Sub-View inside Translator */
  if (savedOpen) {
    return (
      <div className="animate-section-in mx-auto max-w-5xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 rounded-xl text-xs"
              onClick={() => setSavedOpen(false)}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver al Traductor
            </Button>
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-base font-semibold text-foreground sm:text-lg">
                <Heart className="h-4 w-4 shrink-0 fill-rose-500 text-rose-500" />
                Traducciones favoritas
              </h2>
              <p className="text-xs text-muted-foreground">
                {savedTranslations.length}{' '}
                {savedTranslations.length === 1
                  ? 'traducción guardada'
                  : 'traducciones guardadas'}
              </p>
            </div>
          </div>
        </div>

        {savedTranslations.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <Heart className="mx-auto mb-3 h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm font-medium text-foreground">
                Aún no tienes traducciones favoritas
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Pulsa el corazón en cualquier traducción para guardarla y consultarla aquí incluso sin internet.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => setSavedOpen(false)}
              >
                Ir al Traductor
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={savedFilter}
                onChange={(e) => setSavedFilter(e.target.value)}
                placeholder="Buscar en tus traducciones guardadas..."
                className="h-11 pl-10 pr-9"
              />
              {savedFilter && (
                <button
                  type="button"
                  onClick={() => setSavedFilter('')}
                  aria-label="Limpiar filtro"
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {filteredSaved.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-sm text-muted-foreground">
                  No hay traducciones que coincidan con “{savedFilter}”.
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3.5 md:grid-cols-2">
                {filteredSaved.map((item) => {
                  const isLong =
                    item.sourceText.length > 140 || item.translatedText.length > 140;
                  const expanded = Boolean(expandedIds[item.id]);
                  return (
                    <Card
                      key={item.id}
                      className="flex flex-col justify-between transition-colors hover:border-foreground/20"
                    >
                      <CardContent className="flex h-full flex-col justify-between gap-3.5 p-4 sm:p-5">
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant="secondary" className="font-mono text-[10px] uppercase">
                              {item.sourceLang} → {item.targetLang}
                            </Badge>
                            <button
                              type="button"
                              onClick={() => {
                                setTranslatePair(item.sourceLang, item.targetLang);
                                setSourceText(item.sourceText);
                                setSavedOpen(false);
                              }}
                              className="text-xs font-medium text-primary hover:underline cursor-pointer"
                            >
                              Cargar en traductor →
                            </button>
                          </div>
                          <p
                            className={cn(
                              'whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground',
                              !expanded && 'line-clamp-3'
                            )}
                          >
                            {item.sourceText}
                          </p>
                          <p
                            className={cn(
                              'whitespace-pre-wrap border-t border-border/60 pt-2 text-sm font-medium leading-relaxed text-foreground',
                              !expanded && 'line-clamp-3'
                            )}
                          >
                            {item.translatedText}
                          </p>
                          {isLong && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedIds((prev) => ({
                                  ...prev,
                                  [item.id]: !expanded,
                                }))
                              }
                              className="text-xs font-medium text-primary hover:underline cursor-pointer"
                            >
                              {expanded ? 'Ver menos' : 'Ver texto completo'}
                            </button>
                          )}
                        </div>

                        <div className="flex items-center justify-end gap-1 border-t border-border/60 pt-2.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-9 gap-1 text-xs"
                            onClick={() =>
                              speakText(item.translatedText, item.targetLang, speechRate)
                            }
                            title="Escuchar traducción"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            Escuchar
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-9 gap-1 text-xs"
                            onClick={() => {
                              void navigator.clipboard.writeText(item.translatedText);
                              toast.success('Traducción copiada');
                            }}
                            title="Copiar traducción"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            Copiar
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="hover:text-red-500"
                            onClick={() => {
                              const backup = item;
                              removeSavedTranslation(item.id);
                              toast.info('Traducción eliminada', {
                                action: {
                                  label: 'Deshacer',
                                  onClick: () => restoreSavedTranslation(backup),
                                },
                              });
                            }}
                            title="Eliminar"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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
    <div className="animate-section-in mx-auto max-w-5xl space-y-3">
      {/* Compact Top Utility Strip */}
      <div className="flex items-center justify-between gap-1.5">
        <ActionMenu
          align="left"
          widthClass="w-56"
          triggerLabel="Pares frecuentes de idiomas"
          trigger={
            <span className="inline-flex h-8 items-center gap-1 rounded-[9px] border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground cursor-pointer">
              <Languages className="h-3.5 w-3.5 text-primary" />
              <span className="sm:hidden">Pares</span>
              <span className="hidden sm:inline">Pares frecuentes</span>
              <ChevronDown className="h-3 w-3" />
            </span>
          }
        >
          {(close) => (
            <div className="space-y-0.5">
              {QUICK_PAIRS.map((pair) => {
                const active = sourceLang === pair.src && targetLang === pair.tgt;
                return (
                  <ActionMenuItem
                    key={pair.label}
                    label={pair.label}
                    active={active}
                    onClick={() => {
                      setTranslatePair(pair.src, pair.tgt);
                      close();
                    }}
                  />
                );
              })}
            </div>
          )}
        </ActionMenu>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setSavedOpen(true)}
          className="h-8 gap-1 px-2.5 text-xs"
        >
          <Heart
            className={cn(
              'h-3.5 w-3.5',
              savedTranslations.length > 0
                ? 'fill-rose-500 text-rose-500'
                : 'text-primary'
            )}
          />
          Favoritos
          {savedTranslations.length > 0 && (
            <Badge variant="secondary" className="h-4 px-1 text-[10px]">
              {savedTranslations.length}
            </Badge>
          )}
        </Button>
      </div>

      {/* Hero Two-Pane Translator */}
      <Card>
        <div className="flex items-center justify-between gap-1.5 rounded-t-[16px] border-b border-border bg-muted/40 px-2.5 py-2 sm:px-4 sm:py-2.5">
          {(() => {
            const srcObj = LANGUAGES.find((l) => l.code === sourceLang) ?? LANGUAGES[0];
            const tgtObj = LANGUAGES.find((l) => l.code === targetLang) ?? LANGUAGES[1];
            return (
              <>
                <ActionMenu
                  align="left"
                  widthClass="w-48"
                  className="min-w-0 flex-1 sm:flex-none sm:w-44"
                  triggerLabel="Idioma de origen"
                  trigger={
                    <span className="flex h-9 w-full items-center justify-between gap-1.5 rounded-[10px] border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted/70 sm:h-10 sm:px-3 sm:text-sm">
                      <span className="truncate">
                        <span className="font-mono text-[11px] font-semibold text-primary">
                          {srcObj.short}
                        </span>{' '}
                        · {srcObj.name}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    </span>
                  }
                >
                  {(close) => (
                    <div className="space-y-0.5">
                      {LANGUAGES.map((l) => (
                        <ActionMenuItem
                          key={l.code}
                          label={`${l.short} · ${l.name}`}
                          active={l.code === sourceLang}
                          onClick={() => {
                            setSourceLang(l.code);
                            close();
                          }}
                        />
                      ))}
                    </div>
                  )}
                </ActionMenu>

                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 shrink-0 sm:h-10 sm:w-10"
                  onClick={handleSwap}
                  aria-label="Intercambiar idiomas"
                  title="Intercambiar idiomas"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                </Button>

                <ActionMenu
                  align="right"
                  widthClass="w-48"
                  className="min-w-0 flex-1 sm:flex-none sm:w-44"
                  triggerLabel="Idioma de destino"
                  trigger={
                    <span className="flex h-9 w-full items-center justify-between gap-1.5 rounded-[10px] border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted/70 sm:h-10 sm:px-3 sm:text-sm">
                      <span className="truncate">
                        <span className="font-mono text-[11px] font-semibold text-primary">
                          {tgtObj.short}
                        </span>{' '}
                        · {tgtObj.name}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    </span>
                  }
                >
                  {(close) => (
                    <div className="space-y-0.5">
                      {LANGUAGES.map((l) => (
                        <ActionMenuItem
                          key={l.code}
                          label={`${l.short} · ${l.name}`}
                          active={l.code === targetLang}
                          onClick={() => {
                            setTargetLang(l.code);
                            close();
                          }}
                        />
                      ))}
                    </div>
                  )}
                </ActionMenu>
              </>
            );
          })()}
        </div>

        <div className="grid divide-y divide-border md:grid-cols-2 md:divide-x md:divide-y-0">
          {/* Source Typing Area */}
          <div className="flex min-h-44 flex-col p-4 sm:min-h-60 sm:p-5 lg:min-h-72">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Texto origen
              </span>
            </div>
            <textarea
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value.slice(0, 5000))}
              placeholder="Escribe o pega el texto que deseas traducir..."
              className="flex-1 resize-none bg-transparent text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none sm:text-base"
            />
            <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5">
              <span className="font-mono text-xs text-muted-foreground">
                {wordCount} {wordCount === 1 ? 'palabra' : 'palabras'} · {sourceText.length}/5000
              </span>
              <div className="flex items-center gap-1">
                {!sourceText && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      try {
                        const clip = await navigator.clipboard.readText();
                        if (clip.trim()) setSourceText(clip.slice(0, 5000));
                      } catch {
                        toast.error('No se pudo leer el portapapeles');
                      }
                    }}
                    title="Pegar del portapapeles"
                  >
                    <ClipboardPaste className="h-3.5 w-3.5 text-primary" />
                    Pegar
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleVoiceToggle}
                  aria-label={listening ? 'Detener dictado por voz' : 'Dictar por voz'}
                  title={listening ? 'Detener dictado' : 'Dictar por voz'}
                  className={cn(
                    listening && 'animate-pulse bg-[#ff3b30]/15 text-[#ff3b30] dark:text-[#ff453a]'
                  )}
                >
                  {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </Button>
                {sourceText && (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => speakText(sourceText, sourceLang, speechRate)}
                      title="Escuchar texto original"
                    >
                      <Volume2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setSourceText('')}
                      title="Limpiar texto"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Target Output Area */}
          <div className="flex min-h-44 flex-col bg-muted/30 p-4 sm:min-h-60 sm:p-5 lg:min-h-72">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Traducción
              </span>
            </div>
            <div className="flex-1">
              {!sourceText.trim() && (
                <div className="flex h-full flex-col items-center justify-center py-8 text-center text-muted-foreground">
                  <Languages className="mb-2 h-6 w-6 opacity-40" />
                  <p className="text-sm font-medium">La traducción aparecerá aquí</p>
                </div>
              )}

              {loading && (
                <div className="space-y-2.5 pt-2">
                  <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-11/12 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-3/5 animate-pulse rounded bg-muted" />
                </div>
              )}

              {!loading && error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {!loading && !error && translatedText && (
                <p className="whitespace-pre-wrap text-base leading-relaxed text-foreground">
                  {translatedText}
                </p>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-1 border-t border-border/60 pt-2.5">
              <div>
                {singleTranslatedWord && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openWordInDictionary(singleTranslatedWord, targetLang)}
                    title={`Buscar "${singleTranslatedWord}" en el Diccionario`}
                    className="gap-1.5 text-xs text-primary"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Ver en Diccionario
                  </Button>
                )}
              </div>
              <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                disabled={!translatedText}
                onClick={() => speakText(translatedText, targetLang, speechRate)}
                title="Escuchar traducción"
              >
                <Volume2 className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                disabled={!translatedText}
                onClick={() => void handleCopy()}
                title="Copiar traducción"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-emerald-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                disabled={!translatedText}
                onClick={handleToggleSave}
                title="Guardar en favoritos"
              >
                <Heart
                  className={cn(
                    'h-4 w-4',
                    isCurrentSaved && 'fill-rose-500 text-rose-500'
                  )}
                />
              </Button>

              {translatedText && (
                <ActionMenu
                  align="right"
                  widthClass="w-52"
                  triggerLabel="Más opciones de traducción"
                  trigger={
                    <Button variant="ghost" size="icon" title="Más opciones">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  }
                >
                  {(close) => (
                    <div className="space-y-0.5">
                      <ActionMenuItem
                        icon={<ArrowLeftRight className="h-3.5 w-3.5 text-primary" />}
                        label="Usar traducción como origen"
                        onClick={() => {
                          close();
                          handleSwap();
                        }}
                      />
                      <ActionMenuItem
                        icon={<X className="h-3.5 w-3.5" />}
                        label="Limpiar ambos paneles"
                        danger
                        onClick={() => {
                          close();
                          setSourceText('');
                        }}
                      />
                    </div>
                  )}
                </ActionMenu>
              )}
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
