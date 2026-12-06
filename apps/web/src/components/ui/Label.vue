<script setup lang="ts">
import { cn } from '@/lib/utils'
</script>

<template>
  <label :class="cn('text-sm font-medium leading-none text-slate-900', $attrs.class as string)">
    <slot />
  </label>
</template>
