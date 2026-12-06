<script setup lang="ts">
import type { ColumnDef } from '@tanstack/vue-table'
import {
  LEAD_INTEREST_LABEL,
  LEAD_SOURCES,
  LEAD_STATUSES,
  LEAD_STATUS_LABEL,
  type Lead,
} from '@crm/shared'
import { MessageCircle, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-vue-next'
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
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { formatBRL, initials, whatsappLink } from '@/lib/utils'
import { useLeadsStore } from '@/stores/leads'

const store = useLeadsStore()
const router = useRouter()

onMounted(() => void store.load())

const statusFilter = ref('all')
const sourceFilter = ref('all')
const deleteDialogOpen = ref(false)
const toDelete = ref<Lead | null>(null)

const statusOptions: SelectOption[] = LEAD_STATUSES.map((s) => ({ value: s, label: LEAD_STATUS_LABEL[s] }))
const sourceOptions: SelectOption[] = LEAD_SOURCES.map((s) => ({ value: s, label: s }))

const filteredLeads = computed(() =>
  store.leads.filter((l) => {
    if (statusFilter.value !== 'all' && l.status !== statusFilter.value) return false
    if (sourceFilter.value !== 'all' && l.source !== sourceFilter.value) return false
    return true
  }),
)

function priceRange(lead: Lead): string {
  if (lead.minPrice && lead.maxPrice) return `${formatBRL(lead.minPrice)} – ${formatBRL(lead.maxPrice)}`
  if (lead.maxPrice) return `até ${formatBRL(lead.maxPrice)}`
  return '—'
}

function openNew(): void {
  void router.push('/leads/new')
}

function openEdit(lead: Lead): void {
  void router.push(`/leads/${lead.id}/edit`)
}

function askDelete(lead: Lead) {
  toDelete.value = lead
  deleteDialogOpen.value = true
}

async function confirmDelete() {
  if (!toDelete.value) return
  try {
    await store.remove(toDelete.value.id)
    toast.success('Lead excluído.')
  } catch (e) {
    toast.error(e instanceof Error ? e.message : 'Falha ao excluir o lead.')
  } finally {
    deleteDialogOpen.value = false
    toDelete.value = null
  }
}

const columns: ColumnDef<Lead, unknown>[] = [
  {
    accessorKey: 'name',
    header: 'Lead',
    cell: ({ row }) => {
      const lead = row.original
      return h('div', { class: 'flex items-center gap-3' }, [
        h(Avatar, { class: 'size-8' }, () => h(AvatarFallback, () => initials(lead.name))),
        h('span', { class: 'font-medium' }, lead.name),
      ])
    },
  },
  {
    accessorKey: 'phone',
    header: 'Contato',
    cell: ({ row }) => {
      const lead = row.original
      return h('div', [
        h('div', lead.phone),
        lead.email ? h('div', { class: 'text-xs text-muted-foreground' }, lead.email) : null,
      ])
    },
  },
  {
    accessorKey: 'source',
    header: 'Origem',
    cell: ({ row }) => row.original.source,
  },
  {
    accessorKey: 'interest',
    header: 'Interesse / Faixa',
    cell: ({ row }) => {
      const lead = row.original
      return h('div', [
        h('div', LEAD_INTEREST_LABEL[lead.interest]),
        h('div', { class: 'text-xs text-muted-foreground' }, priceRange(lead)),
      ])
    },
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) =>
      h(Badge, { variant: 'secondary' }, () => LEAD_STATUS_LABEL[row.original.status]),
  },
  {
    id: 'actions',
    header: '',
    enableSorting: false,
    cell: ({ row }) => {
      const lead = row.original
      return h(
        DropdownMenu,
        () => [
          h(
            DropdownMenuTrigger,
            { asChild: true },
            () =>
              h(
                Button,
                { variant: 'ghost', size: 'icon', 'aria-label': 'Ações do lead' },
                () => h(MoreHorizontal, { class: 'size-4' }),
              ),
          ),
          h(DropdownMenuContent, { align: 'end' }, () => [
            h(DropdownMenuItem, { asChild: true }, () =>
              h(
                'a',
                {
                  href: whatsappLink(lead.phone, `Olá, ${lead.name}! Aqui é da imobiliária.`),
                  target: '_blank',
                  rel: 'noopener',
                },
                [h(MessageCircle, { class: 'size-4' }), ' Chamar no WhatsApp'],
              ),
            ),
            h(DropdownMenuItem, { onClick: () => openEdit(lead) }, () => [
              h(Pencil, { class: 'size-4' }),
              ' Editar',
            ]),
            h(
              DropdownMenuItem,
              { variant: 'destructive', onClick: () => askDelete(lead) },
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
    <PageHeader title="Leads / Clientes" :description="`${filteredLeads.length} leads encontrados.`">
      <template #actions>
        <Button @click="openNew"><Plus class="size-4" /> Novo lead</Button>
      </template>
    </PageHeader>

    <ApiAlert :loading="store.loading" :error="store.error" @retry="store.load(true)" />

    <DataTable
      :columns="columns"
      :data="filteredLeads"
      :loading="store.loading"
      search-placeholder="Buscar por nome, telefone ou e-mail..."
      empty-title="Nenhum lead encontrado"
      empty-description="Ajuste os filtros ou cadastre um novo lead."
    >
      <template #toolbar>
        <div class="w-full sm:w-44">
          <FilterSelect v-model="statusFilter" all-label="Todos os status" :options="statusOptions" />
        </div>
        <div class="w-full sm:w-44">
          <FilterSelect v-model="sourceFilter" all-label="Todas as origens" :options="sourceOptions" />
        </div>
      </template>
    </DataTable>

    <AlertDialog v-model:open="deleteDialogOpen">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir lead?</AlertDialogTitle>
          <AlertDialogDescription>
            {{ toDelete ? `O lead ${toDelete.name} será excluído permanentemente.` : '' }}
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
