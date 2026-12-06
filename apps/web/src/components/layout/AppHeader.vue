// Header do shell: botão de colapsar a sidebar, breadcrumb da página
// atual, busca global e alternância claro/escuro.
<script setup lang="ts">
import { Moon, Sun } from 'lucide-vue-next'
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { useTheme } from '@/composables/use-theme'
import CommandMenu from './CommandMenu.vue'
import { ROUTE_LABELS } from './nav'

const route = useRoute()
const theme = useTheme()

const currentLabel = computed(() => {
  if (typeof route.name === 'string') return ROUTE_LABELS[route.name] ?? route.name
  return 'Dashboard'
})
</script>

<template>
  <header
    class="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60"
  >
    <SidebarTrigger class="-ml-1" />
    <Separator orientation="vertical" class="mr-1 h-4" />
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem class="hidden md:block">
          <BreadcrumbLink as-child>
            <RouterLink to="/">CRM Imobiliário</RouterLink>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator class="hidden md:block" />
        <BreadcrumbItem>
          <BreadcrumbPage>{{ currentLabel }}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
    <div class="flex-1" />
    <CommandMenu />
    <Button
      variant="ghost"
      size="icon"
      :aria-label="theme.isDark.value ? 'Mudar para tema claro' : 'Mudar para tema escuro'"
      @click="theme.toggle()"
    >
      <Sun v-if="theme.isDark.value" class="size-4" />
      <Moon v-else class="size-4" />
    </Button>
  </header>
</template>
