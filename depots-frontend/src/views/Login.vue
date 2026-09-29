<template>
  <div class="min-h-screen bg-gradient-to-br from-[#1a3b5c] to-[#0f2338] flex items-center justify-center p-6">
    <div class="w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row">

      <!-- Left Panel - Branding -->
      <div class="md:w-1/2 bg-[#1a3b5c] text-white p-10 flex flex-col justify-between">
        <div>
          <h1 class="text-4xl font-bold mb-2">DEPOTS</h1>
          <p class="text-slate-300 text-sm mb-6">Basement Entry & Parking Occupancy Tracking System</p>
          <div class="space-y-3 text-sm text-slate-200">
            <p>✓ Real-time slot monitoring</p>
            <p>✓ RFID-based entry</p>
            <p>✓ AI-powered occupancy detection</p>
            <p>✓ Live analytics dashboard</p>
          </div>
        </div>
        <p class="text-xs text-slate-400 mt-8">DEPOTS v2.1 – Building Management Office</p>
      </div>

      <!-- Right Panel - Login Form -->
      <div class="md:w-1/2 p-10 flex flex-col justify-center">
        <h2 class="text-2xl font-bold text-[#1a3b5c] mb-2">Administrator Sign In</h2>
        <p class="text-sm text-gray-500 mb-6">Real-time visibility for basement parking</p>

        <form @submit.prevent="handleLogin" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">APC ID</label>
            <input v-model="apcId" type="text" placeholder="e.g. 202300214"
              class="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input v-model="password" type="password" placeholder="Enter password"
              class="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <select v-model="role"
              class="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]">
              <option value="bmo">BMO Admin</option>
              <option value="head">BMO Head Admin</option>
            </select>
          </div>

          <button type="submit" :disabled="loading"
            class="w-full bg-[#1a3b5c] text-white font-semibold py-2 rounded-lg hover:bg-[#15304a] transition disabled:opacity-50">
            {{ loading ? 'Signing in...' : 'Sign In' }}
          </button>
        </form>

        <p v-if="error" class="text-red-500 text-sm mt-4 text-center">{{ error }}</p>

        <div class="mt-6 text-center space-y-2">
          <router-link to="/register-bmo" class="block text-sm text-[#1a3b5c] font-medium hover:underline">
            Don't have an account? Register here
          </router-link>
          <router-link to="/" class="block text-sm text-gray-500 hover:text-[#1a3b5c]">
            ← Back to Public Display
          </router-link>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const apcId = ref('')
const password = ref('')
const role = ref('bmo')
const error = ref('')
const loading = ref(false)

const handleLogin = async () => {
  error.value = ''

  if (!apcId.value || !password.value) {
    error.value = 'Please enter your APC ID and password.'
    return
  }

  loading.value = true

  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apc_id: parseInt(apcId.value),
        password: password.value,
      }),
    })

    const data = await res.json()

    if (!res.ok) {
      error.value = data.message || 'Invalid credentials.'
      return
    }

    localStorage.setItem('depots_token', data.token)
    localStorage.setItem('depots_user', JSON.stringify(data.user))

    if (data.user.role === 'head') {
      router.push('/head-dashboard')
    } else {
      router.push('/dashboard')
    }
  } catch (err) {
    error.value = 'Server error. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>
