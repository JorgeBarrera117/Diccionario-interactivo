import {
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, X, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/* 1. DisclosureAccordion (Apple Grouped Inset Section)                       */
/* -------------------------------------------------------------------------- */

interface DisclosureAccordionProps {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  badge?: ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}

export function DisclosureAccordion({
  title,
  subtitle,
  icon,
  badge,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  children,
  className,
  contentClassName,
}: DisclosureAccordionProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;

  const toggle = () => {
    const next = !isOpen;
    if (controlledOpen === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };

  return (
    <div
      className={cn(
        'overflow-hidden rounded-[14px] border border-border bg-card shadow-[var(--apple-shadow-card)] transition-colors',
        className
      )}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={toggle}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50 cursor-pointer"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {icon && <span className="shrink-0 text-primary">{icon}</span>}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
              {title}
            </div>
            {subtitle && (
              <div className="truncate text-xs text-muted-foreground">
                {subtitle}
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {badge}
          <ChevronDown
            className={cn(
              'h-4 w-4 text-muted-foreground transition-transform duration-200',
              isOpen && 'rotate-180 text-foreground'
            )}
          />
        </div>
      </button>

      {isOpen && (
        <div
          className={cn(
            'border-t border-border/80 px-4 py-4',
            contentClassName
          )}
        >
          {children}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. ActionMenu (macOS Crisp Solid Popover Menu)                             */
/* -------------------------------------------------------------------------- */

interface ActionMenuProps {
  trigger: ReactNode;
  align?: 'left' | 'right';
  direction?: 'down' | 'up';
  widthClass?: string;
  children: (close: () => void) => ReactNode;
  className?: string;
  triggerLabel?: string;
}

export function ActionMenu({
  trigger,
  align = 'right',
  direction = 'down',
  widthClass = 'w-64',
  children,
  className,
  triggerLabel,
}: ActionMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn('relative inline-block max-w-full', className)}>
      <div
        tabIndex={0}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={triggerLabel}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOpen((o) => !o);
          }
        }}
        className="flex w-full cursor-pointer rounded-[10px] transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/35"
      >
        {trigger}
      </div>

      {open && (
        <div
          role="menu"
          className={cn(
            'absolute z-50 max-w-[calc(100vw-1.5rem)] rounded-[14px] border border-border bg-[var(--bg-menu)] p-1.5 shadow-[var(--apple-shadow-menu)]',
            direction === 'up' ? 'bottom-full mb-1.5' : 'mt-1.5',
            widthClass,
            align === 'right' ? 'right-0' : 'left-0'
          )}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

interface ActionMenuItemProps {
  icon?: ReactNode;
  label: ReactNode;
  hint?: ReactNode;
  active?: boolean;
  danger?: boolean;
  onClick: () => void;
}

export function ActionMenuItem({
  icon,
  label,
  hint,
  active,
  danger,
  onClick,
}: ActionMenuItemProps) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn(
        'flex w-full items-center justify-between gap-2.5 rounded-[9px] px-2.5 py-2 text-left text-[13px] font-medium transition-colors cursor-pointer',
        danger
          ? 'text-[#ff3b30] hover:bg-[#ff3b30]/12 dark:text-[#ff453a] dark:hover:bg-[#ff453a]/15'
          : active
            ? 'bg-primary text-primary-foreground'
            : 'text-foreground hover:bg-muted'
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        {icon && <span className={cn('shrink-0', !active && 'opacity-80')}>{icon}</span>}
        <span className="truncate">{label}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1.5">
        {hint && (
          <span
            className={cn(
              'text-[11px]',
              active ? 'text-primary-foreground/85' : 'text-muted-foreground'
            )}
          >
            {hint}
          </span>
        )}
        {active && <Check className="h-3.5 w-3.5 shrink-0" />}
      </span>
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. ContentModal (iOS Bottom Sheet / macOS Crisp Modal, zero backdrop-blur) */
/* -------------------------------------------------------------------------- */

interface ContentModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  headerActions?: ReactNode;
  maxWidthClass?: string;
  children: ReactNode;
}

export function ContentModal({
  open,
  onClose,
  title,
  subtitle,
  icon,
  headerActions,
  maxWidthClass = 'max-w-2xl',
  children,
}: ContentModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[22px] border border-border bg-card shadow-[var(--apple-shadow-modal)] sm:rounded-[18px]',
          maxWidthClass
        )}
      >
        {/* iOS Sheet Grabber on Mobile */}
        <div className="flex justify-center pt-2 sm:hidden" aria-hidden="true">
          <span className="h-1 w-9 rounded-full bg-muted-foreground/35" />
        </div>

        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            {icon && <span className="shrink-0 text-primary">{icon}</span>}
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-foreground sm:text-base">
                {title}
              </h2>
              {subtitle && (
                <p className="truncate text-xs text-muted-foreground">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ventana"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors hover:bg-border hover:text-foreground cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">{children}</div>
      </div>
    </div>,
    document.body
  );
}
