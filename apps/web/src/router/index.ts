import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'dashboard', component: () => import('@/views/DashboardView.vue') },
    { path: '/leads', name: 'leads', component: () => import('@/views/LeadsView.vue') },
    { path: '/imoveis', name: 'imoveis', component: () => import('@/views/ImoveisView.vue') },
    { path: '/funil', name: 'funil', component: () => import('@/views/FunilView.vue') },
    { path: '/agenda', name: 'agenda', component: () => import('@/views/AgendaView.vue') },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { publica: true },
    },
    {
      path: '/setup',
      name: 'setup',
      component: () => import('@/views/SetupView.vue'),
      meta: { publica: true },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

// Guarda: todas as rotas exigem autenticação, exceto /login e /setup.
// Quem está logado e abre /login vai para o dashboard.
router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (to.meta.publica) {
    if (to.name === 'login' && auth.autenticado) return '/'
    return true
  }
  if (!auth.autenticado) return { name: 'login', query: { next: to.fullPath } }
  if (!auth.usuario) {
    const ok = await auth.me()
    if (!ok) return { name: 'login', query: { next: to.fullPath } }
  }
  return true
})

export default router
