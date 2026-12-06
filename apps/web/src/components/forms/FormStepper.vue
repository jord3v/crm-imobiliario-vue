// Reusable step wizard indicator (shadcn style) used by every create/edit
// form in the CRM. Steps already reached are clickable; future steps are not.
<script setup lang="ts">
import { Check } from 'lucide-vue-next'
import { cn } from '@/lib/utils'

export interface StepperStep {
  id: string
  title: string
  hint?: string
}

const props = defineProps<{
  steps: StepperStep[]
  current: number
  /** Highest step index the user has reached (navigation allowed up to here). */
  maxReached: number
}>()
const emit = defineEmits<{ (e: 'go', index: number): void }>()

function go(index: number): void {
  if (index <= props.maxReached && index !== props.current) emit('go', index)
}
</script>

<template>
  <div>
    <!-- Mobile: compact "Passo X de N" + progress bar -->
    <div class="sm:hidden">
      <p class="text-sm font-medium">
        Passo {{ current + 1 }} de {{ steps.length }} — {{ steps[current]?.title }}
      </p>
      <p v-if="steps[current]?.hint" class="mt-0.5 text-xs text-muted-foreground">
        {{ steps[current]?.hint }}
      </p>
      <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          class="h-full rounded-full bg-primary transition-all"
          :style="{ width: `${((current + 1) / steps.length) * 100}%` }"
        />
      </div>
    </div>

    <!-- Desktop: full step list -->
    <ol class="hidden items-start sm:flex">
      <li
        v-for="(step, i) in steps"
        :key="step.id"
        class="flex min-w-0 flex-1 items-start"
        :class="{ 'cursor-pointer': i <= maxReached && i !== current }"
        @click="go(i)"
      >
        <div class="flex min-w-0 flex-col items-center gap-1.5 text-center">
          <span
            :class="
              cn(
                'flex size-8 shrink-0 items-center justify-center rounded-full border text-sm font-medium',
                i < current || i < maxReached
                  ? 'border-primary bg-primary text-primary-foreground'
                  : i === current
                    ? 'border-primary bg-background text-primary'
                    : 'border-border bg-background text-muted-foreground',
              )
            "
          >
            <Check v-if="i < current || (i < maxReached && i !== current)" class="size-4" />
            <template v-else>{{ i + 1 }}</template>
          </span>
          <span
            :class="
              cn(
                'max-w-28 truncate text-xs',
                i === current ? 'font-medium text-foreground' : 'text-muted-foreground',
              )
            "
            :title="step.title"
          >
            {{ step.title }}
          </span>
        </div>
        <div
          v-if="i < steps.length - 1"
          :class="cn('mx-2 mt-4 h-px flex-1', i < current ? 'bg-primary' : 'bg-border')"
        />
      </li>
    </ol>
  </div>
</template>
