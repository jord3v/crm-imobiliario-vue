// Navegação principal do CRM (rótulos em pt-BR, rotas em inglês).
import { Building2, CalendarDays, Home, KanbanSquare, Users, type LucideIcon } from 'lucide-vue-next'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: Home },
  { to: '/leads', label: 'Leads / Clientes', icon: Users },
  { to: '/properties', label: 'Imóveis', icon: Building2 },
  { to: '/deals', label: 'Funil', icon: KanbanSquare },
  { to: '/visits', label: 'Agenda', icon: CalendarDays },
]

/** Rótulo da página atual, usado no breadcrumb do header. */
export const ROUTE_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  leads: 'Leads / Clientes',
  'leads-new': 'Novo lead',
  'leads-edit': 'Editar lead',
  properties: 'Imóveis',
  'properties-new': 'Novo imóvel',
  'properties-edit': 'Editar imóvel',
  deals: 'Funil',
  'deals-new': 'Nova negociação',
  'deals-edit': 'Editar negociação',
  visits: 'Agenda',
  'visits-new': 'Agendar visita',
  'visits-edit': 'Editar visita',
  login: 'Entrar',
  setup: 'Primeiro acesso',
}
