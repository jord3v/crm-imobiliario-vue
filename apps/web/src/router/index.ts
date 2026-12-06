import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'dashboard', component: () => import('@/views/DashboardView.vue') },
    { path: '/leads', name: 'leads', component: () => import('@/views/LeadsView.vue') },
    { path: '/leads/new', name: 'leads-new', component: () => import('@/views/LeadFormView.vue') },
    { path: '/leads/:id/edit', name: 'leads-edit', component: () => import('@/views/LeadFormView.vue') },
    { path: '/properties', name: 'properties', component: () => import('@/views/PropertiesView.vue') },
    { path: '/properties/new', name: 'properties-new', component: () => import('@/views/PropertyFormView.vue') },
    { path: '/properties/:id/edit', name: 'properties-edit', component: () => import('@/views/PropertyFormView.vue') },
    { path: '/deals', name: 'deals', component: () => import('@/views/FunnelView.vue') },
    { path: '/deals/new', name: 'deals-new', component: () => import('@/views/DealFormView.vue') },
    { path: '/deals/:id/edit', name: 'deals-edit', component: () => import('@/views/DealFormView.vue') },
    { path: '/visits', name: 'visits', component: () => import('@/views/AgendaView.vue') },
    { path: '/visits/new', name: 'visits-new', component: () => import('@/views/VisitFormView.vue') },
    { path: '/visits/:id/edit', name: 'visits-edit', component: () => import('@/views/VisitFormView.vue') },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { public: true },
    },
    {
      path: '/setup',
      name: 'setup',
      component: () => import('@/views/SetupView.vue'),
      meta: { public: true },
    },
    // Legacy Portuguese paths redirect to the new English ones.
    { path: '/imoveis', redirect: '/properties' },
    { path: '/funil', redirect: '/deals' },
    { path: '/agenda', redirect: '/visits' },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

// Guard: every route requires authentication, except /login and /setup.
// A logged-in user opening /login goes to the dashboard.
router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (to.meta.public) {
    if (to.name === 'login' && auth.isAuthenticated) return '/'
    return true
  }
  if (!auth.isAuthenticated) return { name: 'login', query: { next: to.fullPath } }
  if (!auth.user) {
    const ok = await auth.me()
    if (!ok) return { name: 'login', query: { next: to.fullPath } }
  }
  return true
})

export default router
