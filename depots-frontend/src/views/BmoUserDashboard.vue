<template>
  <div class="min-h-screen bg-slate-100 flex flex-col">

    <!-- Top Bar -->
    <header class="bg-[#1a3b5c] text-white py-4 px-6 shadow-md flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold">DEPOTS</h1>
        <p class="text-xs text-slate-300">BMO User Dashboard</p>
      </div>
      <div class="flex items-center gap-4">
        <button @click="showLogbookModal = true" class="text-sm bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600 transition">
          Generate Logbook
        </button>
        <span class="text-sm">Welcome, {{ currentUser.full_name || 'BMO User' }}!</span>
        <button @click="handleLogout" class="text-sm bg-white text-[#1a3b5c] px-3 py-1 rounded hover:bg-slate-200 transition">
          Logout
        </button>
      </div>
    </header>

    <main class="flex-1 p-6">

      <!-- TABS -->
      <div class="flex gap-4 mb-6">
        <button @click="activeTab = 'dashboard'" :class="['px-6 py-2 rounded-lg font-medium transition', activeTab === 'dashboard' ? 'bg-[#1a3b5c] text-white' : 'bg-white text-[#1a3b5c] hover:bg-gray-200']">
          Dashboard
        </button>
        <button @click="activeTab = 'logs'" :class="['px-6 py-2 rounded-lg font-medium transition', activeTab === 'logs' ? 'bg-[#1a3b5c] text-white' : 'bg-white text-[#1a3b5c] hover:bg-gray-200']">
          Vehicle Logs
        </button>
      </div>

      <!-- DASHBOARD TAB -->
      <div v-if="activeTab === 'dashboard'">
        <!-- Metrics -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div class="bg-white rounded-lg shadow p-4">
            <p class="text-sm text-gray-500">Total Slots</p>
            <p class="text-3xl font-bold text-[#1a3b5c]">{{ totalSlots }}</p>
          </div>
          <div class="bg-white rounded-lg shadow p-4">
            <p class="text-sm text-gray-500">Available</p>
            <p class="text-3xl font-bold text-green-600">{{ availableSlots }}</p>
          </div>
          <div class="bg-white rounded-lg shadow p-4">
            <p class="text-sm text-gray-500">Occupied</p>
            <p class="text-3xl font-bold text-red-600">{{ occupiedSlots }}</p>
          </div>
          <div class="bg-white rounded-lg shadow p-4">
            <p class="text-sm text-gray-500">Pending Approvals</p>
            <p class="text-3xl font-bold text-yellow-600">{{ pendingVehicles.length }}</p>
          </div>
        </div>

        <!-- Pending Vehicle Approvals -->
        <div class="bg-white rounded-lg shadow p-6 mb-6">
          <h2 class="text-lg font-semibold text-[#1a3b5c] mb-4">Pending Vehicle Registrations</h2>
          <div v-if="pendingVehicles.length === 0" class="text-gray-500 text-sm py-4 text-center">
            No pending vehicle registrations.
          </div>
          <table v-else class="w-full text-sm">
            <thead class="bg-slate-100 text-[#1a3b5c]">
              <tr>
                <th class="text-left px-3 py-2">Owner</th>
                <th class="text-left px-3 py-2">APC ID</th>
                <th class="text-left px-3 py-2">Plate</th>
                <th class="text-left px-3 py-2">Type</th>
                <th class="text-left px-3 py-2">OR/CR Document</th>
                <th class="text-left px-3 py-2">Submitted</th>
                <th class="text-left px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="v in pendingVehicles" :key="v.id" class="border-b">
                <td class="px-3 py-2 font-medium">{{ v.user?.full_name || '-' }}</td>
                <td class="px-3 py-2">{{ v.user?.apc_id || '-' }}</td>
                <td class="px-3 py-2 font-medium">{{ v.plate_number }}</td>
                <td class="px-3 py-2 capitalize">{{ v.vehicle_type }}</td>
                <td class="px-3 py-2">
                  <a v-if="v.or_cr_url" :href="v.or_cr_url" target="_blank" class="text-blue-600 text-xs underline hover:text-blue-800">View OR/CR</a>
                  <span v-else class="text-gray-400 text-xs">No file</span>
                </td>
                <td class="px-3 py-2 text-xs text-gray-500">{{ formatDate(v.created_at) }}</td>
                <td class="px-3 py-2 flex gap-2">
                  <button @click="approveVehicle(v.id)" class="bg-green-500 text-white px-3 py-1 rounded text-xs hover:bg-green-600">Approve</button>
                  <button @click="openRejectModal(v.id)" class="bg-red-500 text-white px-3 py-1 rounded text-xs hover:bg-red-600">Reject</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Slot Map + Recent Entries -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <!-- Live Slot Map with Popover -->
          <div class="lg:col-span-2 bg-white rounded-lg shadow p-4 relative">
            <h2 class="text-lg font-semibold text-[#1a3b5c] mb-3">Live Slot Map</h2>
            <div class="grid grid-cols-10 gap-2">
              <div
                v-for="slot in slots"
                :key="slot.id"
                @click="openSlotPopover(slot)"
                :class="{
                  'bg-green-500': slot.status === 'free' && !slot.is_unavailable,
                  'bg-red-500': slot.status === 'occupied',
                  'bg-gray-400': slot.status === 'unknown',
                  'bg-blue-500': slot.is_unavailable,
                }"
                class="h-10 rounded flex items-center justify-center text-white text-xs font-bold cursor-pointer hover:opacity-80 transition"
              >
                {{ slot.slot_label || slot.id }}
              </div>
            </div>
            <div class="flex gap-4 mt-4 text-sm">
              <span class="flex items-center gap-1"><span class="w-4 h-4 bg-green-500 rounded"></span> Free</span>
              <span class="flex items-center gap-1"><span class="w-4 h-4 bg-red-500 rounded"></span> Occupied</span>
              <span class="flex items-center gap-1"><span class="w-4 h-4 bg-blue-500 rounded"></span> Unavailable</span>
            </div>

            <!-- Slot Popover -->
            <div v-if="selectedSlot" class="absolute z-10 bg-white border border-gray-300 rounded-lg shadow-xl p-4 w-64" :style="{ top: popoverY + 'px', left: popoverX + 'px' }">
              <div class="flex justify-between items-start mb-2">
                <h3 class="font-bold text-[#1a3b5c]">Slot {{ selectedSlot.slot_label || selectedSlot.id }}</h3>
                <button @click="selectedSlot = null" class="text-gray-400 hover:text-gray-600">&times;</button>
              </div>
              <p class="text-xs text-gray-500 mb-3 capitalize">Status: {{ selectedSlot.is_unavailable ? 'Unavailable' : selectedSlot.status }}</p>
              
              <div v-if="selectedSlot.is_unavailable" class="mb-3">
                <p class="text-xs text-gray-600 font-medium">Reason: {{ selectedSlot.unavailable_reason }}</p>
                <button @click="clearOverride(selectedSlot.id)" class="mt-2 w-full bg-yellow-500 text-white text-xs py-1 rounded hover:bg-yellow-600">Clear Override</button>
              </div>
              <div v-else-if="selectedSlot.status === 'free'">
                <select v-model="unavailableReason" class="w-full border border-gray-300 rounded text-xs px-2 py-1 mb-2">
                  <option value="">Select Reason</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="reserved_event">Reserved Event</option>
                  <option value="other">Other</option>
                </select>
                <button @click="markUnavailable(selectedSlot.id)" :disabled="!unavailableReason" class="w-full bg-blue-500 text-white text-xs py-1 rounded hover:bg-blue-600 disabled:opacity-50">Mark Unavailable</button>
              </div>
            </div>
          </div>

          <!-- Recent Entries -->
          <div class="bg-white rounded-lg shadow p-4">
            <h2 class="text-lg font-semibold text-[#1a3b5c] mb-3">Recent Entries</h2>
            <ul class="divide-y divide-gray-200">
              <li v-for="entry in recentEntries" :key="entry.time" class="py-2 text-sm">
                <p class="font-medium">{{ entry.name }} <span class="text-gray-500 text-xs">({{ entry.role }})</span></p>
                <p class="text-gray-500 text-xs">{{ entry.time }} – {{ entry.plate }}</p>
              </li>
            </ul>
          </div>
        </div>

        <!-- Analytics -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="bg-white rounded-lg shadow p-4">
            <h2 class="text-lg font-semibold text-[#1a3b5c] mb-3">Peak Hours</h2>
            <div class="flex items-end gap-2 h-40">
              <div v-for="hour in peakHours" :key="hour.label" class="flex-1 flex flex-col items-center">
                <div :style="{ height: hour.value + '%' }" class="w-full bg-[#1a3b5c] rounded-t"></div>
                <p class="text-xs text-gray-500 mt-2">{{ hour.label }}</p>
              </div>
            </div>
          </div>
          <div class="bg-white rounded-lg shadow p-4">
            <h2 class="text-lg font-semibold text-[#1a3b5c] mb-3">User Type Breakdown</h2>
            <ul class="space-y-2 text-sm">
              <li v-for="user in userBreakdown" :key="user.label" class="flex justify-between">
                <span>{{ user.label }}</span>
                <span class="font-medium">{{ user.value }}%</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <!-- VEHICLE LOGS TAB (Task 7) -->
      <VehicleLogsTab v-if="activeTab === 'logs'" />

    </main>

    <!-- Logbook Modal (Existing) -->
    <div v-if="showLogbookModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
        <h2 class="text-xl font-bold text-[#1a3b5c] mb-4">Generate Printable Logbook</h2>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
            <input v-model="logbookStartDate" type="date" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">End Date</label>
            <input v-model="logbookEndDate" type="date" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Format</label>
            <div class="flex gap-4">
              <label class="flex items-center gap-2 text-sm"><input type="radio" value="pdf" v-model="logbookFormat" /> PDF</label>
              <label class="flex items-center gap-2 text-sm"><input type="radio" value="csv" v-model="logbookFormat" /> CSV</label>
            </div>
          </div>
          <p v-if="logbookMessage" class="text-sm text-center" :class="logbookError ? 'text-red-500' : 'text-green-600'">{{ logbookMessage }}</p>
        </div>
        <div class="flex gap-3 mt-6">
          <button @click="showLogbookModal = false" class="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg hover:bg-gray-300 transition">Cancel</button>
          <button @click="generateLogbook" :disabled="logbookLoading" class="flex-1 bg-[#1a3b5c] text-white py-2 rounded-lg hover:bg-[#15304a] transition disabled:opacity-50">
            {{ logbookLoading ? 'Generating...' : 'Generate & Download' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Rejection Modal (Task 1) -->
    <div v-if="showRejectModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
        <h2 class="text-xl font-bold text-red-600 mb-4">Reject Vehicle Registration</h2>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
            <select v-model="rejectForm.reason" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500">
              <option value="">Select a reason</option>
              <option value="Blurry OR/CR">Blurry OR/CR</option>
              <option value="Incorrect Plate Number">Incorrect Plate Number</option>
              <option value="Expired Document">Expired Document</option>
              <option value="Other">Other</option>
            </select>
            <p v-if="rejectForm.reason === '' && rejectError" class="text-xs text-red-500 mt-1">Rejection reason is required.</p>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Remarks *</label>
            <textarea v-model="rejectForm.remarks" rows="3" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500" placeholder="Explain why this is rejected..."></textarea>
            <p v-if="rejectForm.remarks === '' && rejectError" class="text-xs text-red-500 mt-1">Remarks are required.</p>
          </div>
        </div>
        <div class="flex gap-3 mt-6">
          <button @click="showRejectModal = false" class="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg hover:bg-gray-300 transition">Cancel</button>
          <button @click="confirmReject" :disabled="!rejectForm.reason || !rejectForm.remarks" class="flex-1 bg-red-500 text-white py-2 rounded-lg hover:bg-red-600 transition disabled:opacity-50">
            Confirm Rejection
          </button>
        </div>
      </div>
    </div>

    <!-- Toast Notification -->
    <div v-if="toast" class="fixed bottom-6 right-6 bg-[#1a3b5c] text-white px-6 py-3 rounded-lg shadow-lg">
      {{ toast }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import VehicleLogsTab from '../components/VehicleLogsTab.vue'

const router = useRouter()
const currentUser = ref({})
const pendingVehicles = ref([])
const toast = ref('')

// Tabs
const activeTab = ref('dashboard')

// Rejection Modal State
const showRejectModal = ref(false)
const rejectForm = ref({ id: '', reason: '', remarks: '' })
const rejectError = ref(false)

// Logbook modal state
const showLogbookModal = ref(false)
const logbookStartDate = ref('')
const logbookEndDate = ref('')
const logbookFormat = ref('pdf')
const logbookLoading = ref(false)
const logbookMessage = ref('')
const logbookError = ref(false)

// Slot Popover State
const selectedSlot = ref(null)
const popoverX = ref(0)
const popoverY = ref(0)
const unavailableReason = ref('')

// Slots
const slots = ref([])

const totalSlots = computed(() => slots.value.length)
const availableSlots = computed(() => slots.value.filter((s: any) => s.status === 'free' && !s.is_unavailable).length)
const occupiedSlots = computed(() => slots.value.filter((s: any) => s.status === 'occupied').length)

const recentEntries = [
  { time: '08:41', name: 'M. Santos', role: 'Faculty', plate: 'NBY 2214' },
  { time: '08:39', name: 'R. Dizon', role: 'Student', plate: 'ABK 8890' },
  { time: '08:36', name: 'L. Torres', role: 'Staff', plate: 'NDL 1123' },
  { time: '08:33', name: 'K. Ramos', role: 'Student', plate: 'GJT 4402' },
]

const peakHours = [
  { label: '7am', value: 40 }, { label: '8am', value: 90 }, { label: '9am', value: 70 },
  { label: '10am', value: 55 }, { label: '11am', value: 35 }, { label: '12pm', value: 25 }, { label: '1pm', value: 60 },
]

const userBreakdown = [
  { label: 'Faculty', value: 45 }, { label: 'Student', value: 30 }, { label: 'Visitor', value: 17 }, { label: 'Other', value: 8 },
]

const getToken = () => localStorage.getItem('depots_token')

const showToast = (msg: string) => {
  toast.value = msg
  setTimeout(() => { toast.value = '' }, 3000)
}

const fetchSlots = async () => {
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/slots`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
    if (res.ok) {
      const data = await res.json()
      slots.value = data
    }
  } catch (err) {
    console.error('Failed to fetch slots:', err)
  }
}

const fetchPending = async () => {
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/vehicles/pending`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
    if (res.ok) pendingVehicles.value = await res.json()
  } catch (err) {
    console.error('Failed to fetch pending vehicles:', err)
  }
}

const approveVehicle = async (id: string) => {
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/vehicles/${id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${getToken()}` },
    })
    if (res.ok) {
      showToast('Vehicle approved successfully.')
      await fetchPending()
    }
  } catch (err) {
    showToast('Failed to approve vehicle.')
  }
}

const openRejectModal = (id: string) => {
  rejectForm.value = { id, reason: '', remarks: '' }
  rejectError.value = false
  showRejectModal.value = true
}

const confirmReject = async () => {
  if (!rejectForm.value.reason || !rejectForm.value.remarks) {
    rejectError.value = true
    return
  }

  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/vehicles/${rejectForm.value.id}/reject`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${getToken()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        reason: rejectForm.value.reason,
        remarks: rejectForm.value.remarks
      }),
    })
    
    if (res.ok) {
      showToast('Vehicle registration rejected. User notified.')
      showRejectModal.value = false
      await fetchPending()
    } else {
      const data = await res.json()
      showToast(data.message || 'Failed to reject.')
    }
  } catch (err) {
    showToast('Failed to reject vehicle.')
  }
}

const openSlotPopover = (slot: any) => {
  selectedSlot.value = slot
  unavailableReason.value = ''
  // Position popover near the clicked slot (simplified)
  popoverX.value = 20
  popoverY.value = 20
}

const markUnavailable = async (id: string) => {
  if (!unavailableReason.value) return
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/slots/${id}/unavailable`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${getToken()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reason: unavailableReason.value }),
    })
    if (res.ok) {
      showToast('Slot marked as unavailable.')
      selectedSlot.value = null
      await fetchSlots()
    }
  } catch (err) {
    showToast('Failed to update slot.')
  }
}

const clearOverride = async (id: string) => {
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/slots/${id}/clear-override`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${getToken()}` },
    })
    if (res.ok) {
      showToast('Slot override cleared.')
      selectedSlot.value = null
      await fetchSlots()
    }
  } catch (err) {
    showToast('Failed to clear override.')
  }
}

const generateLogbook = async () => {
  logbookMessage.value = ''
  logbookError.value = false
  if (!logbookStartDate.value || !logbookEndDate.value) {
    logbookError.value = true
    logbookMessage.value = 'Please select both start and end dates.'
    return
  }
  if (logbookStartDate.value > logbookEndDate.value) {
    logbookError.value = true
    logbookMessage.value = 'Start date must be before end date.'
    return
  }
  logbookLoading.value = true
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/reports/logbook`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${getToken()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        start_date: logbookStartDate.value,
        end_date: logbookEndDate.value,
        format: logbookFormat.value,
      }),
    })
    if (!res.ok) {
      const err = await res.json()
      logbookError.value = true
      logbookMessage.value = err.message || 'Failed to generate logbook.'
      return
    }
    const blob = await res.blob()
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `DEPOTS_Logbook_${logbookStartDate.value}_to_${logbookEndDate.value}.${logbookFormat.value}`
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.URL.revokeObjectURL(url)
    logbookMessage.value = 'Logbook generated and downloaded successfully.'
    setTimeout(() => { showLogbookModal.value = false; logbookMessage.value = ''; }, 2000)
  } catch (err) {
    logbookError.value = true
    logbookMessage.value = 'Server error. Please try again.'
  } finally {
    logbookLoading.value = false
  }
}

const handleLogout = () => {
  localStorage.removeItem('depots_token')
  localStorage.removeItem('depots_user')
  router.push('/login')
}

const formatDate = (dateStr: string) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString()
}

onMounted(() => {
  const stored = localStorage.getItem('depots_user')
  if (stored) currentUser.value = JSON.parse(stored)
  fetchPending()
  fetchSlots()
})
</script>