import { createRouter, createWebHistory } from 'vue-router'
import Landing from '../views/Landing.vue'
import Login from '../views/Login.vue'
import Dashboard from '../views/Dashboard.vue'
import Registration from '../views/Registration.vue'
import Analytics from '../views/Analytics.vue'
import GuardDisplay from '../views/GuardDisplay.vue'
import VisitorTablet from '../views/VisitorTablet.vue'
import RegisterBMO from '../views/RegisterBMO.vue'       // NEW
import HeadDashboard from '../views/HeadDashboard.vue'    // NEW

const routes = [
  { path: '/', name: 'Landing', component: Landing },
  { path: '/login', name: 'Login', component: Login },
  { path: '/register-bmo', name: 'RegisterBMO', component: RegisterBMO },        // NEW
  { path: '/dashboard', name: 'Dashboard', component: Dashboard },
  { path: '/registration', name: 'Registration', component: Registration },
  { path: '/analytics', name: 'Analytics', component: Analytics },
  { path: '/guard-display', name: 'GuardDisplay', component: GuardDisplay },
  { path: '/visitor-tablet', name: 'VisitorTablet', component: VisitorTablet },
  { path: '/head-dashboard', name: 'HeadDashboard', component: HeadDashboard },  // NEW
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router