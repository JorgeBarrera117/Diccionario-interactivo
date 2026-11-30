import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-accent text-accent-foreground',
        secondary: 'bg-muted text-muted-foreground',
        noun: 'bg-[#0071e3]/10 text-[#0071e3] dark:bg-[#0a84ff]/15 dark:text-[#64b5ff]',
        verb: 'bg-[#248a3d]/10 text-[#248a3d] dark:bg-[#30d158]/15 dark:text-[#5ce07f]',
        adj: 'bg-[#c95f00]/10 text-[#c95f00] dark:bg-[#ff9f0a]/15 dark:text-[#ffb84d]',
        adv: 'bg-[#5856d6]/10 text-[#5856d6] dark:bg-[#5e5ce6]/15 dark:text-[#8f8df0]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
