import type {
  Deal,
  DealInput,
  Lead,
  LeadInput,
  Property,
  PropertyInput,
  User,
  UserInput,
  UserRole,
  Visit,
  VisitInput,
} from '@crm/shared'
import { and, desc, eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { LOCKOUT_MINUTES, MAX_FAILED_ATTEMPTS } from '../auth.js'
import * as schema from './schema.js'

export type D1 = import('@cloudflare/workers-types').D1Database

export function getDb(binding: D1 | undefined) {
  if (!binding) return null
  return drizzle(binding, { schema })
}

export type Db = NonNullable<ReturnType<typeof getDb>>

// ---------------------------------------------------------------------------
// D1 row <-> @crm/shared type conversion.
// D1 returns INTEGER 0/1 for booleans and NULL for missing optionals.
// ---------------------------------------------------------------------------

export type UserRow = typeof schema.users.$inferSelect

/** Public user (no password_hash). The raw row with the hash is only used at login. */
export function toUser(r: UserRow): User {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    role: r.role as UserRole,
    active: r.active === 1,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }
}

export async function countUsers(db: Db): Promise<number> {
  const rows = await db.select({ id: schema.users.id }).from(schema.users)
  return rows.length
}

export async function findUserByEmail(db: Db, email: string): Promise<UserRow | null> {
  const rows = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, email.toLowerCase().trim()))
    .limit(1)
  return rows[0] ?? null
}

export async function findUserById(db: Db, id: string): Promise<User | null> {
  const rows = await db.select().from(schema.users).where(eq(schema.users.id, id)).limit(1)
  return rows[0] ? toUser(rows[0]) : null
}

export async function listUsers(db: Db): Promise<User[]> {
  const rows = await db.select().from(schema.users).orderBy(desc(schema.users.createdAt))
  return rows.map(toUser)
}

export async function createUser(
  db: Db,
  input: { name: string; email: string; passwordHash: string; role: UserRole },
): Promise<User> {
  const now = nowIso()
  const user: User = {
    id: newId('user'),
    name: input.name,
    email: input.email.toLowerCase().trim(),
    role: input.role,
    active: true,
    createdAt: now,
    updatedAt: now,
  }
  await db.insert(schema.users).values({
    id: user.id,
    name: user.name,
    email: user.email,
    passwordHash: input.passwordHash,
    role: user.role,
    active: 1,
    failedAttempts: 0,
    lockedUntil: null,
    createdAt: now,
    updatedAt: now,
  })
  return user
}

export async function updateUser(
  db: Db,
  id: string,
  patch: { name?: string; role?: UserRole; active?: boolean },
): Promise<User | null> {
  const current = await findUserById(db, id)
  if (!current) return null
  await db
    .update(schema.users)
    .set({
      name: patch.name ?? current.name,
      role: patch.role ?? current.role,
      active: patch.active !== undefined ? (patch.active ? 1 : 0) : (current.active ? 1 : 0),
      updatedAt: nowIso(),
    })
    .where(eq(schema.users.id, id))
  return findUserById(db, id)
}

/** True when the account is currently locked out (failed login attempts). */
export function isLocked(row: UserRow): boolean {
  if (!row.lockedUntil) return false
  return new Date(row.lockedUntil).getTime() > Date.now()
}

/** Records a failed login; locks the account for LOCKOUT_MINUTES after MAX_FAILED_ATTEMPTS. */
export async function recordFailedLogin(db: Db, row: UserRow): Promise<void> {
  const attempts = (row.failedAttempts ?? 0) + 1
  const lockedUntil =
    attempts >= MAX_FAILED_ATTEMPTS ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000).toISOString() : null
  await db
    .update(schema.users)
    .set({ failedAttempts: attempts, lockedUntil, updatedAt: nowIso() })
    .where(eq(schema.users.id, row.id))
}

/** Clears the failed-attempt counter after a successful login. */
export async function resetFailedLogins(db: Db, row: UserRow): Promise<void> {
  if (row.failedAttempts === 0 && !row.lockedUntil) return
  await db
    .update(schema.users)
    .set({ failedAttempts: 0, lockedUntil: null, updatedAt: nowIso() })
    .where(eq(schema.users.id, row.id))
}

type LeadRow = typeof schema.leads.$inferSelect
type PropertyRow = typeof schema.properties.$inferSelect
type DealRow = typeof schema.deals.$inferSelect
type VisitRow = typeof schema.visits.$inferSelect

function toLead(r: LeadRow): Lead {
  return {
    id: r.id,
    name: r.name,
    phone: r.phone,
    email: r.email ?? undefined,
    source: r.source as Lead['source'],
    interest: r.interest as Lead['interest'],
    minPrice: r.minPrice ?? undefined,
    maxPrice: r.maxPrice ?? undefined,
    status: r.status as Lead['status'],
    propertyId: r.propertyId ?? undefined,
    notes: r.notes ?? undefined,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }
}

function toProperty(r: PropertyRow): Property {
  let photos: string[] = []
  try {
    photos = JSON.parse(r.photos ?? '[]') as string[]
  } catch {
    photos = []
  }
  return {
    id: r.id,
    code: r.code,
    type: r.type as Property['type'],
    purpose: r.purpose as Property['purpose'],
    price: r.price,
    bedrooms: r.bedrooms,
    bathrooms: r.bathrooms,
    parkingSpaces: r.parkingSpaces,
    area: r.area,
    landArea: r.landArea ?? undefined,
    neighborhood: r.neighborhood,
    city: r.city,
    state: r.state,
    zipCode: r.zipCode ?? undefined,
    financing: r.financing === 1,
    exchange: r.exchange === 1,
    status: r.status as Property['status'],
    description: r.description ?? undefined,
    photos,
    ownerId: r.ownerId ?? undefined,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }
}

function toDeal(r: DealRow): Deal {
  return {
    id: r.id,
    leadId: r.leadId,
    propertyId: r.propertyId,
    stage: r.stage as Deal['stage'],
    value: r.value,
    notes: r.notes ?? undefined,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }
}

function toVisit(r: VisitRow): Visit {
  return {
    id: r.id,
    leadId: r.leadId,
    propertyId: r.propertyId,
    scheduledAt: r.scheduledAt,
    status: r.status as Visit['status'],
    notes: r.notes ?? undefined,
    createdAt: r.createdAt,
  }
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function nowIso(): string {
  return new Date().toISOString()
}

// ---------------------------------------------------------------------------
// Leads
// ---------------------------------------------------------------------------

export async function listLeads(
  db: Db,
  filters: { status?: string; source?: string; search?: string },
): Promise<Lead[]> {
  const conditions = []
  if (filters.status) conditions.push(eq(schema.leads.status, filters.status))
  if (filters.source) conditions.push(eq(schema.leads.source, filters.source))
  const rows = await db
    .select()
    .from(schema.leads)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(schema.leads.createdAt))
  let items = rows.map(toLead)
  if (filters.search) {
    const term = filters.search.toLowerCase()
    items = items.filter((l) => l.name.toLowerCase().includes(term) || l.phone.includes(term))
  }
  return items
}

export async function findLead(db: Db, id: string): Promise<Lead | null> {
  const rows = await db.select().from(schema.leads).where(eq(schema.leads.id, id)).limit(1)
  return rows[0] ? toLead(rows[0]) : null
}

export async function createLead(db: Db, input: LeadInput): Promise<Lead> {
  const now = nowIso()
  const lead: Lead = { ...input, id: newId('lead'), createdAt: now, updatedAt: now }
  await db.insert(schema.leads).values({
    id: lead.id,
    name: lead.name,
    phone: lead.phone,
    email: lead.email ?? null,
    source: lead.source,
    interest: lead.interest,
    minPrice: lead.minPrice ?? null,
    maxPrice: lead.maxPrice ?? null,
    status: lead.status,
    propertyId: lead.propertyId ?? null,
    notes: lead.notes ?? null,
    createdAt: lead.createdAt,
    updatedAt: lead.updatedAt,
  })
  return lead
}

export async function updateLead(db: Db, id: string, patch: Partial<LeadInput>): Promise<Lead | null> {
  const current = await findLead(db, id)
  if (!current) return null
  await db
    .update(schema.leads)
    .set({
      name: patch.name ?? current.name,
      phone: patch.phone ?? current.phone,
      email: patch.email !== undefined ? (patch.email ?? null) : (current.email ?? null),
      source: patch.source ?? current.source,
      interest: patch.interest ?? current.interest,
      minPrice: patch.minPrice !== undefined ? (patch.minPrice ?? null) : (current.minPrice ?? null),
      maxPrice: patch.maxPrice !== undefined ? (patch.maxPrice ?? null) : (current.maxPrice ?? null),
      status: patch.status ?? current.status,
      propertyId: patch.propertyId !== undefined ? (patch.propertyId ?? null) : (current.propertyId ?? null),
      notes: patch.notes !== undefined ? (patch.notes ?? null) : (current.notes ?? null),
      updatedAt: nowIso(),
    })
    .where(eq(schema.leads.id, id))
  return findLead(db, id)
}

export async function removeLead(db: Db, id: string): Promise<boolean> {
  const current = await findLead(db, id)
  if (!current) return false
  await db.delete(schema.leads).where(eq(schema.leads.id, id))
  return true
}

// ---------------------------------------------------------------------------
// Properties
// ---------------------------------------------------------------------------

export async function listProperties(
  db: Db,
  filters: { purpose?: string; type?: string; status?: string },
): Promise<Property[]> {
  const conditions = []
  if (filters.purpose) conditions.push(eq(schema.properties.purpose, filters.purpose))
  if (filters.type) conditions.push(eq(schema.properties.type, filters.type))
  if (filters.status) conditions.push(eq(schema.properties.status, filters.status))
  const rows = await db
    .select()
    .from(schema.properties)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(schema.properties.createdAt))
  return rows.map(toProperty)
}

export async function findProperty(db: Db, id: string): Promise<Property | null> {
  const rows = await db.select().from(schema.properties).where(eq(schema.properties.id, id)).limit(1)
  return rows[0] ? toProperty(rows[0]) : null
}

export async function createProperty(db: Db, input: PropertyInput): Promise<Property> {
  const now = nowIso()
  const property: Property = { ...input, id: newId('prop'), createdAt: now, updatedAt: now }
  await db.insert(schema.properties).values({
    id: property.id,
    code: property.code,
    type: property.type,
    purpose: property.purpose,
    price: property.price,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    parkingSpaces: property.parkingSpaces,
    area: property.area,
    landArea: property.landArea ?? null,
    neighborhood: property.neighborhood,
    city: property.city,
    state: property.state,
    zipCode: property.zipCode ?? null,
    financing: property.financing ? 1 : 0,
    exchange: property.exchange ? 1 : 0,
    status: property.status,
    description: property.description ?? null,
    photos: JSON.stringify(property.photos ?? []),
    ownerId: property.ownerId ?? null,
    createdAt: property.createdAt,
    updatedAt: property.updatedAt,
  })
  return property
}

export async function updateProperty(db: Db, id: string, patch: Partial<PropertyInput>): Promise<Property | null> {
  const current = await findProperty(db, id)
  if (!current) return null
  await db
    .update(schema.properties)
    .set({
      code: patch.code ?? current.code,
      type: patch.type ?? current.type,
      purpose: patch.purpose ?? current.purpose,
      price: patch.price ?? current.price,
      bedrooms: patch.bedrooms ?? current.bedrooms,
      bathrooms: patch.bathrooms ?? current.bathrooms,
      parkingSpaces: patch.parkingSpaces ?? current.parkingSpaces,
      area: patch.area ?? current.area,
      landArea: patch.landArea !== undefined ? (patch.landArea ?? null) : (current.landArea ?? null),
      neighborhood: patch.neighborhood ?? current.neighborhood,
      city: patch.city ?? current.city,
      state: patch.state ?? current.state,
      zipCode: patch.zipCode !== undefined ? (patch.zipCode ?? null) : (current.zipCode ?? null),
      financing: patch.financing !== undefined ? (patch.financing ? 1 : 0) : (current.financing ? 1 : 0),
      exchange: patch.exchange !== undefined ? (patch.exchange ? 1 : 0) : (current.exchange ? 1 : 0),
      status: patch.status ?? current.status,
      description: patch.description !== undefined ? (patch.description ?? null) : (current.description ?? null),
      photos: patch.photos !== undefined ? JSON.stringify(patch.photos) : JSON.stringify(current.photos ?? []),
      ownerId: patch.ownerId !== undefined ? (patch.ownerId ?? null) : (current.ownerId ?? null),
      updatedAt: nowIso(),
    })
    .where(eq(schema.properties.id, id))
  return findProperty(db, id)
}

export async function removeProperty(db: Db, id: string): Promise<boolean> {
  const current = await findProperty(db, id)
  if (!current) return false
  await db.delete(schema.properties).where(eq(schema.properties.id, id))
  return true
}

// ---------------------------------------------------------------------------
// Deals (funnel)
// ---------------------------------------------------------------------------

export async function listDeals(db: Db, stage?: string): Promise<Deal[]> {
  const rows = stage
    ? await db
        .select()
        .from(schema.deals)
        .where(eq(schema.deals.stage, stage))
        .orderBy(desc(schema.deals.updatedAt))
    : await db.select().from(schema.deals).orderBy(desc(schema.deals.updatedAt))
  return rows.map(toDeal)
}

export async function createDeal(db: Db, input: DealInput): Promise<Deal> {
  const now = nowIso()
  const deal: Deal = { ...input, id: newId('deal'), createdAt: now, updatedAt: now }
  await db.insert(schema.deals).values({
    id: deal.id,
    leadId: deal.leadId,
    propertyId: deal.propertyId,
    stage: deal.stage,
    value: deal.value,
    notes: deal.notes ?? null,
    createdAt: deal.createdAt,
    updatedAt: deal.updatedAt,
  })
  return deal
}

export async function updateDeal(db: Db, id: string, patch: Partial<DealInput>): Promise<Deal | null> {
  const rows = await db.select().from(schema.deals).where(eq(schema.deals.id, id)).limit(1)
  if (!rows[0]) return null
  const current = toDeal(rows[0])
  await db
    .update(schema.deals)
    .set({
      leadId: patch.leadId ?? current.leadId,
      propertyId: patch.propertyId ?? current.propertyId,
      stage: patch.stage ?? current.stage,
      value: patch.value ?? current.value,
      notes: patch.notes !== undefined ? (patch.notes ?? null) : (current.notes ?? null),
      updatedAt: nowIso(),
    })
    .where(eq(schema.deals.id, id))
  const after = await db.select().from(schema.deals).where(eq(schema.deals.id, id)).limit(1)
  return after[0] ? toDeal(after[0]) : null
}

// ---------------------------------------------------------------------------
// Visits
// ---------------------------------------------------------------------------

export async function listVisits(db: Db, status?: string): Promise<Visit[]> {
  const rows = status
    ? await db
        .select()
        .from(schema.visits)
        .where(eq(schema.visits.status, status))
        .orderBy(desc(schema.visits.scheduledAt))
    : await db.select().from(schema.visits).orderBy(desc(schema.visits.scheduledAt))
  return rows.map(toVisit)
}

export async function createVisit(db: Db, input: VisitInput): Promise<Visit> {
  const visit: Visit = { ...input, id: newId('vis'), createdAt: nowIso() }
  await db.insert(schema.visits).values({
    id: visit.id,
    leadId: visit.leadId,
    propertyId: visit.propertyId,
    scheduledAt: visit.scheduledAt,
    status: visit.status,
    notes: visit.notes ?? null,
    createdAt: visit.createdAt,
  })
  return visit
}

export async function updateVisit(db: Db, id: string, patch: Partial<VisitInput>): Promise<Visit | null> {
  const rows = await db.select().from(schema.visits).where(eq(schema.visits.id, id)).limit(1)
  if (!rows[0]) return null
  const current = toVisit(rows[0])
  await db
    .update(schema.visits)
    .set({
      leadId: patch.leadId ?? current.leadId,
      propertyId: patch.propertyId ?? current.propertyId,
      scheduledAt: patch.scheduledAt ?? current.scheduledAt,
      status: patch.status ?? current.status,
      notes: patch.notes !== undefined ? (patch.notes ?? null) : (current.notes ?? null),
    })
    .where(eq(schema.visits.id, id))
  const after = await db.select().from(schema.visits).where(eq(schema.visits.id, id)).limit(1)
  return after[0] ? toVisit(after[0]) : null
}
