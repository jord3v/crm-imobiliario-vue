<script setup lang="ts">
import { FUNIL_COLUNAS, STATUS_LEAD_LABEL } from '@crm/shared'
import { Building2, CalendarDays, Handshake, Users } from 'lucide-vue-next'
import { computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import ApiAlert from '@/components/ApiAlert.vue'
import Badge from '@/components/ui/Badge.vue'
import Card from '@/components/ui/Card.vue'
import { formatBRL, formatDataHora } from '@/lib/utils'
import { useImoveisStore } from '@/stores/imoveis'
import { useLeadsStore } from '@/stores/leads'
import { useNegociacoesStore } from '@/stores/negociacoes'
import { useVisitasStore } from '@/stores/visitas'

const leadsStore = useLeadsStore()
const imoveisStore = useImoveisStore()
const negStore = useNegociacoesStore()
const visitasStore = useVisitasStore()

onMounted(() => {
  void leadsStore.carregar()
  void imoveisStore.carregar()
  void negStore.carregar()
  void visitasStore.carregar()
})

const leadsAtivos = computed(() => leadsStore.leads.filter((l) => l.status !== 'fechado' && l.status !== 'perdido').length)
const imoveisDisponiveis = computed(() => imoveisStore.imoveis.filter((i) => i.status === 'disponivel').length)
const valorEmNegociacao = computed(() =>
  negStore.negociacoes
    .filter((n) => n.etapa !== 'fechado' && n.etapa !== 'perdido')
    .reduce((acc, n) => acc + n.valor, 0),
)
const visitasSemana = computed(() => {
  const agora = new Date()
  const fim = new Date(agora.getTime() + 7 * 24 * 60 * 60 * 1000)
  return visitasStore.visitas.filter((v) => {
    const d = new Date(v.dataHora)
    return v.status === 'agendada' && d >= agora && d <= fim
  })
})
const proximasVisitas = computed(() =>
  [...visitasStore.visitas]
    .filter((v) => v.status === 'agendada')
    .sort((a, b) => +new Date(a.dataHora) - +new Date(b.dataHora))
    .slice(0, 5),
)

const resumoFunil = computed(() =>
  FUNIL_COLUNAS.map((col) => ({
    titulo: col.titulo,
    total: negStore.negociacoes.filter((n) => col.etapas.includes(n.etapa)).length,
  })),
)

function nomeLead(id: string): string {
  return leadsStore.porId(id)?.nome ?? '—'
}

function codigoImovel(id: string): string {
  return imoveisStore.porId(id)?.codigo ?? '—'
}

const kpis = computed(() => [
  { label: 'Leads ativos', valor: String(leadsAtivos.value), icon: Users },
  { label: 'Visitas na semana', valor: String(visitasSemana.value.length), icon: CalendarDays },
  { label: 'Imóveis disponíveis', valor: String(imoveisDisponiveis.value), icon: Building2 },
  { label: 'Valor em negociação', valor: formatBRL(valorEmNegociacao.value), icon: Handshake },
])
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-2xl font-bold text-slate-900">Dashboard</h1>
      <p class="text-sm text-slate-500">Visão geral da sua carteira.</p>
    </div>

    <ApiAlert
      :carregando="leadsStore.carregando || imoveisStore.carregando || negStore.carregando || visitasStore.carregando"
      :erro="leadsStore.erro ?? imoveisStore.erro ?? negStore.erro ?? visitasStore.erro"
      @tentar-novamente="leadsStore.carregar(true); imoveisStore.carregar(true); negStore.carregar(true); visitasStore.carregar(true)"
    />

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card v-for="kpi in kpis" :key="kpi.label" class="p-5">
        <div class="flex items-center justify-between">
          <p class="text-sm font-medium text-slate-500">{{ kpi.label }}</p>
          <component :is="kpi.icon" class="h-5 w-5 text-blue-600" />
        </div>
        <p class="mt-2 text-2xl font-bold text-slate-900">{{ kpi.valor }}</p>
      </Card>
    </div>

    <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card class="p-5">
        <h2 class="text-base font-semibold text-slate-900">Resumo do funil</h2>
        <div class="mt-4 space-y-3">
          <div v-for="item in resumoFunil" :key="item.titulo" class="flex items-center justify-between text-sm">
            <span class="text-slate-600">{{ item.titulo }}</span>
            <Badge variant="secondary">{{ item.total }} {{ item.total === 1 ? 'negociação' : 'negociações' }}</Badge>
          </div>
        </div>
        <RouterLink to="/funil" class="mt-5 inline-block text-sm font-medium text-blue-600 hover:underline">
          Abrir funil →
        </RouterLink>
      </Card>

      <Card class="p-5">
        <h2 class="text-base font-semibold text-slate-900">Próximas visitas</h2>
        <div v-if="proximasVisitas.length === 0" class="mt-4 text-sm text-slate-500">Nenhuma visita agendada.</div>
        <ul v-else class="mt-4 space-y-3">
          <li v-for="visita in proximasVisitas" :key="visita.id" class="flex items-start justify-between gap-3 text-sm">
            <div>
              <p class="font-medium text-slate-900">{{ nomeLead(visita.leadId) }} — {{ codigoImovel(visita.imovelId) }}</p>
              <p class="text-slate-500">{{ formatDataHora(visita.dataHora) }}</p>
            </div>
            <Badge>{{ STATUS_LEAD_LABEL[leadsStore.porId(visita.leadId)?.status ?? 'novo'] }}</Badge>
          </li>
        </ul>
        <RouterLink to="/agenda" class="mt-5 inline-block text-sm font-medium text-blue-600 hover:underline">
          Ver agenda →
        </RouterLink>
      </Card>
    </div>
  </div>
</template>
