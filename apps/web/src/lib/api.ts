// Cliente HTTP da API Hono.
// Em dev o Vite faz proxy de /api para http://localhost:3001 (ver vite.config.ts),
// onde roda `wrangler dev --local` com o D1 local.

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    })
  } catch {
    throw new ApiError(0, 'Não foi possível conectar à API. Verifique se ela está rodando (npm run dev:api).')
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
