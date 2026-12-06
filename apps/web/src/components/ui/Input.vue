<script setup lang="ts">
import { cn } from '@/lib/utils'

defineProps<{ modelValue?: string | number; type?: string; placeholder?: string }>()
const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>()
</script>

<template>
  <input
    :type="type ?? 'text'"
    :value="modelValue"
    :placeholder="placeholder"
    :class="cn('flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50', $attrs.class as string)"
    @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
  />
</template>
