import { type Visit, type VisitInput } from '@crm/shared'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '@/lib/api'

/** Visits (agenda) store — data comes from the Hono API (/api/visits, D1). */
export const useVisitsStore = defineStore('visits', () => {
  const visits = ref<Visit[]>([])
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref<string | null>(null)

  async function load(force = false): Promise<void> {
    if (loaded.value && !force) return
    if (loading.value) return
    loading.value = true
    error.value = null
    try {
      visits.value = await api.get<Visit[]>('/api/visits')
      loaded.value = true
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Falha ao carregar visitas.'
    } finally {
      loading.value = false
    }
  }

  async function create(input: VisitInput): Promise<Visit> {
    const visit = await api.post<Visit>('/api/visits', input)
    visits.value.unshift(visit)
    return visit
  }

  async function update(id: string, patch: Partial<VisitInput>): Promise<void> {
    const visit = await api.patch<Visit>(`/api/visits/${id}`, patch)
    const item = visits.value.find((v) => v.id === id)
    if (item) Object.assign(item, visit)
  }

  function byId(id: string): Visit | undefined {
    return visits.value.find((v) => v.id === id)
  }

  async function updateStatus(id: string, status: Visit['status']): Promise<void> {
    const visit = await api.patch<Visit>(`/api/visits/${id}`, { status })
    const item = visits.value.find((v) => v.id === id)
    if (item) Object.assign(item, visit)
  }

  return { visits, loading, loaded, error, load, create, update, byId, updateStatus }
})
