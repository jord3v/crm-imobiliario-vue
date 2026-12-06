// Cliente HTTP da API Hono.
//
// Base da API:
// - Em produção, `VITE_API_URL` (definida no build, ver apps/web/.env.example)
//   aponta para a URL pública do Worker, ex.:
//   https://crm-imobiliario-api.<seu-subdominio>.workers.dev
// - Sem ela (dev), usa o caminho relativo `/api`: o Vite faz proxy de /api
//   para http://localhost:3001 (ver vite.config.ts), onde roda
//   `wrangler dev --local` com o D1 local. Em produção no Cloudflare Pages
//   não há proxy do Vite, por isso a variável é obrigatória lá.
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

/** Token JWT guardado pelo store de auth (localStorage, chave `crm_token`). */
export const TOKEN_KEY = 'crm_token'

export function lerToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function guardarToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // armazenamento indisponível: segue sem persistir o token
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  const token = lerToken()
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
    // Token ausente, inválido ou expirado: limpa a sessão e volta ao login.
    guardarToken(null)
    if (window.location.pathname !== '/login' && window.location.pathname !== '/setup') {
      window.location.assign('/login')
    }
    throw new ApiError(401, 'Não autenticado')
  }
  if (!res.ok) {
    let mensagem = `A API respondeu com erro ${res.status}.`
    try {
      const corpo = (await res.json()) as { erro?: string; message?: string }
      if (corpo.erro) mensagem = corpo.erro
      else if (corpo.message) mensagem = corpo.message
    } catch {
      // mantém a mensagem genérica
    }
    throw new ApiError(res.status, mensagem)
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
