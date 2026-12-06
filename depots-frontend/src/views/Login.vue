<template>
  <div class="min-h-screen bg-gradient-to-br from-[#1a3b5c] to-[#0f2338] flex items-center justify-center p-6">
    <div class="w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row">
      <div class="md:w-1/2 bg-[#1a3b5c] text-white p-10 flex flex-col justify-between">
        <div>
          <h1 class="text-4xl font-bold mb-2">DEPOTS</h1>
          <p class="text-slate-300 text-sm mb-6">Basement Entry & Parking Occupancy Tracking System</p>
          <div class="space-y-3 text-sm text-slate-200">
            <p>Real-time slot monitoring</p>
            <p>RFID-based entry</p>
            <p>AI-powered occupancy detection</p>
            <p>Live analytics dashboard</p>
          </div>
        </div>
        <p class="text-xs text-slate-400 mt-8">DEPOTS v2.2 - Building Management Office</p>
      </div>
      <div class="md:w-1/2 p-10 flex flex-col justify-center">
        <h2 class="text-2xl font-bold text-[#1a3b5c] mb-2">Sign In</h2>
        <p class="text-sm text-gray-500 mb-6">Access your DEPOTS account</p>

        <!-- Lockout Banner -->
        <div v-if="isLockedOut" class="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-center">
          <p class="text-xs text-red-600 font-semibold">Account temporarily locked due to multiple failed login attempts.</p>
          <p class="text-sm font-bold text-red-700 mt-1">Try again in {{ lockoutTimer }}s</p>
        </div>

        <form @submit.prevent="handleLogin" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">APC ID</label>
            <input
              v-model="apcId"
              type="text"
              placeholder="e.g. APC-2024-001"
              :disabled="isLockedOut"
              class="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c] disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <div class="relative flex items-center">
              <input
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                placeholder="Enter password"
                :disabled="isLockedOut"
                class="w-full border border-gray-300 rounded-lg pl-4 pr-12 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c] disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
              <button
                type="button"
                @click="showPassword = !showPassword"
                :disabled="isLockedOut"
                class="absolute right-1 top-1/2 -translate-y-1/2 min-h-11 min-w-11 flex items-center justify-center text-gray-500 hover:text-[#1a3b5c] transition focus:outline-none"
                :aria-label="showPassword ? 'Hide password' : 'Show password'"
              >
                <!-- Eye Open Icon -->
                <svg v-if="showPassword" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                <!-- Eye Slash Icon -->
                <svg v-else class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858-5.908a10.007 10.007 0 014.122-.963c4.478 0 8.268 2.943 9.542 7a9.97 9.97 0 01-2.079 3.867M15 12a3 3 0 11-6 0 3 3 0 016 0zm6 6L3 3" />
                </svg>
              </button>
            </div>
          </div>
          <button
            type="submit"
            :disabled="loading || isLockedOut"
            class="w-full bg-[#1a3b5c] text-white font-semibold py-2 rounded-lg hover:bg-[#15304a] transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ loading ? 'Signing in...' : (isLockedOut ? `Locked (${lockoutTimer}s)` : 'Sign In') }}
          </button>
        </form>
        <p v-if="error" class="text-red-500 text-sm mt-4 text-center">{{ error }}</p>
        <div class="mt-6 text-center space-y-2">
          <router-link to="/register" class="block text-sm text-[#1a3b5c] font-medium hover:underline">Don't have an account? Register here</router-link>
          <router-link to="/" class="block text-sm text-gray-500 hover:text-[#1a3b5c]">Back to Public Display</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const apcId = ref('')
const password = ref('')
const showPassword = ref(false)
const error = ref('')
const loading = ref(false)

// Cooldown / Lockout states
const isLockedOut = ref(false)
const lockoutTimer = ref(0)
let countdownInterval = null

const startLockoutTimer = (seconds) => {
  isLockedOut.value = true
  lockoutTimer.value = seconds

  if (countdownInterval) clearInterval(countdownInterval)
  countdownInterval = setInterval(() => {
    lockoutTimer.value -= 1
    if (lockoutTimer.value <= 0) {
      clearInterval(countdownInterval)
      isLockedOut.value = false
      error.value = ''
    }
  }, 1000)
}

const handleLogin = async () => {
  error.value = ''
  if (isLockedOut.value) return

  if (!apcId.value || !password.value) {
    error.value = 'Please enter your APC ID and password.'
    return
  }
  loading.value = true
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apc_id: apcId.value, password: password.value }),
    })
    const data = await res.json()

    if (res.status === 429 || data.retry_after) {
      const waitSeconds = data.retry_after || 120
      startLockoutTimer(waitSeconds)
      error.value = data.message || `Too many failed attempts. Please try again in ${waitSeconds} seconds.`
      return
    }

    if (!res.ok) {
      error.value = data.message || 'Invalid credentials.'
      return
    }

    localStorage.setItem('depots_token', data.token)
    localStorage.setItem('depots_user', JSON.stringify(data.user))
    const type = data.user.user_type
    if (type === 'bmo_admin') router.push('/bmo-admin-dashboard')
    else if (type === 'bmo_user') router.push('/bmo-user-dashboard')
    else if (type === 'guard') router.push('/guard-display')
    else router.push('/dashboard')
  } catch (err) {
    error.value = 'Server error. Please try again.'
  } finally {
    loading.value = false
  }
}

onUnmounted(() => {
  if (countdownInterval) clearInterval(countdownInterval)
})
</script>