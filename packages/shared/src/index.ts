import { z } from 'zod'

// ---------------------------------------------------------------------------
// Shared enums / constants — used by the Vue front and the Hono API.
// Identifiers are English; UI labels stay in pt-BR (see *_LABEL maps).
// Stored enum values are English too (e.g. lead status 'new', not 'novo').
// ---------------------------------------------------------------------------

export const LEAD_SOURCES = ['WhatsApp', 'Instagram', 'Indicação', 'Portal', 'Site'] as const
export type LeadSource = (typeof LEAD_SOURCES)[number]

export const LEAD_INTERESTS = ['buy', 'rent'] as const
export type LeadInterest = (typeof LEAD_INTERESTS)[number]

export const LEAD_INTEREST_LABEL: Record<LeadInterest, string> = {
  buy: 'Compra',
  rent: 'Aluguel',
}

export const LEAD_STATUSES = ['new', 'in_progress', 'visit', 'proposal', 'closed', 'lost'] as const
export type LeadStatus = (typeof LEAD_STATUSES)[number]

export const LEAD_STATUS_LABEL: Record<LeadStatus, string> = {
  new: 'Novo',
  in_progress: 'Em atendimento',
  visit: 'Visita',
  proposal: 'Proposta',
  closed: 'Fechado',
  lost: 'Perdido',
}

export const PROPERTY_TYPES = ['apartment', 'house', 'commercial', 'land'] as const
export type PropertyType = (typeof PROPERTY_TYPES)[number]

export const PROPERTY_TYPE_LABEL: Record<PropertyType, string> = {
  apartment: 'Apartamento',
  house: 'Casa',
  commercial: 'Comercial',
  land: 'Terreno',
}

export const PROPERTY_PURPOSES = ['sale', 'rent', 'seasonal'] as const
export type PropertyPurpose = (typeof PROPERTY_PURPOSES)[number]

export const PROPERTY_PURPOSE_LABEL: Record<PropertyPurpose, string> = {
  sale: 'Venda',
  rent: 'Locação',
  seasonal: 'Temporada',
}

export const PROPERTY_STATUSES = ['available', 'reserved', 'sold', 'rented'] as const
export type PropertyStatus = (typeof PROPERTY_STATUSES)[number]

export const PROPERTY_STATUS_LABEL: Record<PropertyStatus, string> = {
  available: 'Disponível',
  reserved: 'Reservado',
  sold: 'Vendido',
  rented: 'Alugado',
}

/** Deal funnel stages. The Kanban has 7 columns: the last one ("Closed /
 *  Lost") groups the `closed` and `lost` stages. */
export const DEAL_STAGES = [
  'new',
  'contact',
  'visit_scheduled',
  'visit_done',
  'proposal',
  'negotiating',
  'closed',
  'lost',
] as const
export type DealStage = (typeof DEAL_STAGES)[number]

export const DEAL_STAGE_LABEL: Record<DealStage, string> = {
  new: 'Novo lead',
  contact: 'Primeiro contato',
  visit_scheduled: 'Visita agendada',
  visit_done: 'Visita realizada',
  proposal: 'Proposta enviada',
  negotiating: 'Em negociação',
  closed: 'Fechado',
  lost: 'Perdido',
}

/** Kanban columns (7). Each column lists the stages it shows. */
export const FUNNEL_COLUMNS: { id: string; title: string; stages: DealStage[] }[] = [
  { id: 'new', title: 'Novo lead', stages: ['new'] },
  { id: 'contact', title: 'Primeiro contato', stages: ['contact'] },
  { id: 'visit_scheduled', title: 'Visita agendada', stages: ['visit_scheduled'] },
  { id: 'visit_done', title: 'Visita realizada', stages: ['visit_done'] },
  { id: 'proposal', title: 'Proposta enviada', stages: ['proposal'] },
  { id: 'negotiating', title: 'Em negociação', stages: ['negotiating'] },
  { id: 'closed_lost', title: 'Fechado / Perdido', stages: ['closed', 'lost'] },
]

export const VISIT_STATUSES = ['scheduled', 'done', 'cancelled'] as const
export type VisitStatus = (typeof VISIT_STATUSES)[number]

export const VISIT_STATUS_LABEL: Record<VisitStatus, string> = {
  scheduled: 'Agendada',
  done: 'Realizada',
  cancelled: 'Cancelada',
}

// ---------------------------------------------------------------------------
// Zod schemas — single source of validation, used by the Hono API and
// reused by the front. All input schemas are `.strict()` (unknown fields
// are rejected), strings are trimmed, e-mails are lowercased, and every
// field has a size bound so oversized payloads never reach the database.
// ---------------------------------------------------------------------------

const MAX_PRICE = 1_000_000_000
const MAX_AREA = 1_000_000

const idField = z.string().trim().min(1).max(64)
const nameField = z.string().trim().min(2, 'Informe o nome').max(120)
const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .email('E-mail inválido')
const optionalEmailField = z.union([emailField, z.literal('')]).optional()
const notesField = z.string().trim().max(2000).optional()
const passwordField = z.string().min(8, 'A senha precisa ter ao menos 8 caracteres').max(128)

export const leadSchema = z.object({
  id: idField,
  name: nameField,
  phone: z.string().trim().min(8, 'Informe um telefone/WhatsApp válido').max(20),
  email: optionalEmailField,
  source: z.enum(LEAD_SOURCES),
  interest: z.enum(LEAD_INTERESTS),
  minPrice: z.number().nonnegative().max(MAX_PRICE).optional(),
  maxPrice: z.number().nonnegative().max(MAX_PRICE).optional(),
  status: z.enum(LEAD_STATUSES),
  propertyId: idField.optional(),
  notes: notesField,
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const leadInputSchema = leadSchema.omit({ id: true, createdAt: true, updatedAt: true }).strict()
export type Lead = z.infer<typeof leadSchema>
export type LeadInput = z.infer<typeof leadInputSchema>

/** Client = converted lead (closed sale/rental), with registration data. */
export const clientSchema = leadSchema.extend({
  document: z.string().trim().max(20).optional(),
  address: z.string().trim().max(200).optional(),
  convertedAt: z.string().optional(),
})
export type Client = z.infer<typeof clientSchema>

export const propertySchema = z.object({
  id: idField,
  code: z.string().trim().min(1, 'Informe o código do imóvel (ex.: AP01)').max(20),
  type: z.enum(PROPERTY_TYPES),
  purpose: z.enum(PROPERTY_PURPOSES),
  price: z.number().positive('Informe o valor').max(MAX_PRICE),
  bedrooms: z.number().int().min(0).max(50),
  bathrooms: z.number().int().min(0).max(50),
  parkingSpaces: z.number().int().min(0).max(100),
  area: z.number().positive('Informe a metragem (m²)').max(MAX_AREA),
  landArea: z.number().positive().max(MAX_AREA).optional(),
  neighborhood: z.string().trim().min(1, 'Informe o bairro').max(120),
  city: z.string().trim().min(1, 'Informe a cidade').max(120),
  state: z.string().trim().length(2).toUpperCase(),
  zipCode: z.string().trim().max(10).optional(),
  financing: z.boolean().default(false),
  exchange: z.boolean().optional(),
  status: z.enum(PROPERTY_STATUSES),
  description: z.string().trim().max(5000).optional(),
  photos: z.array(z.string().trim().max(500)).max(20).default([]),
  ownerId: idField.optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const propertyInputSchema = propertySchema.omit({ id: true, createdAt: true, updatedAt: true }).strict()
export type Property = z.infer<typeof propertySchema>
export type PropertyInput = z.infer<typeof propertyInputSchema>

export const dealSchema = z.object({
  id: idField,
  leadId: idField,
  propertyId: idField,
  stage: z.enum(DEAL_STAGES),
  value: z.number().positive().max(MAX_PRICE),
  notes: notesField,
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const dealInputSchema = dealSchema.omit({ id: true, createdAt: true, updatedAt: true }).strict()
export type Deal = z.infer<typeof dealSchema>
export type DealInput = z.infer<typeof dealInputSchema>

export const visitSchema = z.object({
  id: idField,
  leadId: idField,
  propertyId: idField,
  scheduledAt: z.string().datetime({ offset: true }), // ISO 8601
  status: z.enum(VISIT_STATUSES),
  notes: notesField,
  createdAt: z.string(),
})

export const visitInputSchema = visitSchema.omit({ id: true, createdAt: true }).strict()
export type Visit = z.infer<typeof visitSchema>
export type VisitInput = z.infer<typeof visitInputSchema>

// ---------------------------------------------------------------------------
// Users / authentication
// ---------------------------------------------------------------------------

export const USER_ROLES = ['admin', 'agent'] as const
export type UserRole = (typeof USER_ROLES)[number]

export const USER_ROLE_LABEL: Record<UserRole, string> = {
  admin: 'Administrador',
  agent: 'Corretor',
}

/** User returned by the API — never includes password_hash. */
export const userSchema = z.object({
  id: idField,
  name: nameField,
  email: emailField,
  role: z.enum(USER_ROLES),
  active: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
})
export type User = z.infer<typeof userSchema>

/** User creation (admin only). The password is turned into a PBKDF2 hash on the server. */
export const userInputSchema = z
  .object({
    name: nameField,
    email: emailField,
    password: passwordField,
    role: z.enum(USER_ROLES).default('agent'),
  })
  .strict()
export type UserInput = z.infer<typeof userInputSchema>

/** Admin-only user patch. */
export const userPatchSchema = z
  .object({
    name: nameField.optional(),
    role: z.enum(USER_ROLES).optional(),
    active: z.boolean().optional(),
  })
  .strict()
export type UserPatch = z.infer<typeof userPatchSchema>

export const loginSchema = z
  .object({
    email: emailField,
    password: z.string().min(1, 'Informe a senha').max(128),
  })
  .strict()
export type LoginInput = z.infer<typeof loginSchema>

/** First access: creates the initial admin. Only works when no users exist. */
export const setupSchema = z
  .object({
    name: nameField,
    email: emailField,
    password: passwordField,
  })
  .strict()
export type SetupInput = z.infer<typeof setupSchema>

export const authResponseSchema = z.object({
  token: z.string(),
  user: userSchema,
})
export type AuthResponse = z.infer<typeof authResponseSchema>

// ---------------------------------------------------------------------------
// Demo seed data — fictitious names, NOT real data.
// Used by the front (Pinia) and the Hono API, so the base starts navigable.
// ---------------------------------------------------------------------------

export const seedLeads: Lead[] = [
  {
    id: 'lead-01', name: 'Mariana Souza', phone: '(11) 98765-1010', email: 'mariana.souza@exemplo.com',
    source: 'WhatsApp', interest: 'buy', minPrice: 350000, maxPrice: 550000,
    status: 'visit', propertyId: 'imov-01', notes: 'Procura apê com 2 quartos perto do metrô.',
    createdAt: '2026-12-01T10:00:00-03:00', updatedAt: '2026-12-01T10:00:00-03:00',
  },
  {
    id: 'lead-02', name: 'Carlos Almeida', phone: '(11) 97654-2020', email: 'carlos.almeida@exemplo.com',
    source: 'Instagram', interest: 'rent', minPrice: 2500, maxPrice: 4000,
    status: 'in_progress', propertyId: 'imov-03', notes: 'Precisa de vaga de garagem.',
    createdAt: '2026-12-02T14:30:00-03:00', updatedAt: '2026-12-02T14:30:00-03:00',
  },
  {
    id: 'lead-03', name: 'Fernanda Lima', phone: '(21) 96543-3030', email: '',
    source: 'Indicação', interest: 'buy', minPrice: 600000, maxPrice: 900000,
    status: 'proposal', propertyId: 'imov-02', notes: 'Indicada pela cliente Patrícia Ramos.',
    createdAt: '2026-11-28T09:15:00-03:00', updatedAt: '2026-11-28T09:15:00-03:00',
  },
  {
    id: 'lead-04', name: 'Rafael Torres', phone: '(11) 95432-4040', email: 'rafael.torres@exemplo.com',
    source: 'Portal', interest: 'buy', minPrice: 250000, maxPrice: 380000,
    status: 'new', propertyId: 'imov-04', notes: 'Primeiro imóvel, aceita financiamento.',
    createdAt: '2026-12-05T18:00:00-03:00', updatedAt: '2026-12-05T18:00:00-03:00',
  },
  {
    id: 'lead-05', name: 'Juliana Castro', phone: '(31) 94321-5050', email: 'juliana.castro@exemplo.com',
    source: 'Site', interest: 'rent', minPrice: 1800, maxPrice: 2800,
    status: 'in_progress', propertyId: 'imov-05', notes: 'Mudança prevista para janeiro.',
    createdAt: '2026-12-04T11:45:00-03:00', updatedAt: '2026-12-04T11:45:00-03:00',
  },
  {
    id: 'lead-06', name: 'Pedro Henrique Mendes', phone: '(11) 93210-6060', email: '',
    source: 'WhatsApp', interest: 'buy', minPrice: 1200000, maxPrice: 1800000,
    status: 'proposal', propertyId: 'imov-06', notes: 'Casa com quintal, bairro tranquilo.',
    createdAt: '2026-11-25T16:20:00-03:00', updatedAt: '2026-11-25T16:20:00-03:00',
  },
]

export const seedProperties: Property[] = [
  {
    id: 'imov-01', code: 'AP01', type: 'apartment', purpose: 'sale', price: 480000,
    bedrooms: 2, bathrooms: 1, parkingSpaces: 1, area: 68, neighborhood: 'Jardim São José', city: 'São Paulo', state: 'SP',
    zipCode: '05875-000', financing: true, status: 'available',
    description: 'Apartamento com varanda e área de lazer no condomínio.',
    photos: [], createdAt: '2026-11-20T10:00:00-03:00', updatedAt: '2026-11-20T10:00:00-03:00',
  },
  {
    id: 'imov-02', code: 'AP02', type: 'apartment', purpose: 'sale', price: 750000,
    bedrooms: 3, bathrooms: 2, parkingSpaces: 2, area: 110, neighborhood: 'Moema', city: 'São Paulo', state: 'SP',
    zipCode: '04077-000', financing: true, status: 'available',
    description: 'Apartamento amplo, 3 quartos sendo 1 suíte, andar alto.',
    photos: [], createdAt: '2026-11-18T10:00:00-03:00', updatedAt: '2026-11-18T10:00:00-03:00',
  },
  {
    id: 'imov-03', code: 'CS01', type: 'house', purpose: 'rent', price: 3200,
    bedrooms: 3, bathrooms: 2, parkingSpaces: 2, area: 140, landArea: 250, neighborhood: 'Capão Redondo', city: 'São Paulo', state: 'SP',
    zipCode: '05860-000', financing: false, status: 'available',
    description: 'Casa com quintal e churrasqueira, ideal para família.',
    photos: [], createdAt: '2026-11-22T10:00:00-03:00', updatedAt: '2026-11-22T10:00:00-03:00',
  },
  {
    id: 'imov-04', code: 'AP03', type: 'apartment', purpose: 'sale', price: 320000,
    bedrooms: 2, bathrooms: 1, parkingSpaces: 1, area: 55, neighborhood: 'Santo Amaro', city: 'São Paulo', state: 'SP',
    zipCode: '04700-000', financing: true, status: 'available',
    description: 'Apartamento compacto, ótimo para primeiro imóvel.',
    photos: [], createdAt: '2026-12-01T10:00:00-03:00', updatedAt: '2026-12-01T10:00:00-03:00',
  },
  {
    id: 'imov-05', code: 'AP04', type: 'apartment', purpose: 'rent', price: 2400,
    bedrooms: 1, bathrooms: 1, parkingSpaces: 0, area: 42, neighborhood: 'Bela Vista', city: 'São Paulo', state: 'SP',
    zipCode: '01310-000', financing: false, status: 'available',
    description: 'Studio mobiliado, próximo ao metrô.',
    photos: [], createdAt: '2026-12-02T10:00:00-03:00', updatedAt: '2026-12-02T10:00:00-03:00',
  },
  {
    id: 'imov-06', code: 'CS02', type: 'house', purpose: 'sale', price: 1450000,
    bedrooms: 4, bathrooms: 3, parkingSpaces: 3, area: 220, landArea: 400, neighborhood: 'Morumbi', city: 'São Paulo', state: 'SP',
    zipCode: '05700-000', financing: true, status: 'reserved',
    description: 'Casa em condomínio fechado, 4 quartos, piscina.',
    photos: [], createdAt: '2026-11-15T10:00:00-03:00', updatedAt: '2026-11-15T10:00:00-03:00',
  },
]

export const seedDeals: Deal[] = [
  { id: 'neg-01', leadId: 'lead-01', propertyId: 'imov-01', stage: 'visit_done', value: 480000, notes: 'Visita feita, gostou do imóvel.', createdAt: '2026-12-02T10:00:00-03:00', updatedAt: '2026-12-04T10:00:00-03:00' },
  { id: 'neg-02', leadId: 'lead-03', propertyId: 'imov-02', stage: 'proposal', value: 720000, notes: 'Proposta enviada, aguardando retorno.', createdAt: '2026-11-29T10:00:00-03:00', updatedAt: '2026-12-03T10:00:00-03:00' },
  { id: 'neg-03', leadId: 'lead-06', propertyId: 'imov-06', stage: 'negotiating', value: 1400000, notes: 'Negociando forma de pagamento.', createdAt: '2026-11-26T10:00:00-03:00', updatedAt: '2026-12-05T10:00:00-03:00' },
  { id: 'neg-04', leadId: 'lead-02', propertyId: 'imov-03', stage: 'contact', value: 3200, notes: 'Primeiro contato feito por WhatsApp.', createdAt: '2026-12-03T10:00:00-03:00', updatedAt: '2026-12-03T10:00:00-03:00' },
  { id: 'neg-05', leadId: 'lead-04', propertyId: 'imov-04', stage: 'new', value: 320000, notes: '', createdAt: '2026-12-05T18:00:00-03:00', updatedAt: '2026-12-05T18:00:00-03:00' },
]

export const seedVisits: Visit[] = [
  { id: 'vis-01', leadId: 'lead-01', propertyId: 'imov-01', scheduledAt: '2026-12-07T10:00:00-03:00', status: 'scheduled', notes: 'Levar chave do apartamento.', createdAt: '2026-12-04T10:00:00-03:00' },
  { id: 'vis-02', leadId: 'lead-02', propertyId: 'imov-03', scheduledAt: '2026-12-08T15:00:00-03:00', status: 'scheduled', notes: '', createdAt: '2026-12-04T11:00:00-03:00' },
  { id: 'vis-03', leadId: 'lead-03', propertyId: 'imov-02', scheduledAt: '2026-12-03T11:00:00-03:00', status: 'done', notes: 'Cliente gostou, pediu proposta.', createdAt: '2026-12-01T10:00:00-03:00' },
  { id: 'vis-04', leadId: 'lead-05', propertyId: 'imov-05', scheduledAt: '2026-12-09T09:30:00-03:00', status: 'scheduled', notes: 'Studio mobiliado.', createdAt: '2026-12-05T10:00:00-03:00' },
]
