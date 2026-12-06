<script setup lang="ts">
import { Building2, CalendarDays, Home, KanbanSquare, LogOut, Menu, Users, X } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Toaster } from '@/components/ui/sonner'
import { cn, initials } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth'
import { useDealsStore } from '@/stores/deals'
import { useLeadsStore } from '@/stores/leads'
import { usePropertiesStore } from '@/stores/properties'
import { useVisitsStore } from '@/stores/visits'

const route = useRoute()
const router = useRouter()
const menuOpen = ref(false)
const auth = useAuthStore()

// Loads everything from the Hono API (/api/*, D1) once when the app opens —
// only when authenticated; without a token the API answers 401.
const leadsStore = useLeadsStore()
const propertiesStore = usePropertiesStore()
const dealsStore = useDealsStore()
const visitsStore = useVisitsStore()

async function signOut(): Promise<void> {
  await auth.logout()
  // Reload the app to clear the stores' in-memory data.
  window.location.assign('/login')
}

const apiError = computed(
  () => leadsStore.error ?? propertiesStore.error ?? dealsStore.error ?? visitsStore.error,
)

function reloadAll(): void {
  void leadsStore.load(true)
  void propertiesStore.load(true)
  void dealsStore.load(true)
  void visitsStore.load(true)
}

onMounted(async () => {
  if (!auth.isAuthenticated) return
  const ok = await auth.me()
  if (!ok) {
    await router.push('/login')
    return
  }
  void leadsStore.load()
  void propertiesStore.load()
  void dealsStore.load()
  void visitsStore.load()
})

const nav = [
  { to: '/', label: 'Dashboard', icon: Home },
  { to: '/leads', label: 'Leads / Clientes', icon: Users },
  { to: '/properties', label: 'Imóveis', icon: Building2 },
  { to: '/deals', label: 'Funil', icon: KanbanSquare },
  { to: '/visits', label: 'Agenda', icon: CalendarDays },
]

function isActive(to: string): boolean {
  return to === '/' ? route.path === '/' : route.path.startsWith(to)
}

function navClasses(to: string): string {
  return cn(
    'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
    isActive(to)
      ? 'bg-primary/10 text-primary'
      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
  )
}
</script>

<template>
  <div class="min-h-screen bg-background">
    <Toaster rich-colors position="top-right" />

    <!-- Mobile top bar -->
    <header
      v-if="auth.isAuthenticated"
      class="sticky top-0 z-40 flex h-14 items-center justify-between border-b bg-background px-4 lg:hidden"
    >
      <span class="text-base font-semibold">CRM <span class="text-primary">Imobiliário</span></span>
      <Button variant="ghost" size="icon" aria-label="Abrir menu" @click="menuOpen = true">
        <Menu class="size-5" />
      </Button>
    </header>

    <!-- Desktop sidebar -->
    <aside
      v-if="auth.isAuthenticated"
      class="fixed inset-y-0 left-0 hidden w-64 flex-col border-r bg-sidebar lg:flex"
    >
      <div class="flex h-16 items-center border-b px-6">
        <span class="text-lg font-semibold">CRM <span class="text-primary">Imobiliário</span></span>
      </div>
      <nav class="flex-1 space-y-1 p-3">
        <RouterLink v-for="item in nav" :key="item.to" :to="item.to" :class="navClasses(item.to)">
          <component :is="item.icon" class="size-4" />
          {{ item.label }}
        </RouterLink>
      </nav>
      <div class="border-t p-3">
        <DropdownMenu v-if="auth.user">
          <DropdownMenuTrigger as-child>
            <button type="button" class="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-accent">
              <Avatar class="size-8">
                <AvatarFallback>{{ initials(auth.user.name) }}</AvatarFallback>
              </Avatar>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-medium">{{ auth.user.name }}</span>
                <span class="block truncate text-xs text-muted-foreground">
                  {{ auth.user.email }} · {{ auth.user.role === 'admin' ? 'Administrador' : 'Corretor' }}
                </span>
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" class="w-56">
            <DropdownMenuLabel>Minha conta</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem @click="signOut">
              <LogOut class="size-4" /> Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <p class="mt-3 px-2 text-xs text-muted-foreground">Demonstração — dados fictícios</p>
      </div>
    </aside>

    <!-- Mobile menu -->
    <div v-if="menuOpen && auth.isAuthenticated" class="fixed inset-0 z-50 lg:hidden">
      <div class="absolute inset-0 bg-black/50" @click="menuOpen = false" />
      <aside class="relative flex h-full w-72 flex-col bg-background">
        <div class="flex h-14 items-center justify-between border-b px-4">
          <span class="text-base font-semibold">CRM <span class="text-primary">Imobiliário</span></span>
          <Button variant="ghost" size="icon" aria-label="Fechar menu" @click="menuOpen = false">
            <X class="size-5" />
          </Button>
        </div>
        <nav class="flex-1 space-y-1 p-3">
          <RouterLink
            v-for="item in nav"
            :key="item.to"
            :to="item.to"
            :class="navClasses(item.to)"
            @click="menuOpen = false"
          >
            <component :is="item.icon" class="size-4" />
            {{ item.label }}
          </RouterLink>
        </nav>
        <div class="space-y-3 border-t p-4">
          <div v-if="auth.user" class="flex items-center gap-3 px-1">
            <Avatar class="size-8">
              <AvatarFallback>{{ initials(auth.user.name) }}</AvatarFallback>
            </Avatar>
            <div class="min-w-0">
              <p class="truncate text-sm font-medium">{{ auth.user.name }}</p>
              <p class="truncate text-xs text-muted-foreground">{{ auth.user.email }}</p>
            </div>
          </div>
          <Button variant="outline" size="sm" class="w-full" @click="signOut">
            <LogOut class="size-4" /> Sair
          </Button>
        </div>
      </aside>
    </div>

    <main :class="auth.isAuthenticated ? 'lg:pl-64' : ''">
      <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Alert v-if="apiError && auth.isAuthenticated" variant="destructive" class="mb-4">
          <AlertTitle>API fora do ar — os dados não puderam ser carregados.</AlertTitle>
          <AlertDescription class="flex flex-wrap items-center gap-3">
            <span>{{ apiError }}</span>
            <Button variant="outline" size="sm" @click="reloadAll">Tentar novamente</Button>
          </AlertDescription>
        </Alert>
        <RouterView />
      </div>
    </main>
  </div>
</template>
