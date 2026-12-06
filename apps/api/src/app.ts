import {
  imovelInputSchema,
  leadInputSchema,
  loginSchema,
  negociacaoInputSchema,
  setupSchema,
  usuarioInputSchema,
  visitaInputSchema,
} from '@crm/shared'
import { Hono, type Context, type Next } from 'hono'
import { cors } from 'hono/cors'
import { sign, verify } from 'hono/jwt'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { expiracaoToken, hashSenha, verificarSenha, type TokenPayload } from './auth.js'
import {
  atualizarImovel,
  atualizarLead,
  atualizarNegociacao,
  atualizarUsuario,
  atualizarVisita,
  buscarImovel,
  buscarLead,
  buscarUsuarioPorEmail,
  buscarUsuarioPorId,
  contarUsuarios,
  criarImovel,
  criarLead,
  criarNegociacao,
  criarUsuario,
  criarVisita,
  getDb,
  listarImoveis,
  listarLeads,
  listarNegociacoes,
  listarUsuarios,
  listarVisitas,
  nowIso,
  removerImovel,
  removerLead,
  toUsuario,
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
    /** Segredo do JWT — secret do Worker, nunca commitar (ver apps/api/.dev.vars.example). */
    JWT_SECRET?: string
  }
  Variables: {
    usuario: TokenPayload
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

// ---------------------------------------------------------------------------
// Autenticação (JWT) — protege todas as rotas, exceto as públicas abaixo.
// Públicas: GET /api/health, POST /api/auth/login, POST /api/auth/setup.
// Sem token ou token inválido/expirado -> 401; papel insuficiente -> 403.
// ---------------------------------------------------------------------------
const ROTAS_PUBLICAS = ['/api/health', '/api/auth/login', '/api/auth/setup']

app.use('/api/*', async (c, next) => {
  if (c.req.method === 'OPTIONS' || ROTAS_PUBLICAS.includes(c.req.path)) return next()
  const secret = c.env.JWT_SECRET
  if (!secret) {
    return c.json({ erro: 'Autenticação não configurada no servidor (JWT_SECRET ausente)' }, 500)
  }
  const auth = c.req.header('Authorization')
  const token = auth?.startsWith('Bearer ') ? auth.slice(7) : null
  if (!token) return c.json({ erro: 'Não autenticado' }, 401)
  try {
    const payload = (await verify(token, secret, 'HS256')) as unknown as TokenPayload
    if (!payload?.sub || !payload?.papel) return c.json({ erro: 'Não autenticado' }, 401)
    c.set('usuario', payload)
  } catch {
    return c.json({ erro: 'Não autenticado' }, 401)
  }
  return next()
})

async function exigirAdmin(c: Context<Env>, next: Next) {
  const usuario = c.get('usuario')
  if (usuario?.papel !== 'admin') return c.json({ erro: 'Acesso restrito a administradores' }, 403)
  return next()
}

const ERRO_SEM_DB = { erro: 'Banco de dados não configurado (binding D1 ausente)' } as const

// ---------------------------------------------------------------------------
// Health
// ---------------------------------------------------------------------------
app.get('/api/health', (c) =>
  c.json({ ok: true, service: 'crm-imobiliario-api', db: c.env.DB ? 'd1' : 'ausente', ts: nowIso() }),
)

// ---------------------------------------------------------------------------
// Autenticação
// ---------------------------------------------------------------------------
app.post('/api/auth/login', zValidator('json', loginSchema), async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  const secret = c.env.JWT_SECRET
  if (!secret) {
    return c.json({ erro: 'Autenticação não configurada no servidor (JWT_SECRET ausente)' }, 500)
  }
  const { email, senha } = c.req.valid('json')
  const row = await buscarUsuarioPorEmail(db, email)
  const senhaOk = row && row.ativo === 1 ? await verificarSenha(senha, row.senhaHash) : false
  if (!row || !senhaOk) return c.json({ erro: 'E-mail ou senha inválidos' }, 401)
  const usuario = toUsuario(row)
  const token = await sign(
    { sub: usuario.id, nome: usuario.nome, email: usuario.email, papel: usuario.papel, exp: expiracaoToken() },
    secret,
    'HS256',
  )
  return c.json({ token, usuario })
})

app.get('/api/auth/me', async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  const usuario = await buscarUsuarioPorId(db, c.get('usuario').sub)
  if (!usuario || !usuario.ativo) return c.json({ erro: 'Não autenticado' }, 401)
  return c.json({ usuario })
})

app.post('/api/auth/logout', (c) => c.json({ ok: true }))

app.post('/api/auth/setup', zValidator('json', setupSchema), async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  if ((await contarUsuarios(db)) > 0) {
    return c.json({ erro: 'Já existe um usuário cadastrado' }, 403)
  }
  const { nome, email, senha } = c.req.valid('json')
  const usuario = await criarUsuario(db, { nome, email, senhaHash: await hashSenha(senha), papel: 'admin' })
  return c.json({ usuario }, 201)
})

// ---------------------------------------------------------------------------
// Usuários (só admin)
// ---------------------------------------------------------------------------
app.get('/api/usuarios', exigirAdmin, async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  return c.json(await listarUsuarios(db))
})

app.post('/api/usuarios', exigirAdmin, zValidator('json', usuarioInputSchema), async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  const { nome, email, senha, papel } = c.req.valid('json')
  if (await buscarUsuarioPorEmail(db, email)) {
    return c.json({ erro: 'Já existe um usuário com esse e-mail' }, 409)
  }
  const usuario = await criarUsuario(db, { nome, email, senhaHash: await hashSenha(senha), papel })
  return c.json(usuario, 201)
})

const usuarioPatchSchema = z.object({
  nome: z.string().min(2).optional(),
  papel: z.enum(['admin', 'corretor']).optional(),
  ativo: z.boolean().optional(),
})

app.patch('/api/usuarios/:id', exigirAdmin, zValidator('json', usuarioPatchSchema), async (c) => {
  const db = dbOuNull(c.env)
  if (!db) return c.json(ERRO_SEM_DB, 503)
  const id = c.req.param('id')
  const patch = c.req.valid('json')
  if (patch.ativo === false && c.get('usuario').sub === id) {
    return c.json({ erro: 'Você não pode desativar a sua própria conta' }, 403)
  }
  const usuario = await atualizarUsuario(db, id, patch)
  return usuario ? c.json(usuario) : c.json({ erro: 'Usuário não encontrado' }, 404)
})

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
