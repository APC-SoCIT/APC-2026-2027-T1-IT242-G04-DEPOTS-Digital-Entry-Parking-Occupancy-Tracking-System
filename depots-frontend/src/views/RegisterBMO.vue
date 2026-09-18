<template>
  <div class="min-h-screen bg-gradient-to-br from-[#1a3b5c] to-[#0f2338] flex items-center justify-center p-6">

    <div class="w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row">

      <!-- Left Panel -->
      <div class="md:w-2/5 bg-[#1a3b5c] text-white p-10 flex flex-col justify-between">
        <div>
          <h1 class="text-3xl font-bold mb-2">DEPOTS</h1>
          <p class="text-slate-300 text-sm mb-6">BMO Registration</p>
          <div class="space-y-3 text-sm text-slate-200">
            <p>✓ Register your BMO account</p>
            <p>✓ Wait for approval from Sir Mervin Quilang</p>
            <p>✓ Once approved, you can sign in and manage parking</p>
          </div>
        </div>
        <p class="text-xs text-slate-400 mt-8">DEPOTS v2.1 – Building Management Office</p>
      </div>

      <!-- Right Panel -->
      <div class="md:w-3/5 p-10">
        <h2 class="text-2xl font-bold text-[#1a3b5c] mb-2">Create BMO Account</h2>
        <p class="text-sm text-gray-500 mb-6">All fields are required. Your account will be reviewed by the BMO Head Admin.</p>

        <form @submit.prevent="handleRegister" class="space-y-3">

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
              <input v-model="form.fullName" type="text" placeholder="Juan Dela Cruz"
                class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">APC ID Number</label>
              <input v-model="form.apcId" type="text" placeholder="APC-00214"
                class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">APC Email</label>
            <input v-model="form.email" type="email" placeholder="juan.delacruz@apc.edu.ph"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input v-model="form.password" type="password" placeholder="••••••••"
                class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
              <input v-model="form.confirmPassword" type="password" placeholder="••••••••"
                class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Role</label>
              <select v-model="form.role"
                class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]">
                <option value="">Select role</option>
                <option value="BMO Admin">BMO Admin</option>
                <option value="BMO Staff">BMO Staff</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Department</label>
              <input v-model="form.department" type="text" placeholder="Building Management Office"
                class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">APC ID Picture (Upload)</label>
            <input type="file" accept="image/*" @change="handleFileUpload"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
            <p v-if="form.idPictureName" class="text-xs text-green-600 mt-1">
              Uploaded: {{ form.idPictureName }}
            </p>
          </div>

          <button type="submit"
            class="w-full bg-[#1a3b5c] text-white font-semibold py-2 rounded-lg hover:bg-[#15304a] transition">
            Submit for Approval
          </button>

          <p v-if="message" :class="messageType === 'success' ? 'text-green-600' : 'text-red-500'" class="text-sm text-center">
            {{ message }}
          </p>
        </form>

        <div class="mt-6 text-center">
          <router-link to="/login" class="text-sm text-gray-500 hover:text-[#1a3b5c]">
            Already have an account? Sign In
          </router-link>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const form = ref({
  fullName: '',
  apcId: '',
  email: '',
  password: '',
  confirmPassword: '',
  role: '',
  department: '',
  idPictureName: '',
})

const message = ref('')
const messageType = ref('')

const handleFileUpload = (e) => {
  const file = e.target.files[0]
  if (file) {
    form.value.idPictureName = file.name
  }
}

const handleRegister = () => {
  message.value = ''
  messageType.value = ''

  if (!form.value.fullName || !form.value.apcId || !form.value.email || !form.value.password || !form.value.role) {
    message.value = 'Please fill in all required fields.'
    messageType.value = 'error'
    return
  }

  if (form.value.password !== form.value.confirmPassword) {
    message.value = 'Passwords do not match.'
    messageType.value = 'error'
    return
  }

  const pending = JSON.parse(localStorage.getItem('depots_pending_bmo') || '[]')
  pending.push({
    fullName: form.value.fullName,
    apcId: form.value.apcId,
    email: form.value.email,
    password: form.value.password,
    role: form.value.role,
    department: form.value.department,
    idPictureName: form.value.idPictureName,
    status: 'pending',
    submittedAt: new Date().toISOString(),
  })
  localStorage.setItem('depots_pending_bmo', JSON.stringify(pending))

  message.value = 'Registration submitted! Wait for approval from the BMO Head Admin.'
  messageType.value = 'success'

  form.value = {
    fullName: '',
    apcId: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: '',
    department: '',
    idPictureName: '',
  }
}
</script>