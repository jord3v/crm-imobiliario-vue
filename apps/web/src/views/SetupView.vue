<script setup lang="ts">
import { CircleCheck, TriangleAlert } from 'lucide-vue-next'
import { reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

const form = reactive({ name: '', email: '', password: '' })
const error = ref<string | null>(null)
const done = ref(false)

async function createAccount(): Promise<void> {
  error.value = null
  done.value = false
  try {
    await auth.setup({ ...form })
    done.value = true
    setTimeout(() => void router.push('/login'), 1200)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Falha ao criar a conta.'
  }
}
</script>

<template>
  <div class="flex min-h-[80vh] items-center justify-center px-4 py-10">
    <Card class="w-full max-w-md">
      <CardHeader>
        <CardTitle class="text-xl">
          Primeiro acesso — <span class="text-primary">Administrador</span>
        </CardTitle>
        <CardDescription>
          Crie a conta de administrador do CRM. Isso só funciona uma vez: depois que o primeiro
          usuário existe, o primeiro acesso fica bloqueado.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form class="space-y-4" @submit.prevent="createAccount">
          <div class="space-y-2">
            <Label for="name">Nome</Label>
            <Input id="name" v-model="form.name" placeholder="Seu nome" autocomplete="name" />
          </div>
          <div class="space-y-2">
            <Label for="email">E-mail</Label>
            <Input id="email" v-model="form.email" type="email" placeholder="voce@exemplo.com" autocomplete="email" />
          </div>
          <div class="space-y-2">
            <Label for="password">Senha (ao menos 8 caracteres)</Label>
            <Input
              id="password"
              v-model="form.password"
              type="password"
              placeholder="Crie uma senha forte"
              autocomplete="new-password"
            />
          </div>
          <Alert v-if="error" variant="destructive">
            <TriangleAlert />
            <AlertDescription>{{ error }}</AlertDescription>
          </Alert>
          <Alert v-if="done">
            <CircleCheck />
            <AlertDescription>Conta criada! Redirecionando para o login…</AlertDescription>
          </Alert>
          <Button
            type="submit"
            class="w-full"
            :disabled="auth.loading || !form.name || !form.email || form.password.length < 8"
          >
            {{ auth.loading ? 'Criando…' : 'Criar conta de administrador' }}
          </Button>
        </form>

        <p class="mt-6 text-center text-sm text-muted-foreground">
          Já tem conta?
          <RouterLink to="/login" class="font-medium text-primary hover:underline">Entrar</RouterLink>
        </p>
      </CardContent>
    </Card>
  </div>
</template>
