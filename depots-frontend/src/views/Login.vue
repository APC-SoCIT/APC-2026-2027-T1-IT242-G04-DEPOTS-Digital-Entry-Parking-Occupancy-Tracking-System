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
    const res = await fetch(`${import.meta.env.VITE_API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apc_id: apcId.value,
        password: password.value,
        role: role.value,
      }),
    })

    const data = await res.json()

    if (!res.ok) {
      error.value = data.message || 'Invalid credentials.'
      return
    }

    // Store JWT and user info
    localStorage.setItem('depots_token', data.token)
    localStorage.setItem('depots_user', JSON.stringify(data.user))

    // Redirect based on role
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