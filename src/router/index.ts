import { createRouter, createWebHistory } from 'vue-router'
import { routes } from 'vue-router/auto-routes'
import { registerAuthGuard } from './auth-guard'

const router = createRouter({
  history: createWebHistory(),
  routes,
})

registerAuthGuard(router)

export default router
