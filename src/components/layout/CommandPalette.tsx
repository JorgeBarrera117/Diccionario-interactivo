import { lazy, Suspense, useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';

const CommandPaletteDialog = lazy(() =>
  import('./CommandPaletteDialog').then((m) => ({
    default: m.CommandPaletteDialog,
  }))
);

export function CommandPalette() {
  const open = useAppStore((s) => s.commandOpen);
  const setOpen = useAppStore((s) => s.setCommandOpen);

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

  if (!open) return null;

  return (
    <Suspense fallback={null}>
      <CommandPaletteDialog />
    </Suspense>
  );
}
