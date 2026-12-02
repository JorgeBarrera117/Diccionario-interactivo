import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface CopyButtonProps {
  text: string;
  label?: string;
  toastMessage?: string;
  className?: string;
  compact?: boolean;
}

export function CopyButton({
  text,
  label = 'Copiar',
  toastMessage = 'Resultado copiado',
  className,
  compact = false,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success(toastMessage);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('No se pudo copiar al portapapeles');
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size={compact ? 'icon' : 'sm'}
      onClick={() => void handleCopy()}
      aria-label={copied ? 'Copiado' : label}
      title={copied ? 'Copiado' : label}
      className={cn(
        'shrink-0',
        copied && 'border-[#34c759]/40 text-[#248a3d] dark:border-[#30d158]/40 dark:text-[#30d158]',
        className
      )}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
      {!compact && <span>{copied ? 'Copiado' : label}</span>}
    </Button>
  );
}
