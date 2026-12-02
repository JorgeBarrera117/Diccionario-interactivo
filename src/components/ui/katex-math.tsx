import { memo, useMemo } from 'react';
import katex from 'katex';
import { cn } from '@/lib/utils';

const KATEX_CACHE_LIMIT = 500;
const katexHtmlCache = new Map<string, string>();

function renderCachedKatex(tex: string, display: boolean): string {
  const key = `${display ? 'D' : 'I'}:${tex}`;
  const cached = katexHtmlCache.get(key);
  if (cached !== undefined) {
    return cached;
  }

  let html: string;
  try {
    html = katex.renderToString(tex, {
      displayMode: display,
      throwOnError: false,
      strict: false,
    });
  } catch {
    html = tex;
  }

  if (katexHtmlCache.size >= KATEX_CACHE_LIMIT) {
    const oldestKey = katexHtmlCache.keys().next().value;
    if (oldestKey !== undefined) {
      katexHtmlCache.delete(oldestKey);
    }
  }
  katexHtmlCache.set(key, html);
  return html;
}

interface KatexMathProps {
  tex: string;
  display?: boolean;
  className?: string;
}

export const KatexMath = memo(function KatexMath({
  tex,
  display = false,
  className,
}: KatexMathProps) {
  const html = useMemo(() => renderCachedKatex(tex, display), [tex, display]);

  return (
    <span
      className={cn(display ? 'block overflow-x-auto py-1' : 'inline-block', className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
});
