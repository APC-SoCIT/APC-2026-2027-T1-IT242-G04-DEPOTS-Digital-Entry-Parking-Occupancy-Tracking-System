<template>
  <div class="min-h-screen bg-gradient-to-br from-[#1a3b5c] to-[#0f2338] flex items-center justify-center p-6">
    <div class="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden">
      <div class="bg-[#1a3b5c] text-white p-6">
        <h1 class="text-2xl font-bold">DEPOTS Registration</h1>
        <p class="text-slate-300 text-sm">Create your account</p>
      </div>
      <form @submit.prevent="handleRegister" class="p-8 space-y-5">

        <!-- Upload first, so the AI can fill in the fields -->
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

          <!-- AI Message -->
          <p v-if="aiStatus === 'Scanning ID...'" class="text-xs text-blue-500 mt-1">{{ aiMessage }}</p>
          <p v-if="aiStatus === 'verified'" class="text-xs text-green-600 mt-1 font-medium">{{ aiMessage }}</p>
          <p v-if="aiStatus === 'warning'" class="text-xs text-yellow-600 mt-1 font-medium">{{ aiMessage }}</p>
          <p v-if="aiStatus === 'error'" class="text-xs text-red-500 mt-1">{{ aiMessage }}</p>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
          <input v-model="fullName" type="text" placeholder="e.g. Juan Dela Cruz" class="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">APC ID</label>
          <input v-model="apcId" type="text" placeholder="e.g. APC-2024-001" class="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">APC Email <span class="text-red-500">*</span></label>
          <input v-model="email" type="email" placeholder="e.g. juan@apc.edu.ph" class="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Password</label>
          <div class="relative flex items-center">
            <input
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              placeholder="Enter password"
              class="w-full border border-gray-300 rounded-lg pl-4 pr-12 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
            />
            <button
              type="button"
              @click="showPassword = !showPassword"
              class="absolute right-1 top-1/2 -translate-y-1/2 min-h-11 min-w-11 flex items-center justify-center text-gray-500 hover:text-[#1a3b5c] transition focus:outline-none"
              :aria-label="showPassword ? 'Hide password' : 'Show password'"
            >
              <svg v-if="showPassword" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              <svg v-else class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858-5.908a10.007 10.007 0 014.122-.963c4.478 0 8.268 2.943 9.542 7a9.97 9.97 0 01-2.079 3.867M15 12a3 3 0 11-6 0 3 3 0 016 0zm6 6L3 3" />
              </svg>
            </button>
          </div>
          <p class="text-xs text-gray-500 mt-1">Must be 8+ chars with 1 uppercase, 1 lowercase, 1 number, and 1 special character.</p>
        </div>

        <div class="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-800">
          <p>All new accounts require BMO Admin approval. The BMO Admin will verify your APC ID and assign your role before you can log in.</p>
        </div>

        <!-- PRIVACY CHECKBOX -->
        <div class="flex items-start pt-2">
          <input 
            type="checkbox" 
            id="privacy" 
            v-model="agreedToPrivacy"
            class="mt-1 mr-3 h-4 w-4 text-[#1a3b5c] focus:ring-[#1a3b5c] border-gray-300 rounded cursor-pointer"
          />
          <label for="privacy" class="text-sm text-gray-700 leading-snug cursor-pointer">
            I agree to the 
            <a href="#" @click.prevent="showPrivacyModal = true" class="text-[#1a3b5c] font-semibold underline hover:text-[#15304a]">
              Data Privacy Notice
            </a> 
            and understand how my information will be collected, stored, and used.
          </label>
        </div>

        <button 
          type="submit" 
          :disabled="loading || !agreedToPrivacy" 
          class="w-full bg-[#1a3b5c] text-white font-semibold py-2 rounded-lg hover:bg-[#15304a] transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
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

    <!-- PRIVACY MODAL -->
    <PrivacyModal :isOpen="showPrivacyModal" @close="showPrivacyModal = false" />
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import Tesseract from 'tesseract.js'
import PrivacyModal from '@/components/PrivacyModal.vue'
import { useNotify } from '../composables/useNotify'

const notify = useNotify()
const fullName = ref('')
const apcId = ref('')
const email = ref('')
const password = ref('')
const showPassword = ref(false)
const idFile = ref(null)
const error = ref('')
const success = ref(false)
const successMessage = ref('')
const loading = ref(false)

watch(error, (v) => { if (v) notify.error(v) })
watch(successMessage, (v) => { if (v) notify.success(v) })

const agreedToPrivacy = ref(false)
const showPrivacyModal = ref(false)

const aiStatus = ref('')
const aiMessage = ref('')

const NOT_NAME_WORDS = [
  'ASIA', 'PACIFIC', 'COLLEGE', 'STUDENT', 'FACULTY', 'EMPLOYEE', 'STAFF',
  'IDENTIFICATION', 'CARD', 'VALID', 'UNTIL', 'PROGRAM', 'COURSE', 'SCHOOL',
  'SCHOOLOF', 'INFORMATION', 'TECHNOLOGY', 'COMPUTER', 'SCIENCE', 'ENGINEERING',
  'BUSINESS', 'MANAGEMENT', 'MAKATI', 'PHILIPPINES', 'APC', 'ID', 'NO',
]

const toTitleCase = (str) =>
  str.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase())

const extractName = (text) => {
  const lines = text
    .split('\n')
    .map((l) => l.replace(/[^A-Za-z,.\-\s]/g, '').replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 6)

  const candidates = lines.filter((line) => {
    const words = line.toUpperCase().replace(/[,.]/g, '').split(' ')
    if (words.length < 2 || words.length > 5) return false
    if (words.some((w) => w.length < 2)) return false
    if (words.some((w) => NOT_NAME_WORDS.includes(w))) return false
    return true
  })

  if (candidates.length === 0) return ''
  const best = candidates.sort((a, b) => b.length - a.length)[0]
  return toTitleCase(best.replace(/\s+,/g, ',').trim())
}

const extractApcId = (text) => {
  const upper = text.toUpperCase()
  const match =
    upper.match(/\bAPC[-\s]?\d{4}[-\s]?\d{3,6}\b/) ||
    upper.match(/\b\d{4}[-\s]?\d{4,7}\b/) ||
    upper.match(/\b\d{2}[-\s]?\d{4,7}[-\s]?\d{0,3}\b/)
  return match ? match[0].replace(/\s+/g, '-') : ''
}

const handleFileUpload = async (event) => {
  const file = event.target.files[0]
  if (!file) return

  const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png']
  const maxSize = 10 * 1024 * 1024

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
  aiMessage.value = ''

  if (file.type === 'application/pdf') {
    aiStatus.value = 'warning'
    aiMessage.value = 'AI scan works on images only. Please fill in the fields manually.'
    return
  }

  aiStatus.value = 'Scanning ID...'
  aiMessage.value = 'Scanning ID... please wait'

  try {
    const { data: { text } } = await Tesseract.recognize(file, 'eng')

    const foundName = extractName(text)
    const foundId = extractApcId(text)
    const filled = []

    if (foundName) {
      fullName.value = foundName
      filled.push('Full Name')
    }
    if (foundId) {
      apcId.value = foundId
      filled.push('APC ID')
    }

    if (filled.length > 0) {
      aiStatus.value = 'verified'
      aiMessage.value = `AI filled: ${filled.join(' and ')}. Please double-check them.`
    } else {
      aiStatus.value = 'warning'
      aiMessage.value = 'AI could not read your name or APC ID. Please fill in manually.'
    }
  } catch (err) {
    console.error('OCR Error:', err)
    aiStatus.value = 'error'
    aiMessage.value = 'AI could not scan the document. Please fill in manually.'
  }
}

const handleRegister = async () => {
  error.value = ''
  success.value = false

  if (!fullName.value || !apcId.value || !password.value) {
    error.value = 'Please fill in all required fields.'
    return
  }

  if (!email.value) {
    error.value = 'Please enter your APC email.'
    return
  }
  
  if (!email.value.endsWith('@apc.edu.ph')) {
    error.value = 'Please use your official APC email (@apc.edu.ph).'
    return
  }

  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_\-+=])[A-Za-z\d@$!%*?&#^()_\-+=]{8,}$/;
  if (!passwordRegex.test(password.value)) {
    error.value = 'Password must be at least 8 characters long and include an uppercase letter, a lowercase letter, a number, and a special character.';
    return
  }

  if (!idFile.value) {
    error.value = 'Please upload your APC ID for verification.'
    return
  }

  if (!agreedToPrivacy.value) {
    error.value = 'You must agree to the Data Privacy Notice to register.'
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
    aiStatus.value = ''
    aiMessage.value = ''
    agreedToPrivacy.value = false
  } catch (err) {
    error.value = 'Server error. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>