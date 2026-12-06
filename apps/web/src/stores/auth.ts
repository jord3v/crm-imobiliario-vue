import type { AuthResponse, LoginInput, SetupInput, User } from '@crm/shared'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api, readToken, saveToken } from '@/lib/api'

/**
 * Auth store — JWT token in localStorage (`crm_token`) and the logged-in
 * user. The token goes in `Authorization: Bearer` on every call (see
 * lib/api.ts); on 401 the session is cleared and the user goes back to login.
 */
export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(readToken())
  const user = ref<User | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  const isAuthenticated = computed(() => token.value !== null)

  async function login(input: LoginInput): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const res = await api.post<AuthResponse>('/api/auth/login', input)
      token.value = res.token
      user.value = res.user
      saveToken(res.token)
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Falha ao entrar.'
      throw e
    } finally {
      loading.value = false
    }
  }

  async function setup(input: SetupInput): Promise<void> {
    loading.value = true
    error.value = null
    try {
      await api.post<{ user: User }>('/api/auth/setup', input)
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Falha ao criar a conta.'
      throw e
    } finally {
      loading.value = false
    }
  }

  /** Validates the stored token and loads the user (GET /api/auth/me). */
  async function me(): Promise<boolean> {
    if (!token.value) return false
    try {
      const res = await api.get<{ user: User }>('/api/auth/me')
      user.value = res.user
      return true
    } catch {
      token.value = null
      user.value = null
      saveToken(null)
      return false
    }
  }

  async function logout(): Promise<void> {
    try {
      if (token.value) await api.post('/api/auth/logout', {})
    } catch {
      // log out locally even if the API fails (logout is stateless)
    }
    token.value = null
    user.value = null
    saveToken(null)
  }

  function clearLocalSession(): void {
    token.value = null
    user.value = null
    saveToken(null)
  }

  return { token, user, loading, error, isAuthenticated, login, setup, me, logout, clearLocalSession }
})
