<script setup lang="ts">
import { VISIT_STATUS_LABEL, type VisitInput } from '@crm/shared'
import { CalendarPlus, Check, X } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import { computed, onMounted, reactive, ref } from 'vue'
import ApiAlert from '@/components/ApiAlert.vue'
import FilterSelect from '@/components/FilterSelect.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { formatDateTime } from '@/lib/utils'
import { useLeadsStore } from '@/stores/leads'
import { usePropertiesStore } from '@/stores/properties'
import { useVisitsStore } from '@/stores/visits'

const visitsStore = useVisitsStore()
const leadsStore = useLeadsStore()
const propertiesStore = usePropertiesStore()
const saveError = ref<string | null>(null)

onMounted(() => {
  void visitsStore.load()
  void leadsStore.load()
  void propertiesStore.load()
})

const dialogOpen = ref(false)
const form = reactive({ leadId: '', propertyId: '', scheduledAtLocal: '', notes: '' })

const orderedVisits = computed(() =>
  [...visitsStore.visits].sort((a, b) => +new Date(a.scheduledAt) - +new Date(b.scheduledAt)),
)

const leadOptions = computed(() =>
  leadsStore.leads.map((l) => ({ value: l.id, label: `${l.name} — ${l.phone}` })),
)
const propertyOptions = computed(() =>
  propertiesStore.properties.map((p) => ({ value: p.id, label: `${p.code} — ${p.neighborhood}, ${p.city}` })),
)

function leadName(id: string): string {
  return leadsStore.byId(id)?.name ?? '—'
}

function propertyCode(id: string): string {
  return propertiesStore.byId(id)?.code ?? '—'
}

function openNew() {
  form.leadId = leadsStore.leads[0]?.id ?? ''
  form.propertyId = propertiesStore.properties[0]?.id ?? ''
  form.scheduledAtLocal = ''
  form.notes = ''
  saveError.value = null
  dialogOpen.value = true
}

async function save() {
  if (!form.leadId || !form.propertyId || !form.scheduledAtLocal) return
  const input: VisitInput = {
    leadId: form.leadId,
    propertyId: form.propertyId,
    scheduledAt: new Date(form.scheduledAtLocal).toISOString(),
    status: 'scheduled',
    notes: form.notes || undefined,
  }
  saveError.value = null
  try {
    await visitsStore.create(input)
    toast.success('Visita agendada.')
    dialogOpen.value = false
  } catch (e) {
    saveError.value = e instanceof Error ? e.message : 'Falha ao agendar a visita.'
  }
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
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight">Agenda de visitas</h1>
        <p class="text-sm text-muted-foreground">{{ orderedVisits.length }} visitas registradas.</p>
      </div>
      <Button @click="openNew"><CalendarPlus class="size-4" /> Agendar visita</Button>
    </div>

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

    <Dialog v-model:open="dialogOpen">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Agendar visita</DialogTitle>
          <DialogDescription>Escolha o lead, o imóvel e a data da visita.</DialogDescription>
        </DialogHeader>
        <form class="space-y-4" @submit.prevent="save">
          <div class="space-y-2">
            <Label>Lead / Cliente</Label>
            <FilterSelect v-model="form.leadId" placeholder="Selecione o lead" :options="leadOptions" />
          </div>
          <div class="space-y-2">
            <Label>Imóvel</Label>
            <FilterSelect v-model="form.propertyId" placeholder="Selecione o imóvel" :options="propertyOptions" />
          </div>
          <div class="space-y-2">
            <Label for="visit-when">Data e hora</Label>
            <Input id="visit-when" v-model="form.scheduledAtLocal" type="datetime-local" />
          </div>
          <div class="space-y-2">
            <Label for="visit-notes">Observações</Label>
            <Textarea id="visit-notes" v-model="form.notes" placeholder="Levar chave, documentos..." />
          </div>
          <Alert v-if="saveError" variant="destructive">
            <AlertDescription>{{ saveError }}</AlertDescription>
          </Alert>
          <DialogFooter>
            <Button variant="outline" type="button" @click="dialogOpen = false">Cancelar</Button>
            <Button type="submit">Agendar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>
