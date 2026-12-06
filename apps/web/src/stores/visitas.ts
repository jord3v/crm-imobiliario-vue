import { type Visita, type VisitaInput } from '@crm/shared'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '@/lib/api'

/** Store da agenda — dados VÊM DA API Hono (/api/visitas, D1). */
export const useVisitasStore = defineStore('visitas', () => {
  const visitas = ref<Visita[]>([])
  const carregando = ref(false)
  const carregado = ref(false)
  const erro = ref<string | null>(null)

  async function carregar(forcar = false): Promise<void> {
    if (carregado.value && !forcar) return
    if (carregando.value) return
    carregando.value = true
    erro.value = null
    try {
      visitas.value = await api.get<Visita[]>('/api/visitas')
      carregado.value = true
    } catch (e) {
      erro.value = e instanceof Error ? e.message : 'Falha ao carregar visitas.'
    } finally {
      carregando.value = false
    }
  }

  async function criar(input: VisitaInput): Promise<Visita> {
    const visita = await api.post<Visita>('/api/visitas', input)
    visitas.value.unshift(visita)
    return visita
  }

  async function atualizarStatus(id: string, status: Visita['status']): Promise<void> {
    const visita = await api.patch<Visita>(`/api/visitas/${id}`, { status })
    const item = visitas.value.find((v) => v.id === id)
    if (item) Object.assign(item, visita)
  }

  return { visitas, carregando, carregado, erro, carregar, criar, atualizarStatus }
})
