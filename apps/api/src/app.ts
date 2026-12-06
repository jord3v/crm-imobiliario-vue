import {
  DEAL_STAGES,
  LEAD_SOURCES,
  LEAD_STATUSES,
  PROPERTY_PURPOSES,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  VISIT_STATUSES,
  dealInputSchema,
  leadInputSchema,
  loginSchema,
  propertyInputSchema,
  setupSchema,
  userInputSchema,
  userPatchSchema,
  visitInputSchema,
} from '@crm/shared'
import { Hono, type Context, type Next } from 'hono'
import { cors } from 'hono/cors'
import { HTTPException } from 'hono/http-exception'
import { sign, verify } from 'hono/jwt'
import { zValidator } from '@hono/zod-validator'
import { hashPassword, tokenExpiry, verifyPasswordOrDummy, type TokenPayload } from './auth.js'
import {
  countUsers,
  createDeal,
  createLead,
  createProperty,
  createUser,
  createVisit,
  findLead,
  findProperty,
  findUserByEmail,
  findUserById,
  getDb,
  isLocked,
  listDeals,
  listLeads,
  listProperties,
  listUsers,
  listVisits,
  nowIso,
  recordFailedLogin,
  removeLead,
  removeProperty,
  resetFailedLogins,
  toUser,
  updateDeal,
  updateLead,
  updateProperty,
  updateUser,
  updateVisit,
  type D1,
} from './db/repository.js'

// ---------------------------------------------------------------------------
// Hono app — nothing Node-specific here (no fs, net or @hono/node-server):
// it runs on Cloudflare Workers and under `wrangler dev --local` with a
// local D1. The database arrives via the D1 binding (`c.env.DB`, see
// wrangler.toml). All queries go through Drizzle (parameterized) — SQL is
// never built by string interpolation.
// ---------------------------------------------------------------------------

export type Env = {
  Bindings: {
    DB?: D1
    FRONT_URL?: string
    /** JWT secret — Worker secret, never commit (see apps/api/.dev.vars.example). */
    JWT_SECRET?: string
  }
  Variables: {
    user: TokenPayload
  }
}

export const app = new Hono<Env>()

// Never leak stack traces or database details to the client. Validation
// errors (HTTPException 400 from zValidator) keep their response; anything
// else becomes a generic 500.
app.onError((err, c) => {
  if (err instanceof HTTPException) return err.getResponse()
  console.error('Unhandled API error:', err instanceof Error ? err.message : err)
  return c.json({ error: 'Erro interno do servidor' }, 500)
})

// Security headers on every response. The API only serves JSON, so the CSP
// is strict (`default-src 'none'`); the front (Pages) has its own policy.
app.use('/api/*', async (c, next) => {
  await next()
  c.header('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; base-uri 'none'")
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('X-Frame-Options', 'DENY')
  c.header('Referrer-Policy', 'no-referrer')
  c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  c.header('Cross-Origin-Opener-Policy', 'same-origin')
  c.header('Cache-Control', 'no-store')
})

// CORS restricted to the exact front origin(s). Nothing is reflected back
// for other origins, so a foreign site cannot read API responses.
app.use('/api/*', async (c, next) => {
  const allowedOrigins = [c.env.FRONT_URL ?? 'https://crm-imobiliario-web.pages.dev', 'http://localhost:5173']
  const corsMiddleware = cors({
    origin: (origin) => (allowedOrigins.includes(origin) ? origin : undefined),
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  })
  return corsMiddleware(c, next)
})

/** Returns the Drizzle instance bound to D1, or null when the binding is missing. */
function dbOrNull(env: Env['Bindings']) {
  return getDb(env.DB)
}

// ---------------------------------------------------------------------------
// Authentication (JWT) — protects every route except the public ones below.
// Public: GET /api/health, POST /api/auth/login, POST /api/auth/setup.
// No/invalid/expired token -> 401; insufficient role -> 403.
// ---------------------------------------------------------------------------
const PUBLIC_ROUTES = ['/api/health', '/api/auth/login', '/api/auth/setup']

app.use('/api/*', async (c, next) => {
  if (c.req.method === 'OPTIONS' || PUBLIC_ROUTES.includes(c.req.path)) return next()
  const secret = c.env.JWT_SECRET
  if (!secret) {
    return c.json({ error: 'Autenticação não configurada no servidor (JWT_SECRET ausente)' }, 500)
  }
  const auth = c.req.header('Authorization')
  const token = auth?.startsWith('Bearer ') ? auth.slice(7) : null
  if (!token) return c.json({ error: 'Não autenticado' }, 401)
  try {
    const payload = (await verify(token, secret, 'HS256')) as unknown as TokenPayload
    if (!payload?.sub || !payload?.role) return c.json({ error: 'Não autenticado' }, 401)
    c.set('user', payload)
  } catch {
    return c.json({ error: 'Não autenticado' }, 401)
  }
  return next()
})

async function requireAdmin(c: Context<Env>, next: Next) {
  const user = c.get('user')
  if (user?.role !== 'admin') return c.json({ error: 'Acesso restrito a administradores' }, 403)
  return next()
}

const ERROR_NO_DB = { error: 'Banco de dados não configurado (binding D1 ausente)' } as const

/** Validates an `:id` route param (ids are short opaque strings). */
function validId(id: string): boolean {
  return id.length >= 1 && id.length <= 64
}

/**
 * Validates a query-string filter against a closed enum. Returns the value,
 * `undefined` when absent, or `null` when invalid (the handler answers 400
 * with a JSON error). Unknown filter values are never passed to the query.
 */
function queryFilter(c: Context<Env>, name: string, allowed: readonly string[]): string | undefined | null {
  const value = c.req.query(name)
  if (!value) return undefined
  return allowed.includes(value) ? value : null
}

/** Validates an optional free-text search query (bounded length). */
function querySearch(c: Context<Env>): string | undefined | null {
  const value = c.req.query('search')
  if (!value) return undefined
  return value.length <= 120 ? value : null
}

/** JSON 400 for an invalid query-string filter. */
function invalidQuery(name: string) {
  return { error: `Filtro '${name}' inválido` } as const
}

// ---------------------------------------------------------------------------
// Health
// ---------------------------------------------------------------------------
app.get('/api/health', (c) =>
  c.json({ ok: true, service: 'crm-imobiliario-api', db: c.env.DB ? 'd1' : 'missing', ts: nowIso() }),
)

// ---------------------------------------------------------------------------
// Authentication
// ---------------------------------------------------------------------------
app.post('/api/auth/login', zValidator('json', loginSchema), async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const secret = c.env.JWT_SECRET
  if (!secret) {
    return c.json({ error: 'Autenticação não configurada no servidor (JWT_SECRET ausente)' }, 500)
  }
  const { email, password } = c.req.valid('json')
  const row = await findUserByEmail(db, email)
  // Same generic message for every failure: it never reveals whether the
  // e-mail exists, whether the account is inactive, or whether it is locked.
  const genericFailure = { error: 'E-mail ou senha inválidos' } as const
  if (row && isLocked(row)) return c.json(genericFailure, 401)
  // When the user does not exist, verify against a dummy hash so the
  // response takes the same time as a wrong-password check (no timing oracle).
  const passwordOk = await verifyPasswordOrDummy(password, row ? row.passwordHash : null)
  if (!row || !row.active || !passwordOk) {
    if (row) await recordFailedLogin(db, row)
    return c.json(genericFailure, 401)
  }
  await resetFailedLogins(db, row)
  const user = toUser(row)
  const token = await sign(
    { sub: user.id, name: user.name, email: user.email, role: user.role, exp: tokenExpiry() },
    secret,
    'HS256',
  )
  return c.json({ token, user })
})

app.get('/api/auth/me', async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const user = await findUserById(db, c.get('user').sub)
  if (!user || !user.active) return c.json({ error: 'Não autenticado' }, 401)
  return c.json({ user })
})

app.post('/api/auth/logout', (c) => c.json({ ok: true }))

app.post('/api/auth/setup', zValidator('json', setupSchema), async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  if ((await countUsers(db)) > 0) {
    return c.json({ error: 'Já existe um usuário cadastrado' }, 403)
  }
  const { name, email, password } = c.req.valid('json')
  const user = await createUser(db, { name, email, passwordHash: await hashPassword(password), role: 'admin' })
  return c.json({ user }, 201)
})

// ---------------------------------------------------------------------------
// Users (admin only)
// ---------------------------------------------------------------------------
app.get('/api/users', requireAdmin, async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  return c.json(await listUsers(db))
})

app.post('/api/users', requireAdmin, zValidator('json', userInputSchema), async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const { name, email, password, role } = c.req.valid('json')
  if (await findUserByEmail(db, email)) {
    return c.json({ error: 'Já existe um usuário com esse e-mail' }, 409)
  }
  const user = await createUser(db, { name, email, passwordHash: await hashPassword(password), role })
  return c.json(user, 201)
})

app.patch('/api/users/:id', requireAdmin, zValidator('json', userPatchSchema), async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const id = c.req.param('id')
  if (!validId(id)) return c.json({ error: 'Usuário não encontrado' }, 404)
  const patch = c.req.valid('json')
  if (patch.active === false && c.get('user').sub === id) {
    return c.json({ error: 'Você não pode desativar a sua própria conta' }, 403)
  }
  const user = await updateUser(db, id, patch)
  return user ? c.json(user) : c.json({ error: 'Usuário não encontrado' }, 404)
})

// ---------------------------------------------------------------------------
// Leads
// ---------------------------------------------------------------------------
app.get('/api/leads', async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const status = queryFilter(c, 'status', LEAD_STATUSES)
  const source = queryFilter(c, 'source', LEAD_SOURCES)
  const search = querySearch(c)
  if (status === null) return c.json(invalidQuery('status'), 400)
  if (source === null) return c.json(invalidQuery('source'), 400)
  if (search === null) return c.json({ error: 'Busca muito longa' }, 400)
  const items = await listLeads(db, { status, source, search })
  return c.json(items)
})

app.get('/api/leads/:id', async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const id = c.req.param('id')
  if (!validId(id)) return c.json({ error: 'Lead não encontrado' }, 404)
  const item = await findLead(db, id)
  return item ? c.json(item) : c.json({ error: 'Lead não encontrado' }, 404)
})

app.post('/api/leads', zValidator('json', leadInputSchema), async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const lead = await createLead(db, c.req.valid('json'))
  return c.json(lead, 201)
})

app.patch('/api/leads/:id', zValidator('json', leadInputSchema.partial().strict()), async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const id = c.req.param('id')
  if (!validId(id)) return c.json({ error: 'Lead não encontrado' }, 404)
  const item = await updateLead(db, id, c.req.valid('json'))
  return item ? c.json(item) : c.json({ error: 'Lead não encontrado' }, 404)
})

app.delete('/api/leads/:id', async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const id = c.req.param('id')
  if (!validId(id)) return c.json({ error: 'Lead não encontrado' }, 404)
  const ok = await removeLead(db, id)
  return ok ? c.json({ ok: true }) : c.json({ error: 'Lead não encontrado' }, 404)
})

// ---------------------------------------------------------------------------
// Properties
// ---------------------------------------------------------------------------
app.get('/api/properties', async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const purpose = queryFilter(c, 'purpose', PROPERTY_PURPOSES)
  const type = queryFilter(c, 'type', PROPERTY_TYPES)
  const status = queryFilter(c, 'status', PROPERTY_STATUSES)
  if (purpose === null) return c.json(invalidQuery('purpose'), 400)
  if (type === null) return c.json(invalidQuery('type'), 400)
  if (status === null) return c.json(invalidQuery('status'), 400)
  const items = await listProperties(db, { purpose, type, status })
  return c.json(items)
})

app.get('/api/properties/:id', async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const id = c.req.param('id')
  if (!validId(id)) return c.json({ error: 'Imóvel não encontrado' }, 404)
  const item = await findProperty(db, id)
  return item ? c.json(item) : c.json({ error: 'Imóvel não encontrado' }, 404)
})

app.post('/api/properties', zValidator('json', propertyInputSchema), async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const property = await createProperty(db, c.req.valid('json'))
  return c.json(property, 201)
})

app.patch('/api/properties/:id', zValidator('json', propertyInputSchema.partial().strict()), async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const id = c.req.param('id')
  if (!validId(id)) return c.json({ error: 'Imóvel não encontrado' }, 404)
  const item = await updateProperty(db, id, c.req.valid('json'))
  return item ? c.json(item) : c.json({ error: 'Imóvel não encontrado' }, 404)
})

app.delete('/api/properties/:id', async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const id = c.req.param('id')
  if (!validId(id)) return c.json({ error: 'Imóvel não encontrado' }, 404)
  const ok = await removeProperty(db, id)
  return ok ? c.json({ ok: true }) : c.json({ error: 'Imóvel não encontrado' }, 404)
})

// ---------------------------------------------------------------------------
// Deals (funnel)
// ---------------------------------------------------------------------------
app.get('/api/deals', async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const stage = queryFilter(c, 'stage', DEAL_STAGES)
  if (stage === null) return c.json(invalidQuery('stage'), 400)
  return c.json(await listDeals(db, stage))
})

app.post('/api/deals', zValidator('json', dealInputSchema), async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const deal = await createDeal(db, c.req.valid('json'))
  return c.json(deal, 201)
})

app.patch('/api/deals/:id', zValidator('json', dealInputSchema.partial().strict()), async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const id = c.req.param('id')
  if (!validId(id)) return c.json({ error: 'Negociação não encontrada' }, 404)
  const item = await updateDeal(db, id, c.req.valid('json'))
  return item ? c.json(item) : c.json({ error: 'Negociação não encontrada' }, 404)
})

// ---------------------------------------------------------------------------
// Visits
// ---------------------------------------------------------------------------
app.get('/api/visits', async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const status = queryFilter(c, 'status', VISIT_STATUSES)
  if (status === null) return c.json(invalidQuery('status'), 400)
  return c.json(await listVisits(db, status))
})

app.post('/api/visits', zValidator('json', visitInputSchema), async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const visit = await createVisit(db, c.req.valid('json'))
  return c.json(visit, 201)
})

app.patch('/api/visits/:id', zValidator('json', visitInputSchema.partial().strict()), async (c) => {
  const db = dbOrNull(c.env)
  if (!db) return c.json(ERROR_NO_DB, 503)
  const id = c.req.param('id')
  if (!validId(id)) return c.json({ error: 'Visita não encontrada' }, 404)
  const item = await updateVisit(db, id, c.req.valid('json'))
  return item ? c.json(item) : c.json({ error: 'Visita não encontrada' }, 404)
})

app.notFound((c) => c.json({ error: 'Rota não encontrada' }, 404))

export default app
