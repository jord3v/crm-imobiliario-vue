// Cadastro/edição de negociação em steps (sem modal).
// Steps: 1 Lead e imóvel · 2 Etapa e valor · 3 Revisão. Validação por step
// com os mesmos schemas Zod compartilhados com a API.
<script setup lang="ts">
import {
  DEAL_STAGES,
  DEAL_STAGE_LABEL,
  dealInputSchema,
  type Deal,
  type DealInput,
  type DealStage,
} from '@crm/shared'
import { Check, ChevronLeft, ChevronRight, Loader2 } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ApiAlert from '@/components/ApiAlert.vue'
import FilterSelect, { type SelectOption } from '@/components/FilterSelect.vue'
import FormStepper, { type StepperStep } from '@/components/forms/FormStepper.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toOptionalNumber } from '@/lib/form-utils'
import { formatBRL } from '@/lib/utils'
import { useDealsStore } from '@/stores/deals'
import { useLeadsStore } from '@/stores/leads'
import { usePropertiesStore } from '@/stores/properties'

const route = useRoute()
const router = useRouter()
const store = useDealsStore()
const leadsStore = useLeadsStore()
const propertiesStore = usePropertiesStore()

const isEdit = computed(() => typeof route.params.id === 'string')
const editingId = computed(() => (typeof route.params.id === 'string' ? route.params.id : ''))

const STEPS: StepperStep[] = [
  { id: 'parties', title: 'Lead e imóvel', hint: 'Quem está negociando e qual imóvel.' },
  { id: 'terms', title: 'Etapa e valor', hint: 'Em que etapa está e qual o valor.' },
  { id: 'review', title: 'Revisão', hint: 'Confira tudo antes de salvar.' },
]

const STEP_FIELDS: string[][] = [
  ['leadId', 'propertyId'],
  ['stage', 'value', 'notes'],
]

const STEP_SCHEMAS = [
  dealInputSchema.pick({ leadId: true, propertyId: true }),
  dealInputSchema.pick({ stage: true, value: true, notes: true }),
]

const step = ref(0)
const maxReached = ref(0)
const loading = ref(false)
const loadError = ref<string | null>(null)
const saving = ref(false)
const saveError = ref<string | null>(null)
const fieldErrors = ref<Record<string, string>>({})

const draft = reactive({
  leadId: '',
  propertyId: '',
  stage: 'new' as DealStage,
  value: undefined as number | undefined,
  notes: '',
})

const leadOptions = computed<SelectOption[]>(() =>
  leadsStore.leads.map((l) => ({ value: l.id, label: `${l.name} — ${l.phone}` })),
)
const propertyOptions = computed<SelectOption[]>(() =>
  propertiesStore.properties.map((p) => ({ value: p.id, label: `${p.code} — ${p.neighborhood}, ${p.city}` })),
)
const stageOptions: SelectOption[] = DEAL_STAGES.map((s) => ({ value: s, label: DEAL_STAGE_LABEL[s] }))

function fillDraft(deal: Deal): void {
  draft.leadId = deal.leadId
  draft.propertyId = deal.propertyId
  draft.stage = deal.stage
  draft.value = deal.value
  draft.notes = deal.notes ?? ''
}

onMounted(async () => {
  loading.value = true
  try {
    await Promise.all([store.load(), leadsStore.load(), propertiesStore.load()])
    if (isEdit.value) {
      const existing = store.byId(editingId.value)
      if (!existing) loadError.value = 'Negociação não encontrada.'
      else fillDraft(existing)
    } else {
      // Prefill from query (?leadId=...&propertyId=...) when coming from a lead/property.
      if (typeof route.query.leadId === 'string' && leadsStore.byId(route.query.leadId)) {
        draft.leadId = route.query.leadId
      }
      if (typeof route.query.propertyId === 'string' && propertiesStore.byId(route.query.propertyId)) {
        draft.propertyId = route.query.propertyId
      }
    }
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : 'Falha ao carregar os dados.'
  } finally {
    loading.value = false
  }
})

function sliceForStep(index: number): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const key of STEP_FIELDS[index]) out[key] = (draft as Record<string, unknown>)[key]
  return out
}

function validateStep(index: number): boolean {
  const result = STEP_SCHEMAS[index].safeParse(sliceForStep(index))
  if (result.success) {
    for (const key of STEP_FIELDS[index]) delete fieldErrors.value[key]
    return true
  }
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? '')
    if (key) fieldErrors.value[key] = issue.message
  }
  return false
}

function stepOfField(field: string): number {
  const i = STEP_FIELDS.findIndex((fields) => fields.includes(field))
  return i === -1 ? 0 : i
}

function buildPayload(): DealInput {
  return {
    leadId: draft.leadId,
    propertyId: draft.propertyId,
    stage: draft.stage,
    value: draft.value as number,
    notes: draft.notes.trim() || undefined,
  }
}

function next(): void {
  if (step.value >= STEPS.length - 1) return
  if (!validateStep(step.value)) return
  step.value += 1
  maxReached.value = Math.max(maxReached.value, step.value)
}

function back(): void {
  if (step.value > 0) step.value -= 1
}

function goStep(index: number): void {
  if (index > step.value && !validateStep(step.value)) return
  step.value = index
}

async function submit(): Promise<void> {
  saveError.value = null
  for (let i = 0; i < STEP_SCHEMAS.length; i++) {
    if (!validateStep(i)) {
      step.value = stepOfField(Object.keys(fieldErrors.value)[0] ?? '')
      maxReached.value = Math.max(maxReached.value, step.value)
      return
    }
  }
  const payload = buildPayload()
  const parsed = dealInputSchema.safeParse(payload)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    saveError.value = first ? first.message : 'Verifique os dados informados.'
    return
  }
  saving.value = true
  try {
    if (isEdit.value) {
      await store.update(editingId.value, parsed.data)
      toast.success('Negociação atualizada.')
    } else {
      await store.create(parsed.data)
      toast.success('Negociação criada.')
    }
    void router.push('/deals')
  } catch (e) {
    saveError.value = e instanceof Error ? e.message : 'Falha ao salvar a negociação.'
  } finally {
    saving.value = false
  }
}

function cancel(): void {
  void router.push('/deals')
}
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-6">
    <PageHeader
      :title="isEdit ? 'Editar negociação' : 'Nova negociação'"
      :description="isEdit ? 'Atualize os dados da negociação.' : 'Cadastre uma nova negociação em poucos passos.'"
    />

    <ApiAlert :loading="loading" :error="loadError" @retry="() => router.go(0)" />

    <template v-if="!loading && !loadError">
      <FormStepper :steps="STEPS" :current="step" :max-reached="maxReached" @go="goStep" />

      <Card>
        <CardContent class="space-y-6 pt-6">
          <!-- Step 1 — Lead e imóvel -->
          <div v-if="step === 0" class="space-y-4">
            <div class="space-y-2">
              <Label>Lead / Cliente *</Label>
              <FilterSelect v-model="draft.leadId" placeholder="Selecione o lead" :options="leadOptions" />
              <p v-if="fieldErrors.leadId" class="text-sm text-destructive">{{ fieldErrors.leadId }}</p>
            </div>
            <div class="space-y-2">
              <Label>Imóvel *</Label>
              <FilterSelect v-model="draft.propertyId" placeholder="Selecione o imóvel" :options="propertyOptions" />
              <p v-if="fieldErrors.propertyId" class="text-sm text-destructive">{{ fieldErrors.propertyId }}</p>
            </div>
          </div>

          <!-- Step 2 — Etapa e valor -->
          <div v-if="step === 1" class="space-y-4">
            <div class="space-y-2">
              <Label>Etapa *</Label>
              <FilterSelect v-model="draft.stage" :options="stageOptions" />
              <p v-if="fieldErrors.stage" class="text-sm text-destructive">{{ fieldErrors.stage }}</p>
            </div>
            <div class="space-y-2">
              <Label for="deal-value">Valor (R$) *</Label>
              <Input
                id="deal-value"
                type="number"
                min="0"
                :model-value="draft.value ?? ''"
                placeholder="480000"
                @update:model-value="(v) => (draft.value = toOptionalNumber(v))"
              />
              <p v-if="fieldErrors.value" class="text-sm text-destructive">{{ fieldErrors.value }}</p>
            </div>
            <div class="space-y-2">
              <Label for="deal-notes">Observações</Label>
              <Textarea id="deal-notes" v-model="draft.notes" placeholder="Detalhes da negociação..." rows="4" />
              <p v-if="fieldErrors.notes" class="text-sm text-destructive">{{ fieldErrors.notes }}</p>
            </div>
          </div>

          <!-- Step 3 — Revisão -->
          <div v-if="step === 2" class="space-y-4">
            <dl class="divide-y rounded-lg border">
              <div class="flex justify-between gap-4 px-4 py-3">
                <dt class="text-sm text-muted-foreground">Lead</dt>
                <dd class="text-sm font-medium">{{ leadsStore.byId(draft.leadId)?.name ?? '—' }}</dd>
              </div>
              <div class="flex justify-between gap-4 px-4 py-3">
                <dt class="text-sm text-muted-foreground">Imóvel</dt>
                <dd class="text-sm font-medium">{{ propertiesStore.byId(draft.propertyId)?.code ?? '—' }}</dd>
              </div>
              <div class="flex justify-between gap-4 px-4 py-3">
                <dt class="text-sm text-muted-foreground">Etapa</dt>
                <dd class="text-sm font-medium">{{ DEAL_STAGE_LABEL[draft.stage] }}</dd>
              </div>
              <div class="flex justify-between gap-4 px-4 py-3">
                <dt class="text-sm text-muted-foreground">Valor</dt>
                <dd class="text-sm font-medium">{{ draft.value !== undefined ? formatBRL(draft.value) : '—' }}</dd>
              </div>
              <div v-if="draft.notes" class="px-4 py-3">
                <dt class="text-sm text-muted-foreground">Observações</dt>
                <dd class="mt-1 text-sm">{{ draft.notes }}</dd>
              </div>
            </dl>
            <div class="flex flex-wrap gap-2">
              <Button
                v-for="(s, i) in STEPS.slice(0, 2)"
                :key="s.id"
                variant="outline"
                size="sm"
                type="button"
                @click="goStep(i)"
              >
                Editar {{ s.title }}
              </Button>
            </div>
          </div>

          <Alert v-if="saveError" variant="destructive">
            <AlertDescription>{{ saveError }}</AlertDescription>
          </Alert>

          <div class="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
            <Button variant="ghost" type="button" @click="cancel">Cancelar</Button>
            <div class="flex gap-2">
              <Button v-if="step > 0" variant="outline" type="button" @click="back">
                <ChevronLeft class="size-4" /> Voltar
              </Button>
              <Button v-if="step < STEPS.length - 1" type="button" @click="next">
                Continuar <ChevronRight class="size-4" />
              </Button>
              <Button v-else type="button" :disabled="saving" @click="submit">
                <Loader2 v-if="saving" class="size-4 animate-spin" />
                <Check v-else class="size-4" />
                {{ saving ? 'Salvando...' : isEdit ? 'Salvar alterações' : 'Criar negociação' }}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </template>
  </div>
</template>
