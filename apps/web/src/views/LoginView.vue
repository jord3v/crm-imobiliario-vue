<script setup lang="ts">
import { TriangleAlert } from 'lucide-vue-next'
import { reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const form = reactive({ email: '', password: '' })
const error = ref<string | null>(null)

async function signIn(): Promise<void> {
  error.value = null
  try {
    await auth.login({ ...form })
    const next = typeof route.query.next === 'string' ? route.query.next : '/'
    await router.push(next)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Falha ao entrar.'
  }
}
</script>

<template>
  <div class="flex min-h-[80vh] items-center justify-center px-4 py-10">
    <Card class="w-full max-w-md">
      <CardHeader>
        <CardTitle class="text-xl">
          CRM <span class="text-primary">Imobiliário</span>
        </CardTitle>
        <CardDescription>Entre com seu e-mail e senha para continuar.</CardDescription>
      </CardHeader>
      <CardContent>
        <form class="space-y-4" @submit.prevent="signIn">
          <div class="space-y-2">
            <Label for="email">E-mail</Label>
            <Input id="email" v-model="form.email" type="email" placeholder="voce@exemplo.com" autocomplete="email" />
          </div>
          <div class="space-y-2">
            <Label for="password">Senha</Label>
            <Input
              id="password"
              v-model="form.password"
              type="password"
              placeholder="Sua senha"
              autocomplete="current-password"
            />
          </div>
          <Alert v-if="error" variant="destructive">
            <TriangleAlert />
            <AlertDescription>{{ error }}</AlertDescription>
          </Alert>
          <Button type="submit" class="w-full" :disabled="auth.loading || !form.email || !form.password">
            {{ auth.loading ? 'Entrando…' : 'Entrar' }}
          </Button>
        </form>

        <p class="mt-6 text-center text-sm text-muted-foreground">
          Primeiro acesso?
          <RouterLink to="/setup" class="font-medium text-primary hover:underline">
            Criar conta de administrador
          </RouterLink>
        </p>
      </CardContent>
    </Card>
  </div>
</template>
