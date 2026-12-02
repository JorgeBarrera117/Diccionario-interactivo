/**
 * Optional Tauri v2 + Rust native bridge.
 * Automatically activates when SolverX runs inside the Tauri Desktop/Mobile shell
 * and degrades cleanly to pure JS/TS when running on Web/PWA, Electron, or Capacitor.
 */

export interface NativeRuntimeInfo {
  engine: string;
  version: string;
  os: string;
  arch: string;
}

export interface RustBalancedTerm {
  formula: string;
  coeff: number;
}

export interface RustBalancedEquation {
  reactants: RustBalancedTerm[];
  products: RustBalancedTerm[];
  formatted: string;
}

export function isTauriRuntime(): boolean {
  return (
    typeof window !== 'undefined' &&
    '__TAURI_INTERNALS__' in window
  );
}

async function invokeTauri<T>(
  cmd: string,
  args?: Record<string, unknown>
): Promise<T | null> {
  if (!isTauriRuntime()) return null;
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    return await invoke<T>(cmd, args);
  } catch {
    return null;
  }
}

export function getTauriRuntimeInfo(): Promise<NativeRuntimeInfo | null> {
  return invokeTauri<NativeRuntimeInfo>('get_app_runtime_info');
}

export function rustEvalExpr(expr: string): Promise<number | null> {
  return invokeTauri<number>('rust_eval_expr', { expr });
}

export function rustBalanceEquation(
  equation: string
): Promise<RustBalancedEquation | null> {
  return invokeTauri<RustBalancedEquation>('rust_balance_equation', { equation });
}
