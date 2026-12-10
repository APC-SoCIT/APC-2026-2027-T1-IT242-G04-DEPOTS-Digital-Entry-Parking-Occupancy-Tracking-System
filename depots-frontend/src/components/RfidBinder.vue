<template>
  <div class="border-2 border-dashed border-gray-400 rounded-lg p-4 sm:p-6 flex flex-col items-center justify-center bg-gray-50">

    <div v-if="isStaff" class="w-full max-w-md mb-4 space-y-2">
      <label class="block text-sm font-medium text-gray-700">Select Approved Vehicle *</label>

      <div class="relative">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search plate, owner name, APC ID, or type..."
          class="w-full border border-gray-300 rounded-lg px-3 py-2 pr-14 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
        />
        <button
          v-if="searchQuery"
          type="button"
          @click="searchQuery = ''"
          class="absolute inset-y-0 right-2.5 flex items-center text-xs font-medium text-gray-500 hover:text-gray-800"
        >
          Clear
        </button>
      </div>

      <p class="text-xs text-gray-500">
        Showing {{ filteredVehicles.length }} of {{ unassignedVehicles.length }} approved vehicles
      </p>

      <select
        v-model="selectedVehicleId"
        class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
      >
        <option value="" disabled>
          {{ filteredVehicles.length ? 'Select an approved vehicle without an active RFID card' : 'No matching vehicles found' }}
        </option>
        <option v-for="v in filteredVehicles" :key="v.id" :value="v.id">
          {{ v.plate_number }} — {{ v.user?.full_name || 'Owner' }} ({{ v.vehicle_type }})
        </option>
      </select>
    </div>

    <div v-if="!isScanning && !isSaving" class="text-center">
      <p class="text-sm text-gray-600 mb-3">Ready to bind a physical RFID card.</p>
      <button
        type="button"
        @click="startScanning"
        :disabled="isStaff && !selectedVehicleId"
        class="min-h-11 bg-[#1a3b5c] text-white px-5 py-2.5 rounded-lg hover:bg-[#15304a] transition font-medium disabled:opacity-50"
      >
        Tap RFID Card Now
      </button>
    </div>

    <!-- Hidden Input for USB Reader -->
    <input
      ref="hiddenInput"
      v-model="buffer"
      @keyup.enter="submitCard"
      class="opacity-0 absolute pointer-events-none w-0 h-0"
      type="text"
    />

    <div v-if="isScanning" class="text-center">
      <p class="text-blue-500 font-medium animate-pulse">Waiting for card tap...</p>
    </div>

    <div v-if="isSaving" class="text-center">
      <p class="text-blue-500 font-medium">Saving to database...</p>
    </div>

    <div v-if="errorMessage" class="mt-3 text-red-500 text-sm font-medium text-center break-words">
      {{ errorMessage }}
    </div>

    <div v-if="successMessage" class="mt-3 text-green-600 text-sm font-medium text-center break-words">
      {{ successMessage }}
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'

const props = defineProps({
  userId: {
    type: String,
    default: '',
  },
  isStaff: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['card-bound'])

const hiddenInput = ref(null)
const buffer = ref('')
const isScanning = ref(false)
const isSaving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const unassignedVehicles = ref([])
const selectedVehicleId = ref('')
const searchQuery = ref('')
let scanTimeout = null

const API = import.meta.env.VITE_API_URL

const filteredVehicles = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  if (!query) return unassignedVehicles.value

  return unassignedVehicles.value.filter((v) => {
    const plate = (v.plate_number || '').toLowerCase()
    const owner = (v.user?.full_name || '').toLowerCase()
    const apcId = (v.user?.apc_id || '').toLowerCase()
    const type = (v.vehicle_type || '').toLowerCase()

    return (
      plate.includes(query) ||
      owner.includes(query) ||
      apcId.includes(query) ||
      type.includes(query)
    )
  })
})

const fetchUnassignedVehicles = async () => {
  if (!props.isStaff) return
  try {
    const token = localStorage.getItem('depots_token')
    const res = await fetch(`${API}/api/rfid/unassigned-vehicles`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (res.ok) {
      unassignedVehicles.value = await res.json()
    }
  } catch (err) {
    console.error('Failed to load unassigned vehicles:', err)
  }
}

const startScanning = async () => {
  if (props.isStaff && !selectedVehicleId.value) {
    errorMessage.value = 'Please select an approved vehicle first.'
    return
  }

  buffer.value = ''
  errorMessage.value = ''
  successMessage.value = ''
  isScanning.value = true

  await nextTick()
  if (hiddenInput.value) {
    hiddenInput.value.focus()
  }

  scanTimeout = setTimeout(() => {
    isScanning.value = false
    errorMessage.value = 'Scan timed out. Please try again.'
  }, 5000)
}

const submitCard = async () => {
  if (scanTimeout) clearTimeout(scanTimeout)
  isScanning.value = false

  const cardUid = buffer.value.trim()

  if (!/^\d{8,12}$/.test(cardUid)) {
    errorMessage.value = 'Invalid card format. Please tap again.'
    return
  }

  isSaving.value = true
  errorMessage.value = ''

  try {
    const token = localStorage.getItem('depots_token')
    const endpoint = props.isStaff ? `${API}/api/rfid/bind-vehicle` : `${API}/api/rfid/bind`
    const payload = props.isStaff
      ? { vehicleId: selectedVehicleId.value, cardUid }
      : { registeredUserId: props.userId, cardUid }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    })

    const data = await res.json()

    if (!res.ok) {
      throw new Error(data.message || 'Failed to bind card.')
    }

    successMessage.value = '✓ RFID Card successfully bound!'
    buffer.value = ''
    selectedVehicleId.value = ''
    searchQuery.value = ''
    emit('card-bound')
    if (props.isStaff) fetchUnassignedVehicles()
  } catch (err) {
    errorMessage.value = err.message
  } finally {
    isSaving.value = false
  }
}

onMounted(() => {
  if (props.isStaff) fetchUnassignedVehicles()
})
</script>