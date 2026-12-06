<script setup lang="ts">
import { ETAPAS_FUNIL, FUNIL_COLUNAS, type EtapaFunil, type Negociacao } from '@crm/shared'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import ApiAlert from '@/components/ApiAlert.vue'
import Badge from '@/components/ui/Badge.vue'
import Card from '@/components/ui/Card.vue'
import { formatBRL } from '@/lib/utils'
import { useImoveisStore } from '@/stores/imoveis'
import { useLeadsStore } from '@/stores/leads'
import { useNegociacoesStore } from '@/stores/negociacoes'

const negStore = useNegociacoesStore()
const leadsStore = useLeadsStore()
const imoveisStore = useImoveisStore()
const erroMover = ref<string | null>(null)

onMounted(() => {
  void negStore.carregar()
  void leadsStore.carregar()
  void imoveisStore.carregar()
})

const porColuna = computed(() => {
  const mapa = new Map<string, Negociacao[]>()
  for (const col of FUNIL_COLUNAS) {
    mapa.set(col.id, negStore.negociacoes.filter((n) => col.etapas.includes(n.etapa)))
  }
  return mapa
})

function nomeLead(id: string): string {
  return leadsStore.porId(id)?.nome ?? '—'
}

function codigoImovel(id: string): string {
  return imoveisStore.porId(id)?.codigo ?? '—'
}

function indiceEtapa(etapa: EtapaFunil): number {
  return ETAPAS_FUNIL.indexOf(etapa)
}

async function mover(neg: Negociacao, direcao: 1 | -1): Promise<void> {
  const idx = indiceEtapa(neg.etapa) + direcao
  if (idx < 0 || idx >= ETAPAS_FUNIL.length) return
  erroMover.value = null
  try {
    await negStore.moverParaEtapa(neg.id, ETAPAS_FUNIL[idx])
  } catch (e) {
    erroMover.value = e instanceof Error ? e.message : 'Falha ao mover a negociação.'
  }
}

function onDragStart(event: DragEvent, neg: Negociacao): void {
  event.dataTransfer?.setData('text/plain', neg.id)
}

async function onDrop(event: DragEvent, etapas: EtapaFunil[]): Promise<void> {
  const id = event.dataTransfer?.getData('text/plain')
  if (!id) return
  // A coluna "Fechado / Perdido" solta na etapa "fechado"; use os botões para marcar "perdido".
  erroMover.value = null
  try {
    await negStore.moverParaEtapa(id, etapas[0])
  } catch (e) {
    erroMover.value = e instanceof Error ? e.message : 'Falha ao mover a negociação.'
  }
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-2xl font-bold text-slate-900">Funil de negociação</h1>
      <p class="text-sm text-slate-500">Arraste os cards entre as etapas ou use as setas. São 7 colunas — a última agrupa Fechado e Perdido.</p>
    </div>

    <ApiAlert :carregando="negStore.carregando" :erro="negStore.erro" @tentar-novamente="negStore.carregar(true)" />
    <p v-if="erroMover" class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{{ erroMover }}</p>

    <div class="flex gap-4 overflow-x-auto pb-4">
      <div
        v-for="col in FUNIL_COLUNAS"
        :key="col.id"
        class="w-72 shrink-0 rounded-xl bg-slate-100 p-3"
        @dragover.prevent
        @drop="onDrop($event, col.etapas)"
      >
        <div class="mb-3 flex items-center justify-between px-1">
          <h2 class="text-sm font-semibold text-slate-800">{{ col.titulo }}</h2>
          <Badge variant="secondary">{{ porColuna.get(col.id)?.length ?? 0 }}</Badge>
        </div>
        <div class="space-y-3">
          <Card
            v-for="neg in porColuna.get(col.id)"
            :key="neg.id"
            class="cursor-grab p-3 active:cursor-grabbing"
            draggable="true"
            @dragstart="onDragStart($event, neg)"
          >
            <p class="text-sm font-semibold text-slate-900">{{ nomeLead(neg.leadId) }}</p>
            <p class="text-xs text-slate-500">{{ codigoImovel(neg.imovelId) }}</p>
            <p class="mt-2 text-sm font-bold text-blue-700">{{ formatBRL(neg.valor) }}</p>
            <p v-if="neg.observacoes" class="mt-1 text-xs text-slate-500">{{ neg.observacoes }}</p>
            <div class="mt-3 flex items-center justify-between">
              <button
                type="button"
                :disabled="indiceEtapa(neg.etapa) === 0"
                class="rounded-md p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                title="Voltar etapa"
                @click="mover(neg, -1)"
              >
                <ChevronLeft class="h-4 w-4" />
              </button>
              <span class="text-xs text-slate-400">Arraste ou use as setas</span>
              <button
                type="button"
                :disabled="indiceEtapa(neg.etapa) === ETAPAS_FUNIL.length - 1"
                class="rounded-md p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                title="Avançar etapa"
                @click="mover(neg, 1)"
              >
                <ChevronRight class="h-4 w-4" />
              </button>
            </div>
          </Card>
          <p v-if="(porColuna.get(col.id)?.length ?? 0) === 0" class="rounded-lg border border-dashed border-slate-300 px-3 py-4 text-center text-xs text-slate-400">
            Nenhuma negociação aqui
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
