import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Heart, Clock, Trash2, ArrowUpRight } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/button';

export function SidebarDrawer() {
  const open = useAppStore((s) => s.sidebarOpen);
  const setOpen = useAppStore((s) => s.setSidebarOpen);
  const favorites = useAppStore((s) => s.favorites);
  const history = useAppStore((s) => s.history);
  const removeFavorite = useAppStore((s) => s.removeFavorite);
  const clearHistory = useAppStore((s) => s.clearHistory);
  const openWordInDictionary = useAppStore((s) => s.openWordInDictionary);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[1px] transition-opacity"
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-label="Historial y favoritos"
        className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col border-r border-border bg-card shadow-xl"
      >
        <div className="flex h-14 items-center justify-between border-b border-border px-4">
          <div className="flex items-center gap-2">
            <img src={`${import.meta.env.BASE_URL}logo.png`} alt="SolverX" className="h-6 w-6 rounded-md" />
            <span className="font-bold tracking-tight text-foreground">
              Solver<span className="text-primary">X</span>
            </span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setOpen(false)}
            aria-label="Cerrar panel"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-4">
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Heart className="h-3.5 w-3.5 text-rose-500" />
                Favoritos ({favorites.length})
              </h2>
            </div>

            {favorites.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
                Aún no has guardado palabras favoritas.
              </p>
            ) : (
              <ul className="space-y-1">
                {favorites.map((word) => (
                  <li
                    key={word}
                    className="group flex items-center justify-between rounded-lg px-2 py-1.5 transition-colors hover:bg-muted"
                  >
                    <button
                      type="button"
                      onClick={() => openWordInDictionary(word)}
                      className="flex flex-1 items-center gap-1.5 text-left text-sm font-medium text-foreground cursor-pointer"
                    >
                      <span className="truncate">{word}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        removeFavorite(word);
                        toast.info(`"${word}" eliminada de favoritos`);
                      }}
                      className="rounded p-1 text-muted-foreground hover:bg-card hover:text-foreground cursor-pointer"
                      aria-label={`Eliminar ${word}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                Historial ({history.length})
              </h2>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearHistory();
                    toast.info('Historial limpiado');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-red-500 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  Limpiar
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
                Tus búsquedas recientes aparecerán aquí.
              </p>
            ) : (
              <ul className="space-y-1">
                {history.map((item) => (
                  <li key={`${item.word}-${item.timestamp}`}>
                    <button
                      type="button"
                      onClick={() => openWordInDictionary(item.word, item.lang)}
                      className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-sm text-foreground transition-colors hover:bg-muted cursor-pointer"
                    >
                      <span className="truncate">{item.word}</span>
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                        {item.lang}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </aside>
    </div>,
    document.body
  );
}
