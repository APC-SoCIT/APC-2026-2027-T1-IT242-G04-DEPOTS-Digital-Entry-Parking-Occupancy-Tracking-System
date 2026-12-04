<template>
  <div
    class="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
    @click.self="emit('close')"
  >
    <div class="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">

      <!-- Header -->
      <div class="flex items-start justify-between p-5 border-b border-gray-200">
        <div>
          <p class="text-xs text-gray-500">Vehicle information</p>
          <h3 class="text-2xl font-black text-[#1a3b5c]">{{ vehicle ? vehicle.plate_number : '...' }}</h3>
        </div>
        <button
          @click="emit('close')"
          class="text-3xl leading-none text-gray-400 hover:text-gray-600"
          aria-label="Close"
        >
          &times;
        </button>
      </div>

      <div class="p-5">

        <p v-if="loading" class="text-gray-500 text-sm text-center py-8">Loading vehicle details...</p>

        <div v-else-if="error" class="text-center py-6">
          <p class="text-red-600 text-sm mb-3">{{ error }}</p>
          <button
            @click="load"
            class="px-4 py-2 text-sm rounded-lg bg-[#1a3b5c] text-white hover:bg-[#15304a]"
          >
            Try again
          </button>
        </div>

        <div v-else-if="vehicle" class="space-y-5">

          <!-- Status -->
          <div class="flex items-center gap-3">
            <span
              :class="statusClass(vehicle.status)"
              class="text-sm font-semibold px-3 py-1 rounded-full capitalize"
            >
              {{ vehicle.status }}
            </span>
            <span class="text-xs text-gray-500">Submitted {{ formatDateTime(vehicle.created_at) }}</span>
          </div>

          <!-- Rejection reason -->
          <div
            v-if="vehicle.status === 'rejected'"
            class="bg-red-50 border border-red-200 rounded-lg p-3 text-sm"
          >
            <p class="font-semibold text-red-700 mb-1">Why this was rejected</p>
            <p class="text-red-800">{{ vehicle.rejection_reason || 'No reason was recorded.' }}</p>
            <p v-if="vehicle.rejection_remarks" class="text-red-700 mt-1 italic">
              "{{ vehicle.rejection_remarks }}"
            </p>
          </div>

          <!-- Owner (BMO staff only) -->
          <div v-if="vehicle.owner" class="bg-slate-50 rounded-lg p-3 text-sm">
            <p class="text-xs text-gray-500">Owner</p>
            <p class="font-medium">{{ vehicle.owner.full_name }}</p>
            <p class="text-xs text-gray-500">APC ID: {{ vehicle.owner.apc_id }}</p>
          </div>

          <!-- Details -->
          <div class="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p class="text-xs text-gray-500">Plate Number</p>
              <p class="font-semibold">{{ vehicle.plate_number }}</p>
            </div>
            <div>
              <p class="text-xs text-gray-500">Vehicle Type</p>
              <p class="font-semibold capitalize">{{ vehicle.vehicle_type }}</p>
            </div>
            <div>
              <p class="text-xs text-gray-500">OR/CR Number</p>
              <p class="font-semibold">{{ vehicle.or_cr_number || '—' }}</p>
            </div>
            <div>
              <p class="text-xs text-gray-500">School Year</p>
              <p class="font-semibold">{{ vehicle.school_year || '—' }}</p>
            </div>
          </div>

          <!-- RFID -->
          <div class="border border-gray-200 rounded-lg p-3 text-sm">
            <p class="text-xs text-gray-500 mb-1">RFID Binding</p>
            <div v-if="vehicle.rfid.bound">
              <p class="font-semibold text-green-700">
                Active card {{ vehicle.rfid.card_hint }}
              </p>
              <p v-if="vehicle.rfid.scope === 'vehicle'" class="text-xs text-gray-500">
                Bound to this vehicle
              </p>
              <p v-else class="text-xs text-gray-500">Bound to the owner's account</p>
            </div>
            <div v-else>
              <p class="font-semibold text-gray-700">No RFID card bound</p>
              <p v-if="vehicle.status === 'approved'" class="text-xs text-gray-500">
                Visit the BMO office to have a card bound.
              </p>
              <p v-else class="text-xs text-gray-500">
                A card can be bound after the vehicle is approved.
              </p>
            </div>
          </div>

          <!-- OR/CR document -->
          <div>
            <p class="text-xs text-gray-500 mb-2">OR/CR Document</p>
            <div v-if="vehicle.or_cr_url">
              <img
                v-if="isImage && !imageFailed"
                :src="vehicle.or_cr_url"
                alt="OR/CR document"
                class="max-h-64 w-full object-contain rounded-lg border border-gray-200 bg-slate-50"
                @error="imageFailed = true"
              />
              <p v-else-if="imageFailed" class="text-xs text-red-600 mb-2">
                Unable to preview the document. Use the link below to open the file.
              </p>
              <a
                :href="vehicle.or_cr_url"
                target="_blank"
                rel="noopener"
                class="inline-block mt-2 text-sm text-blue-600 underline hover:text-blue-800"
              >
                Open the full document
              </a>
            </div>
            <p v-else class="text-sm text-gray-500">No document on file.</p>
          </div>

          <!-- History -->
          <div>
            <p class="text-xs text-gray-500 mb-2">Registration History</p>
            <ul class="space-y-2">
              <li v-for="(h, i) in vehicle.history" :key="i" class="text-sm border-l-4 border-[#1a3b5c] pl-3">
                <p class="font-medium">{{ h.event }}</p>
                <p class="text-xs text-gray-500">{{ formatDateTime(h.at) }}</p>
                <p v-if="h.note" class="text-xs text-gray-600 italic">{{ h.note }}</p>
              </li>
            </ul>
          </div>

          <!-- Editing note -->
          <p v-if="vehicle.status === 'approved'" class="text-xs bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg p-3">
            Approved vehicles cannot be edited directly. Contact BMO support for changes.
          </p>
          <p v-else-if="vehicle.can_edit" class="text-xs text-gray-500">
            You can edit this vehicle from the My Vehicles list. Saving sends it back to Pending for review.
          </p>
        </div>
      </div>

      <div class="p-5 border-t border-gray-200 text-right">
        <button
          @click="emit('close')"
          class="px-5 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
        >
          Close
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'

const props = defineProps({
  vehicleId: { type: String, required: true },
})
const emit = defineEmits(['close'])

const router = useRouter()
const API = import.meta.env.VITE_API_URL
const vehicle = ref(null)
const loading = ref(true)
const error = ref('')
const imageFailed = ref(false)

const isImage = computed(() => {
  const url = vehicle.value?.or_cr_url || ''
  return /\.(png|jpe?g)(\?.*)?$/i.test(url)
})

const load = async () => {
  loading.value = true
  error.value = ''
  imageFailed.value = false

  try {
    const res = await fetch(`${API}/api/vehicle-info/${props.vehicleId}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('depots_token')}` },
    })
    const data = await res.json().catch(() => ({}))

    if (res.status === 401) {
      localStorage.removeItem('depots_token')
      localStorage.removeItem('depots_user')
      router.push('/login')
      return
    }

    if (!res.ok) {
      error.value = Array.isArray(data.message)
        ? data.message.join(', ')
        : data.message || 'Could not load the vehicle details.'
      return
    }

    vehicle.value = data
  } catch (err) {
    error.value = 'Could not reach the server.'
  } finally {
    loading.value = false
  }
}

const statusClass = (status) => ({
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
}[status] || 'bg-gray-100 text-gray-700')

const formatDateTime = (value) => {
  if (!value) return '-'
  return new Date(value).toLocaleString()
}

const onKey = (e) => {
  if (e.key === 'Escape') emit('close')
}

onMounted(() => {
  window.addEventListener('keydown', onKey)
  load()
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKey)
})
</script>