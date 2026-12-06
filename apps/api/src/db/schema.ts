import { index, integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

// ---------------------------------------------------------------------------
// Schema Drizzle ORM para Cloudflare D1 (SQLite).
// Espelha os tipos de @crm/shared (packages/shared/src/index.ts):
// - ids são texto (uuid ou 'lead-xxx' gerado pela API)
// - valores em REAIS como número (ex.: 480000), NÃO em centavos — é assim
//   que o shared define `valor`, `faixaValorMin` e `faixaValorMax`
// - datas como texto ISO 8601
// - booleanos como INTEGER 0/1 (o SQLite não tem tipo booleano)
// - campos opcionais do shared viram colunas NULL
// - fotos do imóvel são guardadas como JSON em texto
// ---------------------------------------------------------------------------

export const leads = sqliteTable(
  'leads',
  {
    id: text('id').primaryKey(),
    nome: text('nome').notNull(),
    telefone: text('telefone').notNull(),
    email: text('email'),
    origem: text('origem').notNull(),
    interesse: text('interesse').notNull(),
    faixaValorMin: real('faixa_valor_min'),
    faixaValorMax: real('faixa_valor_max'),
    status: text('status').notNull(),
    imovelInteresseId: text('imovel_interesse_id'),
    observacoes: text('observacoes'),
    criadoEm: text('criado_em').notNull(),
  },
  (t) => [index('leads_status_idx').on(t.status)],
)

export const imoveis = sqliteTable(
  'imoveis',
  {
    id: text('id').primaryKey(),
    codigo: text('codigo').notNull(),
    tipo: text('tipo').notNull(),
    finalidade: text('finalidade').notNull(),
    valor: real('valor').notNull(),
    dormitorios: integer('dormitorios').notNull().default(0),
    banheiros: integer('banheiros').notNull().default(0),
    vagas: integer('vagas').notNull().default(0),
    metragem: real('metragem').notNull(),
    areaTerreno: real('area_terreno'),
    bairro: text('bairro').notNull(),
    cidade: text('cidade').notNull(),
    uf: text('uf').notNull(),
    cep: text('cep'),
    financiamento: integer('financiamento').notNull().default(0),
    permuta: integer('permuta').notNull().default(0),
    status: text('status').notNull(),
    descricao: text('descricao'),
    fotos: text('fotos').notNull().default('[]'),
    proprietarioId: text('proprietario_id'),
    criadoEm: text('criado_em').notNull(),
  },
  (t) => [uniqueIndex('imoveis_codigo_idx').on(t.codigo), index('imoveis_status_idx').on(t.status)],
)

export const negociacoes = sqliteTable(
  'negociacoes',
  {
    id: text('id').primaryKey(),
    leadId: text('lead_id').notNull(),
    imovelId: text('imovel_id').notNull(),
    etapa: text('etapa').notNull(),
    valor: real('valor').notNull(),
    observacoes: text('observacoes'),
    criadoEm: text('criado_em').notNull(),
    atualizadoEm: text('atualizado_em').notNull(),
  },
  (t) => [index('negociacoes_lead_idx').on(t.leadId), index('negociacoes_imovel_idx').on(t.imovelId)],
)

export const usuarios = sqliteTable(
  'usuarios',
  {
    id: text('id').primaryKey(),
    nome: text('nome').notNull(),
    email: text('email').notNull(),
    senhaHash: text('senha_hash').notNull(),
    papel: text('papel').notNull(),
    ativo: integer('ativo').notNull().default(1),
    criadoEm: text('criado_em').notNull(),
    atualizadoEm: text('atualizado_em').notNull(),
  },
  (t) => [uniqueIndex('usuarios_email_idx').on(t.email)],
)

export const visitas = sqliteTable(
  'visitas',
  {
    id: text('id').primaryKey(),
    leadId: text('lead_id').notNull(),
    imovelId: text('imovel_id').notNull(),
    dataHora: text('data_hora').notNull(),
    status: text('status').notNull(),
    observacoes: text('observacoes'),
    criadoEm: text('criado_em').notNull(),
  },
  (t) => [index('visitas_lead_idx').on(t.leadId), index('visitas_imovel_idx').on(t.imovelId)],
)
