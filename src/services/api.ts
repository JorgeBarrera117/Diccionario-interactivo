export async function fetchJson<T = unknown>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const isGet = !options.method || options.method === 'GET';
  let res: Response;
  try {
    res = await fetch(url, {
      headers: isGet ? {} : { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new Error('Error de red o CORS. No se pudo conectar con el servidor.');
  }

  if (!res.ok) {
    let msg = `Error ${res.status}`;
    try {
      const err = (await res.json()) as Record<string, string>;
      msg = err.detail || err.message || err.title || msg;
    } catch {
      try {
        const textErr = await res.text();
        if (textErr) msg = `${msg}: ${textErr.slice(0, 100)}`;
      } catch {
        // ignore
      }
    }
    throw new Error(msg);
  }

  try {
    return (await res.json()) as T;
  } catch {
    throw new Error('Respuesta inválida del servidor (no es JSON válido).');
  }
}
