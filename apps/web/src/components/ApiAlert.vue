<script setup lang="ts">
import Button from '@/components/ui/Button.vue'

defineProps<{ carregando: boolean; erro: string | null }>()
const emit = defineEmits<{ (e: 'tentar-novamente'): void }>()
</script>

<template>
  <div v-if="carregando" class="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
    Carregando dados da API…
  </div>
  <div v-else-if="erro" class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
    <p class="font-medium">Não foi possível carregar os dados da API.</p>
    <p class="mt-1">{{ erro }}</p>
    <Button variant="outline" size="sm" class="mt-3 bg-white" @click="emit('tentar-novamente')">Tentar novamente</Button>
  </div>
</template>
