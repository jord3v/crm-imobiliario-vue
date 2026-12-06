import { type Imovel, type ImovelInput } from '@crm/shared'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '@/lib/api'

/** Store de imóveis — dados VÊM DA API Hono (/api/imoveis, D1). */
export const useImoveisStore = defineStore('imoveis', () => {
  const imoveis = ref<Imovel[]>([])
  const carregando = ref(false)
  const carregado = ref(false)
  const erro = ref<string | null>(null)

  async function carregar(forcar = false): Promise<void> {
    if (carregado.value && !forcar) return
    if (carregando.value) return
    carregando.value = true
    erro.value = null
    try {
      imoveis.value = await api.get<Imovel[]>('/api/imoveis')
      carregado.value = true
    } catch (e) {
      erro.value = e instanceof Error ? e.message : 'Falha ao carregar imóveis.'
    } finally {
      carregando.value = false
    }
  }

  async function criar(input: ImovelInput): Promise<Imovel> {
    const imovel = await api.post<Imovel>('/api/imoveis', input)
    imoveis.value.unshift(imovel)
    return imovel
  }

  async function atualizar(id: string, patch: Partial<ImovelInput>): Promise<void> {
    const imovel = await api.patch<Imovel>(`/api/imoveis/${id}`, patch)
    const item = imoveis.value.find((i) => i.id === id)
    if (item) Object.assign(item, imovel)
  }

  async function remover(id: string): Promise<void> {
    await api.del(`/api/imoveis/${id}`)
    imoveis.value = imoveis.value.filter((i) => i.id !== id)
  }

  function porId(id: string): Imovel | undefined {
    return imoveis.value.find((i) => i.id === id)
  }

  return { imoveis, carregando, carregado, erro, carregar, criar, atualizar, remover, porId }
})
