<template>
  <div class="min-h-screen bg-gradient-to-br from-[#1a3b5c] to-[#0f2338] flex items-center justify-center p-6">
    <div class="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden">
      <!-- Header -->
      <div class="bg-[#1a3b5c] text-white p-6">
        <h1 class="text-2xl font-bold">BMO Registration</h1>
        <p class="text-slate-300 text-sm">Submit your request to access the DEPOTS system</p>
      </div>

      <!-- Form -->
      <form @submit.prevent="handleRegister" class="p-8 space-y-5">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
          <input
            v-model="fullName"
            type="text"
            placeholder="e.g. Juan Dela Cruz"
            class="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
          />
        </div>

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
          :disabled="loading"
          class="w-full bg-[#1a3b5c] text-white font-semibold py-2 rounded-lg hover:bg-[#15304a] transition disabled:opacity-50"
        >
          {{ loading ? 'Submitting...' : 'Submit Registration Request' }}
        </button>

        <!-- Success message -->
        <p v-if="success" class="text-green-600 text-sm text-center font-medium">
          ✅ Your request has been submitted. Please wait for admin approval.
        </p>

        <!-- Error message -->
        <p v-if="error" class="text-red-500 text-sm text-center">{{ error }}</p>
      </form>

      <!-- Footer links -->
      <div class="px-8 pb-6 text-center space-y-2">
        <router-link to="/login" class="block text-sm text-[#1a3b5c] font-medium hover:underline">
          Already have an account? Sign in
        </router-link>
        <router-link to="/" class="block text-sm text-gray-500 hover:text-[#1a3b5c]">
          ← Back to Public Display
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const fullName = ref('')
const apcId = ref('')
const password = ref('')
const role = ref('bmo')
const error = ref('')
const success = ref(false)
const loading = ref(false)

const handleRegister = async () => {
  error.value = ''
  success.value = false

  if (!fullName.value || !apcId.value || !password.value) {
    error.value = 'Please fill in all fields.'
    return
  }

  loading.value = true

  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: fullName.value,
        apc_id: parseInt(apcId.value),
        password: password.value,
        role: role.value,
      }),
    })

    const data = await res.json()

    if (!res.ok) {
      error.value = data.message || 'Registration failed.'
      return
    }

    success.value = true
    fullName.value = ''
    apcId.value = ''
    password.value = ''
    role.value = 'bmo'
  } catch (err) {
    error.value = 'Server error. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>