<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import Input from '@/components/ui/Input.vue'
import Label from '@/components/ui/Label.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const form = reactive({ email: '', senha: '' })
const erro = ref<string | null>(null)

async function entrar(): Promise<void> {
  erro.value = null
  try {
    await auth.login({ ...form })
    const next = typeof route.query.next === 'string' ? route.query.next : '/'
    await router.push(next)
  } catch (e) {
    erro.value = e instanceof Error ? e.message : 'Falha ao entrar.'
  }
}
</script>

<template>
  <div class="flex min-h-[80vh] items-center justify-center px-4 py-10">
    <Card class="w-full max-w-md p-6 sm:p-8">
      <h1 class="text-xl font-bold text-slate-900">
        CRM <span class="text-blue-600">Imobiliário</span>
      </h1>
      <p class="mt-1 text-sm text-slate-500">Entre com seu e-mail e senha para continuar.</p>

      <form class="mt-6 space-y-4" @submit.prevent="entrar">
        <div class="space-y-2">
          <Label for="email">E-mail</Label>
          <Input id="email" v-model="form.email" type="email" placeholder="voce@exemplo.com" autocomplete="email" />
        </div>
        <div class="space-y-2">
          <Label for="senha">Senha</Label>
          <Input
            id="senha"
            v-model="form.senha"
            type="password"
            placeholder="Sua senha"
            autocomplete="current-password"
          />
        </div>
        <p v-if="erro" class="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {{ erro }}
        </p>
        <Button type="submit" class="w-full" :disabled="auth.carregando || !form.email || !form.senha">
          {{ auth.carregando ? 'Entrando…' : 'Entrar' }}
        </Button>
      </form>

      <p class="mt-6 text-center text-sm text-slate-500">
        Primeiro acesso?
        <RouterLink to="/setup" class="font-medium text-blue-600 hover:underline">
          Criar conta de administrador
        </RouterLink>
      </p>
    </Card>
  </div>
</template>
