<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import Input from '@/components/ui/Input.vue'
import Label from '@/components/ui/Label.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

const form = reactive({ nome: '', email: '', senha: '' })
const erro = ref<string | null>(null)
const ok = ref(false)

async function criar(): Promise<void> {
  erro.value = null
  ok.value = false
  try {
    await auth.setup({ ...form })
    ok.value = true
    setTimeout(() => void router.push('/login'), 1200)
  } catch (e) {
    erro.value = e instanceof Error ? e.message : 'Falha ao criar a conta.'
  }
}
</script>

<template>
  <div class="flex min-h-[80vh] items-center justify-center px-4 py-10">
    <Card class="w-full max-w-md p-6 sm:p-8">
      <h1 class="text-xl font-bold text-slate-900">
        Primeiro acesso — <span class="text-blue-600">Administrador</span>
      </h1>
      <p class="mt-1 text-sm text-slate-500">
        Crie a conta de administrador do CRM. Isso só funciona uma vez: depois que o primeiro
        usuário existe, o primeiro acesso fica bloqueado.
      </p>

      <form class="mt-6 space-y-4" @submit.prevent="criar">
        <div class="space-y-2">
          <Label for="nome">Nome</Label>
          <Input id="nome" v-model="form.nome" placeholder="Seu nome" autocomplete="name" />
        </div>
        <div class="space-y-2">
          <Label for="email">E-mail</Label>
          <Input id="email" v-model="form.email" type="email" placeholder="voce@exemplo.com" autocomplete="email" />
        </div>
        <div class="space-y-2">
          <Label for="senha">Senha (ao menos 8 caracteres)</Label>
          <Input
            id="senha"
            v-model="form.senha"
            type="password"
            placeholder="Crie uma senha forte"
            autocomplete="new-password"
          />
        </div>
        <p v-if="erro" class="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {{ erro }}
        </p>
        <p
          v-if="ok"
          class="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700"
        >
          Conta criada! Redirecionando para o login…
        </p>
        <Button
          type="submit"
          class="w-full"
          :disabled="auth.carregando || !form.nome || !form.email || form.senha.length < 8"
        >
          {{ auth.carregando ? 'Criando…' : 'Criar conta de administrador' }}
        </Button>
      </form>

      <p class="mt-6 text-center text-sm text-slate-500">
        Já tem conta?
        <RouterLink to="/login" class="font-medium text-blue-600 hover:underline">Entrar</RouterLink>
      </p>
    </Card>
  </div>
</template>
