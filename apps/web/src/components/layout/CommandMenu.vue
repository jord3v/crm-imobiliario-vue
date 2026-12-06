// Busca global (⌘K / Ctrl+K): navega para as páginas do CRM e executa
// ações rápidas. Abre com o atalho ou clicando no campo do header.
<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import { CalendarPlus, LogOut, Plus, Search } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Button } from '@/components/ui/button'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { Kbd, KbdGroup } from '@/components/ui/kbd'
import { useAuthStore } from '@/stores/auth'
import { NAV_ITEMS } from './nav'

const router = useRouter()
const auth = useAuthStore()
const open = ref(false)

useEventListener('keydown', (event: KeyboardEvent) => {
  if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault()
    open.value = !open.value
  }
})

const modifierKey = computed(() =>
  typeof navigator !== 'undefined' && navigator.userAgent.includes('Mac OS') ? '⌘' : 'Ctrl',
)

async function go(to: string): Promise<void> {
  open.value = false
  await router.push(to)
}

async function signOut(): Promise<void> {
  open.value = false
  await auth.logout()
  window.location.assign('/login')
}
</script>

<template>
  <div>
    <!-- Trigger no header (campo de busca no desktop, ícone no mobile) -->
    <button
      type="button"
      class="hidden h-8 cursor-pointer items-center justify-between gap-2 rounded-md border bg-background px-2 text-sm text-muted-foreground hover:bg-accent md:flex md:min-w-44"
      @click="open = true"
    >
      <span class="flex items-center gap-1.5">
        <Search class="size-4" />
        <span class="text-xs">Buscar...</span>
      </span>
      <KbdGroup>
        <Kbd>{{ modifierKey }}</Kbd>
        <Kbd>K</Kbd>
      </KbdGroup>
    </button>
    <Button variant="outline" size="icon" class="md:hidden" aria-label="Buscar" @click="open = true">
      <Search class="size-4" />
    </Button>

    <CommandDialog v-model:open="open">
      <CommandInput placeholder="Buscar página ou ação..." />
      <CommandList>
        <CommandEmpty>Nenhum resultado encontrado.</CommandEmpty>
        <CommandGroup heading="Páginas">
          <CommandItem
            v-for="item in NAV_ITEMS"
            :key="item.to"
            :value="`${item.label} ${item.to}`"
            @select="go(item.to)"
          >
            <component :is="item.icon" class="size-4" />
            {{ item.label }}
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Ações">
          <CommandItem value="Novo lead" @select="go('/leads')">
            <Plus class="size-4" /> Novo lead
          </CommandItem>
          <CommandItem value="Agendar visita" @select="go('/visits')">
            <CalendarPlus class="size-4" /> Agendar visita
          </CommandItem>
          <CommandItem value="Sair" @select="signOut">
            <LogOut class="size-4" /> Sair
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  </div>
</template>
