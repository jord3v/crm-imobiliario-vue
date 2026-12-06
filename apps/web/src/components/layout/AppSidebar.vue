// Sidebar do shell: colapsável para ícones, navegação do CRM, menu do
// usuário logado no rodapé. No mobile vira gaveta (o componente Sidebar
// oficial já cuida disso).
<script setup lang="ts">
import { Building2, ChevronsUpDown, LogOut } from 'lucide-vue-next'
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import { initials } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth'
import { NAV_ITEMS } from './nav'

const route = useRoute()
const auth = useAuthStore()
const { isMobile } = useSidebar()

const roleLabel = computed(() => (auth.user?.role === 'admin' ? 'Administrador' : 'Corretor'))

function isActive(to: string): boolean {
  return to === '/' ? route.path === '/' : route.path.startsWith(to)
}

async function signOut(): Promise<void> {
  await auth.logout()
  // Recarrega o app para limpar os dados em memória.
  window.location.assign('/login')
}
</script>

<template>
  <Sidebar collapsible="icon" class="z-50">
    <SidebarHeader class="h-14 border-b py-1">
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton size="lg" as-child>
            <RouterLink to="/">
              <span class="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Building2 class="size-4" />
              </span>
              <span class="grid flex-1 text-left text-sm leading-tight">
                <span class="truncate font-semibold">CRM Imobiliário</span>
                <span class="truncate text-xs text-muted-foreground">Carteira e funil</span>
              </span>
            </RouterLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeader>

    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupLabel>Menu</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem v-for="item in NAV_ITEMS" :key="item.to">
              <SidebarMenuButton as-child :is-active="isActive(item.to)" :tooltip="item.label">
                <RouterLink :to="item.to">
                  <component :is="item.icon" class="size-4" />
                  <span>{{ item.label }}</span>
                </RouterLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>

    <SidebarFooter class="border-t py-1">
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu v-if="auth.user">
            <DropdownMenuTrigger as-child>
              <SidebarMenuButton
                size="lg"
                class="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              >
                <Avatar class="size-8 rounded-lg">
                  <AvatarFallback class="rounded-lg">{{ initials(auth.user.name) }}</AvatarFallback>
                </Avatar>
                <span class="grid flex-1 text-left text-sm leading-tight">
                  <span class="truncate font-semibold">{{ auth.user.name }}</span>
                  <span class="truncate text-xs text-muted-foreground">
                    {{ auth.user.email }} · {{ roleLabel }}
                  </span>
                </span>
                <ChevronsUpDown class="ml-auto size-4" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              class="w-(--reka-dropdown-menu-trigger-width) min-w-56 rounded-lg"
              :side="isMobile ? 'bottom' : 'right'"
              align="end"
              :side-offset="4"
            >
              <DropdownMenuLabel class="p-0 font-normal">
                <div class="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <Avatar class="size-8 rounded-lg">
                    <AvatarFallback class="rounded-lg">{{ initials(auth.user.name) }}</AvatarFallback>
                  </Avatar>
                  <div class="grid flex-1 text-left text-sm leading-tight">
                    <span class="truncate font-semibold">{{ auth.user.name }}</span>
                    <span class="truncate text-xs text-muted-foreground">
                      {{ auth.user.email }} · {{ roleLabel }}
                    </span>
                  </div>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem @click="signOut">
                <LogOut class="size-4" /> Sair
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
      <p class="px-2 pb-1 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
        Demonstração — dados fictícios
      </p>
    </SidebarFooter>

    <SidebarRail />
  </Sidebar>
</template>
