import { type Property, type PropertyInput } from '@crm/shared'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '@/lib/api'

/** Properties store — data comes from the Hono API (/api/properties, D1). */
export const usePropertiesStore = defineStore('properties', () => {
  const properties = ref<Property[]>([])
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref<string | null>(null)

  async function load(force = false): Promise<void> {
    if (loaded.value && !force) return
    if (loading.value) return
    loading.value = true
    error.value = null
    try {
      properties.value = await api.get<Property[]>('/api/properties')
      loaded.value = true
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Falha ao carregar imóveis.'
    } finally {
      loading.value = false
    }
  }

  async function create(input: PropertyInput): Promise<Property> {
    const property = await api.post<Property>('/api/properties', input)
    properties.value.unshift(property)
    return property
  }

  async function update(id: string, patch: Partial<PropertyInput>): Promise<void> {
    const property = await api.patch<Property>(`/api/properties/${id}`, patch)
    const item = properties.value.find((p) => p.id === id)
    if (item) Object.assign(item, property)
  }

  async function remove(id: string): Promise<void> {
    await api.del(`/api/properties/${id}`)
    properties.value = properties.value.filter((p) => p.id !== id)
  }

  function byId(id: string): Property | undefined {
    return properties.value.find((p) => p.id === id)
  }

  return { properties, loading, loaded, error, load, create, update, remove, byId }
})
