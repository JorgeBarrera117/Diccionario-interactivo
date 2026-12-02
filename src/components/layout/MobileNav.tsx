import { startTransition } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { preloadSection } from '@/lib/preload';
import { NAV_ITEMS } from './Navbar';
import { cn } from '@/lib/utils';

export function MobileNav() {
  const activeSection = useAppStore((s) => s.activeSection);
  const setActiveSection = useAppStore((s) => s.setActiveSection);

  return (
    <nav
      aria-label="Navegación móvil"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 px-1 py-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onPointerDown={() => preloadSection(item.id)}
              onClick={() => startTransition(() => setActiveSection(item.id))}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[10px] font-medium transition-colors cursor-pointer',
                active
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className={cn('h-4 w-4', active && 'stroke-[2.25]')} />
              <span className="max-w-full truncate px-0.5">{item.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
