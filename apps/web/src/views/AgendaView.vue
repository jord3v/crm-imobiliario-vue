<script setup lang="ts">
import { VISIT_STATUS_LABEL } from '@crm/shared'
import { CalendarPlus, Check, Pencil, X } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import ApiAlert from '@/components/ApiAlert.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { formatDateTime } from '@/lib/utils'
import { useLeadsStore } from '@/stores/leads'
import { usePropertiesStore } from '@/stores/properties'
import { useVisitsStore } from '@/stores/visits'

const visitsStore = useVisitsStore()
const leadsStore = useLeadsStore()
const propertiesStore = usePropertiesStore()
const router = useRouter()

onMounted(() => {
  void visitsStore.load()
  void leadsStore.load()
  void propertiesStore.load()
})

const orderedVisits = computed(() =>
  [...visitsStore.visits].sort((a, b) => +new Date(a.scheduledAt) - +new Date(b.scheduledAt)),
)

function leadName(id: string): string {
  return leadsStore.byId(id)?.name ?? '—'
}

function propertyCode(id: string): string {
  return propertiesStore.byId(id)?.code ?? '—'
}

function openNew(): void {
  void router.push('/visits/new')
}

async function changeStatus(id: string, status: 'done' | 'cancelled'): Promise<void> {
  try {
    await visitsStore.updateStatus(id, status)
    toast.success(status === 'done' ? 'Visita marcada como realizada.' : 'Visita cancelada.')
  } catch (e) {
    toast.error(e instanceof Error ? e.message : 'Falha ao atualizar a visita.')
  }
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader title="Agenda de visitas" :description="`${orderedVisits.length} visitas registradas.`">
      <template #actions>
        <Button @click="openNew"><CalendarPlus class="size-4" /> Agendar visita</Button>
      </template>
    </PageHeader>

    <ApiAlert :loading="visitsStore.loading" :error="visitsStore.error" @retry="visitsStore.load(true)" />

    <div v-if="orderedVisits.length === 0 && !visitsStore.loading" class="rounded-lg border border-dashed py-16 text-center">
      <CalendarPlus class="mx-auto size-8 text-muted-foreground" />
      <p class="mt-3 font-medium">Nenhuma visita agendada</p>
      <p class="mt-1 text-sm text-muted-foreground">Agende a primeira visita com um lead.</p>
    </div>
    <div v-else class="space-y-3">
      <Card v-for="visit in orderedVisits" :key="visit.id">
        <CardContent class="pt-6">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p class="font-medium">{{ leadName(visit.leadId) }} — {{ propertyCode(visit.propertyId) }}</p>
              <p class="text-sm text-muted-foreground">{{ formatDateTime(visit.scheduledAt) }}</p>
              <p v-if="visit.notes" class="mt-1 text-sm text-muted-foreground">{{ visit.notes }}</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <Badge :variant="visit.status === 'done' ? 'secondary' : visit.status === 'cancelled' ? 'destructive' : 'default'">
                {{ VISIT_STATUS_LABEL[visit.status] }}
              </Badge>
              <Button variant="outline" size="sm" @click="router.push(`/visits/${visit.id}/edit`)">
                <Pencil class="size-4" /> Editar
              </Button>
              <template v-if="visit.status === 'scheduled'">
                <Button variant="outline" size="sm" @click="changeStatus(visit.id, 'done')">
                  <Check class="size-4" /> Realizada
                </Button>
                <Button variant="outline" size="sm" @click="changeStatus(visit.id, 'cancelled')">
                  <X class="size-4" /> Cancelar
                </Button>
              </template>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
