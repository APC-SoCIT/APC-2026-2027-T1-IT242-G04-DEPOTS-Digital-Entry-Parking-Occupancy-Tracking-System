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
            <input
              v-model="apcId"
              type="text"
              placeholder="e.g. APC-00214"
              class="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input
              v-model="password"
              type="password"
              placeholder="Enter password"
              class="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <select
              v-model="role"
              class="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
            >
              <option value="bmo">BMO Admin</option>
              <option value="head">BMO Head Admin</option>
            </select>
          </div>

          <button
            type="submit"
            class="w-full bg-[#1a3b5c] text-white font-semibold py-2 rounded-lg hover:bg-[#15304a] transition"
          >
            Sign In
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

const handleLogin = () => {
  error.value = ''

  if (!apcId.value || !password.value) {
    error.value = 'Please enter your APC ID and password.'
    return
  }

  if (role.value === 'head') {
    // Mock: Head Admin uses special credentials
    router.push('/head-dashboard')
    return
  }

  // Mock: check localStorage for approved BMO accounts
  const approved = JSON.parse(localStorage.getItem('depots_approved_bmo') || '[]')
  const match = approved.find(
    (a) => a.apcId === apcId.value && a.password === password.value
  )

  if (match) {
    localStorage.setItem('depots_current_user', JSON.stringify(match))
    router.push('/dashboard')
  } else {
    // For prototype: allow login if no accounts registered yet
    if (approved.length === 0) {
      router.push('/dashboard')
    } else {
      error.value = 'Account not found or not yet approved.'
    }
  }
}
</script>