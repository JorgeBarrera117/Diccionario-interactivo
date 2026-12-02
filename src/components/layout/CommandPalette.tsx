import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Command } from 'cmdk';
import {
  Search,
  Sun,
  Moon,
  History,
  Heart,
  Globe,
  CornerDownLeft,
  Sparkles,
  Settings,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/store/useAppStore';
import { NAV_ITEMS } from './Navbar';
import { LANGUAGES } from '@/services/dictionary';
import { cn } from '@/lib/utils';

const ITEM_CLASS =
  'group flex items-center justify-between gap-2.5 rounded-[9px] px-2.5 py-2 text-[13px] font-medium text-foreground transition-colors aria-selected:bg-primary aria-selected:text-primary-foreground cursor-pointer';

export function CommandPalette() {
  const open = useAppStore((s) => s.commandOpen);
  const setOpen = useAppStore((s) => s.setCommandOpen);
  const setActiveSection = useAppStore((s) => s.setActiveSection);
  const openWordInDictionary = useAppStore((s) => s.openWordInDictionary);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen);
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen);
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const favorites = useAppStore((s) => s.favorites);
  const favoriteLangs = useAppStore((s) => s.favoriteLangs);

  const [search, setSearch] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!useAppStore.getState().commandOpen);
      } else if (e.key === 'Escape' && useAppStore.getState().commandOpen) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setOpen]);

  useEffect(() => {
    if (!open) setSearch('');
  }, [open]);

  if (!open) return null;

  const runAndClose = (fn: () => void) => {
    fn();
    setOpen(false);
  };

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[12vh]">
      <div
        className="fixed inset-0 bg-black/45"
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      <Command
        label="Paleta de comandos de SolverX"
        className="relative z-10 w-full max-w-xl overflow-hidden rounded-[16px] border border-border bg-[var(--bg-menu)] shadow-[var(--apple-shadow-modal)]"
      >
        <div className="flex items-center gap-2.5 border-b border-border px-4">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <Command.Input
            autoFocus
            value={search}
            onValueChange={setSearch}
            placeholder="Ir a una sección, buscar palabra o ejecutar acción..."
            className="h-12 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <kbd className="rounded-[6px] border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            ESC
          </kbd>
        </div>

        <Command.List className="max-h-80 overflow-y-auto p-2">
          <Command.Empty className="py-6 text-center text-xs text-muted-foreground">
            Sin coincidencias directas. Presiona Enter en «Buscar en Diccionario».
          </Command.Empty>

          {search.trim().length > 0 && (
            <Command.Group
              heading="Búsqueda directa"
              className="mb-1.5 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground"
            >
              <Command.Item
                value={`buscar diccionario ${search}`}
                onSelect={() =>
                  runAndClose(() => openWordInDictionary(search.trim()))
                }
                className={ITEM_CLASS}
              >
                <span className="flex items-center gap-2.5">
                  <Sparkles className="h-4 w-4 text-primary group-aria-selected:text-primary-foreground" />
                  <span>
                    Buscar <strong className="font-semibold">“{search.trim()}”</strong> en
                    Diccionario ({language.toUpperCase()})
                  </span>
                </span>
                <CornerDownLeft className="h-3.5 w-3.5 text-muted-foreground group-aria-selected:text-primary-foreground/80" />
              </Command.Item>
            </Command.Group>
          )}

          <Command.Group
            heading="Secciones"
            className="mb-1.5 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Command.Item
                  key={item.id}
                  value={`${item.label} ${item.id}`}
                  onSelect={() => runAndClose(() => setActiveSection(item.id))}
                  className={ITEM_CLASS}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-muted-foreground group-aria-selected:text-primary-foreground" />
                    <span>Ir a {item.label}</span>
                  </span>
                </Command.Item>
              );
            })}
          </Command.Group>

          {favorites.length > 0 && (
            <Command.Group
              heading="Favoritos"
              className="mb-1.5 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground"
            >
              {favorites.slice(0, 8).map((word) => (
                <Command.Item
                  key={word}
                  value={`favorito ${word}`}
                  onSelect={() =>
                    runAndClose(() =>
                      openWordInDictionary(word, favoriteLangs[word.toLowerCase()])
                    )
                  }
                  className={ITEM_CLASS}
                >
                  <span className="flex items-center gap-2.5">
                    <Heart className="h-4 w-4 text-rose-500 group-aria-selected:text-primary-foreground" />
                    <span>{word}</span>
                  </span>
                </Command.Item>
              ))}
            </Command.Group>
          )}

          <Command.Group
            heading="Acciones rápidas"
            className="mb-1.5 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground"
          >
            <Command.Item
              value="cambiar tema oscuro claro dark light mode"
              onSelect={() =>
                runAndClose(() => {
                  toggleTheme();
                  toast.info(
                    theme === 'dark' ? 'Tema claro activado' : 'Tema oscuro activado'
                  );
                })
              }
              className={ITEM_CLASS}
            >
              <span className="flex items-center gap-2.5">
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400 group-aria-selected:text-primary-foreground" />
                ) : (
                  <Moon className="h-4 w-4 text-muted-foreground group-aria-selected:text-primary-foreground" />
                )}
                <span>
                  Cambiar a modo {theme === 'dark' ? 'claro' : 'oscuro'}
                </span>
              </span>
            </Command.Item>

            <Command.Item
              value="abrir ajustes configuracion preferencias settings"
              onSelect={() => runAndClose(() => setSettingsOpen(true))}
              className={ITEM_CLASS}
            >
              <span className="flex items-center gap-2.5">
                <Settings className="h-4 w-4 text-muted-foreground group-aria-selected:text-primary-foreground" />
                <span>Abrir Ajustes</span>
              </span>
              <kbd className="rounded-[6px] border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground group-aria-selected:border-primary-foreground/30 group-aria-selected:bg-primary-foreground/15 group-aria-selected:text-primary-foreground">
                Ctrl ,
              </kbd>
            </Command.Item>

            <Command.Item
              value="abrir historial reciente sidebar panel"
              onSelect={() => runAndClose(() => setSidebarOpen(true))}
              className={ITEM_CLASS}
            >
              <span className="flex items-center gap-2.5">
                <History className="h-4 w-4 text-muted-foreground group-aria-selected:text-primary-foreground" />
                <span>Abrir panel de Historial reciente</span>
              </span>
            </Command.Item>
          </Command.Group>

          <Command.Group
            heading="Idioma del diccionario"
            className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground"
          >
            {LANGUAGES.map((l) => (
              <Command.Item
                key={l.code}
                value={`idioma ${l.name} ${l.native} ${l.code}`}
                onSelect={() =>
                  runAndClose(() => {
                    setLanguage(l.code);
                    setActiveSection('dictionary');
                    toast.success(`Idioma cambiado a ${l.name}`);
                  })
                }
                className={ITEM_CLASS}
              >
                <span className="flex items-center gap-2.5">
                  <Globe className="h-4 w-4 text-muted-foreground group-aria-selected:text-primary-foreground" />
                  <span>
                    {l.name} ({l.native})
                  </span>
                </span>
                {language === l.code && (
                  <span
                    className={cn(
                      'rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary group-aria-selected:bg-primary-foreground/20 group-aria-selected:text-primary-foreground'
                    )}
                  >
                    Activo
                  </span>
                )}
              </Command.Item>
            ))}
          </Command.Group>
        </Command.List>
      </Command>
    </div>,
    document.body
  );
}
