<script setup lang="ts">
import { ORIGENS_LEAD, STATUS_LEAD, STATUS_LEAD_LABEL, type Lead, type LeadInput, type OrigemLead, type StatusLead } from '@crm/shared'
import { MessageCircle, Pencil, Plus, Trash2 } from 'lucide-vue-next'
import { computed, onMounted, reactive, ref } from 'vue'
import ApiAlert from '@/components/ApiAlert.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import Dialog from '@/components/ui/Dialog.vue'
import Input from '@/components/ui/Input.vue'
import Label from '@/components/ui/Label.vue'
import Select from '@/components/ui/Select.vue'
import Table from '@/components/ui/Table.vue'
import Textarea from '@/components/ui/Textarea.vue'
import { formatBRL, whatsappLink } from '@/lib/utils'
import { useLeadsStore } from '@/stores/leads'

const store = useLeadsStore()
const erroSalvar = ref<string | null>(null)

onMounted(() => void store.carregar())

const busca = ref('')
const filtroStatus = ref('')
const filtroOrigem = ref('')
const dialogAberto = ref(false)
const editando = ref<Lead | null>(null)

const form = reactive<LeadInput>({
  nome: '',
  telefone: '',
  email: '',
  origem: 'WhatsApp' as OrigemLead,
  interesse: 'compra',
  faixaValorMin: undefined,
  faixaValorMax: undefined,
  status: 'novo' as StatusLead,
  imovelInteresseId: undefined,
  observacoes: '',
})

const leadsFiltrados = computed(() => {
  const termo = busca.value.trim().toLowerCase()
  return store.leads.filter((l) => {
    if (filtroStatus.value && l.status !== filtroStatus.value) return false
    if (filtroOrigem.value && l.origem !== filtroOrigem.value) return false
    if (termo && !l.nome.toLowerCase().includes(termo) && !l.telefone.includes(termo)) return false
    return true
  })
})

function abrirNovo() {
  editando.value = null
  Object.assign(form, {
    nome: '', telefone: '', email: '', origem: 'WhatsApp', interesse: 'compra',
    faixaValorMin: undefined, faixaValorMax: undefined, status: 'novo',
    imovelInteresseId: undefined, observacoes: '',
  })
  dialogAberto.value = true
}

function abrirEditar(lead: Lead) {
  editando.value = lead
  Object.assign(form, { ...lead })
  dialogAberto.value = true
}

async function salvar() {
  if (!form.nome.trim() || !form.telefone.trim()) return
  erroSalvar.value = null
  try {
    if (editando.value) await store.atualizar(editando.value.id, { ...form })
    else await store.criar({ ...form })
    dialogAberto.value = false
  } catch (e) {
    erroSalvar.value = e instanceof Error ? e.message : 'Falha ao salvar o lead.'
  }
}

async function excluir(lead: Lead) {
  if (!window.confirm(`Excluir o lead ${lead.nome}?`)) return
  try {
    await store.remover(lead.id)
  } catch (e) {
    window.alert(e instanceof Error ? e.message : 'Falha ao excluir o lead.')
  }
}

function faixa(lead: Lead): string {
  if (lead.faixaValorMin && lead.faixaValorMax) return `${formatBRL(lead.faixaValorMin)} – ${formatBRL(lead.faixaValorMax)}`
  if (lead.faixaValorMax) return `até ${formatBRL(lead.faixaValorMax)}`
  return '—'
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold text-slate-900">Leads / Clientes</h1>
        <p class="text-sm text-slate-500">{{ leadsFiltrados.length }} leads encontrados.</p>
      </div>
      <Button @click="abrirNovo"><Plus class="h-4 w-4" /> Novo lead</Button>
    </div>

    <ApiAlert :carregando="store.carregando" :erro="store.erro" @tentar-novamente="store.carregar(true)" />

    <Card class="p-4">
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Input v-model="busca" placeholder="Buscar por nome ou telefone..." />
        <Select v-model="filtroStatus">
          <option value="">Todos os status</option>
          <option v-for="s in STATUS_LEAD" :key="s" :value="s">{{ STATUS_LEAD_LABEL[s] }}</option>
        </Select>
        <Select v-model="filtroOrigem">
          <option value="">Todas as origens</option>
          <option v-for="o in ORIGENS_LEAD" :key="o" :value="o">{{ o }}</option>
        </Select>
      </div>
    </Card>

    <Card>
      <Table>
        <thead>
          <tr class="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
            <th class="px-4 py-3 font-medium">Nome</th>
            <th class="px-4 py-3 font-medium">Contato</th>
            <th class="hidden px-4 py-3 font-medium md:table-cell">Origem</th>
            <th class="hidden px-4 py-3 font-medium md:table-cell">Interesse / Faixa</th>
            <th class="px-4 py-3 font-medium">Status</th>
            <th class="px-4 py-3 text-right font-medium">Ações</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="lead in leadsFiltrados" :key="lead.id" class="border-b border-slate-100 last:border-0 hover:bg-slate-50">
            <td class="px-4 py-3 font-medium text-slate-900">{{ lead.nome }}</td>
            <td class="px-4 py-3 text-slate-600">
              <div>{{ lead.telefone }}</div>
              <div v-if="lead.email" class="text-xs text-slate-400">{{ lead.email }}</div>
            </td>
            <td class="hidden px-4 py-3 text-slate-600 md:table-cell">{{ lead.origem }}</td>
            <td class="hidden px-4 py-3 text-slate-600 md:table-cell">
              <div class="capitalize">{{ lead.interesse === 'compra' ? 'Compra' : 'Aluguel' }}</div>
              <div class="text-xs text-slate-400">{{ faixa(lead) }}</div>
            </td>
            <td class="px-4 py-3"><Badge>{{ STATUS_LEAD_LABEL[lead.status] }}</Badge></td>
            <td class="px-4 py-3">
              <div class="flex justify-end gap-1">
                <a :href="whatsappLink(lead.telefone, `Olá, ${lead.nome}! Aqui é da imobiliária.`)" target="_blank" rel="noopener" class="rounded-md p-2 text-emerald-600 hover:bg-emerald-50" title="Chamar no WhatsApp">
                  <MessageCircle class="h-4 w-4" />
                </a>
                <button type="button" class="rounded-md p-2 text-slate-500 hover:bg-slate-100" title="Editar" @click="abrirEditar(lead)">
                  <Pencil class="h-4 w-4" />
                </button>
                <button type="button" class="rounded-md p-2 text-red-600 hover:bg-red-50" title="Excluir" @click="excluir(lead)">
                  <Trash2 class="h-4 w-4" />
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="leadsFiltrados.length === 0">
            <td colspan="6" class="px-4 py-8 text-center text-sm text-slate-500">Nenhum lead encontrado com esses filtros.</td>
          </tr>
        </tbody>
      </Table>
    </Card>

    <Dialog v-model:open="dialogAberto" :title="editando ? 'Editar lead' : 'Novo lead'">
      <form class="space-y-4" @submit.prevent="salvar">
        <div class="space-y-1.5">
          <Label>Nome *</Label>
          <Input v-model="form.nome" placeholder="Nome completo" />
        </div>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label>Telefone / WhatsApp *</Label>
            <Input v-model="form.telefone" placeholder="(11) 98765-4321" />
          </div>
          <div class="space-y-1.5">
            <Label>E-mail</Label>
            <Input v-model="form.email" type="email" placeholder="email@exemplo.com" />
          </div>
        </div>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label>Origem</Label>
            <Select v-model="form.origem">
              <option v-for="o in ORIGENS_LEAD" :key="o" :value="o">{{ o }}</option>
            </Select>
          </div>
          <div class="space-y-1.5">
            <Label>Interesse</Label>
            <Select v-model="form.interesse">
              <option value="compra">Compra</option>
              <option value="aluguel">Aluguel</option>
            </Select>
          </div>
        </div>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label>Valor mínimo (R$)</Label>
            <Input v-model.number="form.faixaValorMin" type="number" min="0" />
          </div>
          <div class="space-y-1.5">
            <Label>Valor máximo (R$)</Label>
            <Input v-model.number="form.faixaValorMax" type="number" min="0" />
          </div>
        </div>
        <div class="space-y-1.5">
          <Label>Status</Label>
          <Select v-model="form.status">
            <option v-for="s in STATUS_LEAD" :key="s" :value="s">{{ STATUS_LEAD_LABEL[s] }}</option>
          </Select>
        </div>
        <div class="space-y-1.5">
          <Label>Observações</Label>
          <Textarea v-model="form.observacoes" placeholder="Preferências do cliente..." />
        </div>
        <p v-if="erroSalvar" class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{{ erroSalvar }}</p>
        <div class="flex justify-end gap-2">
          <Button variant="outline" @click="dialogAberto = false">Cancelar</Button>
          <Button type="submit">Salvar</Button>
        </div>
      </form>
    </Dialog>
  </div>
</template>
