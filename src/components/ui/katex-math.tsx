import { useMemo } from 'react';
import katex from 'katex';
import { cn } from '@/lib/utils';

interface KatexMathProps {
  tex: string;
  display?: boolean;
  className?: string;
}

export function KatexMath({ tex, display = false, className }: KatexMathProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode: display,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return tex;
    }
  }, [tex, display]);

  return (
    <span
      className={cn(display ? 'block overflow-x-auto py-1' : 'inline-block', className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
