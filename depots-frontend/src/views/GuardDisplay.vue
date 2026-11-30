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

    <!-- PARKING FULL banner -->
    <div
      v-if="isParkingFull"
      class="bg-red-600 text-white text-center py-4 px-6 font-black text-3xl tracking-widest animate-pulse"
    >
      PARKING FULL — ENTRY BLOCKED
    </div>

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
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div class="bg-[#1a3b5c] rounded-lg shadow p-4 text-center">
          <p class="text-sm text-slate-300">Total Slots</p>
          <p class="text-4xl font-bold">{{ summary.total }}</p>
        </div>
        <div class="bg-[#1a3b5c] rounded-lg shadow p-4 text-center">
          <p class="text-sm text-slate-300">Available</p>
          <p class="text-4xl font-bold text-green-400">{{ summary.available }}</p>
        </div>
        <div class="bg-[#1a3b5c] rounded-lg shadow p-4 text-center">
          <p class="text-sm text-slate-300">Occupied</p>
          <p class="text-4xl font-bold text-red-400">{{ summary.occupied }}</p>
        </div>
        <div class="bg-[#1a3b5c] rounded-lg shadow p-4 text-center">
          <p class="text-sm text-slate-300">Unavailable</p>
          <p class="text-4xl font-bold text-blue-400">{{ summary.unavailable }}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">

        <!-- Slot Map -->
        <div class="lg:col-span-2 bg-[#1a3b5c] rounded-lg shadow p-4">
          <h2 class="text-lg font-semibold mb-3">Basement Slot Map — Level 1</h2>

          <p v-if="slotsError" class="text-red-300 text-sm mb-2">{{ slotsError }}</p>
          <p v-if="slotsLoading" class="text-slate-300 text-sm">Loading slots...</p>
          <p v-else-if="slots.length === 0 && !slotsError" class="text-slate-300 text-sm">
            No slots found. Seed the parking_slots table first.
          </p>

          <div class="grid grid-cols-10 gap-2">
            <button
              v-for="slot in slots"
              :key="slot.id"
              type="button"
              @click="openPopover(slot, $event)"
              :class="slotClass(slot)"
              class="h-12 rounded flex items-center justify-center text-white text-xs font-bold transition hover:ring-2 hover:ring-white"
            >
              {{ slot.slot_label }}
            </button>
          </div>
          <div class="flex flex-wrap gap-4 mt-4 text-sm">
            <span class="flex items-center gap-1"><span class="w-4 h-4 bg-green-500 rounded"></span> Free</span>
            <span class="flex items-center gap-1"><span class="w-4 h-4 bg-red-500 rounded"></span> Occupied</span>
            <span class="flex items-center gap-1"><span class="w-4 h-4 bg-blue-500 rounded"></span> Unavailable</span>
            <span class="flex items-center gap-1"><span class="w-4 h-4 bg-gray-500 rounded"></span> Unknown</span>
          </div>
          <p class="text-xs text-slate-400 mt-2">Click a slot to see its status or manage it. The map refreshes every 5 seconds.</p>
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

    <!-- SLOT POPOVER -->
    <div v-if="popoverSlot" class="fixed inset-0 z-40" @click="closePopover"></div>
    <div
      v-if="popoverSlot"
      :style="popoverStyle"
      class="fixed z-40 bg-white text-gray-800 rounded-lg shadow-2xl p-4 text-left"
    >
      <div class="flex items-center justify-between mb-2">
        <p class="font-bold text-[#1a3b5c]">Slot {{ popoverSlot.slot_label }}</p>
        <span
          :class="{
            'bg-green-100 text-green-700': slotState(popoverSlot) === 'free',
            'bg-red-100 text-red-700': slotState(popoverSlot) === 'occupied',
            'bg-blue-100 text-blue-700': slotState(popoverSlot) === 'unavailable',
            'bg-gray-200 text-gray-600': slotState(popoverSlot) === 'unknown',
          }"
          class="text-xs font-medium px-2 py-0.5 rounded-full capitalize"
        >
          {{ slotState(popoverSlot) }}
        </span>
      </div>

      <p class="text-xs text-gray-500 mb-3">{{ popoverSlot.level || 'Level 1' }}</p>

      <div v-if="popoverSlot.is_unavailable" class="text-xs text-gray-600 mb-3 space-y-1">
        <p><span class="font-medium">Reason:</span> {{ unavailableReasonLabel(popoverSlot.unavailable_reason) }}</p>
        <p v-if="popoverSlot.unavailable_note"><span class="font-medium">Note:</span> {{ popoverSlot.unavailable_note }}</p>
        <p><span class="font-medium">Since:</span> {{ formatDateTime(popoverSlot.unavailable_at) }}</p>
      </div>

      <button
        v-if="popoverSlot.is_unavailable"
        @click="openClearConfirm"
        class="w-full bg-blue-600 text-white text-sm py-2 rounded-lg hover:bg-blue-700 transition"
      >
        Clear Override
      </button>

      <button
        v-else-if="popoverSlot.status === 'free'"
        @click="openUnavailableModal"
        class="w-full bg-[#1a3b5c] text-white text-sm py-2 rounded-lg hover:bg-[#15304a] transition"
      >
        Mark Unavailable
      </button>

      <p v-else class="text-xs text-gray-500">
        This slot is {{ popoverSlot.status === 'occupied' ? 'occupied and cannot be marked unavailable.' : 'not in a free state.' }}
      </p>
    </div>

    <!-- MARK UNAVAILABLE MODAL -->
    <div
      v-if="showUnavailableModal"
      class="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
      @click.self="closeUnavailableModal"
    >
      <div class="bg-white text-gray-800 rounded-xl shadow-2xl w-full max-w-md p-6">
        <h3 class="text-lg font-bold text-[#1a3b5c] mb-1">Mark Slot Unavailable</h3>
        <p class="text-sm text-gray-600 mb-4">
          Slot <span class="font-semibold">{{ popoverSlot?.slot_label }}</span> will be blocked from use until you clear the override.
        </p>

        <label class="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
        <select
          v-model="unavailableReason"
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
        >
          <option value="" disabled>Select a reason</option>
          <option v-for="r in unavailableReasons" :key="r.value" :value="r.value">{{ r.label }}</option>
        </select>

        <div v-if="unavailableReason === 'other'" class="mt-3">
          <label class="block text-sm font-medium text-gray-700 mb-1">Please specify *</label>
          <textarea
            v-model="unavailableNote"
            rows="3"
            maxlength="200"
            placeholder="Type the reason..."
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
          ></textarea>
          <p class="text-xs text-gray-400 text-right">{{ unavailableNote.length }}/200</p>
        </div>

        <p v-if="unavailableError" class="text-red-500 text-sm mt-3">{{ unavailableError }}</p>

        <div class="flex justify-end gap-3 mt-5">
          <button @click="closeUnavailableModal" class="px-4 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200">
            Cancel
          </button>
          <button
            @click="confirmUnavailable"
            :disabled="!canConfirmUnavailable || unavailableLoading"
            class="px-4 py-2 text-sm rounded-lg bg-[#1a3b5c] text-white hover:bg-[#15304a] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ unavailableLoading ? 'Saving...' : 'Mark Unavailable' }}
          </button>
        </div>
      </div>
    </div>

    <!-- CLEAR OVERRIDE CONFIRM -->
    <div
      v-if="showClearConfirm"
      class="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
      @click.self="closeClearConfirm"
    >
      <div class="bg-white text-gray-800 rounded-xl shadow-2xl w-full max-w-sm p-6">
        <h3 class="text-lg font-bold text-[#1a3b5c] mb-2">Clear Override?</h3>
        <p class="text-sm text-gray-600">
          Slot <span class="font-semibold">{{ popoverSlot?.slot_label }}</span> will return to its normal state and can be used again.
        </p>
        <p v-if="clearError" class="text-red-500 text-sm mt-3">{{ clearError }}</p>
        <div class="flex justify-end gap-3 mt-5">
          <button @click="closeClearConfirm" class="px-4 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200">
            Cancel
          </button>
          <button
            @click="confirmClear"
            :disabled="clearLoading"
            class="px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {{ clearLoading ? 'Clearing...' : 'Clear Override' }}
          </button>
        </div>
      </div>
    </div>

    <!-- GATE TAP POPUP MODAL -->
    <div v-if="showPopup" class="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50">

      <!-- Access denied: parking full -->
      <div v-if="popupType === 'full'" class="bg-white rounded-xl shadow-2xl p-8 max-w-lg w-full text-center border-t-8 border-red-600">
        <h2 class="text-4xl font-black text-red-600 mb-2">PARKING FULL</h2>
        <p class="text-gray-600 text-lg">Entry is blocked. No slots are available.</p>
      </div>

      <!-- Access granted -->
      <div v-else class="bg-white rounded-xl shadow-2xl p-8 max-w-lg w-full text-center border-t-8 border-green-500 transform transition-all scale-100">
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

        <div v-if="popupData.slot_label" class="mt-4 bg-green-50 border border-green-200 rounded-lg py-2">
          <p class="text-xs text-green-700">Assigned Slot</p>
          <p class="text-2xl font-bold text-green-700">{{ popupData.slot_label }}</p>
        </div>
      </div>
    </div>

    <!-- Toast -->
    <div v-if="toast" class="fixed bottom-6 right-6 bg-white text-[#0f2338] px-6 py-3 rounded-lg shadow-lg font-medium z-50">
      {{ toast }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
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
const popupType = ref('granted') // 'granted' | 'full'
const popupData = ref({})
const simCardUid = ref('')

// SLOT STATES (loaded from the backend)
const slots = ref([])
const summary = ref({ total: 0, available: 0, occupied: 0, unavailable: 0 })
const slotsLoading = ref(true)
const slotsError = ref('')
let slotTimer = null

// Popover + modals
const popoverSlotId = ref(null)
const popoverStyle = ref({})
const showUnavailableModal = ref(false)
const unavailableReason = ref('')
const unavailableNote = ref('')
const unavailableError = ref('')
const unavailableLoading = ref(false)
const showClearConfirm = ref(false)
const clearError = ref('')
const clearLoading = ref(false)

const unavailableReasons = [
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'reserved_event', label: 'Reserved Event' },
  { value: 'other', label: 'Other (please specify)' },
]

const activeCards = computed(() => recentVisitors.value.filter(v => !v.card_returned).length)
const isParkingFull = computed(() => summary.value.total > 0 && summary.value.available === 0)
const popoverSlot = computed(() => slots.value.find(s => s.id === popoverSlotId.value) || null)

const canConfirmUnavailable = computed(() => {
  if (!unavailableReason.value) return false
  if (unavailableReason.value === 'other' && unavailableNote.value.trim().length < 3) return false
  return true
})

const API = import.meta.env.VITE_API_URL
const getToken = () => localStorage.getItem('depots_token')
const authHeaders = () => ({ Authorization: `Bearer ${getToken()}` })

const showToast = (msg) => {
  toast.value = msg
  setTimeout(() => { toast.value = '' }, 3000)
}

const errorMessage = (data, fallback) => {
  if (!data) return fallback
  return Array.isArray(data.message) ? data.message.join(', ') : data.message || fallback
}

// ----- Slots -----
const fetchSlots = async () => {
  try {
    const res = await fetch(`${API}/api/slots`, { headers: authHeaders() })
    if (res.ok) {
      const data = await res.json()
      slots.value = data.slots
      summary.value = data.summary
      slotsError.value = ''
    } else {
      const errData = await res.json().catch(() => ({}))
      slotsError.value = `Could not load slots (${res.status}): ${errorMessage(errData, 'Unknown error')}`
    }
  } catch (err) {
    slotsError.value = 'Could not reach the server.'
  } finally {
    slotsLoading.value = false
  }
}

const slotState = (slot) => {
  if (slot.is_unavailable) return 'unavailable'
  if (slot.status === 'free' || slot.status === 'occupied') return slot.status
  return 'unknown'
}

const slotClass = (slot) => {
  const state = slotState(slot)
  return {
    free: 'bg-green-500',
    occupied: 'bg-red-500',
    unavailable: 'bg-blue-500',
    unknown: 'bg-gray-500',
  }[state]
}

const unavailableReasonLabel = (value) => {
  const found = unavailableReasons.find(r => r.value === value)
  return found ? found.label : (value || '—')
}

const openPopover = (slot, event) => {
  const rect = event.currentTarget.getBoundingClientRect()
  const width = 240
  let left = rect.left + rect.width / 2 - width / 2
  left = Math.max(8, Math.min(left, window.innerWidth - width - 8))

  const spaceBelow = window.innerHeight - rect.bottom
  popoverStyle.value = spaceBelow < 240
    ? { left: `${left}px`, bottom: `${window.innerHeight - rect.top + 8}px`, width: `${width}px` }
    : { left: `${left}px`, top: `${rect.bottom + 8}px`, width: `${width}px` }

  popoverSlotId.value = slot.id
}

const closePopover = () => {
  popoverSlotId.value = null
}

// Mark Unavailable
const openUnavailableModal = () => {
  unavailableReason.value = ''
  unavailableNote.value = ''
  unavailableError.value = ''
  showUnavailableModal.value = true
}

const closeUnavailableModal = () => {
  if (unavailableLoading.value) return
  showUnavailableModal.value = false
}

const confirmUnavailable = async () => {
  if (!canConfirmUnavailable.value || !popoverSlot.value) return

  unavailableLoading.value = true
  unavailableError.value = ''

  try {
    const res = await fetch(`${API}/api/slots/${popoverSlot.value.id}/unavailable`, {
      method: 'PATCH',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reason: unavailableReason.value,
        note: unavailableReason.value === 'other' ? unavailableNote.value.trim() : undefined,
      }),
    })
    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      unavailableError.value = errorMessage(data, 'Failed to mark slot unavailable.')
      // The slot may have changed (for example, it just became occupied)
      await fetchSlots()
      return
    }

    showToast(data.message || 'Slot marked unavailable.')
    showUnavailableModal.value = false
    closePopover()
    await fetchSlots()
  } catch (err) {
    unavailableError.value = 'Server error. Please try again.'
  } finally {
    unavailableLoading.value = false
  }
}

// Clear Override
const openClearConfirm = () => {
  clearError.value = ''
  showClearConfirm.value = true
}

const closeClearConfirm = () => {
  if (clearLoading.value) return
  showClearConfirm.value = false
}

const confirmClear = async () => {
  if (!popoverSlot.value) return

  clearLoading.value = true
  clearError.value = ''

  try {
    const res = await fetch(`${API}/api/slots/${popoverSlot.value.id}/clear-override`, {
      method: 'PATCH',
      headers: authHeaders(),
    })
    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      clearError.value = errorMessage(data, 'Failed to clear override.')
      await fetchSlots()
      return
    }

    showToast(data.message || 'Override cleared.')
    showClearConfirm.value = false
    closePopover()
    await fetchSlots()
  } catch (err) {
    clearError.value = 'Server error. Please try again.'
  } finally {
    clearLoading.value = false
  }
}

// ----- SIMULATION LOGIC -----
const simulateTap = async () => {
  if (!simCardUid.value) {
    alert('Please enter a card UID.')
    return
  }

  try {
    const res = await fetch(`${API}/api/rfid/gate-tap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cardUid: simCardUid.value })
    })

    const data = await res.json()

    if (res.ok && data.parking_full) {
      popupType.value = 'full'
      popupData.value = {}
      showPopup.value = true
      simCardUid.value = ''
      await fetchSlots()
      setTimeout(() => { showPopup.value = false }, 4000)
    } else if (res.ok && data.valid) {
      popupType.value = 'granted'
      popupData.value = data.user
      showPopup.value = true
      simCardUid.value = ''
      await fetchSlots()

      // Hide popup after 4 seconds
      setTimeout(() => {
        showPopup.value = false
      }, 4000)
    } else {
      alert(errorMessage(data, 'Invalid or Unregistered Card'))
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

const formatDateTime = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString()
}

onMounted(() => {
  const stored = localStorage.getItem('depots_user')
  if (stored) currentUser.value = JSON.parse(stored)
  fetchSlots()
  slotTimer = setInterval(fetchSlots, 5000)
})

onUnmounted(() => {
  if (slotTimer) clearInterval(slotTimer)
})
</script>