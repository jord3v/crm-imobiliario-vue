// HTTP client for the Hono API.
//
// API base:
// - In production, `VITE_API_URL` (set at build time, see apps/web/.env.example)
//   points to the public Worker URL, e.g.:
//   https://crm-imobiliario-api.<your-subdomain>.workers.dev
// - Without it (dev), the relative path `/api` is used: Vite proxies /api
//   to http://localhost:3001 (see vite.config.ts), where `wrangler dev
//   --local` runs with the local D1. There is no Vite proxy on Cloudflare
//   Pages in production, so the variable is required there.
const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''

function url(path: string): string {
  return `${API_BASE}${path}`
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** JWT token kept by the auth store (localStorage, key `crm_token`). */
export const TOKEN_KEY = 'crm_token'

export function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function saveToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // storage unavailable: continue without persisting the token
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  const token = readToken()
  try {
    res = await fetch(url(path), {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
    })
  } catch {
    throw new ApiError(
      0,
      API_BASE
        ? 'Não foi possível conectar à API. Verifique se o Worker está no ar e se VITE_API_URL está certa.'
        : 'Não foi possível conectar à API. Verifique se ela está rodando (npm run dev:api).',
    )
  }
  if (res.status === 401) {
    // Missing, invalid or expired token: clear the session and go back to login.
    saveToken(null)
    if (window.location.pathname !== '/login' && window.location.pathname !== '/setup') {
      window.location.assign('/login')
    }
    throw new ApiError(401, 'Não autenticado')
  }
  if (!res.ok) {
    let message = `A API respondeu com erro ${res.status}.`
    try {
      const body = (await res.json()) as { error?: string; message?: string }
      if (body.error) message = body.error
      else if (body.message) message = body.message
    } catch {
      // keep the generic message
    }
    throw new ApiError(res.status, message)
  }
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

export const api = {
  get<T>(path: string): Promise<T> {
    return request<T>(path)
  },
  post<T>(path: string, body: unknown): Promise<T> {
    return request<T>(path, { method: 'POST', body: JSON.stringify(body) })
  },
  patch<T>(path: string, body: unknown): Promise<T> {
    return request<T>(path, { method: 'PATCH', body: JSON.stringify(body) })
  },
  del<T>(path: string): Promise<T> {
    return request<T>(path, { method: 'DELETE' })
  },
}
