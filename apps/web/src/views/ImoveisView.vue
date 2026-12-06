<script setup lang="ts">
import { FINALIDADES, FINALIDADE_LABEL, STATUS_IMOVEL_LABEL, TIPOS_IMOVEL, TIPO_IMOVEL_LABEL, type Imovel } from '@crm/shared'
import { Bath, BedDouble, Car, MessageCircle, Ruler, Building2 } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import ApiAlert from '@/components/ApiAlert.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import Select from '@/components/ui/Select.vue'
import { formatBRL, whatsappLink } from '@/lib/utils'
import { useImoveisStore } from '@/stores/imoveis'

const store = useImoveisStore()

onMounted(() => void store.carregar())

const filtroFinalidade = ref('')
const filtroTipo = ref('')
const filtroStatus = ref('')

const imoveisFiltrados = computed(() =>
  store.imoveis.filter((i) => {
    if (filtroFinalidade.value && i.finalidade !== filtroFinalidade.value) return false
    if (filtroTipo.value && i.tipo !== filtroTipo.value) return false
    if (filtroStatus.value && i.status !== filtroStatus.value) return false
    return true
  }),
)

function compartilhar(imovel: Imovel): string {
  const texto = `Olá! Tenho este imóvel para você: ${imovel.codigo} — ${TIPO_IMOVEL_LABEL[imovel.tipo]} em ${imovel.bairro}, ${imovel.cidade}/${imovel.uf}. ${formatBRL(imovel.valor)} (${FINALIDADE_LABEL[imovel.finalidade]}). ${imovel.dormitorios} quartos, ${imovel.metragem}m².`
  return whatsappLink('', texto)
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-2xl font-bold text-slate-900">Imóveis</h1>
      <p class="text-sm text-slate-500">{{ imoveisFiltrados.length }} imóveis encontrados.</p>
    </div>

    <ApiAlert :carregando="store.carregando" :erro="store.erro" @tentar-novamente="store.carregar(true)" />

    <Card class="p-4">
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Select v-model="filtroFinalidade">
          <option value="">Todas as finalidades</option>
          <option v-for="f in FINALIDADES" :key="f" :value="f">{{ FINALIDADE_LABEL[f] }}</option>
        </Select>
        <Select v-model="filtroTipo">
          <option value="">Todos os tipos</option>
          <option v-for="t in TIPOS_IMOVEL" :key="t" :value="t">{{ TIPO_IMOVEL_LABEL[t] }}</option>
        </Select>
        <Select v-model="filtroStatus">
          <option value="">Todos os status</option>
          <option value="disponivel">Disponível</option>
          <option value="reservado">Reservado</option>
          <option value="vendido">Vendido</option>
          <option value="alugado">Alugado</option>
        </Select>
      </div>
    </Card>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <Card v-for="imovel in imoveisFiltrados" :key="imovel.id" class="overflow-hidden">
        <div class="flex h-36 items-center justify-center bg-gradient-to-br from-blue-100 to-blue-50 text-blue-400">
          <Building2 class="h-12 w-12" />
        </div>
        <div class="space-y-3 p-4">
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="text-sm font-semibold text-slate-900">{{ imovel.codigo }} — {{ TIPO_IMOVEL_LABEL[imovel.tipo] }}</p>
              <p class="text-xs text-slate-500">{{ imovel.bairro }}, {{ imovel.cidade }}/{{ imovel.uf }}</p>
            </div>
            <Badge>{{ STATUS_IMOVEL_LABEL[imovel.status] }}</Badge>
          </div>
          <p class="text-lg font-bold text-blue-700">
            {{ formatBRL(imovel.valor) }}<span class="text-xs font-normal text-slate-500"> / {{ FINALIDADE_LABEL[imovel.finalidade].toLowerCase() }}</span>
          </p>
          <div class="flex flex-wrap gap-3 text-xs text-slate-600">
            <span class="inline-flex items-center gap-1"><BedDouble class="h-4 w-4" /> {{ imovel.dormitorios }} quartos</span>
            <span class="inline-flex items-center gap-1"><Bath class="h-4 w-4" /> {{ imovel.banheiros }} banh.</span>
            <span class="inline-flex items-center gap-1"><Car class="h-4 w-4" /> {{ imovel.vagas }} vagas</span>
            <span class="inline-flex items-center gap-1"><Ruler class="h-4 w-4" /> {{ imovel.metragem }} m²</span>
          </div>
          <p v-if="imovel.descricao" class="text-sm text-slate-500">{{ imovel.descricao }}</p>
          <div class="flex items-center gap-2">
            <Badge v-if="imovel.financiamento" variant="outline">Aceita financiamento</Badge>
            <Badge v-if="imovel.permuta" variant="outline">Aceita permuta</Badge>
          </div>
          <a :href="compartilhar(imovel)" target="_blank" rel="noopener">
            <Button variant="outline" size="sm" class="w-full">
              <MessageCircle class="h-4 w-4 text-emerald-600" /> Compartilhar no WhatsApp
            </Button>
          </a>
        </div>
      </Card>
    </div>
    <p v-if="imoveisFiltrados.length === 0" class="text-center text-sm text-slate-500">Nenhum imóvel encontrado com esses filtros.</p>
  </div>
</template>
