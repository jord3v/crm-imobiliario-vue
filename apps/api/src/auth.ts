// ---------------------------------------------------------------------------
// Authentication — PBKDF2 (WebCrypto) + JWT HS256 (hono/jwt).
// Runs entirely on Cloudflare Workers: no bcrypt/Node here.
// The JWT secret comes from c.env.JWT_SECRET (Worker secret). Without it,
// login answers 500 — there is never a hardcoded fallback in production.
// ---------------------------------------------------------------------------

const ITERATIONS = 100_000
const SALT_SIZE = 16
const KEY_SIZE = 32

function toBase64(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin)
}

function fromBase64(s: string): Uint8Array {
  const bin = atob(s)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/** Hash in the format `pbkdf2$100000$<salt b64>$<hash b64>`. */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_SIZE))
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt.buffer as ArrayBuffer, iterations: ITERATIONS, hash: 'SHA-256' },
    key,
    KEY_SIZE * 8,
  )
  return `pbkdf2$${ITERATIONS}$${toBase64(salt)}$${toBase64(new Uint8Array(bits))}`
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  try {
    const parts = storedHash.split('$')
    if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false
    const iterations = Number(parts[1])
    const salt = fromBase64(parts[2])
    const expected = fromBase64(parts[3])
    if (!Number.isFinite(iterations) || iterations <= 0) return false
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
      'deriveBits',
    ])
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: salt.buffer as ArrayBuffer, iterations, hash: 'SHA-256' },
      key,
      expected.length * 8,
    )
    return constantTimeEqual(new Uint8Array(bits), expected)
  } catch {
    return false
  }
}

/**
 * PBKDF2 hash of a password that is never used for a real account. The
 * login handler verifies against it when the e-mail does not exist, so a
 * wrong e-mail costs the same time as a wrong password (no timing oracle
 * revealing whether the account exists). The result is always discarded.
 */
const DUMMY_HASH = 'pbkdf2$100000$+fwGT8jlSv98h6Ai/vz49g==$Fql/HtQArnMVkDmTEjRRliMGlTLewwg/lBEwPdVyjVg='

/** Runs the PBKDF2 check against `storedHash`, or the dummy hash when null. */
export async function verifyPasswordOrDummy(password: string, storedHash: string | null): Promise<boolean> {
  return verifyPassword(password, storedHash ?? DUMMY_HASH)
}

/** JWT payload. `sub` is the user id; `exp` in seconds (8h). No sensitive data. */
export type TokenPayload = {
  sub: string
  name: string
  email: string
  role: 'admin' | 'agent'
  exp: number
}

export function tokenExpiry(): number {
  return Math.floor(Date.now() / 1000) + 8 * 60 * 60
}

/** Login lockout: 5 failed attempts lock the account for 15 minutes. */
export const MAX_FAILED_ATTEMPTS = 5
export const LOCKOUT_MINUTES = 15
