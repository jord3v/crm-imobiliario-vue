import { type Lead, type LeadInput } from '@crm/shared'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '@/lib/api'

/**
 * Store de leads/clientes — dados VÊM DA API Hono (/api/leads, D1).
 * `carregar()` busca do servidor; criar/editar/excluir chamam a API e só
 * então atualizam a lista local. Se a API estiver fora do ar, `erro` fica
 * preenchido e a lista fica vazia — nunca usamos seed local silenciosamente.
 */
export const useLeadsStore = defineStore('leads', () => {
  const leads = ref<Lead[]>([])
  const carregando = ref(false)
  const carregado = ref(false)
  const erro = ref<string | null>(null)

  async function carregar(forcar = false): Promise<void> {
    if (carregado.value && !forcar) return
    if (carregando.value) return
    carregando.value = true
    erro.value = null
    try {
      leads.value = await api.get<Lead[]>('/api/leads')
      carregado.value = true
    } catch (e) {
      erro.value = e instanceof Error ? e.message : 'Falha ao carregar leads.'
    } finally {
      carregando.value = false
    }
  }

  async function criar(input: LeadInput): Promise<Lead> {
    const lead = await api.post<Lead>('/api/leads', input)
    leads.value.unshift(lead)
    return lead
  }

  async function atualizar(id: string, patch: Partial<LeadInput>): Promise<void> {
    const lead = await api.patch<Lead>(`/api/leads/${id}`, patch)
    const item = leads.value.find((l) => l.id === id)
    if (item) Object.assign(item, lead)
  }

  async function remover(id: string): Promise<void> {
    await api.del(`/api/leads/${id}`)
    leads.value = leads.value.filter((l) => l.id !== id)
  }

  function porId(id: string): Lead | undefined {
    return leads.value.find((l) => l.id === id)
  }

  return { leads, carregando, carregado, erro, carregar, criar, atualizar, remover, porId }
})
