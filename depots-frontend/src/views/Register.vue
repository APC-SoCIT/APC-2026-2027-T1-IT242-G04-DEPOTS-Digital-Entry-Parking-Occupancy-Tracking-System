<template>
  <div class="min-h-screen bg-gradient-to-br from-[#1a3b5c] to-[#0f2338] flex items-center justify-center p-6">
    <div class="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden">
      <div class="bg-[#1a3b5c] text-white p-6">
        <h1 class="text-2xl font-bold">DEPOTS Registration</h1>
        <p class="text-slate-300 text-sm">Create your account</p>
      </div>
      <form @submit.prevent="handleRegister" class="p-8 space-y-5">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
          <input v-model="fullName" type="text" placeholder="e.g. Juan Dela Cruz" class="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">APC ID</label>
          <input v-model="apcId" type="text" placeholder="e.g. APC-2024-001" class="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Email (optional)</label>
          <input v-model="email" type="email" placeholder="e.g. juan@apc.edu.ph" class="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Password</label>
          <input v-model="password" type="password" placeholder="Enter password" class="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">I am a...</label>
          <select v-model="userType" class="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]">
            <option value="student">Student</option>
            <option value="faculty">Faculty</option>
            <option value="staff">Staff</option>
            <option value="guard">Security Guard</option>
            <option value="bmo_user">BMO User</option>
          </select>
        </div>
        <div class="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-800">
          <p v-if="['student','faculty','staff'].includes(userType)">Instant approval. You can log in immediately after registering.</p>
          <p v-else>Pending approval. Your account needs BMO Admin approval before you can log in.</p>
        </div>
        <button type="submit" :disabled="loading" class="w-full bg-[#1a3b5c] text-white font-semibold py-2 rounded-lg hover:bg-[#15304a] transition disabled:opacity-50">
          {{ loading ? 'Submitting...' : 'Create Account' }}
        </button>
        <p v-if="success" class="text-green-600 text-sm text-center font-medium">{{ successMessage }}</p>
        <p v-if="error" class="text-red-500 text-sm text-center">{{ error }}</p>
      </form>
      <div class="px-8 pb-6 text-center space-y-2">
        <router-link to="/login" class="block text-sm text-[#1a3b5c] font-medium hover:underline">Already have an account? Sign in</router-link>
        <router-link to="/" class="block text-sm text-gray-500 hover:text-[#1a3b5c]">Back to Public Display</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const fullName = ref('')
const apcId = ref('')
const email = ref('')
const password = ref('')
const userType = ref('student')
const error = ref('')
const success = ref(false)
const successMessage = ref('')
const loading = ref(false)

const handleRegister = async () => {
  error.value = ''
  success.value = false
  if (!fullName.value || !apcId.value || !password.value) {
    error.value = 'Please fill in all required fields.'
    return
  }
  loading.value = true
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: fullName.value,
        apc_id: apcId.value,
        email: email.value || null,
        password: password.value,
        user_type: userType.value,
      }),
    })
    const data = await res.json()
    if (!res.ok) {
      error.value = data.message || 'Registration failed.'
      return
    }
    success.value = true
    successMessage.value = data.message
    fullName.value = ''
    apcId.value = ''
    email.value = ''
    password.value = ''
    userType.value = 'student'
  } catch (err) {
    error.value = 'Server error. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>
