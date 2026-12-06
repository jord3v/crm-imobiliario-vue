// Cadastro/edição de lead em steps (sem modal).
// Steps: 1 Dados · 2 Interesse · 3 Revisão. Validação por step com os
// mesmos schemas Zod compartilhados com a API.
<script setup lang="ts">
import {
  LEAD_INTEREST_LABEL,
  LEAD_SOURCES,
  LEAD_STATUSES,
  LEAD_STATUS_LABEL,
  leadInputSchema,
  type Lead,
  type LeadInput,
  type LeadInterest,
  type LeadSource,
  type LeadStatus,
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
import { useLeadsStore } from '@/stores/leads'
import { usePropertiesStore } from '@/stores/properties'

const route = useRoute()
const router = useRouter()
const store = useLeadsStore()
const propertiesStore = usePropertiesStore()

const isEdit = computed(() => typeof route.params.id === 'string')
const editingId = computed(() => (typeof route.params.id === 'string' ? route.params.id : ''))

const STEPS: StepperStep[] = [
  { id: 'data', title: 'Dados', hint: 'Nome, telefone e e-mail do lead.' },
  { id: 'interest', title: 'Interesse', hint: 'Origem, interesse, faixa de valor e status.' },
  { id: 'review', title: 'Revisão', hint: 'Confira tudo antes de salvar.' },
]

const STEP_FIELDS: string[][] = [
  ['name', 'phone', 'email'],
  ['source', 'interest', 'minPrice', 'maxPrice', 'propertyId', 'status', 'notes'],
]

const STEP_SCHEMAS = [
  leadInputSchema.pick({ name: true, phone: true, email: true }),
  leadInputSchema.pick({
    source: true, interest: true, minPrice: true, maxPrice: true,
    propertyId: true, status: true, notes: true,
  }),
]

const step = ref(0)
const maxReached = ref(0)
const loading = ref(false)
const loadError = ref<string | null>(null)
const saving = ref(false)
const saveError = ref<string | null>(null)
const fieldErrors = ref<Record<string, string>>({})

const draft = reactive({
  name: '',
  phone: '',
  email: '',
  source: 'WhatsApp' as LeadSource,
  interest: 'buy' as LeadInterest,
  minPrice: undefined as number | undefined,
  maxPrice: undefined as number | undefined,
  status: 'new' as LeadStatus,
  propertyId: undefined as string | undefined,
  notes: '',
})

const sourceOptions: SelectOption[] = LEAD_SOURCES.map((s) => ({ value: s, label: s }))
const interestOptions: SelectOption[] = [
  { value: 'buy', label: 'Compra' },
  { value: 'rent', label: 'Aluguel' },
]
const statusOptions: SelectOption[] = LEAD_STATUSES.map((s) => ({ value: s, label: LEAD_STATUS_LABEL[s] }))
const propertyOptions = computed<SelectOption[]>(() => [
  { value: 'none', label: 'Nenhum imóvel vinculado' },
  ...propertiesStore.properties.map((p) => ({ value: p.id, label: `${p.code} — ${p.neighborhood}, ${p.city}` })),
])
const propertyModel = computed({
  get: () => draft.propertyId ?? 'none',
  set: (v: string) => {
    draft.propertyId = v === 'none' ? undefined : v
  },
})

function fillDraft(lead: Lead): void {
  draft.name = lead.name
  draft.phone = lead.phone
  draft.email = lead.email ?? ''
  draft.source = lead.source
  draft.interest = lead.interest
  draft.minPrice = lead.minPrice
  draft.maxPrice = lead.maxPrice
  draft.status = lead.status
  draft.propertyId = lead.propertyId
  draft.notes = lead.notes ?? ''
}

onMounted(async () => {
  loading.value = true
  try {
    await Promise.all([store.load(), propertiesStore.load()])
    if (isEdit.value) {
      const existing = store.byId(editingId.value)
      if (!existing) loadError.value = 'Lead não encontrado.'
      else fillDraft(existing)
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

function buildPayload(): LeadInput {
  return {
    name: draft.name.trim(),
    phone: draft.phone.trim(),
    email: draft.email.trim() || undefined,
    source: draft.source,
    interest: draft.interest,
    minPrice: draft.minPrice,
    maxPrice: draft.maxPrice,
    status: draft.status,
    propertyId: draft.propertyId,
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

function priceRange(): string {
  if (draft.minPrice && draft.maxPrice) return `${formatBRL(draft.minPrice)} – ${formatBRL(draft.maxPrice)}`
  if (draft.maxPrice) return `até ${formatBRL(draft.maxPrice)}`
  if (draft.minPrice) return `a partir de ${formatBRL(draft.minPrice)}`
  return '—'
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
  const parsed = leadInputSchema.safeParse(payload)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    saveError.value = first ? first.message : 'Verifique os dados informados.'
    return
  }
  saving.value = true
  try {
    if (isEdit.value) {
      await store.update(editingId.value, parsed.data)
      toast.success('Lead atualizado.')
    } else {
      await store.create(parsed.data)
      toast.success('Lead criado.')
    }
    void router.push('/leads')
  } catch (e) {
    saveError.value = e instanceof Error ? e.message : 'Falha ao salvar o lead.'
  } finally {
    saving.value = false
  }
}

function cancel(): void {
  void router.push('/leads')
}
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-6">
    <PageHeader
      :title="isEdit ? 'Editar lead' : 'Novo lead'"
      :description="isEdit ? 'Atualize os dados do lead.' : 'Cadastre um novo lead em poucos passos.'"
    />

    <ApiAlert :loading="loading" :error="loadError" @retry="() => router.go(0)" />

    <template v-if="!loading && !loadError">
      <FormStepper :steps="STEPS" :current="step" :max-reached="maxReached" @go="goStep" />

      <Card>
        <CardContent class="space-y-6 pt-6">
          <!-- Step 1 — Dados -->
          <div v-if="step === 0" class="space-y-4">
            <div class="space-y-2">
              <Label for="lead-name">Nome *</Label>
              <Input id="lead-name" v-model="draft.name" placeholder="Nome completo" />
              <p v-if="fieldErrors.name" class="text-sm text-destructive">{{ fieldErrors.name }}</p>
            </div>
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div class="space-y-2">
                <Label for="lead-phone">Telefone / WhatsApp *</Label>
                <Input id="lead-phone" v-model="draft.phone" placeholder="(11) 98765-4321" />
                <p v-if="fieldErrors.phone" class="text-sm text-destructive">{{ fieldErrors.phone }}</p>
              </div>
              <div class="space-y-2">
                <Label for="lead-email">E-mail</Label>
                <Input id="lead-email" v-model="draft.email" type="email" placeholder="email@exemplo.com" />
                <p v-if="fieldErrors.email" class="text-sm text-destructive">{{ fieldErrors.email }}</p>
              </div>
            </div>
          </div>

          <!-- Step 2 — Interesse -->
          <div v-if="step === 1" class="space-y-4">
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div class="space-y-2">
                <Label>Origem</Label>
                <FilterSelect v-model="draft.source" :options="sourceOptions" />
              </div>
              <div class="space-y-2">
                <Label>Interesse</Label>
                <FilterSelect v-model="draft.interest" :options="interestOptions" />
              </div>
            </div>
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div class="space-y-2">
                <Label for="lead-min">Valor mínimo (R$)</Label>
                <Input
                  id="lead-min"
                  type="number"
                  min="0"
                  :model-value="draft.minPrice ?? ''"
                  @update:model-value="(v) => (draft.minPrice = toOptionalNumber(v))"
                />
              </div>
              <div class="space-y-2">
                <Label for="lead-max">Valor máximo (R$)</Label>
                <Input
                  id="lead-max"
                  type="number"
                  min="0"
                  :model-value="draft.maxPrice ?? ''"
                  @update:model-value="(v) => (draft.maxPrice = toOptionalNumber(v))"
                />
              </div>
            </div>
            <div class="space-y-2">
              <Label>Imóvel de interesse</Label>
              <FilterSelect v-model="propertyModel" :options="propertyOptions" />
            </div>
            <div class="space-y-2">
              <Label>Status</Label>
              <FilterSelect v-model="draft.status" :options="statusOptions" />
            </div>
            <div class="space-y-2">
              <Label for="lead-notes">Observações</Label>
              <Textarea id="lead-notes" v-model="draft.notes" placeholder="Preferências do cliente..." rows="4" />
            </div>
          </div>

          <!-- Step 3 — Revisão -->
          <div v-if="step === 2" class="space-y-4">
            <dl class="divide-y rounded-lg border">
              <div class="flex justify-between gap-4 px-4 py-3">
                <dt class="text-sm text-muted-foreground">Nome</dt>
                <dd class="text-sm font-medium">{{ draft.name }}</dd>
              </div>
              <div class="flex justify-between gap-4 px-4 py-3">
                <dt class="text-sm text-muted-foreground">Telefone</dt>
                <dd class="text-sm font-medium">{{ draft.phone }}</dd>
              </div>
              <div v-if="draft.email" class="flex justify-between gap-4 px-4 py-3">
                <dt class="text-sm text-muted-foreground">E-mail</dt>
                <dd class="text-sm font-medium">{{ draft.email }}</dd>
              </div>
              <div class="flex justify-between gap-4 px-4 py-3">
                <dt class="text-sm text-muted-foreground">Origem / Interesse</dt>
                <dd class="text-sm font-medium">{{ draft.source }} — {{ LEAD_INTEREST_LABEL[draft.interest] }}</dd>
              </div>
              <div class="flex justify-between gap-4 px-4 py-3">
                <dt class="text-sm text-muted-foreground">Faixa de valor</dt>
                <dd class="text-sm font-medium">{{ priceRange() }}</dd>
              </div>
              <div class="flex justify-between gap-4 px-4 py-3">
                <dt class="text-sm text-muted-foreground">Status</dt>
                <dd class="text-sm font-medium">{{ LEAD_STATUS_LABEL[draft.status] }}</dd>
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
                {{ saving ? 'Salvando...' : isEdit ? 'Salvar alterações' : 'Criar lead' }}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </template>
  </div>
</template>
