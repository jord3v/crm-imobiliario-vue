// Shell do CRM: sidebar colapsável + header (breadcrumb, busca global,
// tema) nas telas autenticadas; login/setup renderizam sem o shell.
<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { RouterView, useRouter } from 'vue-router'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { Toaster } from '@/components/ui/sonner'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import { useTheme } from '@/composables/use-theme'
import { useAuthStore } from '@/stores/auth'
import { useDealsStore } from '@/stores/deals'
import { useLeadsStore } from '@/stores/leads'
import { usePropertiesStore } from '@/stores/properties'
import { useVisitsStore } from '@/stores/visits'

const router = useRouter()
const auth = useAuthStore()

useTheme().init()

// Loads everything from the Hono API (/api/*, D1) once when the app opens —
// only when authenticated; without a token the API answers 401.
const leadsStore = useLeadsStore()
const propertiesStore = usePropertiesStore()
const dealsStore = useDealsStore()
const visitsStore = useVisitsStore()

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
</script>

<template>
  <div class="min-h-screen bg-background">
    <Toaster rich-colors position="top-right" />

    <!-- Telas públicas (login / primeiro acesso) sem o shell -->
    <main v-if="!auth.isAuthenticated">
      <RouterView />
    </main>

    <!-- Shell autenticado -->
    <SidebarProvider v-else>
      <AppSidebar />
      <SidebarInset class="min-w-0 max-w-full">
        <AppHeader />
        <main class="grow p-4 lg:p-6">
          <div class="mx-auto w-full max-w-7xl">
            <Alert v-if="apiError" variant="destructive" class="mb-4">
              <AlertTitle>API fora do ar — os dados não puderam ser carregados.</AlertTitle>
              <AlertDescription class="flex flex-wrap items-center gap-3">
                <span>{{ apiError }}</span>
                <Button variant="outline" size="sm" @click="reloadAll">Tentar novamente</Button>
              </AlertDescription>
            </Alert>
            <RouterView />
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  </div>
</template>
