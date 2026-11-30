import { useAppStore } from '@/store/useAppStore';
import { NAV_ITEMS } from './Navbar';
import { cn } from '@/lib/utils';

const MOBILE_ITEMS = NAV_ITEMS.filter((i) => i.id !== 'settings');

export function MobileNav() {
  const activeSection = useAppStore((s) => s.activeSection);
  const setActiveSection = useAppStore((s) => s.setActiveSection);

  return (
    <nav
      aria-label="Navegación móvil"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 px-1 py-1.5">
        {MOBILE_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-medium transition-colors cursor-pointer',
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
