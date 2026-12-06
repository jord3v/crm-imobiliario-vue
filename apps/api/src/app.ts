import {
  imovelInputSchema,
  leadInputSchema,
  negociacaoInputSchema,
  visitaInputSchema,
} from '@crm/shared'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { zValidator } from '@hono/zod-validator'
import {
  atualizarImovel,
  atualizarLead,
  atualizarNegociacao,
  atualizarVisita,
  buscarImovel,
  buscarLead,
  criarImovel,
  criarLead,
  criarNegociacao,
  criarVisita,
  getDb,
  listarImoveis,
  listarLeads,
  listarNegociacoes,
  listarVisitas,
  nowIso,
  removerImovel,
  removerLead,
  type D1,
} from './db/repository.js'

// ---------------------------------------------------------------------------
// App Hono — sem nada de Node aqui (sem fs, net ou @hono/node-server):
// roda no Cloudflare Workers e no `wrangler dev --local` com D1 local.
// O banco chega pelo binding D1 (`c.env.DB`, ver wrangler.toml).
// As rotas e os formatos de resposta são os mesmos da base inicial.
// ---------------------------------------------------------------------------

export type Env = {
  Bindings: {
    DB?: D1
    FRONT_URL?: string
  }
}

export const app = new Hono<Env>()

app.use('/api/*', async (c, next) => {
  const corsMiddleware = cors({
    origin: (origin) => {
      const permitido = c.env.FRONT_URL ?? 'http://localhost:5173'
      // Em dev o front Vite roda em localhost:5173; em produção o Jorge
      // ajusta FRONT_URL no wrangler.toml / `wrangler secret put`.
      return origin === permitido ? origin : permitido
    },
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  })
  return corsMiddleware(c, next)
})

/** Devolve o Drizzle ligado ao D1, ou null quando o binding falta. */
function dbOuNull(env: Env['Bindings']) {
  return getDb(env.DB)
}

const ERRO_SEM_DB = { erro: 'Banco de dados não configurado (binding D1 ausente)' } as const

// ---------------------------------------------------------------------------
// Health
// ---------------------------------------------------------------------------
app.get('/api/health', (c) =>
  c.json({ ok: true, service: 'crm-imobiliario-api', db: c.env.DB ? 'd1' : 'ausente', ts: nowIso() }),
)

// ---------------------------------------------------------------------------
// Leads
// ---------------------------------------------------------------------------
app.get('/api/leads', async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  const items = await listarLeads(db, {
    status: c.req.query('status'),
    origem: c.req.query('origem'),
    busca: c.req.query('busca'),
  })
  return c.json(items)
})

app.get('/api/leads/:id', async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  const item = await buscarLead(db, c.req.param('id'))
  return item ? c.json(item) : c.json({ erro: 'Lead não encontrado' }, 404)
})

app.post('/api/leads', zValidator('json', leadInputSchema), async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  const lead = await criarLead(db, c.req.valid('json'))
  return c.json(lead, 201)
})

app.patch('/api/leads/:id', zValidator('json', leadInputSchema.partial()), async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  const item = await atualizarLead(db, c.req.param('id'), c.req.valid('json'))
  return item ? c.json(item) : c.json({ erro: 'Lead não encontrado' }, 404)
})

app.delete('/api/leads/:id', async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  const ok = await removerLead(db, c.req.param('id'))
  return ok ? c.json({ ok: true }) : c.json({ erro: 'Lead não encontrado' }, 404)
})

// ---------------------------------------------------------------------------
// Imóveis
// ---------------------------------------------------------------------------
app.get('/api/imoveis', async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  const items = await listarImoveis(db, {
    finalidade: c.req.query('finalidade'),
    tipo: c.req.query('tipo'),
    status: c.req.query('status'),
  })
  return c.json(items)
})

app.get('/api/imoveis/:id', async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  const item = await buscarImovel(db, c.req.param('id'))
  return item ? c.json(item) : c.json({ erro: 'Imóvel não encontrado' }, 404)
})

app.post('/api/imoveis', zValidator('json', imovelInputSchema), async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  const imovel = await criarImovel(db, c.req.valid('json'))
  return c.json(imovel, 201)
})

app.patch('/api/imoveis/:id', zValidator('json', imovelInputSchema.partial()), async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  const item = await atualizarImovel(db, c.req.param('id'), c.req.valid('json'))
  return item ? c.json(item) : c.json({ erro: 'Imóvel não encontrado' }, 404)
})

app.delete('/api/imoveis/:id', async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  const ok = await removerImovel(db, c.req.param('id'))
  return ok ? c.json({ ok: true }) : c.json({ erro: 'Imóvel não encontrado' }, 404)
})

// ---------------------------------------------------------------------------
// Negociações (funil)
// ---------------------------------------------------------------------------
app.get('/api/negociacoes', async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  return c.json(await listarNegociacoes(db, c.req.query('etapa')))
})

app.post('/api/negociacoes', zValidator('json', negociacaoInputSchema), async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  const neg = await criarNegociacao(db, c.req.valid('json'))
  return c.json(neg, 201)
})

app.patch('/api/negociacoes/:id', zValidator('json', negociacaoInputSchema.partial()), async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  const item = await atualizarNegociacao(db, c.req.param('id'), c.req.valid('json'))
  return item ? c.json(item) : c.json({ erro: 'Negociação não encontrada' }, 404)
})

// ---------------------------------------------------------------------------
// Visitas
// ---------------------------------------------------------------------------
app.get('/api/visitas', async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  return c.json(await listarVisitas(db, c.req.query('status')))
})

app.post('/api/visitas', zValidator('json', visitaInputSchema), async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  const visita = await criarVisita(db, c.req.valid('json'))
  return c.json(visita, 201)
})

app.patch('/api/visitas/:id', zValidator('json', visitaInputSchema.partial()), async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  const item = await atualizarVisita(db, c.req.param('id'), c.req.valid('json'))
  return item ? c.json(item) : c.json({ erro: 'Visita não encontrada' }, 404)
})

app.notFound((c) => c.json({ erro: 'Rota não encontrada' }, 404))

export default app
