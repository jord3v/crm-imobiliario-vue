// Tabela de dados genérica (TanStack Table): busca global, ordenação por
// coluna, paginação e estado vazio. Os filtros específicos de cada tela
// entram no slot `toolbar`; os dados continuam vindo dos stores (API).
<script setup lang="ts" generic="TData extends RowData">
import type {
  ColumnDef,
  PaginationState,
  RowData,
  SortingState,
  Updater,
} from '@tanstack/vue-table'
import {
  FlexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useVueTable,
} from '@tanstack/vue-table'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  FolderOpen,
  Search,
} from 'lucide-vue-next'
import { computed, ref, watch, type Ref } from 'vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const props = withDefaults(
  defineProps<{
    columns: ColumnDef<TData, unknown>[]
    data: TData[]
    loading?: boolean
    pageSize?: number
    searchPlaceholder?: string
    emptyTitle?: string
    emptyDescription?: string
  }>(),
  {
    loading: false,
    pageSize: 10,
    searchPlaceholder: 'Buscar...',
    emptyTitle: 'Nenhum registro encontrado',
    emptyDescription: 'Ajuste os filtros ou cadastre um novo registro.',
  },
)

const sorting = ref<SortingState>([])
const globalFilter = ref('')
const pagination = ref<PaginationState>({ pageIndex: 0, pageSize: props.pageSize })

const PAGE_SIZES = [10, 20, 50]

function valueUpdater<T>(updaterOrValue: Updater<T>, target: Ref<T>): void {
  target.value =
    typeof updaterOrValue === 'function'
      ? (updaterOrValue as (old: T) => T)(target.value)
      : updaterOrValue
}

const table = useVueTable({
  get data() {
    return props.data
  },
  get columns() {
    return props.columns
  },
  state: {
    get sorting() {
      return sorting.value
    },
    get globalFilter() {
      return globalFilter.value
    },
    get pagination() {
      return pagination.value
    },
  },
  onSortingChange: (updaterOrValue) => valueUpdater(updaterOrValue, sorting),
  onGlobalFilterChange: (updaterOrValue) => valueUpdater(updaterOrValue, globalFilter),
  onPaginationChange: (updaterOrValue) => valueUpdater(updaterOrValue, pagination),
  getCoreRowModel: getCoreRowModel(),
  getFilteredRowModel: getFilteredRowModel(),
  getSortedRowModel: getSortedRowModel(),
  getPaginationRowModel: getPaginationRowModel(),
  // A busca cobre todos os campos do registro (nome, telefone, e-mail...).
  globalFilterFn: (row, _columnId, filterValue) =>
    JSON.stringify(row.original)
      .toLowerCase()
      .includes(String(filterValue).toLowerCase()),
})

const columnCount = computed(() => table.getVisibleLeafColumns().length)
const filteredCount = computed(() => table.getFilteredRowModel().rows.length)
const currentPage = computed(() => table.getState().pagination.pageIndex + 1)
const totalPages = computed(() => table.getPageCount())

// Se os dados mudarem (ex.: filtro externo) e a página atual deixar de
// existir, volta para a primeira página.
watch(
  () => props.data.length,
  () => {
    if (table.getPageCount() > 0 && pagination.value.pageIndex >= table.getPageCount()) {
      table.setPageIndex(0)
    }
  },
)

function onPageSizeChange(value: unknown): void {
  const size = Number(value)
  if (Number.isFinite(size) && size > 0) table.setPageSize(size)
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center gap-2">
      <div class="relative w-full sm:max-w-xs">
        <Search class="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input v-model="globalFilter" :placeholder="searchPlaceholder" class="pl-8" />
      </div>
      <slot name="toolbar" />
    </div>

    <div class="overflow-x-auto rounded-md border">
      <Table>
        <TableHeader>
          <TableRow v-for="headerGroup in table.getHeaderGroups()" :key="headerGroup.id">
            <TableHead v-for="header in headerGroup.headers" :key="header.id">
              <template v-if="!header.isPlaceholder">
                <Button
                  v-if="header.column.getCanSort()"
                  variant="ghost"
                  size="sm"
                  class="-ml-2 h-8"
                  @click="header.column.toggleSorting(header.column.getIsSorted() === 'asc')"
                >
                  <FlexRender :render="header.column.columnDef.header" :props="header.getContext()" />
                  <ArrowUp v-if="header.column.getIsSorted() === 'asc'" class="size-4" />
                  <ArrowDown v-else-if="header.column.getIsSorted() === 'desc'" class="size-4" />
                  <ArrowUpDown v-else class="size-4 opacity-50" />
                </Button>
                <FlexRender
                  v-else
                  :render="header.column.columnDef.header"
                  :props="header.getContext()"
                />
              </template>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <template v-if="loading">
            <TableRow v-for="i in 5" :key="`loading-${i}`">
              <TableCell :colspan="columnCount">
                <Skeleton class="h-8 w-full" />
              </TableCell>
            </TableRow>
          </template>
          <template v-else-if="table.getRowModel().rows.length">
            <TableRow
              v-for="row in table.getRowModel().rows"
              :key="row.id"
              :data-state="row.getIsSelected() && 'selected'"
            >
              <TableCell v-for="cell in row.getVisibleCells()" :key="cell.id">
                <FlexRender :render="cell.column.columnDef.cell" :props="cell.getContext()" />
              </TableCell>
            </TableRow>
          </template>
          <TableRow v-else>
            <TableCell :colspan="columnCount" class="h-24 text-center">
              <slot name="empty">
                <div class="flex flex-col items-center gap-1 py-6">
                  <FolderOpen class="size-8 text-muted-foreground" />
                  <p class="font-medium">{{ emptyTitle }}</p>
                  <p class="text-sm text-muted-foreground">{{ emptyDescription }}</p>
                </div>
              </slot>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-3 px-1">
      <p class="text-sm text-muted-foreground">
        {{ filteredCount }} registro{{ filteredCount === 1 ? '' : 's' }}
      </p>
      <div class="flex flex-wrap items-center gap-4 sm:gap-6">
        <div class="flex items-center gap-2">
          <p class="hidden text-sm font-medium md:block">Linhas por página</p>
          <Select :model-value="`${table.getState().pagination.pageSize}`" @update:model-value="onPageSizeChange">
            <SelectTrigger class="h-8 w-[70px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent side="top">
              <SelectItem v-for="size in PAGE_SIZES" :key="size" :value="`${size}`">
                {{ size }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <p class="text-sm font-medium">Página {{ currentPage }} de {{ totalPages }}</p>
        <div class="flex items-center gap-1">
          <Button variant="outline" size="icon" class="hidden size-8 lg:flex" :disabled="!table.getCanPreviousPage()" aria-label="Primeira página" @click="table.setPageIndex(0)">
            <ChevronsLeft class="size-4" />
          </Button>
          <Button variant="outline" size="icon" class="size-8" :disabled="!table.getCanPreviousPage()" aria-label="Página anterior" @click="table.previousPage()">
            <ChevronLeft class="size-4" />
          </Button>
          <Button variant="outline" size="icon" class="size-8" :disabled="!table.getCanNextPage()" aria-label="Próxima página" @click="table.nextPage()">
            <ChevronRight class="size-4" />
          </Button>
          <Button variant="outline" size="icon" class="hidden size-8 lg:flex" :disabled="!table.getCanNextPage()" aria-label="Última página" @click="table.setPageIndex(table.getPageCount() - 1)">
            <ChevronsRight class="size-4" />
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>
