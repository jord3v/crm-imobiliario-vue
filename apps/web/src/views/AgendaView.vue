<script setup lang="ts">
import { STATUS_VISITA_LABEL, type VisitaInput } from '@crm/shared'
import { CalendarPlus, Check, X } from 'lucide-vue-next'
import { computed, onMounted, reactive, ref } from 'vue'
import ApiAlert from '@/components/ApiAlert.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import Dialog from '@/components/ui/Dialog.vue'
import Input from '@/components/ui/Input.vue'
import Label from '@/components/ui/Label.vue'
import Select from '@/components/ui/Select.vue'
import Textarea from '@/components/ui/Textarea.vue'
import { formatDataHora } from '@/lib/utils'
import { useImoveisStore } from '@/stores/imoveis'
import { useLeadsStore } from '@/stores/leads'
import { useVisitasStore } from '@/stores/visitas'

const visitasStore = useVisitasStore()
const leadsStore = useLeadsStore()
const imoveisStore = useImoveisStore()
const erroSalvar = ref<string | null>(null)

onMounted(() => {
  void visitasStore.carregar()
  void leadsStore.carregar()
  void imoveisStore.carregar()
})

const dialogAberto = ref(false)
const form = reactive({ leadId: '', imovelId: '', dataHoraLocal: '', observacoes: '' })

const visitasOrdenadas = computed(() =>
  [...visitasStore.visitas].sort((a, b) => +new Date(a.dataHora) - +new Date(b.dataHora)),
)

function nomeLead(id: string): string {
  return leadsStore.porId(id)?.nome ?? '—'
}

function codigoImovel(id: string): string {
  return imoveisStore.porId(id)?.codigo ?? '—'
}

function abrirNovo() {
  form.leadId = leadsStore.leads[0]?.id ?? ''
  form.imovelId = imoveisStore.imoveis[0]?.id ?? ''
  form.dataHoraLocal = ''
  form.observacoes = ''
  dialogAberto.value = true
}

async function salvar() {
  if (!form.leadId || !form.imovelId || !form.dataHoraLocal) return
  const input: VisitaInput = {
    leadId: form.leadId,
    imovelId: form.imovelId,
    dataHora: new Date(form.dataHoraLocal).toISOString(),
    status: 'agendada',
    observacoes: form.observacoes || undefined,
  }
  erroSalvar.value = null
  try {
    await visitasStore.criar(input)
    dialogAberto.value = false
  } catch (e) {
    erroSalvar.value = e instanceof Error ? e.message : 'Falha ao agendar a visita.'
  }
}

async function mudarStatus(id: string, status: 'realizada' | 'cancelada'): Promise<void> {
  try {
    await visitasStore.atualizarStatus(id, status)
  } catch (e) {
    window.alert(e instanceof Error ? e.message : 'Falha ao atualizar a visita.')
  }
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold text-slate-900">Agenda de visitas</h1>
        <p class="text-sm text-slate-500">{{ visitasOrdenadas.length }} visitas registradas.</p>
      </div>
      <Button @click="abrirNovo"><CalendarPlus class="h-4 w-4" /> Agendar visita</Button>
    </div>

    <ApiAlert :carregando="visitasStore.carregando" :erro="visitasStore.erro" @tentar-novamente="visitasStore.carregar(true)" />

    <div class="space-y-3">
      <Card v-for="visita in visitasOrdenadas" :key="visita.id" class="p-4">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p class="font-semibold text-slate-900">{{ nomeLead(visita.leadId) }} — {{ codigoImovel(visita.imovelId) }}</p>
            <p class="text-sm text-slate-500">{{ formatDataHora(visita.dataHora) }}</p>
            <p v-if="visita.observacoes" class="mt-1 text-sm text-slate-500">{{ visita.observacoes }}</p>
          </div>
          <div class="flex items-center gap-2">
            <Badge :variant="visita.status === 'realizada' ? 'success' : visita.status === 'cancelada' ? 'destructive' : 'default'">
              {{ STATUS_VISITA_LABEL[visita.status] }}
            </Badge>
            <template v-if="visita.status === 'agendada'">
              <Button variant="outline" size="sm" @click="mudarStatus(visita.id, 'realizada')">
                <Check class="h-4 w-4" /> Realizada
              </Button>
              <Button variant="outline" size="sm" @click="mudarStatus(visita.id, 'cancelada')">
                <X class="h-4 w-4" /> Cancelar
              </Button>
            </template>
          </div>
        </div>
      </Card>
      <p v-if="visitasOrdenadas.length === 0" class="text-center text-sm text-slate-500">Nenhuma visita agendada.</p>
    </div>

    <Dialog v-model:open="dialogAberto" title="Agendar visita">
      <form class="space-y-4" @submit.prevent="salvar">
        <div class="space-y-1.5">
          <Label>Lead / Cliente</Label>
          <Select v-model="form.leadId">
            <option v-for="lead in leadsStore.leads" :key="lead.id" :value="lead.id">{{ lead.nome }} — {{ lead.telefone }}</option>
          </Select>
        </div>
        <div class="space-y-1.5">
          <Label>Imóvel</Label>
          <Select v-model="form.imovelId">
            <option v-for="imovel in imoveisStore.imoveis" :key="imovel.id" :value="imovel.id">{{ imovel.codigo }} — {{ imovel.bairro }}, {{ imovel.cidade }}</option>
          </Select>
        </div>
        <div class="space-y-1.5">
          <Label>Data e hora</Label>
          <Input v-model="form.dataHoraLocal" type="datetime-local" />
        </div>
        <div class="space-y-1.5">
          <Label>Observações</Label>
          <Textarea v-model="form.observacoes" placeholder="Levar chave, documentos..." />
        </div>
        <p v-if="erroSalvar" class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{{ erroSalvar }}</p>
        <div class="flex justify-end gap-2">
          <Button variant="outline" @click="dialogAberto = false">Cancelar</Button>
          <Button type="submit">Agendar</Button>
        </div>
      </form>
    </Dialog>
  </div>
</template>
