<script setup lang="ts">
import { FUNNEL_COLUMNS, LEAD_STATUS_LABEL } from '@crm/shared'
import { Building2, CalendarDays, Handshake, Users } from 'lucide-vue-next'
import { computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import ApiAlert from '@/components/ApiAlert.vue'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { formatBRL, formatDateTime, initials } from '@/lib/utils'
import { useDealsStore } from '@/stores/deals'
import { useLeadsStore } from '@/stores/leads'
import { usePropertiesStore } from '@/stores/properties'
import { useVisitsStore } from '@/stores/visits'

const leadsStore = useLeadsStore()
const propertiesStore = usePropertiesStore()
const dealsStore = useDealsStore()
const visitsStore = useVisitsStore()

const loading = computed(
  () => leadsStore.loading || propertiesStore.loading || dealsStore.loading || visitsStore.loading,
)
const error = computed(
  () => leadsStore.error ?? propertiesStore.error ?? dealsStore.error ?? visitsStore.error,
)

onMounted(() => {
  void leadsStore.load()
  void propertiesStore.load()
  void dealsStore.load()
  void visitsStore.load()
})

function reloadAll(): void {
  void leadsStore.load(true)
  void propertiesStore.load(true)
  void dealsStore.load(true)
  void visitsStore.load(true)
}

const activeLeads = computed(() =>
  leadsStore.leads.filter((l) => l.status !== 'closed' && l.status !== 'lost').length,
)
const availableProperties = computed(() =>
  propertiesStore.properties.filter((p) => p.status === 'available').length,
)
const valueInNegotiation = computed(() =>
  dealsStore.deals
    .filter((d) => d.stage !== 'closed' && d.stage !== 'lost')
    .reduce((acc, d) => acc + d.value, 0),
)
const visitsThisWeek = computed(() => {
  const now = new Date()
  const end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
  return visitsStore.visits.filter((v) => {
    const d = new Date(v.scheduledAt)
    return v.status === 'scheduled' && d >= now && d <= end
  })
})
const upcomingVisits = computed(() =>
  [...visitsStore.visits]
    .filter((v) => v.status === 'scheduled')
    .sort((a, b) => +new Date(a.scheduledAt) - +new Date(b.scheduledAt))
    .slice(0, 5),
)

const funnelSummary = computed(() =>
  FUNNEL_COLUMNS.map((col) => ({
    title: col.title,
    total: dealsStore.deals.filter((d) => col.stages.includes(d.stage)).length,
  })),
)

function leadName(id: string): string {
  return leadsStore.byId(id)?.name ?? '—'
}

function propertyCode(id: string): string {
  return propertiesStore.byId(id)?.code ?? '—'
}

const kpis = computed(() => [
  { label: 'Leads ativos', value: String(activeLeads.value), icon: Users },
  { label: 'Visitas na semana', value: String(visitsThisWeek.value.length), icon: CalendarDays },
  { label: 'Imóveis disponíveis', value: String(availableProperties.value), icon: Building2 },
  { label: 'Valor em negociação', value: formatBRL(valueInNegotiation.value), icon: Handshake },
])
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight">Dashboard</h1>
      <p class="text-sm text-muted-foreground">Visão geral da sua carteira.</p>
    </div>

    <ApiAlert :loading="loading" :error="error" @retry="reloadAll" />

    <div v-if="loading" class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Skeleton v-for="i in 4" :key="i" class="h-24 w-full" />
    </div>
    <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card v-for="kpi in kpis" :key="kpi.label">
        <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">{{ kpi.label }}</CardTitle>
          <component :is="kpi.icon" class="size-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <p class="text-2xl font-semibold tabular-nums">{{ kpi.value }}</p>
        </CardContent>
      </Card>
    </div>

    <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Resumo do funil</CardTitle>
          <CardDescription>Negociações por etapa.</CardDescription>
        </CardHeader>
        <CardContent>
          <div v-if="loading" class="space-y-3">
            <Skeleton v-for="i in 4" :key="i" class="h-5 w-full" />
          </div>
          <ul v-else class="divide-y">
            <li v-for="item in funnelSummary" :key="item.title" class="flex items-center justify-between py-2.5 text-sm first:pt-0 last:pb-0">
              <span>{{ item.title }}</span>
              <Badge variant="secondary">{{ item.total }} {{ item.total === 1 ? 'negociação' : 'negociações' }}</Badge>
            </li>
          </ul>
          <Separator class="my-4" />
          <RouterLink to="/deals" class="text-sm font-medium text-primary hover:underline">
            Abrir funil →
          </RouterLink>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Próximas visitas</CardTitle>
          <CardDescription>Visitas agendadas, em ordem cronológica.</CardDescription>
        </CardHeader>
        <CardContent>
          <div v-if="loading" class="space-y-3">
            <Skeleton v-for="i in 3" :key="i" class="h-10 w-full" />
          </div>
          <p v-else-if="upcomingVisits.length === 0" class="text-sm text-muted-foreground">Nenhuma visita agendada.</p>
          <ul v-else class="space-y-4">
            <li v-for="visit in upcomingVisits" :key="visit.id" class="flex items-center gap-3">
              <Avatar class="size-8">
                <AvatarFallback>{{ initials(leadName(visit.leadId)) }}</AvatarFallback>
              </Avatar>
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-medium">{{ leadName(visit.leadId) }} — {{ propertyCode(visit.propertyId) }}</p>
                <p class="text-xs text-muted-foreground">{{ formatDateTime(visit.scheduledAt) }}</p>
              </div>
              <Badge variant="outline">{{ LEAD_STATUS_LABEL[leadsStore.byId(visit.leadId)?.status ?? 'new'] }}</Badge>
            </li>
          </ul>
          <Separator class="my-4" />
          <RouterLink to="/visits" class="text-sm font-medium text-primary hover:underline">
            Ver agenda →
          </RouterLink>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
