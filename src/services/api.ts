export class ApiError extends Error {
  code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

/** The server can't be reached right now, so trying again later may work. */
export const isOffline = (error: unknown) => error instanceof ApiError && error.code === 'offline';

export async function api<T = void>(method: string, path: string, body?: unknown, timeout = 20_000): Promise<T> {
  let response: Response;
  let text: string;
  const raw = body instanceof Blob;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'content-type': raw ? 'application/octet-stream' : 'application/json' },
      body: body === undefined ? undefined : raw ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    });
    text = await response.text();
  } catch {
    throw new ApiError('offline');
  }
  let data;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    // Not from our server: a proxy in front of it is saying that it's down.
    throw new ApiError('offline');
  }
  if (!response.ok) throw new ApiError(data?.code ?? 'offline');
  return data;
}
