import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router'

const base = import.meta.env.BASE_URL

export const router = createRouter({
  history: base === './' ? createWebHashHistory() : createWebHistory(base),
  routes: [{ path: '/', name: 'home', component: () => import('@/views/home/HomeView.vue') }],
})
