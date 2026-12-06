import type { AuthResponse, LoginInput, SetupInput, Usuario } from '@crm/shared'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api, guardarToken, lerToken } from '@/lib/api'

/**
 * Store de autenticação — token JWT em localStorage (`crm_token`) e o
 * usuário logado. O token vai em `Authorization: Bearer` em toda chamada
 * (ver lib/api.ts); em 401 a sessão é limpa e o usuário volta ao login.
 */
export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(lerToken())
  const usuario = ref<Usuario | null>(null)
  const carregando = ref(false)
  const erro = ref<string | null>(null)

  const autenticado = computed(() => token.value !== null)

  async function login(input: LoginInput): Promise<void> {
    carregando.value = true
    erro.value = null
    try {
      const res = await api.post<AuthResponse>('/api/auth/login', input)
      token.value = res.token
      usuario.value = res.usuario
      guardarToken(res.token)
    } catch (e) {
      erro.value = e instanceof Error ? e.message : 'Falha ao entrar.'
      throw e
    } finally {
      carregando.value = false
    }
  }

  async function setup(input: SetupInput): Promise<void> {
    carregando.value = true
    erro.value = null
    try {
      await api.post<{ usuario: Usuario }>('/api/auth/setup', input)
    } catch (e) {
      erro.value = e instanceof Error ? e.message : 'Falha ao criar a conta.'
      throw e
    } finally {
      carregando.value = false
    }
  }

  /** Valida o token guardado e carrega o usuário (GET /api/auth/me). */
  async function me(): Promise<boolean> {
    if (!token.value) return false
    try {
      const res = await api.get<{ usuario: Usuario }>('/api/auth/me')
      usuario.value = res.usuario
      return true
    } catch {
      token.value = null
      usuario.value = null
      guardarToken(null)
      return false
    }
  }

  async function logout(): Promise<void> {
    try {
      if (token.value) await api.post('/api/auth/logout', {})
    } catch {
      // sair localmente mesmo se a API falhar (logout é stateless)
    }
    token.value = null
    usuario.value = null
    guardarToken(null)
  }

  function limparSessaoLocal(): void {
    token.value = null
    usuario.value = null
    guardarToken(null)
  }

  return { token, usuario, carregando, erro, autenticado, login, setup, me, logout, limparSessaoLocal }
})
