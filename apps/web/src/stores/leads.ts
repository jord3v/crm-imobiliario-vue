import { type Lead, type LeadInput } from '@crm/shared'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '@/lib/api'

/**
 * Leads/clients store — data comes from the Hono API (/api/leads, D1).
 * `load()` fetches from the server; create/update/delete call the API and
 * only then update the local list. If the API is down, `error` is set and
 * the list stays empty — the local seed is never used silently.
 */
export const useLeadsStore = defineStore('leads', () => {
  const leads = ref<Lead[]>([])
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref<string | null>(null)

  async function load(force = false): Promise<void> {
    if (loaded.value && !force) return
    if (loading.value) return
    loading.value = true
    error.value = null
    try {
      leads.value = await api.get<Lead[]>('/api/leads')
      loaded.value = true
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Falha ao carregar leads.'
    } finally {
      loading.value = false
    }
  }

  async function create(input: LeadInput): Promise<Lead> {
    const lead = await api.post<Lead>('/api/leads', input)
    leads.value.unshift(lead)
    return lead
  }

  async function update(id: string, patch: Partial<LeadInput>): Promise<void> {
    const lead = await api.patch<Lead>(`/api/leads/${id}`, patch)
    const item = leads.value.find((l) => l.id === id)
    if (item) Object.assign(item, lead)
  }

  async function remove(id: string): Promise<void> {
    await api.del(`/api/leads/${id}`)
    leads.value = leads.value.filter((l) => l.id !== id)
  }

  function byId(id: string): Lead | undefined {
    return leads.value.find((l) => l.id === id)
  }

  return { leads, loading, loaded, error, load, create, update, remove, byId }
})
