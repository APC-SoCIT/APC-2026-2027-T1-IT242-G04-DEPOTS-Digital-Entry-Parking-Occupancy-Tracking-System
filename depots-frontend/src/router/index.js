import { createRouter, createWebHashHistory } from 'vue-router'
import Login from '../views/Login.vue'
import Register from '../views/Register.vue'
import Dashboard from '../views/Dashboard.vue'
import Registration from '../views/Registration.vue'
import Analytics from '../views/Analytics.vue'
import GuardDisplay from '../views/GuardDisplay.vue'
import VisitorTablet from '../views/VisitorTablet.vue'
import HeadDashboard from '../views/HeadDashboard.vue'
import BmoUserDashboard from '../views/BmoUserDashboard.vue'

const routes = [
  { path: '/', redirect: '/login' },
  { path: '/login', name: 'Login', component: Login },
  { path: '/register', name: 'Register', component: Register },
  { path: '/dashboard', name: 'Dashboard', component: Dashboard },
  { path: '/registration', name: 'Registration', component: Registration },
  { path: '/analytics', name: 'Analytics', component: Analytics },
  { path: '/guard-display', name: 'GuardDisplay', component: GuardDisplay },
  { path: '/visitor-tablet', name: 'VisitorTablet', component: VisitorTablet },
  { path: '/bmo-user-dashboard', name: 'BmoUserDashboard', component: BmoUserDashboard },
  { path: '/bmo-admin-dashboard', name: 'HeadDashboard', component: HeadDashboard },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

export default router
