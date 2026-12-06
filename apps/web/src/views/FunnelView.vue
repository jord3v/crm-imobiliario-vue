<script setup lang="ts">
import { DEAL_STAGES, FUNNEL_COLUMNS, type Deal, type DealStage } from '@crm/shared'
import { ChevronLeft, ChevronRight, Pencil, Plus } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import ApiAlert from '@/components/ApiAlert.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatBRL } from '@/lib/utils'
import { useDealsStore } from '@/stores/deals'
import { useLeadsStore } from '@/stores/leads'
import { usePropertiesStore } from '@/stores/properties'

const dealsStore = useDealsStore()
const leadsStore = useLeadsStore()
const propertiesStore = usePropertiesStore()
const router = useRouter()

onMounted(() => {
  void dealsStore.load()
  void leadsStore.load()
  void propertiesStore.load()
})

const byColumn = computed(() => {
  const map = new Map<string, Deal[]>()
  for (const col of FUNNEL_COLUMNS) {
    map.set(col.id, dealsStore.deals.filter((d) => col.stages.includes(d.stage)))
  }
  return map
})

function leadName(id: string): string {
  return leadsStore.byId(id)?.name ?? '—'
}

function propertyCode(id: string): string {
  return propertiesStore.byId(id)?.code ?? '—'
}

function stageIndex(stage: DealStage): number {
  return DEAL_STAGES.indexOf(stage)
}

async function move(deal: Deal, direction: 1 | -1): Promise<void> {
  const idx = stageIndex(deal.stage) + direction
  if (idx < 0 || idx >= DEAL_STAGES.length) return
  try {
    await dealsStore.moveToStage(deal.id, DEAL_STAGES[idx])
  } catch (e) {
    toast.error(e instanceof Error ? e.message : 'Falha ao mover a negociação.')
  }
}

function onDragStart(event: DragEvent, deal: Deal): void {
  event.dataTransfer?.setData('text/plain', deal.id)
}

async function onDrop(event: DragEvent, stages: DealStage[]): Promise<void> {
  const id = event.dataTransfer?.getData('text/plain')
  if (!id) return
  // The "Closed / Lost" column drops onto the "closed" stage; use the
  // arrows to mark a deal as "lost".
  try {
    await dealsStore.moveToStage(id, stages[0])
  } catch (e) {
    toast.error(e instanceof Error ? e.message : 'Falha ao mover a negociação.')
  }
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Funil de negociação"
      description="Arraste os cards entre as etapas ou use as setas. São 7 colunas — a última agrupa Fechado e Perdido."
    >
      <template #actions>
        <Button @click="router.push('/deals/new')"><Plus class="size-4" /> Nova negociação</Button>
      </template>
    </PageHeader>

    <ApiAlert
      :loading="dealsStore.loading"
      :error="dealsStore.error"
      @retry="dealsStore.load(true)"
    />

    <div v-if="dealsStore.loading" class="flex gap-4 overflow-x-auto pb-4">
      <Skeleton v-for="i in 4" :key="i" class="h-48 w-72 shrink-0" />
    </div>
    <div v-else class="flex gap-4 overflow-x-auto pb-4">
      <div
        v-for="col in FUNNEL_COLUMNS"
        :key="col.id"
        class="w-72 shrink-0 rounded-lg border bg-muted/60 p-3"
        @dragover.prevent
        @drop="onDrop($event, col.stages)"
      >
        <div class="mb-3 flex items-center justify-between px-1">
          <h2 class="text-sm font-medium">{{ col.title }}</h2>
          <Badge variant="secondary">{{ byColumn.get(col.id)?.length ?? 0 }}</Badge>
        </div>
        <div class="space-y-3">
          <Card
            v-for="deal in byColumn.get(col.id)"
            :key="deal.id"
            class="cursor-grab active:cursor-grabbing"
            draggable="true"
            @dragstart="onDragStart($event, deal)"
          >
            <CardContent class="space-y-1 pt-4">
              <p class="text-sm font-medium">{{ leadName(deal.leadId) }}</p>
              <p class="text-xs text-muted-foreground">{{ propertyCode(deal.propertyId) }}</p>
              <p class="pt-1 text-sm font-semibold tabular-nums">{{ formatBRL(deal.value) }}</p>
              <p v-if="deal.notes" class="line-clamp-2 text-xs text-muted-foreground">{{ deal.notes }}</p>
              <div class="flex items-center justify-between pt-2">
                <Button
                  variant="ghost"
                  size="icon"
                  :disabled="stageIndex(deal.stage) === 0"
                  aria-label="Voltar etapa"
                  @click="move(deal, -1)"
                >
                  <ChevronLeft class="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Editar negociação"
                  @click="router.push(`/deals/${deal.id}/edit`)"
                >
                  <Pencil class="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  :disabled="stageIndex(deal.stage) === DEAL_STAGES.length - 1"
                  aria-label="Avançar etapa"
                  @click="move(deal, 1)"
                >
                  <ChevronRight class="size-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
          <p v-if="(byColumn.get(col.id)?.length ?? 0) === 0" class="rounded-lg border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">
            Nenhuma negociação aqui
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
