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
          <label class="block text-sm font-medium text-gray-700 mb-1">Upload APC ID <span class="text-red-500">*</span></label>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            @change="handleFileUpload"
            class="w-full border border-gray-300 rounded-lg px-4 py-2 file:mr-4 file:py-1 file:px-3 file:rounded file:border-0 file:bg-[#1a3b5c] file:text-white file:text-sm file:cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
          />
          <p class="text-xs text-gray-500 mt-1">Accepted: PDF, JPG, PNG · Max 10MB</p>
          <p v-if="idFile" class="text-xs text-green-600 mt-1">Selected: {{ idFile.name }}</p>
        </div>
        <div class="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-800">
          <p>All new accounts require BMO Admin approval. The BMO Admin will verify your APC ID and assign your role before you can log in.</p>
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
const idFile = ref(null)
const error = ref('')
const success = ref(false)
const successMessage = ref('')
const loading = ref(false)

const handleFileUpload = (event) => {
  const file = event.target.files[0]
  if (!file) return

  const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png']
  const maxSize = 10 * 1024 * 1024 // 10MB

  if (!allowedTypes.includes(file.type)) {
    error.value = 'Invalid file type. Only PDF, JPG, and PNG are allowed.'
    idFile.value = null
    event.target.value = ''
    return
  }

  if (file.size > maxSize) {
    error.value = 'File size exceeds 10MB limit.'
    idFile.value = null
    event.target.value = ''
    return
  }

  error.value = ''
  idFile.value = file
}

const handleRegister = async () => {
  error.value = ''
  success.value = false

  if (!fullName.value || !apcId.value || !password.value) {
    error.value = 'Please fill in all required fields.'
    return
  }

  if (!idFile.value) {
    error.value = 'Please upload your APC ID for verification.'
    return
  }

  loading.value = true
  try {
    const formData = new FormData()
    formData.append('full_name', fullName.value)
    formData.append('apc_id', apcId.value)
    formData.append('email', email.value || '')
    formData.append('password', password.value)
    formData.append('id_file', idFile.value)

    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/register`, {
      method: 'POST',
      body: formData,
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
    idFile.value = null
  } catch (err) {
    error.value = 'Server error. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>