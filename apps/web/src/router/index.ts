import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'dashboard', component: () => import('@/views/DashboardView.vue') },
    { path: '/leads', name: 'leads', component: () => import('@/views/LeadsView.vue') },
    { path: '/imoveis', name: 'imoveis', component: () => import('@/views/ImoveisView.vue') },
    { path: '/funil', name: 'funil', component: () => import('@/views/FunilView.vue') },
    { path: '/agenda', name: 'agenda', component: () => import('@/views/AgendaView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

export default router
