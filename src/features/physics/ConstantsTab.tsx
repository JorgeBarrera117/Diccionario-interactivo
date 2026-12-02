import { useState } from 'react';
import { Search, Copy, X } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { KatexMath } from '@/components/ui/katex-math';

const CONSTANTS = [
  { name: 'Velocidad de la luz en el vacío', symbol: 'c', tex: 'c = 2.99792 \\times 10^8\\,\\text{m/s}', copy: '299792458' },
  { name: 'Gravitación universal', symbol: 'G', tex: 'G = 6.6743 \\times 10^{-11}\\,\\frac{\\text{N}\\cdot\\text{m}^2}{\\text{kg}^2}', copy: '6.6743e-11' },
  { name: 'Constante de Planck', symbol: 'h', tex: 'h = 6.62607 \\times 10^{-34}\\,\\text{J}\\cdot\\text{s}', copy: '6.62607015e-34' },
  { name: 'Constante de Boltzmann', symbol: 'k_B', tex: 'k_B = 1.38065 \\times 10^{-23}\\,\\text{J/K}', copy: '1.380649e-23' },
  { name: 'Número de Avogadro', symbol: 'N_A', tex: 'N_A = 6.02214 \\times 10^{23}\\,\\text{mol}^{-1}', copy: '6.02214076e23' },
  { name: 'Carga elemental', symbol: 'e', tex: 'e = 1.60218 \\times 10^{-19}\\,\\text{C}', copy: '1.602176634e-19' },
  { name: 'Constante de Coulomb', symbol: 'k_e', tex: 'k_e = 8.98755 \\times 10^9\\,\\frac{\\text{N}\\cdot\\text{m}^2}{\\text{C}^2}', copy: '8.98755179e9' },
  { name: 'Constante de gases ideales', symbol: 'R', tex: 'R = 8.31446\\,\\frac{\\text{J}}{\\text{mol}\\cdot\\text{K}}', copy: '8.314462618' },
  { name: 'Gravedad estándar terrestre', symbol: 'g', tex: 'g = 9.80665\\,\\text{m/s}^2', copy: '9.80665' },
  { name: 'Masa del electrón', symbol: 'm_e', tex: 'm_e = 9.10938 \\times 10^{-31}\\,\\text{kg}', copy: '9.1093837e-31' },
  { name: 'Masa del protón', symbol: 'm_p', tex: 'm_p = 1.67262 \\times 10^{-27}\\,\\text{kg}', copy: '1.67262192e-27' },
  { name: 'Permitividad del vacío', symbol: '\\varepsilon_0', tex: '\\varepsilon_0 = 8.85419 \\times 10^{-12}\\,\\text{F/m}', copy: '8.8541878128e-12' },
];

export function ConstantsTab() {
  const [query, setQuery] = useState('');
  const filtered = CONSTANTS.filter(
    (c) =>
      c.name.toLowerCase().includes(query.trim().toLowerCase()) ||
      c.symbol.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar constante (ej: Planck, Avogadro, c, G)..."
          className="pl-9 pr-9"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Limpiar búsqueda"
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No se encontraron constantes que coincidan con “{query}”.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => (
            <Card key={c.name} className="min-w-0 transition-colors hover:border-foreground/20">
              <CardContent className="flex h-full flex-col justify-between gap-2.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">{c.name}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      void navigator.clipboard.writeText(c.copy);
                      toast.success(`Valor copiado: ${c.copy}`);
                    }}
                    aria-label={`Copiar valor numérico de ${c.name}`}
                    title="Copiar valor numérico"
                    className="shrink-0"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="overflow-x-auto rounded-[10px] border border-border bg-muted/45 px-3 py-2 text-center text-foreground">
                  <KatexMath tex={c.tex} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
