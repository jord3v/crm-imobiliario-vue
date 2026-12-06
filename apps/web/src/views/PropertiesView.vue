<script setup lang="ts">
import type { ColumnDef } from '@tanstack/vue-table'
import {
  PROPERTY_PURPOSES,
  PROPERTY_PURPOSE_LABEL,
  PROPERTY_STATUSES,
  PROPERTY_STATUS_LABEL,
  PROPERTY_TYPES,
  PROPERTY_TYPE_LABEL,
  type Property,
} from '@crm/shared'
import { Bath, BedDouble, Car, MessageCircle, MoreHorizontal, Pencil, Plus, Ruler, Trash2 } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import { computed, h, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import ApiAlert from '@/components/ApiAlert.vue'
import FilterSelect, { type SelectOption } from '@/components/FilterSelect.vue'
import DataTable from '@/components/layout/DataTable.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { formatBRL, whatsappLink } from '@/lib/utils'
import { usePropertiesStore } from '@/stores/properties'

const store = usePropertiesStore()
const router = useRouter()

onMounted(() => void store.load())

const purposeFilter = ref('all')
const typeFilter = ref('all')
const statusFilter = ref('all')
const deleteDialogOpen = ref(false)
const toDelete = ref<Property | null>(null)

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

function shareHref(property: Property): string {
  return whatsappLink(
    '',
    `Olá! Tenho este imóvel para você: ${property.code} — ${PROPERTY_TYPE_LABEL[property.type]} em ${property.neighborhood}, ${property.city}/${property.state}. ${formatBRL(property.price)} (${PROPERTY_PURPOSE_LABEL[property.purpose]}). ${property.bedrooms} quartos, ${property.area}m².`,
  )
}

function askDelete(property: Property): void {
  toDelete.value = property
  deleteDialogOpen.value = true
}

async function confirmDelete(): Promise<void> {
  if (!toDelete.value) return
  try {
    await store.remove(toDelete.value.id)
    toast.success('Imóvel excluído.')
  } catch (e) {
    toast.error(e instanceof Error ? e.message : 'Falha ao excluir o imóvel.')
  } finally {
    deleteDialogOpen.value = false
    toDelete.value = null
  }
}

const columns: ColumnDef<Property, unknown>[] = [
  {
    accessorKey: 'code',
    header: 'Imóvel',
    cell: ({ row }) => {
      const p = row.original
      return h('div', [
        h('div', { class: 'font-medium' }, `${p.code} — ${PROPERTY_TYPE_LABEL[p.type]}`),
        h('div', { class: 'text-xs text-muted-foreground' }, `${p.neighborhood}, ${p.city}/${p.state}`),
      ])
    },
  },
  {
    accessorKey: 'price',
    header: 'Preço',
    cell: ({ row }) => {
      const p = row.original
      return h('div', [
        h('div', { class: 'font-semibold tabular-nums' }, formatBRL(p.price)),
        h(
          'div',
          { class: 'text-xs text-muted-foreground' },
          PROPERTY_PURPOSE_LABEL[p.purpose],
        ),
      ])
    },
  },
  {
    id: 'details',
    header: 'Detalhes',
    enableSorting: false,
    cell: ({ row }) => {
      const p = row.original
      const item = (icon: unknown, text: string) =>
        h('span', { class: 'inline-flex items-center gap-1' }, [h(icon as never, { class: 'size-4' }), text])
      return h('div', { class: 'flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground' }, [
        item(BedDouble, `${p.bedrooms} quartos`),
        item(Bath, `${p.bathrooms} banh.`),
        item(Car, `${p.parkingSpaces} vagas`),
        item(Ruler, `${p.area} m²`),
      ])
    },
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) =>
      h(Badge, { variant: 'secondary' }, () => PROPERTY_STATUS_LABEL[row.original.status]),
  },
  {
    id: 'actions',
    header: '',
    enableSorting: false,
    cell: ({ row }) => {
      const p = row.original
      return h(
        DropdownMenu,
        () => [
          h(
            DropdownMenuTrigger,
            { asChild: true },
            () =>
              h(
                Button,
                { variant: 'ghost', size: 'icon', 'aria-label': 'Ações do imóvel' },
                () => h(MoreHorizontal, { class: 'size-4' }),
              ),
          ),
          h(DropdownMenuContent, { align: 'end' }, () => [
            h(DropdownMenuItem, { asChild: true }, () =>
              h(
                'a',
                { href: shareHref(p), target: '_blank', rel: 'noopener' },
                [h(MessageCircle, { class: 'size-4' }), ' Compartilhar no WhatsApp'],
              ),
            ),
            h(DropdownMenuItem, { onClick: () => void router.push(`/properties/${p.id}/edit`) }, () => [
              h(Pencil, { class: 'size-4' }),
              ' Editar',
            ]),
            h(
              DropdownMenuItem,
              { variant: 'destructive', onClick: () => askDelete(p) },
              () => [h(Trash2, { class: 'size-4' }), ' Excluir'],
            ),
          ]),
        ],
      )
    },
  },
]
</script>

<template>
  <div class="space-y-6">
    <PageHeader title="Imóveis" :description="`${filteredProperties.length} imóveis encontrados.`">
      <template #actions>
        <Button @click="router.push('/properties/new')"><Plus class="size-4" /> Novo imóvel</Button>
      </template>
    </PageHeader>

    <ApiAlert :loading="store.loading" :error="store.error" @retry="store.load(true)" />

    <DataTable
      :columns="columns"
      :data="filteredProperties"
      :loading="store.loading"
      search-placeholder="Buscar por código, bairro ou cidade..."
      empty-title="Nenhum imóvel encontrado"
      empty-description="Ajuste os filtros ou cadastre um novo imóvel."
    >
      <template #toolbar>
        <div class="w-full sm:w-44">
          <FilterSelect v-model="purposeFilter" all-label="Todas as finalidades" :options="purposeOptions" />
        </div>
        <div class="w-full sm:w-44">
          <FilterSelect v-model="typeFilter" all-label="Todos os tipos" :options="typeOptions" />
        </div>
        <div class="w-full sm:w-44">
          <FilterSelect v-model="statusFilter" all-label="Todos os status" :options="statusOptions" />
        </div>
      </template>
    </DataTable>

    <AlertDialog v-model:open="deleteDialogOpen">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir imóvel?</AlertDialogTitle>
          <AlertDialogDescription>
            {{ toDelete ? `O imóvel ${toDelete.code} será excluído permanentemente.` : '' }}
            Essa ação não pode ser desfeita.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction @click="confirmDelete">Excluir</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
