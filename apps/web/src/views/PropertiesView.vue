<script setup lang="ts">
import {
  PROPERTY_PURPOSES,
  PROPERTY_PURPOSE_LABEL,
  PROPERTY_STATUSES,
  PROPERTY_STATUS_LABEL,
  PROPERTY_TYPES,
  PROPERTY_TYPE_LABEL,
  type Property,
} from '@crm/shared'
import { Bath, BedDouble, Building2, Car, MessageCircle, Ruler } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import ApiAlert from '@/components/ApiAlert.vue'
import FilterSelect, { type SelectOption } from '@/components/FilterSelect.vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatBRL, whatsappLink } from '@/lib/utils'
import { usePropertiesStore } from '@/stores/properties'

const store = usePropertiesStore()

onMounted(() => void store.load())

const purposeFilter = ref('all')
const typeFilter = ref('all')
const statusFilter = ref('all')

const purposeOptions: SelectOption[] = PROPERTY_PURPOSES.map((p) => ({ value: p, label: PROPERTY_PURPOSE_LABEL[p] }))
const typeOptions: SelectOption[] = PROPERTY_TYPES.map((t) => ({ value: t, label: PROPERTY_TYPE_LABEL[t] }))
const statusOptions: SelectOption[] = PROPERTY_STATUSES.map((s) => ({ value: s, label: PROPERTY_STATUS_LABEL[s] }))

const filteredProperties = computed(() =>
  store.properties.filter((p) => {
    if (purposeFilter.value !== 'all' && p.purpose !== purposeFilter.value) return false
    if (typeFilter.value !== 'all' && p.type !== typeFilter.value) return false
    if (statusFilter.value !== 'all' && p.status !== statusFilter.value) return false
    return true
  }),
)

function shareText(property: Property): string {
  return whatsappLink(
    '',
    `Olá! Tenho este imóvel para você: ${property.code} — ${PROPERTY_TYPE_LABEL[property.type]} em ${property.neighborhood}, ${property.city}/${property.state}. ${formatBRL(property.price)} (${PROPERTY_PURPOSE_LABEL[property.purpose]}). ${property.bedrooms} quartos, ${property.area}m².`,
  )
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight">Imóveis</h1>
      <p class="text-sm text-muted-foreground">{{ filteredProperties.length }} imóveis encontrados.</p>
    </div>

    <ApiAlert :loading="store.loading" :error="store.error" @retry="store.load(true)" />

    <Card>
      <CardContent class="pt-6">
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <FilterSelect v-model="purposeFilter" all-label="Todas as finalidades" :options="purposeOptions" />
          <FilterSelect v-model="typeFilter" all-label="Todos os tipos" :options="typeOptions" />
          <FilterSelect v-model="statusFilter" all-label="Todos os status" :options="statusOptions" />
        </div>
      </CardContent>
    </Card>

    <div v-if="store.loading" class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <Skeleton v-for="i in 6" :key="i" class="h-72 w-full" />
    </div>
    <div v-else-if="filteredProperties.length === 0" class="rounded-lg border border-dashed py-16 text-center">
      <Building2 class="mx-auto size-8 text-muted-foreground" />
      <p class="mt-3 font-medium">Nenhum imóvel encontrado</p>
      <p class="mt-1 text-sm text-muted-foreground">Ajuste os filtros para ver outros imóveis.</p>
    </div>
    <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <Card v-for="property in filteredProperties" :key="property.id" class="flex flex-col overflow-hidden">
        <div class="flex h-32 items-center justify-center border-b bg-muted">
          <Building2 class="size-10 text-muted-foreground" />
        </div>
        <CardContent class="flex flex-1 flex-col space-y-3 pt-4">
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="text-sm font-semibold">{{ property.code }} — {{ PROPERTY_TYPE_LABEL[property.type] }}</p>
              <p class="text-xs text-muted-foreground">{{ property.neighborhood }}, {{ property.city }}/{{ property.state }}</p>
            </div>
            <Badge variant="secondary">{{ PROPERTY_STATUS_LABEL[property.status] }}</Badge>
          </div>
          <p class="text-lg font-semibold">
            {{ formatBRL(property.price) }}<span class="text-xs font-normal text-muted-foreground"> / {{ PROPERTY_PURPOSE_LABEL[property.purpose].toLowerCase() }}</span>
          </p>
          <div class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span class="inline-flex items-center gap-1"><BedDouble class="size-4" /> {{ property.bedrooms }} quartos</span>
            <span class="inline-flex items-center gap-1"><Bath class="size-4" /> {{ property.bathrooms }} banh.</span>
            <span class="inline-flex items-center gap-1"><Car class="size-4" /> {{ property.parkingSpaces }} vagas</span>
            <span class="inline-flex items-center gap-1"><Ruler class="size-4" /> {{ property.area }} m²</span>
          </div>
          <p v-if="property.description" class="line-clamp-2 text-sm text-muted-foreground">{{ property.description }}</p>
          <div class="flex flex-wrap gap-2">
            <Badge v-if="property.financing" variant="outline">Aceita financiamento</Badge>
            <Badge v-if="property.exchange" variant="outline">Aceita permuta</Badge>
          </div>
          <div class="flex-1" />
          <a :href="shareText(property)" target="_blank" rel="noopener">
            <Button variant="outline" size="sm" class="w-full">
              <MessageCircle class="size-4" /> Compartilhar no WhatsApp
            </Button>
          </a>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
