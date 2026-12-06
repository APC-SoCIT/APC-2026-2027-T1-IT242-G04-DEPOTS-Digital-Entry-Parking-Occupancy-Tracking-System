<template>
  <div class="min-h-screen bg-slate-100 flex flex-col">

    <!-- Top Bar -->
    <header class="bg-[#1a3b5c] text-white py-4 px-4 sm:px-6 shadow-md flex flex-wrap justify-between items-center gap-3">
      <div>
        <h1 class="text-xl sm:text-2xl font-bold">DEPOTS</h1>
        <p class="text-xs text-slate-300">BMO User Dashboard</p>
      </div>
      <div class="flex items-center flex-wrap gap-2 sm:gap-4">
        <button
          @click="showLogbookModal = true"
          class="text-xs sm:text-sm bg-green-500 text-white min-h-11 px-3 py-2 rounded hover:bg-green-600 transition font-medium"
        >
          Generate Logbook
        </button>
        <span class="text-xs sm:text-sm hidden sm:inline">Welcome, {{ currentUser.full_name || 'BMO User' }}!</span>
        <button
          @click="handleLogout"
          class="text-xs sm:text-sm bg-white text-[#1a3b5c] min-h-11 px-3 py-2 rounded hover:bg-slate-200 transition font-medium"
        >
          Logout
        </button>
      </div>
    </header>

    <!-- PARKING FULL banner -->
    <div
      v-if="isParkingFull"
      class="bg-red-600 text-white text-center py-3 px-4 font-black text-lg sm:text-xl tracking-widest"
    >
      PARKING FULL — ENTRY BLOCKED
    </div>

    <main class="flex-1 p-4 sm:p-6">

      <!-- TABS -->
      <div class="flex gap-2 sm:gap-4 mb-6">
        <button
          @click="activeTab = 'dashboard'"
          :class="[
            'px-4 sm:px-6 py-2.5 rounded-lg font-medium text-sm transition min-h-11',
            activeTab === 'dashboard' ? 'bg-[#1a3b5c] text-white' : 'bg-white text-[#1a3b5c] hover:bg-gray-200'
          ]"
        >
          Dashboard
        </button>
        <button
          @click="activeTab = 'logs'"
          :class="[
            'px-4 sm:px-6 py-2.5 rounded-lg font-medium text-sm transition min-h-11',
            activeTab === 'logs' ? 'bg-[#1a3b5c] text-white' : 'bg-white text-[#1a3b5c] hover:bg-gray-200'
          ]"
        >
          Vehicle Logs
        </button>
      </div>

      <!-- DASHBOARD TAB -->
      <div v-if="activeTab === 'dashboard'">

        <!-- Metrics -->
        <div class="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4 mb-6">
          <div class="bg-white rounded-lg shadow p-4">
            <p class="text-xs sm:text-sm text-gray-500">Total Slots</p>
            <p class="text-2xl sm:text-3xl font-bold text-[#1a3b5c]">{{ summary.total }}</p>
          </div>
          <div class="bg-white rounded-lg shadow p-4">
            <p class="text-xs sm:text-sm text-gray-500">Available</p>
            <p class="text-2xl sm:text-3xl font-bold text-green-600">{{ summary.available }}</p>
          </div>
          <div class="bg-white rounded-lg shadow p-4">
            <p class="text-xs sm:text-sm text-gray-500">Occupied</p>
            <p class="text-2xl sm:text-3xl font-bold text-red-600">{{ summary.occupied }}</p>
          </div>
          <div class="bg-white rounded-lg shadow p-4">
            <p class="text-xs sm:text-sm text-gray-500">Unavailable</p>
            <p class="text-2xl sm:text-3xl font-bold text-blue-600">{{ summary.unavailable }}</p>
          </div>
          <div class="bg-white rounded-lg shadow p-4 col-span-2 md:col-span-1">
            <p class="text-xs sm:text-sm text-gray-500">Pending Approvals</p>
            <p class="text-2xl sm:text-3xl font-bold text-yellow-600">{{ pendingVehicles.length }}</p>
          </div>
        </div>

        <!-- Staff RFID Card Binding Module -->
        <div class="bg-white rounded-lg shadow p-4 sm:p-6 mb-6">
          <h2 class="text-base sm:text-lg font-semibold text-[#1a3b5c] mb-4">Staff RFID Card Binding</h2>
          <RfidBinder
            :isStaff="true"
            @card-bound="refreshData"
          />
        </div>

        <!-- Pending Vehicle Approvals -->
        <div class="bg-white rounded-lg shadow p-4 sm:p-6 mb-6">
          <h2 class="text-base sm:text-lg font-semibold text-[#1a3b5c] mb-4">Pending Vehicle Registrations</h2>
          <div v-if="pendingVehicles.length === 0" class="text-gray-500 text-sm py-4 text-center">
            No pending vehicle registrations.
          </div>
          <div v-else class="overflow-x-auto">
            <table class="w-full text-sm">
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
                  <td class="px-3 py-2">
                    <div class="flex gap-2">
                      <button @click="detailsVehicleId = v.id" class="bg-[#1a3b5c] text-white min-h-11 px-3 py-1.5 rounded text-xs hover:bg-[#15304a]">Details</button>
                      <button @click="approveVehicle(v.id)" class="bg-green-500 text-white min-h-11 px-3 py-1.5 rounded text-xs hover:bg-green-600">Approve</button>
                      <button @click="openRejectModal(v.id)" class="bg-red-500 text-white min-h-11 px-3 py-1.5 rounded text-xs hover:bg-red-600">Reject</button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Slot Map + Recent Entries -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">

          <!-- Live Slot Map -->
          <div class="lg:col-span-2 bg-white rounded-lg shadow p-4">
            <h2 class="text-base sm:text-lg font-semibold text-[#1a3b5c] mb-3">Live Slot Map</h2>

            <p v-if="slotsError" class="text-red-500 text-sm mb-2">{{ slotsError }}</p>
            <p v-else-if="slots.length === 0" class="text-gray-500 text-sm mb-2">No slots found.</p>

            <div class="grid grid-cols-5 sm:grid-cols-10 gap-2">
              <button
                v-for="slot in slots"
                :key="slot.id"
                type="button"
                @click="openPopover(slot, $event)"
                :class="slotClass(slot)"
                class="h-11 rounded flex items-center justify-center text-white text-xs font-bold hover:ring-2 hover:ring-[#1a3b5c] transition"
              >
                {{ slot.slot_label }}
              </button>
            </div>
            <div class="flex flex-wrap gap-3 sm:gap-4 mt-4 text-xs sm:text-sm">
              <span class="flex items-center gap-1"><span class="w-4 h-4 bg-green-500 rounded"></span> Free</span>
              <span class="flex items-center gap-1"><span class="w-4 h-4 bg-red-500 rounded"></span> Occupied</span>
              <span class="flex items-center gap-1"><span class="w-4 h-4 bg-blue-500 rounded"></span> Unavailable</span>
              <span class="flex items-center gap-1"><span class="w-4 h-4 bg-gray-400 rounded"></span> Unknown</span>
            </div>
            <p class="text-xs text-gray-400 mt-2">Click a slot to see its status or manage it. The map refreshes every 5 seconds.</p>
          </div>

          <!-- Recent Entries -->
          <div class="bg-white rounded-lg shadow p-4">
            <h2 class="text-base sm:text-lg font-semibold text-[#1a3b5c] mb-3">Recent Entries</h2>
            <p v-if="recentEntries.length === 0" class="text-gray-500 text-sm py-2">No recent entries.</p>
            <ul v-else class="divide-y divide-gray-200">
              <li v-for="entry in recentEntries" :key="entry.event_id" class="py-2 text-sm">
                <p class="font-medium">{{ entry.driver_name }}</p>
                <p class="text-gray-500 text-xs">{{ formatTime(entry.event_time) }} – {{ entry.plate_number }}</p>
              </li>
            </ul>
          </div>
        </div>

        <!-- Analytics (sample data) -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="bg-white rounded-lg shadow p-4">
            <h2 class="text-base sm:text-lg font-semibold text-[#1a3b5c] mb-1">Peak Hours</h2>
            <p class="text-xs text-gray-400 mb-3">Sample data</p>
            <div class="flex items-end gap-2 h-40">
              <div v-for="hour in peakHours" :key="hour.label" class="flex-1 flex flex-col items-center">
                <div :style="{ height: hour.value + '%' }" class="w-full bg-[#1a3b5c] rounded-t"></div>
                <p class="text-xs text-gray-500 mt-2">{{ hour.label }}</p>
              </div>
            </div>
          </div>
          <div class="bg-white rounded-lg shadow p-4">
            <h2 class="text-base sm:text-lg font-semibold text-[#1a3b5c] mb-1">User Type Breakdown</h2>
            <p class="text-xs text-gray-400 mb-3">Sample data</p>
            <ul class="space-y-2 text-sm">
              <li v-for="user in userBreakdown" :key="user.label" class="flex justify-between">
                <span>{{ user.label }}</span>
                <span class="font-medium">{{ user.value }}%</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <!-- VEHICLE LOGS TAB -->
      <div v-if="activeTab === 'logs'" class="bg-white rounded-lg shadow p-4 sm:p-6">
        <VehicleLogsTab />
      </div>

    </main>

    <!-- VEHICLE DETAILS MODAL -->
    <VehicleDetailsModal
      v-if="detailsVehicleId"
      :vehicle-id="detailsVehicleId"
      @close="detailsVehicleId = null"
    />

    <!-- SLOT POPOVER -->
    <div v-if="popoverSlot" class="fixed inset-0 z-40" @click="closePopover"></div>
    <div
      v-if="popoverSlot"
      :style="popoverStyle"
      class="fixed z-40 bg-white text-gray-800 border border-gray-200 rounded-lg shadow-2xl p-4 text-left"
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
        class="w-full min-h-11 bg-blue-600 text-white text-sm py-2 rounded-lg hover:bg-blue-700 transition"
      >
        Clear Override
      </button>

      <button
        v-else-if="popoverSlot.status === 'free'"
        @click="openUnavailableModal"
        class="w-full min-h-11 bg-[#1a3b5c] text-white text-sm py-2 rounded-lg hover:bg-[#15304a] transition"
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
      class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
      @click.self="closeUnavailableModal"
    >
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <h3 class="text-lg font-bold text-[#1a3b5c] mb-1">Mark Slot Unavailable</h3>
        <p class="text-sm text-gray-600 mb-4">
          Slot <span class="font-semibold">{{ popoverSlot?.slot_label }}</span> will be blocked from use until you clear the override.
        </p>

        <label class="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
        <select
          v-model="unavailableReason"
          class="w-full min-h-11 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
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
          <button @click="closeUnavailableModal" class="min-h-11 px-4 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200">
            Cancel
          </button>
          <button
            @click="confirmUnavailable"
            :disabled="!canConfirmUnavailable || unavailableLoading"
            class="min-h-11 px-4 py-2 text-sm rounded-lg bg-[#1a3b5c] text-white hover:bg-[#15304a] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ unavailableLoading ? 'Saving...' : 'Mark Unavailable' }}
          </button>
        </div>
      </div>
    </div>

    <!-- CLEAR OVERRIDE CONFIRM -->
    <div
      v-if="showClearConfirm"
      class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
      @click.self="closeClearConfirm"
    >
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6 max-h-[90vh] overflow-y-auto">
        <h3 class="text-lg font-bold text-[#1a3b5c] mb-2">Clear Override?</h3>
        <p class="text-sm text-gray-600">
          Slot <span class="font-semibold">{{ popoverSlot?.slot_label }}</span> will return to its normal state and can be used again.
        </p>
        <p v-if="clearError" class="text-red-500 text-sm mt-3">{{ clearError }}</p>
        <div class="flex justify-end gap-3 mt-5">
          <button @click="closeClearConfirm" class="min-h-11 px-4 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200">
            Cancel
          </button>
          <button
            @click="confirmClear"
            :disabled="clearLoading"
            class="min-h-11 px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {{ clearLoading ? 'Clearing...' : 'Clear Override' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Logbook Modal -->
    <div v-if="showLogbookModal" class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div class="bg-white rounded-lg shadow-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h2 class="text-xl font-bold text-[#1a3b5c] mb-4">Generate Printable Logbook</h2>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
            <input v-model="logbookStartDate" type="date" class="w-full min-h-11 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">End Date</label>
            <input v-model="logbookEndDate" type="date" class="w-full min-h-11 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Format</label>
            <div class="flex gap-4">
              <label class="flex items-center gap-2 text-sm min-h-11"><input type="radio" value="pdf" v-model="logbookFormat" class="w-4 h-4" /> PDF</label>
              <label class="flex items-center gap-2 text-sm min-h-11"><input type="radio" value="csv" v-model="logbookFormat" class="w-4 h-4" /> CSV</label>
            </div>
          </div>
          <p v-if="logbookMessage" class="text-sm text-center" :class="logbookError ? 'text-red-500' : 'text-green-600'">{{ logbookMessage }}</p>
        </div>
        <div class="flex gap-3 mt-6">
          <button @click="showLogbookModal = false" class="flex-1 min-h-11 bg-gray-200 text-gray-700 py-2 rounded-lg hover:bg-gray-300 transition">Cancel</button>
          <button @click="generateLogbook" :disabled="logbookLoading" class="flex-1 min-h-11 bg-[#1a3b5c] text-white py-2 rounded-lg hover:bg-[#15304a] transition disabled:opacity-50">
            {{ logbookLoading ? 'Generating...' : 'Generate & Download' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Rejection Modal -->
    <div v-if="showRejectModal" class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div class="bg-white rounded-lg shadow-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h2 class="text-xl font-bold text-red-600 mb-4">Reject Vehicle Registration</h2>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
            <select v-model="rejectForm.reason" class="w-full min-h-11 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500">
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
          <button @click="showRejectModal = false" class="flex-1 min-h-11 bg-gray-200 text-gray-700 py-2 rounded-lg hover:bg-gray-300 transition">Cancel</button>
          <button @click="confirmReject" :disabled="!rejectForm.reason || !rejectForm.remarks" class="flex-1 min-h-11 bg-red-500 text-white py-2 rounded-lg hover:bg-red-600 transition disabled:opacity-50">
            Confirm Rejection
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import VehicleLogsTab from '../components/VehicleLogsTab.vue'
import VehicleDetailsModal from '../components/VehicleDetailsModal.vue'
import RfidBinder from '../components/RfidBinder.vue'
import { useNotify } from '../composables/useNotify'

const router = useRouter()
const notify = useNotify()
const API = import.meta.env.VITE_API_URL
const currentUser = ref({})
const pendingVehicles = ref([])

// Tabs
const activeTab = ref('dashboard')

// Vehicle details modal
const detailsVehicleId = ref(null)

// Rejection modal state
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

// Slots (loaded from the backend)
const slots = ref([])
const summary = ref({ total: 0, available: 0, occupied: 0, unavailable: 0 })
const slotsError = ref('')
const isParkingFull = computed(() => summary.value.total > 0 && summary.value.available === 0)

// Slot popover + modals
const popoverSlotId = ref(null)
const popoverStyle = ref({})
const popoverSlot = computed(() => slots.value.find(s => s.id === popoverSlotId.value) || null)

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

const canConfirmUnavailable = computed(() => {
  if (!unavailableReason.value) return false
  if (unavailableReason.value === 'other' && unavailableNote.value.trim().length < 3) return false
  return true
})

// Recent entries (from the real logs)
const recentEntries = ref([])

// Sample analytics (not connected to the database yet)
const peakHours = [
  { label: '7am', value: 40 }, { label: '8am', value: 90 }, { label: '9am', value: 70 },
  { label: '10am', value: 55 }, { label: '11am', value: 35 }, { label: '12pm', value: 25 }, { label: '1pm', value: 60 },
]

const userBreakdown = [
  { label: 'Faculty', value: 45 }, { label: 'Student', value: 30 }, { label: 'Visitor', value: 17 }, { label: 'Other', value: 8 },
]

const getToken = () => localStorage.getItem('depots_token')
const authHeaders = () => ({ Authorization: `Bearer ${getToken()}` })
const jsonHeaders = () => ({ ...authHeaders(), 'Content-Type': 'application/json' })

const showToast = (msg, type) => notify.show(msg, type)

const errorMessage = (data, fallback) => {
  if (!data) return fallback
  return Array.isArray(data.message) ? data.message.join(', ') : data.message || fallback
}

// ----- Data loading -----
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
  }
}

const fetchPending = async () => {
  try {
    const res = await fetch(`${API}/api/vehicles/pending`, { headers: authHeaders() })
    if (res.ok) pendingVehicles.value = await res.json()
  } catch (err) {
    console.error('Failed to fetch pending vehicles:', err)
  }
}

const fetchRecentEntries = async () => {
  try {
    const res = await fetch(`${API}/api/logs?page=1`, { headers: authHeaders() })
    if (res.ok) {
      const data = await res.json()
      recentEntries.value = (data.logs || [])
        .filter(l => l.event_type === 'Entry')
        .slice(0, 6)
    }
  } catch (err) {
    console.error('Failed to fetch recent entries:', err)
  }
}

const refreshData = async () => {
  await Promise.all([fetchSlots(), fetchPending(), fetchRecentEntries()])
}

let refreshTimer = null

// ----- Vehicle approvals -----
const approveVehicle = async (id) => {
  try {
    const res = await fetch(`${API}/api/vehicles/${id}/approve`, {
      method: 'PATCH',
      headers: authHeaders(),
    })
    if (res.ok) {
      showToast('Vehicle approved successfully.')
      await fetchPending()
    } else {
      const data = await res.json().catch(() => ({}))
      showToast(errorMessage(data, 'Failed to approve vehicle.'))
    }
  } catch (err) {
    showToast('Failed to approve vehicle.')
  }
}

const openRejectModal = (id) => {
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
    const res = await fetch(`${API}/api/vehicles/${rejectForm.value.id}/reject`, {
      method: 'PATCH',
      headers: jsonHeaders(),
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
      const data = await res.json().catch(() => ({}))
      showToast(errorMessage(data, 'Failed to reject.'))
    }
  } catch (err) {
    showToast('Failed to reject vehicle.')
  }
}

// ----- Slot display helpers -----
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
    unknown: 'bg-gray-400',
  }[state]
}

const unavailableReasonLabel = (value) => {
  const found = unavailableReasons.find(r => r.value === value)
  return found ? found.label : (value || '—')
}

// ----- Slot popover -----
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

// ----- Mark Unavailable -----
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
      headers: jsonHeaders(),
      body: JSON.stringify({
        reason: unavailableReason.value,
        note: unavailableReason.value === 'other' ? unavailableNote.value.trim() : undefined,
      }),
    })
    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      unavailableError.value = errorMessage(data, 'Failed to mark slot unavailable.')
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

// ----- Clear Override -----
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

// ----- Logbook -----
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
    const res = await fetch(`${API}/api/reports/logbook`, {
      method: 'POST',
      headers: jsonHeaders(),
      body: JSON.stringify({
        start_date: logbookStartDate.value,
        end_date: logbookEndDate.value,
        format: logbookFormat.value,
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      logbookError.value = true
      logbookMessage.value = errorMessage(err, 'Failed to generate logbook.')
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
    setTimeout(() => { showLogbookModal.value = false; logbookMessage.value = '' }, 2000)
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

// ----- Formatting helpers -----
const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString()
}

const formatDateTime = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString()
}

const formatTime = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

onMounted(() => {
  const stored = localStorage.getItem('depots_user')
  if (stored) currentUser.value = JSON.parse(stored)
  refreshData()
  refreshTimer = setInterval(refreshData, 5000)
})

onUnmounted(() => {
  if (refreshTimer) clearInterval(refreshTimer)
})
</script>