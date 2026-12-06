// Cadastro/edição de imóvel em steps (sem modal).
// Steps: 1 Básico · 2 Detalhes · 3 Localização (CEP com autofill ViaCEP)
// · 4 Fotos e descrição · 5 Revisão. Validação por step com os mesmos
// schemas Zod compartilhados com a API; o submit valida o payload completo.
<script setup lang="ts">
import {
  PROPERTY_PURPOSES,
  PROPERTY_PURPOSE_LABEL,
  PROPERTY_STATUSES,
  PROPERTY_STATUS_LABEL,
  PROPERTY_TYPES,
  PROPERTY_TYPE_LABEL,
  propertyInputSchema,
  type Property,
  type PropertyInput,
  type PropertyPurpose,
  type PropertyStatus,
  type PropertyType,
} from '@crm/shared'
import { Check, ChevronLeft, ChevronRight, Loader2, Plus, X } from 'lucide-vue-next'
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
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { toOptionalNumber } from '@/lib/form-utils'
import { formatBRL } from '@/lib/utils'
import { fetchAddressByZip } from '@/lib/viacep'
import { useLeadsStore } from '@/stores/leads'
import { usePropertiesStore } from '@/stores/properties'

const route = useRoute()
const router = useRouter()
const store = usePropertiesStore()
const leadsStore = useLeadsStore()

const isEdit = computed(() => typeof route.params.id === 'string')
const editingId = computed(() => (typeof route.params.id === 'string' ? route.params.id : ''))

const STEPS: StepperStep[] = [
  { id: 'basic', title: 'Básico', hint: 'Código, tipo, finalidade e status do imóvel.' },
  { id: 'details', title: 'Detalhes', hint: 'Valor, metragem, quartos e vagas.' },
  { id: 'location', title: 'Localização', hint: 'CEP, bairro, cidade e estado.' },
  { id: 'media', title: 'Fotos e descrição', hint: 'Fotos, descrição e proprietário.' },
  { id: 'review', title: 'Revisão', hint: 'Confira tudo antes de salvar.' },
]

const STEP_FIELDS: string[][] = [
  ['code', 'type', 'purpose', 'status'],
  ['price', 'area', 'landArea', 'bedrooms', 'bathrooms', 'parkingSpaces', 'financing', 'exchange'],
  ['zipCode', 'neighborhood', 'city', 'state'],
  ['photos', 'description', 'ownerId'],
]

const STEP_SCHEMAS = [
  propertyInputSchema.pick({ code: true, type: true, purpose: true, status: true }),
  propertyInputSchema.pick({
    price: true, area: true, landArea: true, bedrooms: true,
    bathrooms: true, parkingSpaces: true, financing: true, exchange: true,
  }),
  propertyInputSchema.pick({ zipCode: true, neighborhood: true, city: true, state: true }),
  propertyInputSchema.pick({ photos: true, description: true, ownerId: true }),
]

const step = ref(0)
const maxReached = ref(0)
const loading = ref(false)
const loadError = ref<string | null>(null)
const saving = ref(false)
const saveError = ref<string | null>(null)
const fieldErrors = ref<Record<string, string>>({})
const zipLoading = ref(false)
const zipNotice = ref<string | null>(null)

const draft = reactive({
  code: '',
  type: 'apartment' as PropertyType,
  purpose: 'sale' as PropertyPurpose,
  price: undefined as number | undefined,
  bedrooms: 0,
  bathrooms: 0,
  parkingSpaces: 0,
  area: undefined as number | undefined,
  landArea: undefined as number | undefined,
  neighborhood: '',
  city: '',
  state: '',
  zipCode: '',
  financing: false,
  exchange: false,
  status: 'available' as PropertyStatus,
  description: '',
  photos: [] as string[],
  ownerId: undefined as string | undefined,
})

const typeOptions: SelectOption[] = PROPERTY_TYPES.map((t) => ({ value: t, label: PROPERTY_TYPE_LABEL[t] }))
const purposeOptions: SelectOption[] = PROPERTY_PURPOSES.map((p) => ({ value: p, label: PROPERTY_PURPOSE_LABEL[p] }))
const statusOptions: SelectOption[] = PROPERTY_STATUSES.map((s) => ({ value: s, label: PROPERTY_STATUS_LABEL[s] }))
const ownerOptions = computed<SelectOption[]>(() => [
  { value: 'none', label: 'Sem proprietário' },
  ...leadsStore.leads.map((l) => ({ value: l.id, label: `${l.name} — ${l.phone}` })),
])
const ownerModel = computed({
  get: () => draft.ownerId ?? 'none',
  set: (v: string) => {
    draft.ownerId = v === 'none' ? undefined : v
  },
})

function fillDraft(p: Property): void {
  draft.code = p.code
  draft.type = p.type
  draft.purpose = p.purpose
  draft.price = p.price
  draft.bedrooms = p.bedrooms
  draft.bathrooms = p.bathrooms
  draft.parkingSpaces = p.parkingSpaces
  draft.area = p.area
  draft.landArea = p.landArea
  draft.neighborhood = p.neighborhood
  draft.city = p.city
  draft.state = p.state
  draft.zipCode = p.zipCode ?? ''
  draft.financing = p.financing
  draft.exchange = p.exchange ?? false
  draft.status = p.status
  draft.description = p.description ?? ''
  draft.photos = [...(p.photos ?? [])]
  draft.ownerId = p.ownerId
}

onMounted(async () => {
  loading.value = true
  try {
    await Promise.all([store.load(), leadsStore.load()])
    if (isEdit.value) {
      const existing = store.byId(editingId.value)
      if (!existing) loadError.value = 'Imóvel não encontrado.'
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

function buildPayload(): PropertyInput {
  return {
    code: draft.code.trim(),
    type: draft.type,
    purpose: draft.purpose,
    price: draft.price as number,
    bedrooms: draft.bedrooms,
    bathrooms: draft.bathrooms,
    parkingSpaces: draft.parkingSpaces,
    area: draft.area as number,
    landArea: draft.landArea,
    neighborhood: draft.neighborhood.trim(),
    city: draft.city.trim(),
    state: draft.state.trim().toUpperCase(),
    zipCode: draft.zipCode.trim() || undefined,
    financing: draft.financing,
    exchange: draft.exchange,
    status: draft.status,
    description: draft.description.trim() || undefined,
    photos: draft.photos.map((p) => p.trim()).filter(Boolean),
    ownerId: draft.ownerId,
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

async function lookupZip(): Promise<void> {
  const cep = draft.zipCode.replace(/\D/g, '')
  if (cep.length !== 8) return
  zipLoading.value = true
  zipNotice.value = null
  try {
    const address = await fetchAddressByZip(cep)
    if (!address) {
      zipNotice.value = 'CEP não encontrado — preencha o endereço manualmente.'
      return
    }
    if (!draft.neighborhood.trim()) draft.neighborhood = address.neighborhood
    if (!draft.city.trim()) draft.city = address.city
    draft.state = address.state
    zipNotice.value = 'Endereço preenchido a partir do CEP.'
  } finally {
    zipLoading.value = false
  }
}

function addPhoto(): void {
  draft.photos.push('')
}

function removePhoto(index: number): void {
  draft.photos.splice(index, 1)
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
  const parsed = propertyInputSchema.safeParse(payload)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    saveError.value = first ? first.message : 'Verifique os dados informados.'
    return
  }
  saving.value = true
  try {
    if (isEdit.value) {
      await store.update(editingId.value, parsed.data)
      toast.success('Imóvel atualizado.')
    } else {
      await store.create(parsed.data)
      toast.success('Imóvel criado.')
    }
    void router.push('/properties')
  } catch (e) {
    saveError.value = e instanceof Error ? e.message : 'Falha ao salvar o imóvel.'
  } finally {
    saving.value = false
  }
}

function cancel(): void {
  void router.push('/properties')
}
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-6">
    <PageHeader
      :title="isEdit ? 'Editar imóvel' : 'Novo imóvel'"
      :description="isEdit ? 'Atualize os dados do imóvel.' : 'Cadastre um novo imóvel em poucos passos.'"
    />

    <ApiAlert :loading="loading" :error="loadError" @retry="() => router.go(0)" />

    <template v-if="!loading && !loadError">
      <FormStepper :steps="STEPS" :current="step" :max-reached="maxReached" @go="goStep" />

      <Card>
        <CardContent class="space-y-6 pt-6">
          <!-- Step 1 — Básico -->
          <div v-if="step === 0" class="space-y-4">
            <div class="space-y-2">
              <Label for="property-code">Código *</Label>
              <Input id="property-code" v-model="draft.code" placeholder="Ex.: AP01" maxlength="20" />
              <p v-if="fieldErrors.code" class="text-sm text-destructive">{{ fieldErrors.code }}</p>
            </div>
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div class="space-y-2">
                <Label>Tipo *</Label>
                <FilterSelect v-model="draft.type" :options="typeOptions" />
                <p v-if="fieldErrors.type" class="text-sm text-destructive">{{ fieldErrors.type }}</p>
              </div>
              <div class="space-y-2">
                <Label>Finalidade *</Label>
                <FilterSelect v-model="draft.purpose" :options="purposeOptions" />
                <p v-if="fieldErrors.purpose" class="text-sm text-destructive">{{ fieldErrors.purpose }}</p>
              </div>
            </div>
            <div class="space-y-2">
              <Label>Status *</Label>
              <FilterSelect v-model="draft.status" :options="statusOptions" />
              <p v-if="fieldErrors.status" class="text-sm text-destructive">{{ fieldErrors.status }}</p>
            </div>
          </div>

          <!-- Step 2 — Detalhes -->
          <div v-if="step === 1" class="space-y-4">
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div class="space-y-2">
                <Label for="property-price">Preço (R$) *</Label>
                <Input
                  id="property-price"
                  type="number"
                  min="0"
                  :model-value="draft.price ?? ''"
                  placeholder="480000"
                  @update:model-value="(v) => (draft.price = toOptionalNumber(v))"
                />
                <p v-if="fieldErrors.price" class="text-sm text-destructive">{{ fieldErrors.price }}</p>
              </div>
              <div class="space-y-2">
                <Label for="property-area">Área (m²) *</Label>
                <Input
                  id="property-area"
                  type="number"
                  min="0"
                  :model-value="draft.area ?? ''"
                  placeholder="68"
                  @update:model-value="(v) => (draft.area = toOptionalNumber(v))"
                />
                <p v-if="fieldErrors.area" class="text-sm text-destructive">{{ fieldErrors.area }}</p>
              </div>
            </div>
            <div class="space-y-2">
              <Label for="property-land">Área do terreno (m²) — só para casas/terrenos</Label>
              <Input
                id="property-land"
                type="number"
                min="0"
                :model-value="draft.landArea ?? ''"
                placeholder="250"
                @update:model-value="(v) => (draft.landArea = toOptionalNumber(v))"
              />
              <p v-if="fieldErrors.landArea" class="text-sm text-destructive">{{ fieldErrors.landArea }}</p>
            </div>
            <div class="grid grid-cols-3 gap-4">
              <div class="space-y-2">
                <Label for="property-bedrooms">Quartos</Label>
                <Input
                  id="property-bedrooms"
                  type="number"
                  min="0"
                  :model-value="draft.bedrooms"
                  @update:model-value="(v) => (draft.bedrooms = toOptionalNumber(v) ?? 0)"
                />
              </div>
              <div class="space-y-2">
                <Label for="property-bathrooms">Banh.</Label>
                <Input
                  id="property-bathrooms"
                  type="number"
                  min="0"
                  :model-value="draft.bathrooms"
                  @update:model-value="(v) => (draft.bathrooms = toOptionalNumber(v) ?? 0)"
                />
              </div>
              <div class="space-y-2">
                <Label for="property-parking">Vagas</Label>
                <Input
                  id="property-parking"
                  type="number"
                  min="0"
                  :model-value="draft.parkingSpaces"
                  @update:model-value="(v) => (draft.parkingSpaces = toOptionalNumber(v) ?? 0)"
                />
              </div>
            </div>
            <p v-if="fieldErrors.bedrooms || fieldErrors.bathrooms || fieldErrors.parkingSpaces" class="text-sm text-destructive">
              {{ fieldErrors.bedrooms ?? fieldErrors.bathrooms ?? fieldErrors.parkingSpaces }}
            </p>
            <div class="flex flex-wrap gap-6 pt-1">
              <label class="flex items-center gap-2 text-sm">
                <Switch v-model:checked="draft.financing" />
                Aceita financiamento
              </label>
              <label class="flex items-center gap-2 text-sm">
                <Switch v-model:checked="draft.exchange" />
                Aceita permuta
              </label>
            </div>
          </div>

          <!-- Step 3 — Localização -->
          <div v-if="step === 2" class="space-y-4">
            <div class="space-y-2">
              <Label for="property-zip">CEP</Label>
              <Input
                id="property-zip"
                v-model="draft.zipCode"
                placeholder="05875-000"
                maxlength="10"
                inputmode="numeric"
                @blur="lookupZip"
              />
              <p v-if="zipLoading" class="text-sm text-muted-foreground">Buscando endereço...</p>
              <p v-else-if="zipNotice" class="text-sm text-muted-foreground">{{ zipNotice }}</p>
              <p v-if="fieldErrors.zipCode" class="text-sm text-destructive">{{ fieldErrors.zipCode }}</p>
            </div>
            <div class="space-y-2">
              <Label for="property-neighborhood">Bairro *</Label>
              <Input id="property-neighborhood" v-model="draft.neighborhood" placeholder="Jardim São José" />
              <p v-if="fieldErrors.neighborhood" class="text-sm text-destructive">{{ fieldErrors.neighborhood }}</p>
            </div>
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_5rem]">
              <div class="space-y-2">
                <Label for="property-city">Cidade *</Label>
                <Input id="property-city" v-model="draft.city" placeholder="São Paulo" />
                <p v-if="fieldErrors.city" class="text-sm text-destructive">{{ fieldErrors.city }}</p>
              </div>
              <div class="space-y-2">
                <Label for="property-state">UF *</Label>
                <Input
                  id="property-state"
                  :model-value="draft.state"
                  placeholder="SP"
                  maxlength="2"
                  @update:model-value="(v) => (draft.state = String(v).toUpperCase())"
                />
                <p v-if="fieldErrors.state" class="text-sm text-destructive">{{ fieldErrors.state }}</p>
              </div>
            </div>
          </div>

          <!-- Step 4 — Fotos e descrição -->
          <div v-if="step === 3" class="space-y-4">
            <div class="space-y-2">
              <Label>Fotos (URLs)</Label>
              <div v-for="(_, i) in draft.photos" :key="i" class="flex items-center gap-2">
                <Input v-model="draft.photos[i]" type="url" placeholder="https://..." />
                <Button variant="ghost" size="icon" type="button" aria-label="Remover foto" @click="removePhoto(i)">
                  <X class="size-4" />
                </Button>
              </div>
              <Button variant="outline" size="sm" type="button" @click="addPhoto">
                <Plus class="size-4" /> Adicionar foto
              </Button>
              <p v-if="fieldErrors.photos" class="text-sm text-destructive">{{ fieldErrors.photos }}</p>
            </div>
            <div class="space-y-2">
              <Label for="property-description">Descrição</Label>
              <Textarea id="property-description" v-model="draft.description" placeholder="Detalhes do imóvel..." rows="4" />
              <p v-if="fieldErrors.description" class="text-sm text-destructive">{{ fieldErrors.description }}</p>
            </div>
            <div class="space-y-2">
              <Label>Proprietário</Label>
              <FilterSelect v-model="ownerModel" :options="ownerOptions" />
              <p v-if="fieldErrors.ownerId" class="text-sm text-destructive">{{ fieldErrors.ownerId }}</p>
            </div>
          </div>

          <!-- Step 5 — Revisão -->
          <div v-if="step === 4" class="space-y-4">
            <dl class="divide-y rounded-lg border">
              <div class="flex justify-between gap-4 px-4 py-3">
                <dt class="text-sm text-muted-foreground">Código</dt>
                <dd class="text-sm font-medium">{{ draft.code }}</dd>
              </div>
              <div class="flex justify-between gap-4 px-4 py-3">
                <dt class="text-sm text-muted-foreground">Tipo / Finalidade</dt>
                <dd class="text-sm font-medium">{{ PROPERTY_TYPE_LABEL[draft.type] }} — {{ PROPERTY_PURPOSE_LABEL[draft.purpose] }}</dd>
              </div>
              <div class="flex justify-between gap-4 px-4 py-3">
                <dt class="text-sm text-muted-foreground">Status</dt>
                <dd class="text-sm font-medium">{{ PROPERTY_STATUS_LABEL[draft.status] }}</dd>
              </div>
              <div class="flex justify-between gap-4 px-4 py-3">
                <dt class="text-sm text-muted-foreground">Preço</dt>
                <dd class="text-sm font-medium">{{ draft.price !== undefined ? formatBRL(draft.price) : '—' }}</dd>
              </div>
              <div class="flex justify-between gap-4 px-4 py-3">
                <dt class="text-sm text-muted-foreground">Área</dt>
                <dd class="text-sm font-medium">
                  {{ draft.area }} m²{{ draft.landArea ? ` · terreno ${draft.landArea} m²` : '' }}
                </dd>
              </div>
              <div class="flex justify-between gap-4 px-4 py-3">
                <dt class="text-sm text-muted-foreground">Quartos / Banh. / Vagas</dt>
                <dd class="text-sm font-medium">{{ draft.bedrooms }} / {{ draft.bathrooms }} / {{ draft.parkingSpaces }}</dd>
              </div>
              <div class="flex justify-between gap-4 px-4 py-3">
                <dt class="text-sm text-muted-foreground">Financiamento / Permuta</dt>
                <dd class="text-sm font-medium">
                  {{ draft.financing ? 'Sim' : 'Não' }} / {{ draft.exchange ? 'Sim' : 'Não' }}
                </dd>
              </div>
              <div class="flex justify-between gap-4 px-4 py-3">
                <dt class="text-sm text-muted-foreground">Endereço</dt>
                <dd class="text-sm font-medium">{{ draft.neighborhood }}, {{ draft.city }}/{{ draft.state }}{{ draft.zipCode ? ` — ${draft.zipCode}` : '' }}</dd>
              </div>
              <div class="flex justify-between gap-4 px-4 py-3">
                <dt class="text-sm text-muted-foreground">Fotos</dt>
                <dd class="text-sm font-medium">{{ draft.photos.filter(Boolean).length }} foto(s)</dd>
              </div>
              <div v-if="draft.description" class="px-4 py-3">
                <dt class="text-sm text-muted-foreground">Descrição</dt>
                <dd class="mt-1 text-sm">{{ draft.description }}</dd>
              </div>
            </dl>
            <div class="flex flex-wrap gap-2">
              <Button
                v-for="(s, i) in STEPS.slice(0, 4)"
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
                {{ saving ? 'Salvando...' : isEdit ? 'Salvar alterações' : 'Criar imóvel' }}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </template>
  </div>
</template>
