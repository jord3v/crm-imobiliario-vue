import { z } from 'zod'

// ---------------------------------------------------------------------------
// Enums / constantes partilhadas entre o front (Vue) e o back (Hono)
// ---------------------------------------------------------------------------

export const ORIGENS_LEAD = ['WhatsApp', 'Instagram', 'Indicação', 'Portal', 'Site'] as const
export type OrigemLead = (typeof ORIGENS_LEAD)[number]

export const INTERESSES = ['compra', 'aluguel'] as const
export type Interesse = (typeof INTERESSES)[number]

export const STATUS_LEAD = ['novo', 'em_atendimento', 'visita', 'proposta', 'fechado', 'perdido'] as const
export type StatusLead = (typeof STATUS_LEAD)[number]

export const STATUS_LEAD_LABEL: Record<StatusLead, string> = {
  novo: 'Novo',
  em_atendimento: 'Em atendimento',
  visita: 'Visita',
  proposta: 'Proposta',
  fechado: 'Fechado',
  perdido: 'Perdido',
}

export const TIPOS_IMOVEL = ['apartamento', 'casa', 'comercial', 'terreno'] as const
export type TipoImovel = (typeof TIPOS_IMOVEL)[number]

export const TIPO_IMOVEL_LABEL: Record<TipoImovel, string> = {
  apartamento: 'Apartamento',
  casa: 'Casa',
  comercial: 'Comercial',
  terreno: 'Terreno',
}

export const FINALIDADES = ['venda', 'locacao', 'temporada'] as const
export type Finalidade = (typeof FINALIDADES)[number]

export const FINALIDADE_LABEL: Record<Finalidade, string> = {
  venda: 'Venda',
  locacao: 'Locação',
  temporada: 'Temporada',
}

export const STATUS_IMOVEL = ['disponivel', 'reservado', 'vendido', 'alugado'] as const
export type StatusImovel = (typeof STATUS_IMOVEL)[number]

export const STATUS_IMOVEL_LABEL: Record<StatusImovel, string> = {
  disponivel: 'Disponível',
  reservado: 'Reservado',
  vendido: 'Vendido',
  alugado: 'Alugado',
}

/** Etapas do funil de negociação. O Kanban tem 7 colunas: a última coluna
 *  ("Fechado / Perdido") agrupa as etapas `fechado` e `perdido`. */
export const ETAPAS_FUNIL = [
  'novo',
  'contato',
  'visita_agendada',
  'visita_realizada',
  'proposta',
  'negociacao',
  'fechado',
  'perdido',
] as const
export type EtapaFunil = (typeof ETAPAS_FUNIL)[number]

export const ETAPA_FUNIL_LABEL: Record<EtapaFunil, string> = {
  novo: 'Novo lead',
  contato: 'Primeiro contato',
  visita_agendada: 'Visita agendada',
  visita_realizada: 'Visita realizada',
  proposta: 'Proposta enviada',
  negociacao: 'Em negociação',
  fechado: 'Fechado',
  perdido: 'Perdido',
}

/** Colunas do Kanban (7). Cada coluna lista as etapas indicadas em `etapas`. */
export const FUNIL_COLUNAS: { id: string; titulo: string; etapas: EtapaFunil[] }[] = [
  { id: 'novo', titulo: 'Novo lead', etapas: ['novo'] },
  { id: 'contato', titulo: 'Primeiro contato', etapas: ['contato'] },
  { id: 'visita_agendada', titulo: 'Visita agendada', etapas: ['visita_agendada'] },
  { id: 'visita_realizada', titulo: 'Visita realizada', etapas: ['visita_realizada'] },
  { id: 'proposta', titulo: 'Proposta enviada', etapas: ['proposta'] },
  { id: 'negociacao', titulo: 'Em negociação', etapas: ['negociacao'] },
  { id: 'fechado_perdido', titulo: 'Fechado / Perdido', etapas: ['fechado', 'perdido'] },
]

export const STATUS_VISITA = ['agendada', 'realizada', 'cancelada'] as const
export type StatusVisita = (typeof STATUS_VISITA)[number]

export const STATUS_VISITA_LABEL: Record<StatusVisita, string> = {
  agendada: 'Agendada',
  realizada: 'Realizada',
  cancelada: 'Cancelada',
}

// ---------------------------------------------------------------------------
// Schemas Zod (validação única: usada pela API Hono e reaproveitada no front)
// ---------------------------------------------------------------------------

export const leadSchema = z.object({
  id: z.string(),
  nome: z.string().min(2, 'Informe o nome do lead'),
  telefone: z.string().min(10, 'Informe um telefone/WhatsApp válido'),
  email: z.string().email('E-mail inválido').optional().or(z.literal('')),
  origem: z.enum(ORIGENS_LEAD),
  interesse: z.enum(INTERESSES),
  faixaValorMin: z.number().nonnegative().optional(),
  faixaValorMax: z.number().nonnegative().optional(),
  status: z.enum(STATUS_LEAD),
  imovelInteresseId: z.string().optional(),
  observacoes: z.string().optional(),
  criadoEm: z.string(),
})

export const leadInputSchema = leadSchema.omit({ id: true, criadoEm: true })
export type Lead = z.infer<typeof leadSchema>
export type LeadInput = z.infer<typeof leadInputSchema>

/** Cliente = lead convertido (venda/aluguel fechado), com dados cadastrais. */
export const clienteSchema = leadSchema.extend({
  documento: z.string().optional(),
  endereco: z.string().optional(),
  convertidoEm: z.string().optional(),
})
export type Cliente = z.infer<typeof clienteSchema>

export const imovelSchema = z.object({
  id: z.string(),
  codigo: z.string().min(1, 'Informe o código do imóvel (ex.: AP01)'),
  tipo: z.enum(TIPOS_IMOVEL),
  finalidade: z.enum(FINALIDADES),
  valor: z.number().positive('Informe o valor'),
  dormitorios: z.number().int().nonnegative(),
  banheiros: z.number().int().nonnegative(),
  vagas: z.number().int().nonnegative(),
  metragem: z.number().positive('Informe a metragem (m²)'),
  areaTerreno: z.number().positive().optional(),
  bairro: z.string().min(1, 'Informe o bairro'),
  cidade: z.string().min(1, 'Informe a cidade'),
  uf: z.string().length(2),
  cep: z.string().optional(),
  financiamento: z.boolean(),
  permuta: z.boolean().optional(),
  status: z.enum(STATUS_IMOVEL),
  descricao: z.string().optional(),
  fotos: z.array(z.string()).default([]),
  proprietarioId: z.string().optional(),
  criadoEm: z.string(),
})

export const imovelInputSchema = imovelSchema.omit({ id: true, criadoEm: true })
export type Imovel = z.infer<typeof imovelSchema>
export type ImovelInput = z.infer<typeof imovelInputSchema>

export const negociacaoSchema = z.object({
  id: z.string(),
  leadId: z.string(),
  imovelId: z.string(),
  etapa: z.enum(ETAPAS_FUNIL),
  valor: z.number().positive(),
  observacoes: z.string().optional(),
  criadoEm: z.string(),
  atualizadoEm: z.string(),
})

export const negociacaoInputSchema = negociacaoSchema.omit({ id: true, criadoEm: true, atualizadoEm: true })
export type Negociacao = z.infer<typeof negociacaoSchema>
export type NegociacaoInput = z.infer<typeof negociacaoInputSchema>

export const visitaSchema = z.object({
  id: z.string(),
  leadId: z.string(),
  imovelId: z.string(),
  dataHora: z.string(), // ISO 8601
  status: z.enum(STATUS_VISITA),
  observacoes: z.string().optional(),
  criadoEm: z.string(),
})

export const visitaInputSchema = visitaSchema.omit({ id: true, criadoEm: true })
export type Visita = z.infer<typeof visitaSchema>
export type VisitaInput = z.infer<typeof visitaInputSchema>

// ---------------------------------------------------------------------------
// Usuários / autenticação
// ---------------------------------------------------------------------------

export const PAPEIS_USUARIO = ['admin', 'corretor'] as const
export type PapelUsuario = (typeof PAPEIS_USUARIO)[number]

export const PAPEL_USUARIO_LABEL: Record<PapelUsuario, string> = {
  admin: 'Administrador',
  corretor: 'Corretor',
}

/** Usuário devolvido pela API — nunca inclui senha_hash. */
export const usuarioSchema = z.object({
  id: z.string(),
  nome: z.string().min(2, 'Informe o nome'),
  email: z.string().email('E-mail inválido'),
  papel: z.enum(PAPEIS_USUARIO),
  ativo: z.boolean(),
  criadoEm: z.string(),
  atualizadoEm: z.string(),
})
export type Usuario = z.infer<typeof usuarioSchema>

/** Criação de usuário (só admin). A senha é transformada em hash PBKDF2 no servidor. */
export const usuarioInputSchema = z.object({
  nome: z.string().min(2, 'Informe o nome'),
  email: z.string().email('E-mail inválido'),
  senha: z.string().min(8, 'A senha precisa ter ao menos 8 caracteres'),
  papel: z.enum(PAPEIS_USUARIO).default('corretor'),
})
export type UsuarioInput = z.infer<typeof usuarioInputSchema>

export const loginSchema = z.object({
  email: z.string().email('E-mail inválido'),
  senha: z.string().min(1, 'Informe a senha'),
})
export type LoginInput = z.infer<typeof loginSchema>

/** Primeiro acesso: cria o administrador inicial. Só funciona quando não há usuários. */
export const setupSchema = z.object({
  nome: z.string().min(2, 'Informe o nome'),
  email: z.string().email('E-mail inválido'),
  senha: z.string().min(8, 'A senha precisa ter ao menos 8 caracteres'),
})
export type SetupInput = z.infer<typeof setupSchema>

export const authResponseSchema = z.object({
  token: z.string(),
  usuario: usuarioSchema,
})
export type AuthResponse = z.infer<typeof authResponseSchema>

// ---------------------------------------------------------------------------
// Dados de demonstração (seed) — nomes fictícios, NÃO são dados reais.
// Usados pelo front (Pinia) e pela API Hono, para a base nascer navegável.
// ---------------------------------------------------------------------------

export const seedLeads: Lead[] = [
  {
    id: 'lead-01', nome: 'Mariana Souza', telefone: '(11) 98765-1010', email: 'mariana.souza@exemplo.com',
    origem: 'WhatsApp', interesse: 'compra', faixaValorMin: 350000, faixaValorMax: 550000,
    status: 'visita', imovelInteresseId: 'imov-01', observacoes: 'Procura apê com 2 quartos perto do metrô.',
    criadoEm: '2026-12-01T10:00:00-03:00',
  },
  {
    id: 'lead-02', nome: 'Carlos Almeida', telefone: '(11) 97654-2020', email: 'carlos.almeida@exemplo.com',
    origem: 'Instagram', interesse: 'aluguel', faixaValorMin: 2500, faixaValorMax: 4000,
    status: 'em_atendimento', imovelInteresseId: 'imov-03', observacoes: 'Precisa de vaga de garagem.',
    criadoEm: '2026-12-02T14:30:00-03:00',
  },
  {
    id: 'lead-03', nome: 'Fernanda Lima', telefone: '(21) 96543-3030', email: '',
    origem: 'Indicação', interesse: 'compra', faixaValorMin: 600000, faixaValorMax: 900000,
    status: 'proposta', imovelInteresseId: 'imov-02', observacoes: 'Indicada pela cliente Patrícia Ramos.',
    criadoEm: '2026-11-28T09:15:00-03:00',
  },
  {
    id: 'lead-04', nome: 'Rafael Torres', telefone: '(11) 95432-4040', email: 'rafael.torres@exemplo.com',
    origem: 'Portal', interesse: 'compra', faixaValorMin: 250000, faixaValorMax: 380000,
    status: 'novo', imovelInteresseId: 'imov-04', observacoes: 'Primeiro imóvel, aceita financiamento.',
    criadoEm: '2026-12-05T18:00:00-03:00',
  },
  {
    id: 'lead-05', nome: 'Juliana Castro', telefone: '(31) 94321-5050', email: 'juliana.castro@exemplo.com',
    origem: 'Site', interesse: 'aluguel', faixaValorMin: 1800, faixaValorMax: 2800,
    status: 'em_atendimento', imovelInteresseId: 'imov-05', observacoes: 'Mudança prevista para janeiro.',
    criadoEm: '2026-12-04T11:45:00-03:00',
  },
  {
    id: 'lead-06', nome: 'Pedro Henrique Mendes', telefone: '(11) 93210-6060', email: '',
    origem: 'WhatsApp', interesse: 'compra', faixaValorMin: 1200000, faixaValorMax: 1800000,
    status: 'proposta', imovelInteresseId: 'imov-06', observacoes: 'Casa com quintal, bairro tranquilo.',
    criadoEm: '2026-11-25T16:20:00-03:00',
  },
]

export const seedImoveis: Imovel[] = [
  {
    id: 'imov-01', codigo: 'AP01', tipo: 'apartamento', finalidade: 'venda', valor: 480000,
    dormitorios: 2, banheiros: 1, vagas: 1, metragem: 68, bairro: 'Jardim São José', cidade: 'São Paulo', uf: 'SP',
    cep: '05875-000', financiamento: true, status: 'disponivel',
    descricao: 'Apartamento com varanda e área de lazer no condomínio.',
    fotos: [], criadoEm: '2026-11-20T10:00:00-03:00',
  },
  {
    id: 'imov-02', codigo: 'AP02', tipo: 'apartamento', finalidade: 'venda', valor: 750000,
    dormitorios: 3, banheiros: 2, vagas: 2, metragem: 110, bairro: 'Moema', cidade: 'São Paulo', uf: 'SP',
    cep: '04077-000', financiamento: true, status: 'disponivel',
    descricao: 'Apartamento amplo, 3 quartos sendo 1 suíte, andar alto.',
    fotos: [], criadoEm: '2026-11-18T10:00:00-03:00',
  },
  {
    id: 'imov-03', codigo: 'CS01', tipo: 'casa', finalidade: 'locacao', valor: 3200,
    dormitorios: 3, banheiros: 2, vagas: 2, metragem: 140, areaTerreno: 250, bairro: 'Capão Redondo', cidade: 'São Paulo', uf: 'SP',
    cep: '05860-000', financiamento: false, status: 'disponivel',
    descricao: 'Casa com quintal e churrasqueira, ideal para família.',
    fotos: [], criadoEm: '2026-11-22T10:00:00-03:00',
  },
  {
    id: 'imov-04', codigo: 'AP03', tipo: 'apartamento', finalidade: 'venda', valor: 320000,
    dormitorios: 2, banheiros: 1, vagas: 1, metragem: 55, bairro: 'Santo Amaro', cidade: 'São Paulo', uf: 'SP',
    cep: '04700-000', financiamento: true, status: 'disponivel',
    descricao: 'Apartamento compacto, ótimo para primeiro imóvel.',
    fotos: [], criadoEm: '2026-12-01T10:00:00-03:00',
  },
  {
    id: 'imov-05', codigo: 'AP04', tipo: 'apartamento', finalidade: 'locacao', valor: 2400,
    dormitorios: 1, banheiros: 1, vagas: 0, metragem: 42, bairro: 'Bela Vista', cidade: 'São Paulo', uf: 'SP',
    cep: '01310-000', financiamento: false, status: 'disponivel',
    descricao: 'Studio mobiliado, próximo ao metrô.',
    fotos: [], criadoEm: '2026-12-02T10:00:00-03:00',
  },
  {
    id: 'imov-06', codigo: 'CS02', tipo: 'casa', finalidade: 'venda', valor: 1450000,
    dormitorios: 4, banheiros: 3, vagas: 3, metragem: 220, areaTerreno: 400, bairro: 'Morumbi', cidade: 'São Paulo', uf: 'SP',
    cep: '05700-000', financiamento: true, status: 'reservado',
    descricao: 'Casa em condomínio fechado, 4 quartos, piscina.',
    fotos: [], criadoEm: '2026-11-15T10:00:00-03:00',
  },
]

export const seedNegociacoes: Negociacao[] = [
  { id: 'neg-01', leadId: 'lead-01', imovelId: 'imov-01', etapa: 'visita_realizada', valor: 480000, observacoes: 'Visita feita, gostou do imóvel.', criadoEm: '2026-12-02T10:00:00-03:00', atualizadoEm: '2026-12-04T10:00:00-03:00' },
  { id: 'neg-02', leadId: 'lead-03', imovelId: 'imov-02', etapa: 'proposta', valor: 720000, observacoes: 'Proposta enviada, aguardando retorno.', criadoEm: '2026-11-29T10:00:00-03:00', atualizadoEm: '2026-12-03T10:00:00-03:00' },
  { id: 'neg-03', leadId: 'lead-06', imovelId: 'imov-06', etapa: 'negociacao', valor: 1400000, observacoes: 'Negociando forma de pagamento.', criadoEm: '2026-11-26T10:00:00-03:00', atualizadoEm: '2026-12-05T10:00:00-03:00' },
  { id: 'neg-04', leadId: 'lead-02', imovelId: 'imov-03', etapa: 'contato', valor: 3200, observacoes: 'Primeiro contato feito por WhatsApp.', criadoEm: '2026-12-03T10:00:00-03:00', atualizadoEm: '2026-12-03T10:00:00-03:00' },
  { id: 'neg-05', leadId: 'lead-04', imovelId: 'imov-04', etapa: 'novo', valor: 320000, observacoes: '', criadoEm: '2026-12-05T18:00:00-03:00', atualizadoEm: '2026-12-05T18:00:00-03:00' },
]

export const seedVisitas: Visita[] = [
  { id: 'vis-01', leadId: 'lead-01', imovelId: 'imov-01', dataHora: '2026-12-07T10:00:00-03:00', status: 'agendada', observacoes: 'Levar chave do apartamento.', criadoEm: '2026-12-04T10:00:00-03:00' },
  { id: 'vis-02', leadId: 'lead-02', imovelId: 'imov-03', dataHora: '2026-12-08T15:00:00-03:00', status: 'agendada', observacoes: '', criadoEm: '2026-12-04T11:00:00-03:00' },
  { id: 'vis-03', leadId: 'lead-03', imovelId: 'imov-02', dataHora: '2026-12-03T11:00:00-03:00', status: 'realizada', observacoes: 'Cliente gostou, pediu proposta.', criadoEm: '2026-12-01T10:00:00-03:00' },
  { id: 'vis-04', leadId: 'lead-05', imovelId: 'imov-05', dataHora: '2026-12-09T09:30:00-03:00', status: 'agendada', observacoes: 'Studio mobiliado.', criadoEm: '2026-12-05T10:00:00-03:00' },
]
