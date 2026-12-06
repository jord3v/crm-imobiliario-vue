<script setup lang="ts">
import { TriangleAlert } from 'lucide-vue-next'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

defineProps<{ loading: boolean; error: string | null }>()
const emit = defineEmits<{ (e: 'retry'): void }>()
</script>

<template>
  <div v-if="loading" class="space-y-3" aria-label="Carregando dados">
    <Skeleton class="h-10 w-full" />
    <Skeleton class="h-24 w-full" />
  </div>
  <Alert v-else-if="error" variant="destructive">
    <TriangleAlert />
    <AlertTitle>Não foi possível carregar os dados da API.</AlertTitle>
    <AlertDescription class="flex flex-wrap items-center gap-3">
      <span>{{ error }}</span>
      <Button variant="outline" size="sm" @click="emit('retry')">Tentar novamente</Button>
    </AlertDescription>
  </Alert>
</template>
