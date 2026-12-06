<script setup lang="ts">
// Thin wrapper around the official shadcn-vue Select, for the filter and
// form selects used across the app. Options always include an "all" entry
// when `allLabel` is given; the model value is 'all' in that case.
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export type SelectOption = { value: string; label: string }

withDefaults(
  defineProps<{
    modelValue: string
    placeholder?: string
    allLabel?: string
    options: SelectOption[]
  }>(),
  { placeholder: 'Selecionar', allLabel: undefined },
)
const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>()

function onSelect(value: unknown): void {
  emit('update:modelValue', typeof value === 'string' ? value : 'all')
}
</script>

<template>
  <Select :model-value="modelValue" @update:model-value="onSelect">
    <SelectTrigger class="w-full">
      <SelectValue :placeholder="placeholder" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem v-if="allLabel" value="all">{{ allLabel }}</SelectItem>
      <SelectItem v-for="option in options" :key="option.value" :value="option.value">
        {{ option.label }}
      </SelectItem>
    </SelectContent>
  </Select>
</template>
