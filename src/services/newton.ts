export type NewtonOp =
  | 'simplify'
  | 'factor'
  | 'derive'
  | 'integrate'
  | 'zeroes';

export async function newtonCompute(
  op: NewtonOp,
  expression: string
): Promise<string | null> {
  try {
    const res = await fetch(
      `https://newton.vercel.app/api/v2/${op}/${encodeURIComponent(expression)}`
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: string | string[] };
    if (!data.result) return null;
    return Array.isArray(data.result) ? data.result.join(', ') : String(data.result);
  } catch {
    return null;
  }
}
