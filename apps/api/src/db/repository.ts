import type {
  Imovel,
  ImovelInput,
  Lead,
  LeadInput,
  Negociacao,
  NegociacaoInput,
  PapelUsuario,
  Usuario,
  Visita,
  VisitaInput,
} from '@crm/shared'
import { and, desc, eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import * as schema from './schema.js'

export type D1 = import('@cloudflare/workers-types').D1Database

export function getDb(binding: D1 | undefined) {
  if (!binding) return null
  return drizzle(binding, { schema })
}

export type Db = NonNullable<ReturnType<typeof getDb>>

// ---------------------------------------------------------------------------
// Conversão linha do D1 <-> tipos de @crm/shared.
// O D1 devolve INTEGER 0/1 para booleanos e NULL para opcionais ausentes.
// ---------------------------------------------------------------------------

type UsuarioRow = typeof schema.usuarios.$inferSelect

/** Usuário público (sem senha_hash). A linha crua com o hash só é usada no login. */
export function toUsuario(r: UsuarioRow): Usuario {
  return {
    id: r.id,
    nome: r.nome,
    email: r.email,
    papel: r.papel as PapelUsuario,
    ativo: r.ativo === 1,
    criadoEm: r.criadoEm,
    atualizadoEm: r.atualizadoEm,
  }
}

export async function contarUsuarios(db: Db): Promise<number> {
  const rows = await db.select({ id: schema.usuarios.id }).from(schema.usuarios)
  return rows.length
}

export async function buscarUsuarioPorEmail(db: Db, email: string): Promise<UsuarioRow | null> {
  const rows = await db
    .select()
    .from(schema.usuarios)
    .where(eq(schema.usuarios.email, email.toLowerCase().trim()))
    .limit(1)
  return rows[0] ?? null
}

export async function buscarUsuarioPorId(db: Db, id: string): Promise<Usuario | null> {
  const rows = await db.select().from(schema.usuarios).where(eq(schema.usuarios.id, id)).limit(1)
  return rows[0] ? toUsuario(rows[0]) : null
}

export async function listarUsuarios(db: Db): Promise<Usuario[]> {
  const rows = await db.select().from(schema.usuarios).orderBy(desc(schema.usuarios.criadoEm))
  return rows.map(toUsuario)
}

export async function criarUsuario(
  db: Db,
  input: { nome: string; email: string; senhaHash: string; papel: PapelUsuario },
): Promise<Usuario> {
  const agora = nowIso()
  const usuario: Usuario = {
    id: newId('user'),
    nome: input.nome,
    email: input.email.toLowerCase().trim(),
    papel: input.papel,
    ativo: true,
    criadoEm: agora,
    atualizadoEm: agora,
  }
  await db.insert(schema.usuarios).values({
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    senhaHash: input.senhaHash,
    papel: usuario.papel,
    ativo: 1,
    criadoEm: agora,
    atualizadoEm: agora,
  })
  return usuario
}

export async function atualizarUsuario(
  db: Db,
  id: string,
  patch: { nome?: string; papel?: PapelUsuario; ativo?: boolean },
): Promise<Usuario | null> {
  const atual = await buscarUsuarioPorId(db, id)
  if (!atual) return null
  await db
    .update(schema.usuarios)
    .set({
      nome: patch.nome ?? atual.nome,
      papel: patch.papel ?? atual.papel,
      ativo: patch.ativo !== undefined ? (patch.ativo ? 1 : 0) : (atual.ativo ? 1 : 0),
      atualizadoEm: nowIso(),
    })
    .where(eq(schema.usuarios.id, id))
  return buscarUsuarioPorId(db, id)
}

type LeadRow = typeof schema.leads.$inferSelect
type ImovelRow = typeof schema.imoveis.$inferSelect
type NegociacaoRow = typeof schema.negociacoes.$inferSelect
type VisitaRow = typeof schema.visitas.$inferSelect

function toLead(r: LeadRow): Lead {
  return {
    id: r.id,
    nome: r.nome,
    telefone: r.telefone,
    email: r.email ?? undefined,
    origem: r.origem as Lead['origem'],
    interesse: r.interesse as Lead['interesse'],
    faixaValorMin: r.faixaValorMin ?? undefined,
    faixaValorMax: r.faixaValorMax ?? undefined,
    status: r.status as Lead['status'],
    imovelInteresseId: r.imovelInteresseId ?? undefined,
    observacoes: r.observacoes ?? undefined,
    criadoEm: r.criadoEm,
  }
}

function toImovel(r: ImovelRow): Imovel {
  let fotos: string[] = []
  try {
    fotos = JSON.parse(r.fotos ?? '[]') as string[]
  } catch {
    fotos = []
  }
  return {
    id: r.id,
    codigo: r.codigo,
    tipo: r.tipo as Imovel['tipo'],
    finalidade: r.finalidade as Imovel['finalidade'],
    valor: r.valor,
    dormitorios: r.dormitorios,
    banheiros: r.banheiros,
    vagas: r.vagas,
    metragem: r.metragem,
    areaTerreno: r.areaTerreno ?? undefined,
    bairro: r.bairro,
    cidade: r.cidade,
    uf: r.uf,
    cep: r.cep ?? undefined,
    financiamento: r.financiamento === 1,
    permuta: r.permuta === 1,
    status: r.status as Imovel['status'],
    descricao: r.descricao ?? undefined,
    fotos,
    proprietarioId: r.proprietarioId ?? undefined,
    criadoEm: r.criadoEm,
  }
}

function toNegociacao(r: NegociacaoRow): Negociacao {
  return {
    id: r.id,
    leadId: r.leadId,
    imovelId: r.imovelId,
    etapa: r.etapa as Negociacao['etapa'],
    valor: r.valor,
    observacoes: r.observacoes ?? undefined,
    criadoEm: r.criadoEm,
    atualizadoEm: r.atualizadoEm,
  }
}

function toVisita(r: VisitaRow): Visita {
  return {
    id: r.id,
    leadId: r.leadId,
    imovelId: r.imovelId,
    dataHora: r.dataHora,
    status: r.status as Visita['status'],
    observacoes: r.observacoes ?? undefined,
    criadoEm: r.criadoEm,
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

export async function listarLeads(
  db: Db,
  filtros: { status?: string; origem?: string; busca?: string },
): Promise<Lead[]> {
  const conds = []
  if (filtros.status) conds.push(eq(schema.leads.status, filtros.status))
  if (filtros.origem) conds.push(eq(schema.leads.origem, filtros.origem))
  const rows = await db
    .select()
    .from(schema.leads)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(schema.leads.criadoEm))
  let items = rows.map(toLead)
  if (filtros.busca) {
    const termo = filtros.busca.toLowerCase()
    items = items.filter((l) => l.nome.toLowerCase().includes(termo) || l.telefone.includes(termo))
  }
  return items
}

export async function buscarLead(db: Db, id: string): Promise<Lead | null> {
  const rows = await db.select().from(schema.leads).where(eq(schema.leads.id, id)).limit(1)
  return rows[0] ? toLead(rows[0]) : null
}

export async function criarLead(db: Db, input: LeadInput): Promise<Lead> {
  const lead: Lead = { ...input, id: newId('lead'), criadoEm: nowIso() }
  await db.insert(schema.leads).values({
    id: lead.id,
    nome: lead.nome,
    telefone: lead.telefone,
    email: lead.email ?? null,
    origem: lead.origem,
    interesse: lead.interesse,
    faixaValorMin: lead.faixaValorMin ?? null,
    faixaValorMax: lead.faixaValorMax ?? null,
    status: lead.status,
    imovelInteresseId: lead.imovelInteresseId ?? null,
    observacoes: lead.observacoes ?? null,
    criadoEm: lead.criadoEm,
  })
  return lead
}

export async function atualizarLead(db: Db, id: string, patch: Partial<LeadInput>): Promise<Lead | null> {
  const atual = await buscarLead(db, id)
  if (!atual) return null
  await db
    .update(schema.leads)
    .set({
      nome: patch.nome ?? atual.nome,
      telefone: patch.telefone ?? atual.telefone,
      email: patch.email !== undefined ? (patch.email ?? null) : (atual.email ?? null),
      origem: patch.origem ?? atual.origem,
      interesse: patch.interesse ?? atual.interesse,
      faixaValorMin: patch.faixaValorMin !== undefined ? (patch.faixaValorMin ?? null) : (atual.faixaValorMin ?? null),
      faixaValorMax: patch.faixaValorMax !== undefined ? (patch.faixaValorMax ?? null) : (atual.faixaValorMax ?? null),
      status: patch.status ?? atual.status,
      imovelInteresseId:
        patch.imovelInteresseId !== undefined ? (patch.imovelInteresseId ?? null) : (atual.imovelInteresseId ?? null),
      observacoes: patch.observacoes !== undefined ? (patch.observacoes ?? null) : (atual.observacoes ?? null),
    })
    .where(eq(schema.leads.id, id))
  return buscarLead(db, id)
}

export async function removerLead(db: Db, id: string): Promise<boolean> {
  const atual = await buscarLead(db, id)
  if (!atual) return false
  await db.delete(schema.leads).where(eq(schema.leads.id, id))
  return true
}

// ---------------------------------------------------------------------------
// Imóveis
// ---------------------------------------------------------------------------

export async function listarImoveis(
  db: Db,
  filtros: { finalidade?: string; tipo?: string; status?: string },
): Promise<Imovel[]> {
  const conds = []
  if (filtros.finalidade) conds.push(eq(schema.imoveis.finalidade, filtros.finalidade))
  if (filtros.tipo) conds.push(eq(schema.imoveis.tipo, filtros.tipo))
  if (filtros.status) conds.push(eq(schema.imoveis.status, filtros.status))
  const rows = await db
    .select()
    .from(schema.imoveis)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(schema.imoveis.criadoEm))
  return rows.map(toImovel)
}

export async function buscarImovel(db: Db, id: string): Promise<Imovel | null> {
  const rows = await db.select().from(schema.imoveis).where(eq(schema.imoveis.id, id)).limit(1)
  return rows[0] ? toImovel(rows[0]) : null
}

export async function criarImovel(db: Db, input: ImovelInput): Promise<Imovel> {
  const imovel: Imovel = { ...input, id: newId('imov'), criadoEm: nowIso() }
  await db.insert(schema.imoveis).values({
    id: imovel.id,
    codigo: imovel.codigo,
    tipo: imovel.tipo,
    finalidade: imovel.finalidade,
    valor: imovel.valor,
    dormitorios: imovel.dormitorios,
    banheiros: imovel.banheiros,
    vagas: imovel.vagas,
    metragem: imovel.metragem,
    areaTerreno: imovel.areaTerreno ?? null,
    bairro: imovel.bairro,
    cidade: imovel.cidade,
    uf: imovel.uf,
    cep: imovel.cep ?? null,
    financiamento: imovel.financiamento ? 1 : 0,
    permuta: imovel.permuta ? 1 : 0,
    status: imovel.status,
    descricao: imovel.descricao ?? null,
    fotos: JSON.stringify(imovel.fotos ?? []),
    proprietarioId: imovel.proprietarioId ?? null,
    criadoEm: imovel.criadoEm,
  })
  return imovel
}

export async function atualizarImovel(db: Db, id: string, patch: Partial<ImovelInput>): Promise<Imovel | null> {
  const atual = await buscarImovel(db, id)
  if (!atual) return null
  await db
    .update(schema.imoveis)
    .set({
      codigo: patch.codigo ?? atual.codigo,
      tipo: patch.tipo ?? atual.tipo,
      finalidade: patch.finalidade ?? atual.finalidade,
      valor: patch.valor ?? atual.valor,
      dormitorios: patch.dormitorios ?? atual.dormitorios,
      banheiros: patch.banheiros ?? atual.banheiros,
      vagas: patch.vagas ?? atual.vagas,
      metragem: patch.metragem ?? atual.metragem,
      areaTerreno: patch.areaTerreno !== undefined ? (patch.areaTerreno ?? null) : (atual.areaTerreno ?? null),
      bairro: patch.bairro ?? atual.bairro,
      cidade: patch.cidade ?? atual.cidade,
      uf: patch.uf ?? atual.uf,
      cep: patch.cep !== undefined ? (patch.cep ?? null) : (atual.cep ?? null),
      financiamento: patch.financiamento !== undefined ? (patch.financiamento ? 1 : 0) : (atual.financiamento ? 1 : 0),
      permuta: patch.permuta !== undefined ? (patch.permuta ? 1 : 0) : (atual.permuta ? 1 : 0),
      status: patch.status ?? atual.status,
      descricao: patch.descricao !== undefined ? (patch.descricao ?? null) : (atual.descricao ?? null),
      fotos: patch.fotos !== undefined ? JSON.stringify(patch.fotos) : JSON.stringify(atual.fotos ?? []),
      proprietarioId:
        patch.proprietarioId !== undefined ? (patch.proprietarioId ?? null) : (atual.proprietarioId ?? null),
    })
    .where(eq(schema.imoveis.id, id))
  return buscarImovel(db, id)
}

export async function removerImovel(db: Db, id: string): Promise<boolean> {
  const atual = await buscarImovel(db, id)
  if (!atual) return false
  await db.delete(schema.imoveis).where(eq(schema.imoveis.id, id))
  return true
}

// ---------------------------------------------------------------------------
// Negociações (funil)
// ---------------------------------------------------------------------------

export async function listarNegociacoes(db: Db, etapa?: string): Promise<Negociacao[]> {
  const rows = etapa
    ? await db
        .select()
        .from(schema.negociacoes)
        .where(eq(schema.negociacoes.etapa, etapa))
        .orderBy(desc(schema.negociacoes.atualizadoEm))
    : await db.select().from(schema.negociacoes).orderBy(desc(schema.negociacoes.atualizadoEm))
  return rows.map(toNegociacao)
}

export async function criarNegociacao(db: Db, input: NegociacaoInput): Promise<Negociacao> {
  const agora = nowIso()
  const neg: Negociacao = { ...input, id: newId('neg'), criadoEm: agora, atualizadoEm: agora }
  await db.insert(schema.negociacoes).values({
    id: neg.id,
    leadId: neg.leadId,
    imovelId: neg.imovelId,
    etapa: neg.etapa,
    valor: neg.valor,
    observacoes: neg.observacoes ?? null,
    criadoEm: neg.criadoEm,
    atualizadoEm: neg.atualizadoEm,
  })
  return neg
}

export async function atualizarNegociacao(
  db: Db,
  id: string,
  patch: Partial<NegociacaoInput>,
): Promise<Negociacao | null> {
  const rows = await db.select().from(schema.negociacoes).where(eq(schema.negociacoes.id, id)).limit(1)
  if (!rows[0]) return null
  const atual = toNegociacao(rows[0])
  await db
    .update(schema.negociacoes)
    .set({
      leadId: patch.leadId ?? atual.leadId,
      imovelId: patch.imovelId ?? atual.imovelId,
      etapa: patch.etapa ?? atual.etapa,
      valor: patch.valor ?? atual.valor,
      observacoes: patch.observacoes !== undefined ? (patch.observacoes ?? null) : (atual.observacoes ?? null),
      atualizadoEm: nowIso(),
    })
    .where(eq(schema.negociacoes.id, id))
  const depois = await db.select().from(schema.negociacoes).where(eq(schema.negociacoes.id, id)).limit(1)
  return depois[0] ? toNegociacao(depois[0]) : null
}

// ---------------------------------------------------------------------------
// Visitas
// ---------------------------------------------------------------------------

export async function listarVisitas(db: Db, status?: string): Promise<Visita[]> {
  const rows = status
    ? await db
        .select()
        .from(schema.visitas)
        .where(eq(schema.visitas.status, status))
        .orderBy(desc(schema.visitas.dataHora))
    : await db.select().from(schema.visitas).orderBy(desc(schema.visitas.dataHora))
  return rows.map(toVisita)
}

export async function criarVisita(db: Db, input: VisitaInput): Promise<Visita> {
  const visita: Visita = { ...input, id: newId('vis'), criadoEm: nowIso() }
  await db.insert(schema.visitas).values({
    id: visita.id,
    leadId: visita.leadId,
    imovelId: visita.imovelId,
    dataHora: visita.dataHora,
    status: visita.status,
    observacoes: visita.observacoes ?? null,
    criadoEm: visita.criadoEm,
  })
  return visita
}

export async function atualizarVisita(db: Db, id: string, patch: Partial<VisitaInput>): Promise<Visita | null> {
  const rows = await db.select().from(schema.visitas).where(eq(schema.visitas.id, id)).limit(1)
  if (!rows[0]) return null
  const atual = toVisita(rows[0])
  await db
    .update(schema.visitas)
    .set({
      leadId: patch.leadId ?? atual.leadId,
      imovelId: patch.imovelId ?? atual.imovelId,
      dataHora: patch.dataHora ?? atual.dataHora,
      status: patch.status ?? atual.status,
      observacoes: patch.observacoes !== undefined ? (patch.observacoes ?? null) : (atual.observacoes ?? null),
    })
    .where(eq(schema.visitas.id, id))
  const depois = await db.select().from(schema.visitas).where(eq(schema.visitas.id, id)).limit(1)
  return depois[0] ? toVisita(depois[0]) : null
}
