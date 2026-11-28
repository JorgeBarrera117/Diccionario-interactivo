import { useState, useEffect, useMemo } from 'react';
import {
  Heart,
  Search,
  X,
  Sparkles,
  ArrowUpRight,
  Languages,
  Trash2,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  Volume2,
  Eye,
  MoreVertical,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/store/useAppStore';
import { fetchDictionary, getDailyWord } from '@/services/dictionary';
import { speakText } from '@/lib/speech';
import { Card } from '@/components/ui/card';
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

export function FavoritesView() {
  const language = useAppStore((s) => s.language);
  const speechRate = useAppStore((s) => s.settings.speechRate);
  const favorites = useAppStore((s) => s.favorites);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const removeFavorite = useAppStore((s) => s.removeFavorite);
  const openWordInDictionary = useAppStore((s) => s.openWordInDictionary);
  const openInTranslator = useAppStore((s) => s.openInTranslator);
  const savedTranslations = useAppStore((s) => s.savedTranslations);
  const removeSavedTranslation = useAppStore((s) => s.removeSavedTranslation);

  const [filter, setFilter] = useState('');
  const [studyOpen, setStudyOpen] = useState(false);
  const [wodOpen, setWodOpen] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [cardDef, setCardDef] = useState<string>('');
  const [dailyDef, setDailyDef] = useState('Cargando definición...');
  const dailyWord = useMemo(() => getDailyWord(language), [language]);

  useEffect(() => {
    let cancelled = false;
    fetchDictionary(dailyWord, language)
      .then((entry) => {
        if (!cancelled) {
          setDailyDef(
            entry.meanings[0]?.definitions[0]?.definition || 'Sin definición disponible.'
          );
        }
      })
      .catch(() => {
        if (!cancelled) setDailyDef('Haz clic para consultar la definición completa.');
      });
    return () => {
      cancelled = true;
    };
  }, [dailyWord, language]);

  const filtered = useMemo(
    () =>
      favorites
        .filter((w) => w.toLowerCase().includes(filter.trim().toLowerCase()))
        .sort((a, b) => a.localeCompare(b)),
    [favorites, filter]
  );

  const safeIdx = favorites.length > 0 ? cardIdx % favorites.length : 0;
  const activeFlashWord = favorites[safeIdx] ?? '';

  useEffect(() => {
    if (!studyOpen || !activeFlashWord || !revealed) return;
    let cancelled = false;
    setCardDef('Buscando definición...');
    fetchDictionary(activeFlashWord, language)
      .then((res) => {
        if (!cancelled) {
          setCardDef(
            res.meanings[0]?.definitions[0]?.definition || 'Sin definición disponible.'
          );
        }
      })
      .catch(() => {
        if (!cancelled) setCardDef('No se encontró definición en el idioma actual.');
      });
    return () => {
      cancelled = true;
    };
  }, [studyOpen, activeFlashWord, revealed, language]);

  const isWodFav = favorites.some(
    (w) => w.toLowerCase() === dailyWord.toLowerCase()
  );

  return (
    <div className="animate-section-in mx-auto max-w-4xl space-y-5">
      {/* Primary Typing Filter + Compact Modal Triggers */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filtrar tus palabras guardadas..."
            className="h-12 rounded-2xl pr-10 pl-11 text-sm shadow-2xs"
          />
          {filter && (
            <button
              type="button"
              onClick={() => setFilter('')}
              aria-label="Limpiar filtro"
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="gap-1.5 py-1">
              <Heart className="h-3 w-3 fill-rose-500 text-rose-500" />
              {favorites.length} {favorites.length === 1 ? 'palabra' : 'palabras'}
            </Badge>

            <button
              type="button"
              onClick={() => setWodOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-primary/25 bg-accent/50 px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-accent cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Palabra del día: <span className="font-serif font-semibold text-primary">{dailyWord}</span>
            </button>
          </div>

          {favorites.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 rounded-xl text-xs"
              onClick={() => {
                setRevealed(false);
                setStudyOpen(true);
              }}
            >
              <GraduationCap className="h-3.5 w-3.5 text-primary" />
              Tarjetas de estudio
            </Button>
          )}
        </div>
      </div>

      {/* Favorites Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 p-10 text-center text-sm text-muted-foreground">
          {filter
            ? 'No hay favoritos que coincidan con tu filtro.'
            : 'No tienes favoritos aún. Guarda palabras desde el Diccionario para verlas aquí.'}
        </div>
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((word) => (
            <Card
              key={word}
              className="group flex items-center justify-between px-4 py-3 transition-colors hover:border-primary/40"
            >
              <button
                type="button"
                onClick={() => openWordInDictionary(word)}
                className="flex min-w-0 flex-1 items-center gap-1.5 text-left font-medium text-foreground hover:text-primary cursor-pointer"
              >
                <span className="truncate">{word}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
              </button>

              <ActionMenu
                align="right"
                widthClass="w-48"
                triggerLabel={`Opciones para ${word}`}
                trigger={
                  <button
                    type="button"
                    aria-label={`Opciones para ${word}`}
                    className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                }
              >
                {(close) => (
                  <div className="space-y-0.5">
                    <ActionMenuItem
                      icon={<ArrowUpRight className="h-3.5 w-3.5 text-primary" />}
                      label="Ver en Diccionario"
                      onClick={() => {
                        close();
                        openWordInDictionary(word);
                      }}
                    />
                    <ActionMenuItem
                      icon={<Volume2 className="h-3.5 w-3.5" />}
                      label="Escuchar"
                      onClick={() => {
                        close();
                        speakText(word, language, speechRate);
                      }}
                    />
                    <ActionMenuItem
                      icon={<Languages className="h-3.5 w-3.5" />}
                      label="Traducir"
                      onClick={() => {
                        close();
                        openInTranslator(word, language);
                      }}
                    />
                    <ActionMenuItem
                      icon={<Trash2 className="h-3.5 w-3.5" />}
                      label="Eliminar"
                      danger
                      onClick={() => {
                        close();
                        removeFavorite(word);
                        toast.info(`"${word}" eliminada de favoritos`);
                      }}
                    />
                  </div>
                )}
              </ActionMenu>
            </Card>
          ))}
        </div>
      )}

      {/* Saved Translations Accordion */}
      {savedTranslations.length > 0 && (
        <DisclosureAccordion
          title="Traducciones guardadas"
          icon={<Languages className="h-4 w-4" />}
          badge={<Badge variant="secondary">{savedTranslations.length}</Badge>}
        >
          <div className="space-y-2.5">
            {savedTranslations.map((t) => (
              <div
                key={t.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-border bg-muted/20 p-3"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <span className="font-mono text-[10px] font-semibold uppercase text-primary">
                    {t.sourceLang} → {t.targetLang}
                  </span>
                  <p className="text-xs text-muted-foreground">{t.sourceText}</p>
                  <p className="text-sm font-medium text-foreground">{t.translatedText}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    removeSavedTranslation(t.id);
                    toast.info('Traducción eliminada');
                  }}
                  title="Eliminar"
                  className="hover:text-red-500"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </DisclosureAccordion>
      )}

      {/* Word of the Day Modal */}
      <ContentModal
        open={wodOpen}
        onClose={() => setWodOpen(false)}
        title="Palabra del día"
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
                Escuchar
              </button>
            </div>
            <Button
              variant={isWodFav ? 'secondary' : 'outline'}
              size="icon"
              onClick={() => {
                const added = toggleFavorite(dailyWord);
                if (added) toast.success(`"${dailyWord}" guardada en favoritos`);
                else toast.info(`"${dailyWord}" eliminada de favoritos`);
              }}
              aria-label="Alternar favorito palabra del día"
            >
              <Heart
                className={cn(
                  'h-4 w-4',
                  isWodFav ? 'fill-rose-500 text-rose-500' : 'text-muted-foreground'
                )}
              />
            </Button>
          </div>
          <p className="rounded-xl border border-border bg-muted/30 p-4 text-sm leading-relaxed text-foreground">
            {dailyDef}
          </p>
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={() => {
                setWodOpen(false);
                openWordInDictionary(dailyWord);
              }}
            >
              Abrir en Diccionario
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </ContentModal>

      {/* Study Flashcards Modal */}
      <ContentModal
        open={studyOpen && favorites.length > 0}
        onClose={() => setStudyOpen(false)}
        title="Tarjetas de estudio"
        subtitle={`Tarjeta ${safeIdx + 1} de ${favorites.length}`}
        icon={<GraduationCap className="h-4 w-4" />}
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-5 text-center">
          <div className="flex justify-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => speakText(activeFlashWord, language, speechRate)}
            >
              <Volume2 className="h-3.5 w-3.5 text-primary" />
              Escuchar
            </Button>
          </div>

          <div className="py-4">
            <div className="font-serif text-3xl font-semibold text-foreground sm:text-4xl">
              {activeFlashWord}
            </div>
            {revealed ? (
              <p className="mx-auto mt-4 rounded-xl border border-border bg-muted/40 p-4 text-sm leading-relaxed text-foreground">
                {cardDef}
              </p>
            ) : (
              <p className="mt-3 text-xs text-muted-foreground">
                Intenta recordar su significado antes de revelar la definición.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setCardIdx((i) => (i - 1 + favorites.length) % favorites.length);
                setRevealed(false);
              }}
            >
              <ChevronLeft className="h-4 w-4" />
              Anterior
            </Button>

            <Button size="sm" onClick={() => setRevealed((r) => !r)}>
              <Eye className="h-4 w-4" />
              {revealed ? 'Ocultar' : 'Revelar definición'}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setCardIdx((i) => (i + 1) % favorites.length);
                setRevealed(false);
              }}
            >
              Siguiente
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </ContentModal>
    </div>
  );
}
