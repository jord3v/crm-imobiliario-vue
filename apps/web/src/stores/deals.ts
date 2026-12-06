import { type Deal, type DealInput, type DealStage } from '@crm/shared'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '@/lib/api'

/** Deals (funnel) store — data comes from the Hono API (/api/deals, D1). */
export const useDealsStore = defineStore('deals', () => {
  const deals = ref<Deal[]>([])
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref<string | null>(null)

  async function load(force = false): Promise<void> {
    if (loaded.value && !force) return
    if (loading.value) return
    loading.value = true
    error.value = null
    try {
      deals.value = await api.get<Deal[]>('/api/deals')
      loaded.value = true
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Falha ao carregar negociações.'
    } finally {
      loading.value = false
    }
  }

  async function create(input: DealInput): Promise<Deal> {
    const deal = await api.post<Deal>('/api/deals', input)
    deals.value.unshift(deal)
    return deal
  }

  async function update(id: string, patch: Partial<DealInput>): Promise<void> {
    const deal = await api.patch<Deal>(`/api/deals/${id}`, patch)
    const item = deals.value.find((d) => d.id === id)
    if (item) Object.assign(item, deal)
  }

  function byId(id: string): Deal | undefined {
    return deals.value.find((d) => d.id === id)
  }

  async function moveToStage(id: string, stage: DealStage): Promise<void> {
    const deal = await api.patch<Deal>(`/api/deals/${id}`, { stage })
    const item = deals.value.find((d) => d.id === id)
    if (item) Object.assign(item, deal)
  }

  return { deals, loading, loaded, error, load, create, update, byId, moveToStage }
})
