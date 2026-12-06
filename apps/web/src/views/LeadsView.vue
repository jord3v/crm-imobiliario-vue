<script setup lang="ts">
import {
  LEAD_INTEREST_LABEL,
  LEAD_SOURCES,
  LEAD_STATUSES,
  LEAD_STATUS_LABEL,
  type Lead,
  type LeadInput,
  type LeadInterest,
  type LeadSource,
  type LeadStatus,
} from '@crm/shared'
import { MessageCircle, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import { computed, onMounted, reactive, ref } from 'vue'
import ApiAlert from '@/components/ApiAlert.vue'
import FilterSelect, { type SelectOption } from '@/components/FilterSelect.vue'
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
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { formatBRL, initials, whatsappLink } from '@/lib/utils'
import { useLeadsStore } from '@/stores/leads'

const store = useLeadsStore()
const saveError = ref<string | null>(null)

onMounted(() => void store.load())

const search = ref('')
const statusFilter = ref('all')
const sourceFilter = ref('all')
const dialogOpen = ref(false)
const deleteDialogOpen = ref(false)
const editing = ref<Lead | null>(null)
const toDelete = ref<Lead | null>(null)

const statusOptions: SelectOption[] = LEAD_STATUSES.map((s) => ({ value: s, label: LEAD_STATUS_LABEL[s] }))
const sourceOptions: SelectOption[] = LEAD_SOURCES.map((s) => ({ value: s, label: s }))
const interestOptions: SelectOption[] = [
  { value: 'buy', label: 'Compra' },
  { value: 'rent', label: 'Aluguel' },
]

const form = reactive<LeadInput>({
  name: '',
  phone: '',
  email: '',
  source: 'WhatsApp' as LeadSource,
  interest: 'buy' as LeadInterest,
  minPrice: undefined,
  maxPrice: undefined,
  status: 'new' as LeadStatus,
  propertyId: undefined,
  notes: '',
})

const filteredLeads = computed(() => {
  const term = search.value.trim().toLowerCase()
  return store.leads.filter((l) => {
    if (statusFilter.value !== 'all' && l.status !== statusFilter.value) return false
    if (sourceFilter.value !== 'all' && l.source !== sourceFilter.value) return false
    if (term && !l.name.toLowerCase().includes(term) && !l.phone.includes(term)) return false
    return true
  })
})

function openNew() {
  editing.value = null
  Object.assign(form, {
    name: '', phone: '', email: '', source: 'WhatsApp', interest: 'buy',
    minPrice: undefined, maxPrice: undefined, status: 'new',
    propertyId: undefined, notes: '',
  })
  saveError.value = null
  dialogOpen.value = true
}

function openEdit(lead: Lead) {
  editing.value = lead
  Object.assign(form, { ...lead })
  saveError.value = null
  dialogOpen.value = true
}

async function save() {
  if (!form.name.trim() || !form.phone.trim()) return
  saveError.value = null
  try {
    if (editing.value) {
      await store.update(editing.value.id, { ...form })
      toast.success('Lead atualizado.')
    } else {
      await store.create({ ...form })
      toast.success('Lead criado.')
    }
    dialogOpen.value = false
  } catch (e) {
    saveError.value = e instanceof Error ? e.message : 'Falha ao salvar o lead.'
  }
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

function priceRange(lead: Lead): string {
  if (lead.minPrice && lead.maxPrice) return `${formatBRL(lead.minPrice)} – ${formatBRL(lead.maxPrice)}`
  if (lead.maxPrice) return `até ${formatBRL(lead.maxPrice)}`
  return '—'
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight">Leads / Clientes</h1>
        <p class="text-sm text-muted-foreground">{{ filteredLeads.length }} leads encontrados.</p>
      </div>
      <Button @click="openNew"><Plus class="size-4" /> Novo lead</Button>
    </div>

    <ApiAlert :loading="store.loading" :error="store.error" @retry="store.load(true)" />

    <Card>
      <CardContent class="pt-6">
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input v-model="search" placeholder="Buscar por nome ou telefone..." />
          <FilterSelect v-model="statusFilter" all-label="Todos os status" :options="statusOptions" />
          <FilterSelect v-model="sourceFilter" all-label="Todas as origens" :options="sourceOptions" />
        </div>
      </CardContent>
    </Card>

    <Card>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Lead</TableHead>
            <TableHead>Contato</TableHead>
            <TableHead class="hidden md:table-cell">Origem</TableHead>
            <TableHead class="hidden md:table-cell">Interesse / Faixa</TableHead>
            <TableHead>Status</TableHead>
            <TableHead class="w-12 text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="lead in filteredLeads" :key="lead.id">
            <TableCell>
              <div class="flex items-center gap-3">
                <Avatar class="size-8">
                  <AvatarFallback>{{ initials(lead.name) }}</AvatarFallback>
                </Avatar>
                <span class="font-medium">{{ lead.name }}</span>
              </div>
            </TableCell>
            <TableCell>
              <div>{{ lead.phone }}</div>
              <div v-if="lead.email" class="text-xs text-muted-foreground">{{ lead.email }}</div>
            </TableCell>
            <TableCell class="hidden md:table-cell">{{ lead.source }}</TableCell>
            <TableCell class="hidden md:table-cell">
              <div>{{ LEAD_INTEREST_LABEL[lead.interest] }}</div>
              <div class="text-xs text-muted-foreground">{{ priceRange(lead) }}</div>
            </TableCell>
            <TableCell><Badge variant="secondary">{{ LEAD_STATUS_LABEL[lead.status] }}</Badge></TableCell>
            <TableCell class="text-right">
              <DropdownMenu>
                <DropdownMenuTrigger as-child>
                  <Button variant="ghost" size="icon" aria-label="Ações do lead">
                    <MoreHorizontal class="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem as-child>
                    <a :href="whatsappLink(lead.phone, `Olá, ${lead.name}! Aqui é da imobiliária.`)" target="_blank" rel="noopener">
                      <MessageCircle class="size-4" /> Chamar no WhatsApp
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem @click="openEdit(lead)">
                    <Pencil class="size-4" /> Editar
                  </DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" @click="askDelete(lead)">
                    <Trash2 class="size-4" /> Excluir
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>
          <TableEmpty v-if="filteredLeads.length === 0 && !store.loading" :colspan="6">
            <div class="text-center">
              <p class="font-medium">Nenhum lead encontrado</p>
              <p class="mt-1 text-sm text-muted-foreground">Ajuste os filtros ou cadastre um novo lead.</p>
            </div>
          </TableEmpty>
        </TableBody>
      </Table>
    </Card>

    <Dialog v-model:open="dialogOpen">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{{ editing ? 'Editar lead' : 'Novo lead' }}</DialogTitle>
          <DialogDescription>
            {{ editing ? 'Atualize os dados do lead.' : 'Preencha os dados do novo lead.' }}
          </DialogDescription>
        </DialogHeader>
        <form class="space-y-4" @submit.prevent="save">
          <div class="space-y-2">
            <Label for="lead-name">Nome *</Label>
            <Input id="lead-name" v-model="form.name" placeholder="Nome completo" />
          </div>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div class="space-y-2">
              <Label for="lead-phone">Telefone / WhatsApp *</Label>
              <Input id="lead-phone" v-model="form.phone" placeholder="(11) 98765-4321" />
            </div>
            <div class="space-y-2">
              <Label for="lead-email">E-mail</Label>
              <Input id="lead-email" v-model="form.email" type="email" placeholder="email@exemplo.com" />
            </div>
          </div>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div class="space-y-2">
              <Label>Origem</Label>
              <FilterSelect v-model="form.source" :options="sourceOptions" />
            </div>
            <div class="space-y-2">
              <Label>Interesse</Label>
              <FilterSelect v-model="form.interest" :options="interestOptions" />
            </div>
          </div>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div class="space-y-2">
              <Label for="lead-min">Valor mínimo (R$)</Label>
              <Input id="lead-min" v-model.number="form.minPrice" type="number" min="0" />
            </div>
            <div class="space-y-2">
              <Label for="lead-max">Valor máximo (R$)</Label>
              <Input id="lead-max" v-model.number="form.maxPrice" type="number" min="0" />
            </div>
          </div>
          <div class="space-y-2">
            <Label>Status</Label>
            <FilterSelect v-model="form.status" :options="statusOptions" />
          </div>
          <div class="space-y-2">
            <Label for="lead-notes">Observações</Label>
            <Textarea id="lead-notes" v-model="form.notes" placeholder="Preferências do cliente..." />
          </div>
          <Alert v-if="saveError" variant="destructive">
            <AlertDescription>{{ saveError }}</AlertDescription>
          </Alert>
          <DialogFooter>
            <Button variant="outline" type="button" @click="dialogOpen = false">Cancelar</Button>
            <Button type="submit">Salvar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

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
