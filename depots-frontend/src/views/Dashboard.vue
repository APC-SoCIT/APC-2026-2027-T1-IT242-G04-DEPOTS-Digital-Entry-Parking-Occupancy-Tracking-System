<template>
  <div class="min-h-screen bg-slate-100 flex flex-col">

    <!-- Top Bar -->
    <header class="bg-[#1a3b5c] text-white py-4 px-6 shadow-md flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold">DEPOTS</h1>
        <p class="text-xs text-slate-300">User Dashboard</p>
      </div>
      <div class="flex items-center gap-4">
        <span class="text-sm hidden sm:inline">Welcome, {{ currentUser.full_name || 'User' }}!</span>
        <button @click="handleLogout" class="text-sm bg-white text-[#1a3b5c] px-3 py-1 rounded hover:bg-slate-200 transition">
          Logout
        </button>
      </div>
    </header>

    <main class="flex-1 p-4 sm:p-6">

      <!-- User Info Card -->
      <div class="bg-white rounded-lg shadow p-6 mb-6">
        <h2 class="text-lg font-semibold text-[#1a3b5c] mb-3">My Information</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div>
            <p class="text-gray-500">Full Name</p>
            <p class="font-medium">{{ currentUser.full_name || '-' }}</p>
          </div>
          <div>
            <p class="text-gray-500">APC ID</p>
            <p class="font-medium">{{ currentUser.apc_id || '-' }}</p>
          </div>
          <div>
            <p class="text-gray-500">Role</p>
            <p class="font-medium capitalize">{{ formatRole(currentUser.user_type) }}</p>
          </div>
        </div>
      </div>

      <!-- My Vehicles -->
      <div class="bg-white rounded-lg shadow p-6 mb-6">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-lg font-semibold text-[#1a3b5c]">My Vehicles</h2>
          <button
            @click="toggleVehicleForm"
            class="bg-[#1a3b5c] text-white text-sm px-4 py-2 rounded hover:bg-[#15304a] transition"
          >
            {{ showVehicleForm ? 'Cancel' : '+ Register New Vehicle' }}
          </button>
        </div>

        <!-- Vehicle Registration Form -->
        <div v-if="showVehicleForm" class="border border-gray-200 rounded-lg p-4 mb-4 bg-slate-50">
          <h3 class="font-medium text-[#1a3b5c] mb-3">Register a New Vehicle</h3>
          <form @submit.prevent="handleRegisterVehicle" class="grid grid-cols-1 md:grid-cols-2 gap-4">

            <!-- Upload first, so the AI can fill in the fields -->
            <div class="md:col-span-2">
              <label class="block text-sm font-medium text-gray-700 mb-1">Upload OR/CR Document *</label>
              <input
                ref="orCrFileInput"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                @change="handleFileUpload"
                class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm file:mr-4 file:py-1 file:px-3 file:rounded file:border-0 file:bg-[#1a3b5c] file:text-white file:text-xs file:cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
              />
              <p class="text-xs text-gray-500 mt-1">Accepted: PDF, JPG, PNG · Max 10MB</p>
              <p v-if="orCrFile" class="text-xs text-green-600 mt-1">Selected: {{ orCrFile.name }}</p>

              <!-- File Upload Preview -->
              <div v-if="orCrPreviewUrl" class="mt-2">
                <img
                  :src="orCrPreviewUrl"
                  alt="OR/CR upload preview"
                  class="max-h-48 rounded-lg border border-gray-200 bg-white object-contain"
                />
              </div>

              <!-- AI Message for OR/CR -->
              <p v-if="orCrAiStatus === 'Scanning OR/CR...'" class="text-xs text-blue-500 mt-1">{{ orCrAiMessage }}</p>
              <p v-if="orCrAiStatus === 'verified'" class="text-xs text-green-600 mt-1 font-medium">{{ orCrAiMessage }}</p>
              <p v-if="orCrAiStatus === 'warning'" class="text-xs text-yellow-600 mt-1 font-medium">{{ orCrAiMessage }}</p>
              <p v-if="orCrAiStatus === 'error'" class="text-xs text-red-500 mt-1">{{ orCrAiMessage }}</p>
            </div>

            <!-- Vehicle Type before Plate Number -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Vehicle Type *</label>
              <select
                v-model="vehicleForm.vehicle_type"
                required
                @change="handleVehicleTypeChange"
                class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
              >
                <option value="car">Car</option>
                <option value="motorcycle">Motorcycle</option>
              </select>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Plate Number *</label>
              <input
                ref="plateNumberInput"
                v-model="vehicleForm.plate_number"
                type="text"
                :placeholder="vehicleForm.vehicle_type === 'motorcycle' ? '123 ABC or AB 12345' : 'ABC 1234'"
                required
                @input="validatePlateFormat"
                @blur="tidyPlate"
                :class="{'border-red-500': plateFormatError, 'border-gray-300': !plateFormatError}"
                class="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
              />
              <p v-if="plateFormatError" class="text-xs text-red-500 mt-1">
                Invalid plate number for {{ vehicleForm.vehicle_type === 'motorcycle' ? 'Motorcycle (e.g., 123 ABC, AB 12345)' : 'Car (e.g., ABC 1234, ABC 123)' }}.
              </p>
              <p v-else class="text-xs text-gray-500 mt-1">
                {{ vehicleForm.vehicle_type === 'motorcycle' ? 'Motorcycles: 123 ABC, AB 12345, or 6-digit temporary plate.' : 'Cars: ABC 1234, ABC 123, or valid special/diplomatic/protocol format.' }}
              </p>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">OR/CR Number</label>
              <input v-model="vehicleForm.or_cr_number" type="text" placeholder="OR-12345"
                class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">School Year</label>
              <input v-model="vehicleForm.school_year" type="text" placeholder="2026-2027"
                class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
            </div>

            <div class="md:col-span-2">
              <button type="submit" :disabled="vehicleLoading || plateFormatError"
                class="w-full bg-[#1a3b5c] text-white font-semibold py-2 rounded-lg hover:bg-[#15304a] transition disabled:opacity-50">
                {{ vehicleLoading ? 'Submitting...' : 'Submit Vehicle Registration' }}
              </button>
              <p v-if="vehicleError" class="text-red-500 text-sm mt-2 text-center">{{ vehicleError }}</p>
            </div>
          </form>
        </div>

        <!-- Vehicle List -->
        <div v-if="vehicles.length === 0" class="text-center py-6">
          <p class="text-gray-500 text-sm mb-3">No vehicles registered in your account.</p>
          <button
            @click="openVehicleForm"
            class="text-sm bg-[#1a3b5c] text-white px-4 py-2 rounded hover:bg-[#15304a]"
          >
            Register a vehicle
          </button>
        </div>
        <div v-else class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead class="bg-slate-100 text-[#1a3b5c]">
              <tr>
                <th class="text-left px-3 py-2">Plate Number</th>
                <th class="text-left px-3 py-2">Type</th>
                <th class="text-left px-3 py-2">Status</th>
                <th class="text-left px-3 py-2">Submitted</th>
                <th class="text-left px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="v in vehicles" :key="v.id" class="border-b">
                <td class="px-3 py-2 font-medium">{{ v.plate_number }}</td>
                <td class="px-3 py-2 capitalize">{{ v.vehicle_type }}</td>
                <td class="px-3 py-2">
                  <span :class="{
                    'text-yellow-600': v.status === 'pending',
                    'text-green-600': v.status === 'approved',
                    'text-red-600': v.status === 'rejected',
                  }" class="font-medium capitalize">{{ v.status }}</span>
                </td>
                <td class="px-3 py-2 text-gray-500 text-xs">{{ formatDate(v.created_at) }}</td>
                <td class="px-3 py-2">
                  <div class="flex items-center gap-3">
                    <button
                      @click="detailsVehicleId = v.id"
                      class="text-xs font-medium bg-[#1a3b5c] text-white px-3 py-1 rounded hover:bg-[#15304a] whitespace-nowrap"
                    >
                      View Details
                    </button>
                    <button
                      @click="openEditModal(v)"
                      :disabled="v.status === 'approved'"
                      class="text-xs font-medium text-blue-600 hover:underline disabled:opacity-50 disabled:no-underline"
                      :title="v.status === 'approved' ? 'Approved vehicles cannot be edited directly. Contact BMO support for changes.' : ''"
                    >
                      Edit
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Available Slots (live from the database) -->
      <div class="bg-white rounded-lg shadow p-6">
        <h2 class="text-lg font-semibold text-[#1a3b5c] mb-4">Available Slots</h2>

        <p v-if="slotsError" class="text-red-500 text-sm mb-3">{{ slotsError }}</p>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
          <div class="bg-slate-50 rounded-lg p-3 text-center">
            <p class="text-xs text-gray-500">Total</p>
            <p class="text-2xl font-bold text-[#1a3b5c]">{{ slotSummary.total }}</p>
          </div>
          <div class="bg-slate-50 rounded-lg p-3 text-center">
            <p class="text-xs text-gray-500">Available</p>
            <p class="text-2xl font-bold text-green-600">{{ slotSummary.available }}</p>
          </div>
          <div class="bg-slate-50 rounded-lg p-3 text-center">
            <p class="text-xs text-gray-500">Occupied</p>
            <p class="text-2xl font-bold text-red-600">{{ slotSummary.occupied }}</p>
          </div>
          <div class="bg-slate-50 rounded-lg p-3 text-center">
            <p class="text-xs text-gray-500">Unavailable</p>
            <p class="text-2xl font-bold text-blue-600">{{ slotSummary.unavailable }}</p>
          </div>
        </div>

        <div class="grid grid-cols-5 sm:grid-cols-10 gap-2">
          <div
            v-for="slot in slots"
            :key="slot.id"
            :class="slotClass(slot)"
            class="h-10 rounded flex items-center justify-center text-white text-xs font-bold"
          >
            {{ slot.slot_label }}
          </div>
        </div>
        <div class="flex flex-wrap gap-4 mt-4 text-sm">
          <span class="flex items-center gap-1"><span class="w-4 h-4 bg-green-500 rounded"></span> Free</span>
          <span class="flex items-center gap-1"><span class="w-4 h-4 bg-red-500 rounded"></span> Occupied</span>
          <span class="flex items-center gap-1"><span class="w-4 h-4 bg-blue-500 rounded"></span> Unavailable</span>
          <span class="flex items-center gap-1"><span class="w-4 h-4 bg-gray-400 rounded"></span> Unknown</span>
        </div>
      </div>

    </main>

    <!-- ADD ANOTHER VEHICLE PROMPT -->
    <div v-if="showAddAnotherPrompt" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div class="bg-white rounded-lg shadow-xl p-6 w-full max-w-sm">
        <h2 class="text-lg font-bold text-[#1a3b5c] mb-2">Vehicle Registered</h2>
        <p class="text-sm text-gray-600 mb-5">Add another vehicle?</p>
        <div class="flex gap-3">
          <button
            type="button"
            @click="handleAddAnotherNo"
            class="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg hover:bg-gray-300 transition font-medium"
          >
            No
          </button>
          <button
            type="button"
            @click="handleAddAnotherYes"
            class="flex-1 bg-[#1a3b5c] text-white py-2 rounded-lg hover:bg-[#15304a] transition font-medium"
          >
            Yes
          </button>
        </div>
      </div>
    </div>

    <!-- EDIT VEHICLE MODAL -->
    <div v-if="showEditModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div class="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
        <h2 class="text-xl font-bold text-[#1a3b5c] mb-4">Edit Vehicle</h2>

        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Vehicle Type *</label>
            <select v-model="editForm.vehicle_type" @change="validateEditPlateFormat" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]">
              <option value="car">Car</option>
              <option value="motorcycle">Motorcycle</option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Plate Number *</label>
            <input v-model="editForm.plate_number" type="text"
              @input="validateEditPlateFormat"
              @blur="tidyEditPlate"
              :class="{'border-red-500': editPlateError, 'border-gray-300': !editPlateError}"
              class="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
            <p v-if="editPlateError" class="text-xs text-red-500 mt-1">Invalid plate number format for {{ editForm.vehicle_type }}.</p>
            <p v-else class="text-xs text-gray-500 mt-1">Cars: ABC 1234 or ABC 123. Motorcycles: 123 ABC, AB 12345 and similar.</p>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">OR/CR Number</label>
            <input v-model="editForm.or_cr_number" type="text" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">School Year</label>
            <input v-model="editForm.school_year" type="text" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Replace OR/CR Document (Optional)</label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              @change="handleEditFileChange"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm file:mr-4 file:py-1 file:px-3 file:rounded file:border-0 file:bg-[#1a3b5c] file:text-white file:text-xs file:cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
            />
            <p class="text-xs text-gray-500 mt-1">Accepted: PDF, JPG, PNG · Max 10MB</p>
            <p v-if="editFile" class="text-xs text-green-600 mt-1">New file selected: {{ editFile.name }}</p>
            <p v-else-if="editForm.or_cr_url" class="text-xs text-gray-600 mt-1">
              Current document attached. Upload a new file only if you need to replace it.
            </p>
          </div>
        </div>

        <div class="flex gap-3 mt-6">
          <button @click="showEditModal = false" class="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg hover:bg-gray-300 transition">Cancel</button>
          <button
            @click="submitEditVehicle"
            :disabled="editPlateError || editLoading"
            class="flex-1 bg-[#1a3b5c] text-white py-2 rounded-lg hover:bg-[#15304a] transition disabled:opacity-50"
          >
            {{ editLoading ? 'Saving...' : 'Save Changes' }}
          </button>
        </div>
      </div>
    </div>

    <!-- VEHICLE DETAILS MODAL (UC-1.2) -->
    <VehicleDetailsModal
      v-if="detailsVehicleId"
      :vehicle-id="detailsVehicleId"
      @close="detailsVehicleId = null"
    />

  </div>
</template>

<script setup>
import { ref, nextTick, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import Tesseract from 'tesseract.js'
import VehicleDetailsModal from '../components/VehicleDetailsModal.vue'
import { useNotify } from '../composables/useNotify'
import { isValidPlate, normalizePlate, extractPlateFromText } from '../utils/plate'

const router = useRouter()
const notify = useNotify()
const API = import.meta.env.VITE_API_URL
const currentUser = ref({})
const vehicles = ref([])
const showVehicleForm = ref(false)
const showAddAnotherPrompt = ref(false)
const plateNumberInput = ref(null)
const orCrFileInput = ref(null)
const vehicleForm = ref({
  vehicle_type: 'car',
  plate_number: '',
  or_cr_number: '',
  school_year: '',
})
const orCrFile = ref(null)
const orCrPreviewUrl = ref('')
const vehicleError = ref('')
const vehicleLoading = ref(false)
const plateFormatError = ref(false)

// Vehicle details modal (UC-1.2)
const detailsVehicleId = ref(null)

// AI Validation states
const orCrAiStatus = ref('')
const orCrAiMessage = ref('')

// Edit Modal State
const showEditModal = ref(false)
const editForm = ref({ id: '', plate_number: '', vehicle_type: '', or_cr_number: '', school_year: '', or_cr_url: '' })
const editFile = ref(null)
const editPlateError = ref(false)
const editLoading = ref(false)

// Slots (loaded from the database)
const slots = ref([])
const slotSummary = ref({ total: 0, available: 0, occupied: 0, unavailable: 0 })
const slotsError = ref('')

let slotTimer = null

const getToken = () => localStorage.getItem('depots_token')

const errorMessage = (data, fallback) => {
  if (!data) return fallback
  return Array.isArray(data.message) ? data.message.join(', ') : data.message || fallback
}

// Shows the message under the form and as a large notification
const fail = (message) => {
  vehicleError.value = message
  notify.error(message)
}

const fetchVehicles = async () => {
  try {
    const res = await fetch(`${API}/api/vehicles/my-vehicles`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
    if (res.ok) {
      vehicles.value = await res.json()
    }
  } catch (err) {
    console.error('Failed to fetch vehicles:', err)
  }
}

const fetchSlots = async () => {
  try {
    const res = await fetch(`${API}/api/slots`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
    if (res.ok) {
      const data = await res.json()
      slots.value = data.slots
      slotSummary.value = data.summary
      slotsError.value = ''
    } else {
      slotsError.value = 'Could not load the slot map.'
    }
  } catch (err) {
    slotsError.value = 'Could not reach the server.'
  }
}

const slotClass = (slot) => {
  if (slot.is_unavailable) return 'bg-blue-500'
  if (slot.status === 'free') return 'bg-green-500'
  if (slot.status === 'occupied') return 'bg-red-500'
  return 'bg-gray-400'
}

// Plate format validation scoped to the selected vehicle type
const validatePlateFormat = () => {
  const upper = vehicleForm.value.plate_number.toUpperCase()
  vehicleForm.value.plate_number = upper
  plateFormatError.value = upper.trim().length > 0 && !isValidPlate(upper, vehicleForm.value.vehicle_type)
}

const handleVehicleTypeChange = () => {
  validatePlateFormat()
}

// When the user leaves the field, tidy it: "abc1234" becomes "ABC 1234"
const tidyPlate = () => {
  const tidy = normalizePlate(vehicleForm.value.plate_number)
  vehicleForm.value.plate_number = tidy
  plateFormatError.value = tidy.length > 0 && !isValidPlate(tidy, vehicleForm.value.vehicle_type)
}

const validateEditPlateFormat = () => {
  const upper = editForm.value.plate_number.toUpperCase()
  editForm.value.plate_number = upper
  editPlateError.value = upper.trim().length > 0 && !isValidPlate(upper, editForm.value.vehicle_type)
}

const tidyEditPlate = () => {
  const tidy = normalizePlate(editForm.value.plate_number)
  editForm.value.plate_number = tidy
  editPlateError.value = tidy.length > 0 && !isValidPlate(tidy, editForm.value.vehicle_type)
}

const clearPreviewUrl = () => {
  if (orCrPreviewUrl.value) {
    URL.revokeObjectURL(orCrPreviewUrl.value)
    orCrPreviewUrl.value = ''
  }
}

const openVehicleForm = () => {
  showVehicleForm.value = true
}

const toggleVehicleForm = () => {
  showVehicleForm.value = !showVehicleForm.value
  if (!showVehicleForm.value) {
    resetForm()
  }
}

const resetForm = () => {
  vehicleForm.value = {
    vehicle_type: 'car',
    plate_number: '',
    or_cr_number: '',
    school_year: '',
  }
  orCrFile.value = null
  clearPreviewUrl()
  if (orCrFileInput.value) {
    orCrFileInput.value.value = ''
  }
  vehicleError.value = ''
  orCrAiStatus.value = ''
  orCrAiMessage.value = ''
  plateFormatError.value = false
}

const handleAddAnotherYes = async () => {
  showAddAnotherPrompt.value = false
  resetForm()
  showVehicleForm.value = true
  await nextTick()
  plateNumberInput.value?.focus()
}

const handleAddAnotherNo = async () => {
  showAddAnotherPrompt.value = false
  resetForm()
  showVehicleForm.value = false
  await fetchVehicles()
}

const handleFileUpload = async (event) => {
  const file = event.target.files[0]
  if (!file) return

  const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png']
  const maxSize = 10 * 1024 * 1024 // 10MB

  if (!allowedTypes.includes(file.type)) {
    fail('Invalid file type. Only PDF, JPG, and PNG are allowed.')
    orCrFile.value = null
    clearPreviewUrl()
    event.target.value = ''
    return
  }

  if (file.size > maxSize) {
    fail('File size exceeds 10MB limit.')
    orCrFile.value = null
    clearPreviewUrl()
    event.target.value = ''
    return
  }

  vehicleError.value = ''
  orCrFile.value = file
  clearPreviewUrl()
  if (file.type.startsWith('image/')) {
    orCrPreviewUrl.value = URL.createObjectURL(file)
  }
  orCrAiMessage.value = ''

  // Tesseract.js reads images only, not PDFs
  if (file.type === 'application/pdf') {
    orCrAiStatus.value = 'warning'
    orCrAiMessage.value = '⚠ AI scan works on images only. Please fill in the fields manually.'
    return
  }

  orCrAiStatus.value = 'Scanning OR/CR...'
  orCrAiMessage.value = 'Scanning OR/CR... please wait'

  try {
    const { data: { text } } = await Tesseract.recognize(file, 'eng')
    console.log('OCR TEXT:', text)

    const upper = text.toUpperCase()

    // Uses the same plate formats as the form and the backend
    const plate = extractPlateFromText(text)
    const orCrMatch = upper.match(/\b\d{4}-\d{8,15}\b/)

    const filled = []

    if (plate) {
      vehicleForm.value.plate_number = plate
      plateFormatError.value = !isValidPlate(plate, vehicleForm.value.vehicle_type)
      filled.push('Plate Number')
    }
    if (orCrMatch) {
      vehicleForm.value.or_cr_number = orCrMatch[0]
      filled.push('OR/CR Number')
    }

    if (filled.length > 0) {
      orCrAiStatus.value = 'verified'
      orCrAiMessage.value = `✓ AI filled: ${filled.join(' and ')}. Please double-check them.`
    } else {
      orCrAiStatus.value = 'warning'
      orCrAiMessage.value = '⚠ AI could not find the plate or OR/CR number. Please fill in manually.'
    }
  } catch (err) {
    console.error('OCR Error:', err)
    orCrAiStatus.value = 'error'
    orCrAiMessage.value = 'AI could not scan the document. Please fill in manually.'
  }
}

const handleEditFileChange = (event) => {
  const file = event.target.files[0]
  if (!file) {
    editFile.value = null
    return
  }

  const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png']
  const maxSize = 10 * 1024 * 1024

  if (!allowedTypes.includes(file.type)) {
    notify.error('Invalid file type. Only PDF, JPG, and PNG are allowed.')
    editFile.value = null
    event.target.value = ''
    return
  }

  if (file.size > maxSize) {
    notify.error('File size exceeds 10MB limit.')
    editFile.value = null
    event.target.value = ''
    return
  }

  editFile.value = file
}

const handleRegisterVehicle = async () => {
  vehicleError.value = ''

  if (!vehicleForm.value.plate_number) {
    fail('Plate number is required.')
    return
  }

  if (!isValidPlate(vehicleForm.value.plate_number, vehicleForm.value.vehicle_type)) {
    plateFormatError.value = true
    fail(`Invalid plate number format for ${vehicleForm.value.vehicle_type}.`)
    return
  }

  if (!orCrFile.value) {
    fail('Please upload the OR/CR document.')
    return
  }

  vehicleLoading.value = true

  try {
    const formData = new FormData()
    formData.append('plate_number', normalizePlate(vehicleForm.value.plate_number))
    formData.append('vehicle_type', vehicleForm.value.vehicle_type)
    formData.append('or_cr_number', vehicleForm.value.or_cr_number || '')
    formData.append('school_year', vehicleForm.value.school_year || '')
    formData.append('or_cr_file', orCrFile.value)

    const res = await fetch(`${API}/api/vehicles/register`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${getToken()}`,
      },
      body: formData,
    })

    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      fail(errorMessage(data, 'Registration failed.'))
      return
    }

    const message = data.message || 'Vehicle registration submitted. Awaiting BMO review.'
    await fetchVehicles()
    notify.success(message)
    showAddAnotherPrompt.value = true
  } catch (err) {
    fail('Server error. Please try again.')
  } finally {
    vehicleLoading.value = false
  }
}

// Edit logic
const openEditModal = (vehicle) => {
  editForm.value = {
    id: vehicle.id,
    plate_number: vehicle.plate_number,
    vehicle_type: vehicle.vehicle_type,
    or_cr_number: vehicle.or_cr_number || '',
    school_year: vehicle.school_year || '',
    or_cr_url: vehicle.or_cr_url || '',
  }
  editFile.value = null
  editPlateError.value = false
  showEditModal.value = true
}

const submitEditVehicle = async () => {
  if (!isValidPlate(editForm.value.plate_number, editForm.value.vehicle_type)) {
    editPlateError.value = true
    return
  }
  editLoading.value = true

  try {
    const formData = new FormData()
    formData.append('plate_number', normalizePlate(editForm.value.plate_number))
    formData.append('vehicle_type', editForm.value.vehicle_type)
    formData.append('or_cr_number', editForm.value.or_cr_number || '')
    formData.append('school_year', editForm.value.school_year || '')
    if (editFile.value) {
      formData.append('or_cr_file', editFile.value)
    }

    const res = await fetch(`${API}/api/vehicles/${editForm.value.id}/edit`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${getToken()}`,
      },
      body: formData,
    })

    const data = await res.json().catch(() => ({}))

    if (res.ok) {
      showEditModal.value = false
      editFile.value = null
      await fetchVehicles()
      notify.success('Vehicle updated and set to pending.')
    } else {
      notify.error(errorMessage(data, 'Failed to update vehicle.'))
    }
  } catch (err) {
    notify.error('Server error. Please try again.')
  } finally {
    editLoading.value = false
  }
}

const handleLogout = () => {
  localStorage.removeItem('depots_token')
  localStorage.removeItem('depots_user')
  router.push('/login')
}

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString()
}

const formatRole = (type) => {
  if (!type) return '-'
  if (type === 'bmo_user') return 'BMO User'
  if (type === 'guard') return 'Security Guard'
  return type.charAt(0).toUpperCase() + type.slice(1)
}

onMounted(() => {
  const stored = localStorage.getItem('depots_user')
  if (stored) {
    currentUser.value = JSON.parse(stored)
  }
  fetchVehicles()
  fetchSlots()
  slotTimer = setInterval(fetchSlots, 10000)
})

onUnmounted(() => {
  clearPreviewUrl()
  if (slotTimer) clearInterval(slotTimer)
})
</script>