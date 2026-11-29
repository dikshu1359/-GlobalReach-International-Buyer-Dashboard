function resolveApiBase(): string {
  const raw = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (!raw) return '';

  const normalized = raw.endsWith('/api') ? raw.slice(0, -4) : raw;

  if (typeof window !== 'undefined') {
    const currentHost = window.location.hostname;
    const isLocalHost = currentHost === 'localhost' || currentHost === '127.0.0.1';
    if (!isLocalHost) {
      try {
        const parsed = new URL(normalized);
        const targetHost = parsed.hostname;
        // Never allow a hardcoded localhost or AI Studio preview URL baked into a production build
        if (
          targetHost === 'localhost' ||
          targetHost === '127.0.0.1' ||
          (!currentHost.endsWith('.run.app') && targetHost.endsWith('.run.app'))
        ) {
          return '';
        }
      } catch {
        return '';
      }
    }
  }

  return normalized;
}

const API_BASE = resolveApiBase();

export function apiUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

function isInEmbeddedFrame(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export class ApiError extends Error {
  status: number;
  data: Record<string, unknown>;

  constructor(message: string, status: number, data: Record<string, unknown> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuthExpiredEvent?: boolean } = {},
): Promise<T> {
  const { skipAuthExpiredEvent, headers, ...rest } = options;
  const mergedHeaders = new Headers(headers || {});
  mergedHeaders.set('X-Requested-With', 'XMLHttpRequest');
  if (isInEmbeddedFrame()) {
    mergedHeaders.set('X-Embedded-Frame', '1');
  }
  if (rest.body && !mergedHeaders.has('Content-Type')) {
    mergedHeaders.set('Content-Type', 'application/json');
  }

  const res = await fetch(apiUrl(path), {
    ...rest,
    headers: mergedHeaders,
    credentials: 'include',
  });

  const text = await res.text();
  let parsed: Record<string, unknown> = {};
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      parsed = {};
    }
  }

  if (!res.ok) {
    if (res.status === 401 && !skipAuthExpiredEvent && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('globalreach:auth-expired'));
    }
    const msg =
      typeof parsed.error === 'string' && parsed.error
        ? parsed.error
        : res.status === 404
          ? `Backend endpoint not found (HTTP 404) for ${rest.method || 'GET'} ${path}. Verify /api serverless deployment.`
          : `Request failed with status ${res.status} for ${rest.method || 'GET'} ${path}`;
    throw new ApiError(msg, res.status, parsed);
  }

  return parsed as T;
}
