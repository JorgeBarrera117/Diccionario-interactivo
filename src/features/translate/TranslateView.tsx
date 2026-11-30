import { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeftRight,
  Copy,
  Check,
  Star,
  Volume2,
  X,
  Languages,
  AlertCircle,
  Trash2,
  MoreVertical,
  ChevronDown,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { LANGUAGES } from '@/services/dictionary';
import { translateText } from '@/services/translate';
import { speakText } from '@/lib/speech';
import { useAppStore } from '@/store/useAppStore';
import type { LanguageCode } from '@/types';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ActionMenu,
  ActionMenuItem,
  ContentModal,
} from '@/components/ui/disclosure';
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
  const [sourceLang, setSourceLang] = useState<LanguageCode>('en');
  const [targetLang, setTargetLang] = useState<LanguageCode>('es');
  const [sourceText, setSourceText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [savedFilter, setSavedFilter] = useState('');

  const savedTranslations = useAppStore((s) => s.savedTranslations);
  const toggleSavedTranslation = useAppStore((s) => s.toggleSavedTranslation);
  const removeSavedTranslation = useAppStore((s) => s.removeSavedTranslation);
  const requestedTranslation = useAppStore((s) => s.requestedTranslation);
  const clearRequestedTranslation = useAppStore((s) => s.clearRequestedTranslation);
  const speechRate = useAppStore((s) => s.settings.speechRate);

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
      setSourceLang(requestedTranslation.sourceLang);
      setTargetLang(requestedTranslation.sourceLang === 'es' ? 'en' : 'es');
      setSourceText(requestedTranslation.text);
      clearRequestedTranslation();
    }
  }, [requestedTranslation, clearRequestedTranslation]);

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
    setSourceLang(nextSrc);
    setTargetLang(nextTgt);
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

  return (
    <div className="animate-section-in mx-auto max-w-5xl space-y-4">
      {/* Compact Top Utility Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ActionMenu
          align="left"
          widthClass="w-56"
          triggerLabel="Pares frecuentes de idiomas"
          trigger={
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground cursor-pointer">
              <Languages className="h-3.5 w-3.5 text-primary" />
              Pares frecuentes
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
                      setSourceLang(pair.src);
                      setTargetLang(pair.tgt);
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
          className="h-8 gap-1.5 rounded-xl text-xs"
        >
          <Star
            className={cn(
              'h-3.5 w-3.5',
              savedTranslations.length > 0
                ? 'fill-amber-400 text-amber-500'
                : 'text-primary'
            )}
          />
          Favoritos
          {savedTranslations.length > 0 && (
            <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
              {savedTranslations.length}
            </Badge>
          )}
        </Button>
      </div>

      {/* Hero Two-Pane Translator */}
      <Card className="shadow-2xs">
        <div className="flex items-center justify-between gap-2 rounded-t-2xl border-b border-border bg-muted/40 px-3 py-2.5 sm:px-4 sm:py-3">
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
                    <span className="flex h-9 w-full items-center justify-between gap-1.5 rounded-xl border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 sm:h-10 sm:px-3 sm:text-sm">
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
                  className="h-9 w-9 shrink-0 rounded-xl sm:h-10 sm:w-10"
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
                    <span className="flex h-9 w-full items-center justify-between gap-1.5 rounded-xl border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 sm:h-10 sm:px-3 sm:text-sm">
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
          <div className="flex min-h-44 flex-col bg-muted/20 p-4 sm:min-h-60 sm:p-5 lg:min-h-72">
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

            <div className="mt-3 flex items-center justify-end gap-1 border-t border-border/60 pt-2.5">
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
                title="Guardar traducción"
              >
                <Star
                  className={cn(
                    'h-4 w-4',
                    isCurrentSaved && 'fill-amber-400 text-amber-500'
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
      </Card>

      {/* Saved Translations Favorites Modal */}
      <ContentModal
        open={savedOpen}
        onClose={() => setSavedOpen(false)}
        title="Traducciones favoritas"
        subtitle={`${savedTranslations.length} ${savedTranslations.length === 1 ? 'traducción guardada' : 'traducciones guardadas'}`}
        icon={<Star className="h-4 w-4 fill-amber-400 text-amber-500" />}
      >
        {savedTranslations.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Aún no tienes traducciones favoritas. Pulsa la estrella en cualquier resultado para guardarlo aquí.
          </p>
        ) : (
          <div className="space-y-3">
            {savedTranslations.length > 2 && (
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={savedFilter}
                  onChange={(e) => setSavedFilter(e.target.value)}
                  placeholder="Filtrar traducciones guardadas..."
                  className="pl-9 pr-9"
                />
                {savedFilter && (
                  <button
                    type="button"
                    onClick={() => setSavedFilter('')}
                    aria-label="Limpiar filtro"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}

            {filteredSaved.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No hay traducciones que coincidan con “{savedFilter}”.
              </p>
            ) : (
              <div className="space-y-2.5">
                {filteredSaved.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-border bg-muted/20 p-3.5 transition-colors hover:border-primary/40"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSourceLang(item.sourceLang);
                    setTargetLang(item.targetLang);
                    setSourceText(item.sourceText);
                    setSavedOpen(false);
                  }}
                  className="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <div className="mb-1 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase text-primary">
                    <span>{item.sourceLang}</span>
                    <span>→</span>
                    <span>{item.targetLang}</span>
                  </div>
                  <p className="line-clamp-2 text-xs text-muted-foreground">
                    {item.sourceText}
                  </p>
                  <p className="mt-1 line-clamp-2 text-sm font-medium text-foreground">
                    {item.translatedText}
                  </p>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      speakText(item.translatedText, item.targetLang, speechRate)
                    }
                    title="Escuchar"
                  >
                    <Volume2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      removeSavedTranslation(item.id);
                      toast.info('Traducción eliminada');
                    }}
                    title="Eliminar"
                    className="hover:text-red-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
              </div>
            )}
          </div>
        )}
      </ContentModal>
    </div>
  );
}
