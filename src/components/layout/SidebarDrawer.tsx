import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Clock, Trash2, ArrowUpRight } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/store/useAppStore';

export function SidebarDrawer() {
  const open = useAppStore((s) => s.sidebarOpen);
  if (!open) return null;
  return <SidebarDrawerContent />;
}

function SidebarDrawerContent() {
  const setOpen = useAppStore((s) => s.setSidebarOpen);
  const history = useAppStore((s) => s.history);
  const clearHistory = useAppStore((s) => s.clearHistory);
  const restoreHistory = useAppStore((s) => s.restoreHistory);
  const openWordInDictionary = useAppStore((s) => s.openWordInDictionary);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [setOpen]);

  return createPortal(
    <div className="fixed inset-0 z-[60] flex">
      <div
        className="fixed inset-0 bg-black/45 transition-opacity"
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-label="Historial de búsquedas"
        className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col border-r border-border bg-card pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] shadow-[var(--apple-shadow-modal)]"
      >
        <div className="flex h-14 items-center justify-between border-b border-border px-4">
          <div className="flex items-center gap-2">
            <img
              src={`${import.meta.env.BASE_URL}logo.png`}
              alt="SolverX"
              decoding="async"
              className="h-6 w-6 rounded-md"
            />
            <span className="text-sm font-semibold tracking-tight text-foreground">
              Historial reciente
            </span>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Cerrar panel"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors hover:bg-border hover:text-foreground cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Clock className="h-3.5 w-3.5 text-primary" />
              Búsquedas ({history.length})
            </h2>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const backup = [...history];
                  clearHistory();
                  toast.info('Historial limpiado', {
                    action: {
                      label: 'Deshacer',
                      onClick: () => restoreHistory(backup),
                    },
                  });
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-[10px] px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-[#ff3b30] dark:hover:text-[#ff453a] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Limpiar
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
              Tus búsquedas recientes en el Diccionario aparecerán aquí para acceder rápido.
            </p>
          ) : (
            <ul className="space-y-1">
              {history.map((item) => (
                <li key={`${item.word}-${item.timestamp}`}>
                  <button
                    type="button"
                    onClick={() => openWordInDictionary(item.word, item.lang)}
                    className="group flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm text-foreground transition-colors hover:bg-muted cursor-pointer"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate font-medium">{item.word}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                    </span>
                    <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-muted-foreground">
                      {item.lang}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>,
    document.body
  );
}
