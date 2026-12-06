<script setup lang="ts">
import { Building2, CalendarDays, Home, KanbanSquare, LogOut, Menu, Users, X } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth'
import { useImoveisStore } from '@/stores/imoveis'
import { useLeadsStore } from '@/stores/leads'
import { useNegociacoesStore } from '@/stores/negociacoes'
import { useVisitasStore } from '@/stores/visitas'

const route = useRoute()
const router = useRouter()
const menuAberto = ref(false)
const auth = useAuthStore()

// Carrega tudo da API Hono (/api/*, D1) uma vez ao abrir o app —
// só quando autenticado; sem token a API responde 401.
const leadsStore = useLeadsStore()
const imoveisStore = useImoveisStore()
const negStore = useNegociacoesStore()
const visitasStore = useVisitasStore()

async function sair(): Promise<void> {
  await auth.logout()
  // Recarrega o app para limpar os dados em memória dos stores.
  window.location.assign('/login')
}

const erroApi = computed(
  () => leadsStore.erro ?? imoveisStore.erro ?? negStore.erro ?? visitasStore.erro,
)

function recarregarTudo(): void {
  void leadsStore.carregar(true)
  void imoveisStore.carregar(true)
  void negStore.carregar(true)
  void visitasStore.carregar(true)
}

onMounted(async () => {
  if (!auth.autenticado) return
  const ok = await auth.me()
  if (!ok) {
    await router.push('/login')
    return
  }
  void leadsStore.carregar()
  void imoveisStore.carregar()
  void negStore.carregar()
  void visitasStore.carregar()
})

const nav = [
  { to: '/', label: 'Dashboard', icon: Home },
  { to: '/leads', label: 'Leads / Clientes', icon: Users },
  { to: '/imoveis', label: 'Imóveis', icon: Building2 },
  { to: '/funil', label: 'Funil', icon: KanbanSquare },
  { to: '/agenda', label: 'Agenda', icon: CalendarDays },
]

function isAtivo(to: string): boolean {
  return to === '/' ? route.path === '/' : route.path.startsWith(to)
}
</script>

<template>
  <div class="min-h-screen bg-slate-50">
    <!-- Topo mobile -->
    <header
      v-if="auth.autenticado"
      class="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden"
    >
      <span class="text-base font-bold text-slate-900">CRM <span class="text-blue-600">Imobiliário</span></span>
      <button type="button" class="rounded-md p-2 text-slate-600 hover:bg-slate-100" aria-label="Abrir menu" @click="menuAberto = true">
        <Menu class="h-5 w-5" />
      </button>
    </header>

    <!-- Sidebar desktop -->
    <aside
      v-if="auth.autenticado"
      class="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex"
    >
      <div class="flex h-16 items-center border-b border-slate-200 px-6">
        <span class="text-lg font-bold text-slate-900">CRM <span class="text-blue-600">Imobiliário</span></span>
      </div>
      <nav class="flex-1 space-y-1 p-4">
        <RouterLink
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          :class="cn('flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium', isAtivo(item.to) ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100')"
        >
          <component :is="item.icon" class="h-5 w-5" />
          {{ item.label }}
        </RouterLink>
      </nav>
      <div class="space-y-3 border-t border-slate-200 p-4">
        <div v-if="auth.usuario" class="px-1">
          <p class="truncate text-sm font-medium text-slate-900">{{ auth.usuario.nome }}</p>
          <p class="truncate text-xs text-slate-500">
            {{ auth.usuario.email }} · {{ auth.usuario.papel === 'admin' ? 'Administrador' : 'Corretor' }}
          </p>
        </div>
        <Button variant="outline" size="sm" class="w-full" @click="sair">
          <LogOut class="h-4 w-4" /> Sair
        </Button>
        <Badge variant="secondary">Demonstração — dados fictícios</Badge>
      </div>
    </aside>

    <!-- Menu mobile -->
    <div v-if="menuAberto && auth.autenticado" class="fixed inset-0 z-50 lg:hidden">
      <div class="absolute inset-0 bg-slate-900/50" @click="menuAberto = false" />
      <aside class="relative flex h-full w-72 flex-col bg-white">
        <div class="flex h-14 items-center justify-between border-b border-slate-200 px-4">
          <span class="text-base font-bold text-slate-900">CRM <span class="text-blue-600">Imobiliário</span></span>
          <button type="button" class="rounded-md p-2 text-slate-600 hover:bg-slate-100" aria-label="Fechar menu" @click="menuAberto = false">
            <X class="h-5 w-5" />
          </button>
        </div>
        <nav class="flex-1 space-y-1 p-4">
          <RouterLink
            v-for="item in nav"
            :key="item.to"
            :to="item.to"
            :class="cn('flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium', isAtivo(item.to) ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100')"
            @click="menuAberto = false"
          >
            <component :is="item.icon" class="h-5 w-5" />
            {{ item.label }}
          </RouterLink>
        </nav>
        <div class="space-y-3 border-t border-slate-200 p-4">
          <div v-if="auth.usuario" class="px-1">
            <p class="truncate text-sm font-medium text-slate-900">{{ auth.usuario.nome }}</p>
            <p class="truncate text-xs text-slate-500">{{ auth.usuario.email }}</p>
          </div>
          <Button variant="outline" size="sm" class="w-full" @click="sair">
            <LogOut class="h-4 w-4" /> Sair
          </Button>
        </div>
      </aside>
    </div>

    <main :class="auth.autenticado ? 'lg:pl-64' : ''">
      <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div
          v-if="erroApi && auth.autenticado"
          class="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <p class="font-medium">API fora do ar — os dados não puderam ser carregados.</p>
          <p class="mt-1">{{ erroApi }}</p>
          <Button variant="outline" size="sm" class="mt-3 bg-white" @click="recarregarTudo">Tentar novamente</Button>
        </div>
        <RouterView />
      </div>
    </main>
  </div>
</template>
