// ---------------------------------------------------------------------------
// Autenticação — PBKDF2 (WebCrypto) + JWT HS256 (hono/jwt).
// Tudo roda no Cloudflare Workers: nada de bcrypt/Node aqui.
// O segredo JWT vem de c.env.JWT_SECRET (secret do Worker). Sem ele, o
// login responde 500 — nunca há fallback fixo em produção.
// ---------------------------------------------------------------------------

const ITERACOES = 100_000
const TAMANHO_SAL = 16
const TAMANHO_CHAVE = 32

function paraBase64(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin)
}

function deBase64(s: string): Uint8Array {
  const bin = atob(s)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/** Hash no formato `pbkdf2$100000$<salt b64>$<hash b64>`. */
export async function hashSenha(senha: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(TAMANHO_SAL))
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt.buffer as ArrayBuffer, iterations: ITERACOES, hash: 'SHA-256' },
    chave,
    TAMANHO_CHAVE * 8,
  )
  return `pbkdf2$${ITERACOES}$${paraBase64(salt)}$${paraBase64(new Uint8Array(bits))}`
}

function comparacaoConstante(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

export async function verificarSenha(senha: string, hashArmazenado: string): Promise<boolean> {
  try {
    const partes = hashArmazenado.split('$')
    if (partes.length !== 4 || partes[0] !== 'pbkdf2') return false
    const iteracoes = Number(partes[1])
    const salt = deBase64(partes[2])
    const esperado = deBase64(partes[3])
    if (!Number.isFinite(iteracoes) || iteracoes <= 0) return false
    const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, [
      'deriveBits',
    ])
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: salt.buffer as ArrayBuffer, iterations: iteracoes, hash: 'SHA-256' },
      chave,
      esperado.length * 8,
    )
    return comparacaoConstante(new Uint8Array(bits), esperado)
  } catch {
    return false
  }
}

/** Payload do JWT. `sub` é o id do usuário; `exp` em segundos (8h). */
export type TokenPayload = {
  sub: string
  nome: string
  email: string
  papel: 'admin' | 'corretor'
  exp: number
}

export function expiracaoToken(): number {
  return Math.floor(Date.now() / 1000) + 8 * 60 * 60
}
