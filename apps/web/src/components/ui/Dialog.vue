<script setup lang="ts">
import { X } from 'lucide-vue-next'
import { cn } from '@/lib/utils'

const props = defineProps<{ open: boolean; title?: string }>()
const emit = defineEmits<{ (e: 'update:open', value: boolean): void }>()

function fechar() {
  emit('update:open', false)
}
</script>

<template>
  <Teleport to="body">
    <div v-if="props.open" class="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div class="absolute inset-0 bg-slate-900/50" @click="fechar" />
      <div
        :class="cn('relative w-full max-w-lg rounded-t-xl sm:rounded-xl bg-white p-6 shadow-lg max-h-[90vh] overflow-y-auto', $attrs.class as string)"
        role="dialog"
        aria-modal="true"
      >
        <div class="mb-4 flex items-start justify-between gap-4">
          <h2 v-if="title" class="text-lg font-semibold text-slate-900">{{ title }}</h2>
          <button type="button" class="rounded-md p-1 text-slate-500 hover:bg-slate-100" aria-label="Fechar" @click="fechar">
            <X class="h-5 w-5" />
          </button>
        </div>
        <slot />
      </div>
    </div>
  </Teleport>
</template>
