<template>
  <div class="min-h-screen bg-slate-900 text-white flex flex-col">

    <!-- Top Bar -->
    <header class="bg-[#0f2338] py-4 px-6 shadow-md flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold">DEPOTS</h1>
        <p class="text-xs text-slate-400">Guard Display — Level 1</p>
      </div>
      <div class="flex items-center gap-4">
        <span class="text-sm">Welcome, {{ currentUser.full_name || 'Guard' }}!</span>
        <button @click="handleLogout" class="text-sm bg-white text-[#0f2338] px-3 py-1 rounded hover:bg-slate-200 transition">
          Logout
        </button>
      </div>
    </header>

    <main class="flex-1 p-6">

      <!-- SIMULATION BOX (For Testing) -->
      <div class="mb-6 p-4 bg-yellow-900 bg-opacity-40 border border-yellow-600 rounded-lg shadow-sm">
        <p class="text-sm text-yellow-300 font-bold mb-2">🛠️ Hardware Simulation (For Testing Only)</p>
        <div class="flex gap-3">
          <input v-model="simCardUid" type="text" placeholder="Enter Card UID (e.g., 12345678)" class="flex-1 border border-yellow-600 rounded-lg px-4 py-2 text-sm text-black focus:outline-none focus:ring-2 focus:ring-yellow-500" />
          <button @click="simulateTap" class="bg-yellow-500 text-black px-6 py-2 rounded-lg text-sm font-bold hover:bg-yellow-400 transition">
            Simulate Gate Tap
          </button>
        </div>
      </div>

      <!-- Metrics -->
      <div class="grid grid-cols-3 gap-4 mb-6">
        <div class="bg-[#1a3b5c] rounded-lg shadow p-4 text-center">
          <p class="text-sm text-slate-300">Total Slots</p>
          <p class="text-4xl font-bold">{{ totalSlots }}</p>
        </div>
        <div class="bg-[#1a3b5c] rounded-lg shadow p-4 text-center">
          <p class="text-sm text-slate-300">Available</p>
          <p class="text-4xl font-bold text-green-400">{{ availableSlots }}</p>
        </div>
        <div class="bg-[#1a3b5c] rounded-lg shadow p-4 text-center">
          <p class="text-sm text-slate-300">Occupied</p>
          <p class="text-4xl font-bold text-red-400">{{ occupiedSlots }}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">

        <!-- Slot Map -->
        <div class="lg:col-span-2 bg-[#1a3b5c] rounded-lg shadow p-4">
          <h2 class="text-lg font-semibold mb-3">Basement Slot Map — Level 1</h2>
          <div class="grid grid-cols-10 gap-2">
            <div
              v-for="slot in slots"
              :key="slot.id"
              :class="{
                'bg-green-500': slot.status === 'free',
                'bg-red-500': slot.status === 'occupied',
                'bg-gray-500': slot.status === 'unknown',
              }"
              class="h-12 rounded flex items-center justify-center text-white text-sm font-bold"
            >
              {{ slot.id }}
            </div>
          </div>
          <div class="flex gap-4 mt-4 text-sm">
            <span class="flex items-center gap-1"><span class="w-4 h-4 bg-green-500 rounded"></span> Free</span>
            <span class="flex items-center gap-1"><span class="w-4 h-4 bg-red-500 rounded"></span> Occupied</span>
            <span class="flex items-center gap-1"><span class="w-4 h-4 bg-gray-500 rounded"></span> Unknown</span>
          </div>
        </div>

        <!-- Visitor Registration -->
        <div class="bg-[#1a3b5c] rounded-lg shadow p-4">
          <h2 class="text-lg font-semibold mb-3">Log Arriving Visitor</h2>
          <form @submit.prevent="handleRegisterVisitor" class="space-y-3">
            <div>
              <label class="block text-xs text-slate-300 mb-1">Visitor Name</label>
              <input v-model="visitorForm.name" type="text" placeholder="e.g. Juan Dela Cruz"
                class="w-full bg-[#0f2338] border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white" />
            </div>
            <div>
              <label class="block text-xs text-slate-300 mb-1">Plate Number</label>
              <input v-model="visitorForm.plate_number" type="text" placeholder="e.g. ABC 1234"
                class="w-full bg-[#0f2338] border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white" />
            </div>
            <div>
              <label class="block text-xs text-slate-300 mb-1">Purpose</label>
              <select v-model="visitorForm.purpose"
                class="w-full bg-[#0f2338] border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white">
                <option value="">Select purpose</option>
                <option value="Meeting">Meeting</option>
                <option value="Delivery">Delivery</option>
                <option value="Guest">Guest</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <button type="submit" :disabled="visitorLoading"
              class="w-full bg-white text-[#0f2338] font-semibold py-2 rounded-lg hover:bg-slate-200 transition disabled:opacity-50">
              {{ visitorLoading ? 'Submitting...' : 'Give Temporary Card' }}
            </button>
            <p v-if="visitorError" class="text-red-400 text-xs text-center">{{ visitorError }}</p>
            <p v-if="visitorSuccess" class="text-green-400 text-xs text-center">{{ visitorSuccess }}</p>
          </form>
          <p class="text-xs text-slate-400 mt-3 text-center">Card is for barrier access only — no data stored on the card.</p>
        </div>

      </div>

      <!-- Recently Given Cards -->
      <div class="bg-[#1a3b5c] rounded-lg shadow p-4 mt-6">
        <h2 class="text-lg font-semibold mb-3">Recently Given Cards</h2>

        <p v-if="recentVisitors.length === 0" class="text-slate-400 text-sm py-4 text-center">
          No visitors registered yet.
        </p>

        <ul v-else class="divide-y divide-slate-700">
          <li v-for="v in recentVisitors" :key="v.id" class="py-3 flex justify-between items-center">
            <div>
              <p class="font-medium">{{ v.name }}</p>
              <p class="text-xs text-slate-400">{{ v.plate_number }} — {{ v.purpose }}</p>
              <p class="text-xs text-slate-500">{{ formatTime(v.entry_time) }}</p>
            </div>
            <div class="flex items-center gap-3">
              <span
                :class="v.card_returned ? 'bg-green-600' : 'bg-yellow-600'"
                class="text-xs px-3 py-1 rounded text-white font-medium"
              >
                {{ v.card_returned ? 'Returned' : 'Active' }}
              </span>
              <button
                v-if="!v.card_returned"
                @click="returnCard(v.id)"
                class="bg-white text-[#0f2338] text-xs px-3 py-1 rounded hover:bg-slate-200 transition font-medium"
              >
                Return Card
              </button>
            </div>
          </li>
        </ul>

        <p class="text-xs text-slate-400 mt-3 text-right">Total active: {{ activeCards }}</p>
      </div>

    </main>

    <!-- GATE TAP POPUP MODAL -->
    <div v-if="showPopup" class="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50">
      <div class="bg-white rounded-xl shadow-2xl p-8 max-w-lg w-full text-center border-t-8 border-green-500 transform transition-all scale-100">
        <h2 class="text-3xl font-bold text-green-600 mb-2">ACCESS GRANTED</h2>
        <p class="text-gray-500 mb-6">Please proceed to park.</p>
        
        <div class="bg-gray-100 rounded-lg p-4 mb-6">
          <p class="text-2xl font-bold text-[#1a3b5c]">{{ popupData.full_name }}</p>
          <p class="text-lg font-medium text-gray-700 capitalize">{{ formatRole(popupData.role) }}</p>
          <p class="text-sm text-gray-500 mt-2">APC ID: {{ popupData.apc_id }}</p>
        </div>

        <div class="border-t border-gray-300 pt-4">
          <p class="text-sm text-gray-500">Vehicle Plate</p>
          <p class="text-4xl font-black text-[#1a3b5c]">{{ popupData.plate_number }}</p>
          <p class="text-sm font-medium text-gray-700 capitalize">{{ popupData.vehicle_type }}</p>
        </div>
      </div>
    </div>

    <!-- Toast -->
    <div v-if="toast" class="fixed bottom-6 right-6 bg-white text-[#0f2338] px-6 py-3 rounded-lg shadow-lg font-medium">
      {{ toast }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const currentUser = ref({})
const recentVisitors = ref([])
const visitorForm = ref({ name: '', plate_number: '', purpose: '' })
const visitorError = ref('')
const visitorSuccess = ref('')
const visitorLoading = ref(false)
const toast = ref('')

// POPUP & SIMULATION STATES
const showPopup = ref(false)
const popupData = ref({})
const simCardUid = ref('')

const slots = ref(
  Array.from({ length: 50 }, (_, i) => ({
    id: i + 1,
    status: Math.random() > 0.4 ? 'occupied' : 'free',
  }))
)

const totalSlots = computed(() => slots.value.length)
const availableSlots = computed(() => slots.value.filter(s => s.status === 'free').length)
const occupiedSlots = computed(() => slots.value.filter(s => s.status === 'occupied').length)
const activeCards = computed(() => recentVisitors.value.filter(v => !v.card_returned).length)

const getToken = () => localStorage.getItem('depots_token')

const showToast = (msg) => {
  toast.value = msg
  setTimeout(() => { toast.value = '' }, 3000)
}

// SIMULATION LOGIC
const simulateTap = async () => {
  if (!simCardUid.value) {
    alert("Please enter a card UID.")
    return
  }

  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/rfid/gate-tap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cardUid: simCardUid.value })
    })

    const data = await res.json()
    
    if (res.ok && data.valid) {
      popupData.value = data.user
      showPopup.value = true
      simCardUid.value = ''
      
      // Hide popup after 4 seconds
      setTimeout(() => {
        showPopup.value = false
      }, 4000)
    } else {
      alert(data.message || 'Invalid or Unregistered Card')
    }
  } catch (err) {
    console.error(err)
    alert('Error connecting to backend')
  }
}

const formatRole = (role) => {
  if (!role) return 'N/A'
  if (role === 'bmo_user') return 'BMO User'
  if (role === 'guard') return 'Security Guard'
  return role
}

const handleRegisterVisitor = async () => {
  visitorError.value = ''
  visitorSuccess.value = ''

  if (!visitorForm.value.name || !visitorForm.value.plate_number || !visitorForm.value.purpose) {
    visitorError.value = 'Please fill in all fields.'
    return
  }

  visitorLoading.value = true

  try {
    const newVisitor = {
      id: Date.now().toString(),
      name: visitorForm.value.name,
      plate_number: visitorForm.value.plate_number,
      purpose: visitorForm.value.purpose,
      entry_time: new Date().toISOString(),
      card_returned: false,
    }
    recentVisitors.value.unshift(newVisitor)
    visitorSuccess.value = 'Temporary card issued successfully.'
    showToast('Visitor registered.')
    visitorForm.value = { name: '', plate_number: '', purpose: '' }
  } catch (err) {
    visitorError.value = 'Failed to register visitor.'
  } finally {
    visitorLoading.value = false
  }
}

const returnCard = (id) => {
  const visitor = recentVisitors.value.find(v => v.id === id)
  if (visitor) {
    visitor.card_returned = true
    showToast('Card returned.')
  }
}

const handleLogout = () => {
  localStorage.removeItem('depots_token')
  localStorage.removeItem('depots_user')
  router.push('/login')
}

const formatTime = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

onMounted(() => {
  const stored = localStorage.getItem('depots_user')
  if (stored) currentUser.value = JSON.parse(stored)
})
</script>