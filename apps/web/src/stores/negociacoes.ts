import { type EtapaFunil, type Negociacao, type NegociacaoInput } from '@crm/shared'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '@/lib/api'

/** Store do funil — dados VÊM DA API Hono (/api/negociacoes, D1). */
export const useNegociacoesStore = defineStore('negociacoes', () => {
  const negociacoes = ref<Negociacao[]>([])
  const carregando = ref(false)
  const carregado = ref(false)
  const erro = ref<string | null>(null)

  async function carregar(forcar = false): Promise<void> {
    if (carregado.value && !forcar) return
    if (carregando.value) return
    carregando.value = true
    erro.value = null
    try {
      negociacoes.value = await api.get<Negociacao[]>('/api/negociacoes')
      carregado.value = true
    } catch (e) {
      erro.value = e instanceof Error ? e.message : 'Falha ao carregar negociações.'
    } finally {
      carregando.value = false
    }
  }

  async function criar(input: NegociacaoInput): Promise<Negociacao> {
    const neg = await api.post<Negociacao>('/api/negociacoes', input)
    negociacoes.value.unshift(neg)
    return neg
  }

  async function moverParaEtapa(id: string, etapa: EtapaFunil): Promise<void> {
    const neg = await api.patch<Negociacao>(`/api/negociacoes/${id}`, { etapa })
    const item = negociacoes.value.find((n) => n.id === id)
    if (item) Object.assign(item, neg)
  }

  return { negociacoes, carregando, carregado, erro, carregar, criar, moverParaEtapa }
})
