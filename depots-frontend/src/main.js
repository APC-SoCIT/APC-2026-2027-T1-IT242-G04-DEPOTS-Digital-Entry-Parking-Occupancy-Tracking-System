import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import App from './App.vue'
import './style.css'

console.log('🚀 Starting app...')

const app = createApp(App)
console.log('✅ App created')

app.use(createPinia())
console.log('✅ Pinia installed')

app.use(router)
console.log('✅ Router installed')

router.isReady().then(() => {
  console.log('✅ Router ready, mounting...')
  app.mount('#app')
  console.log('✅ App mounted')
}).catch((err) => {
  console.error('❌ Router failed:', err)
})

router.onError((error) => {
  console.error('❌ Router error:', error)
})
