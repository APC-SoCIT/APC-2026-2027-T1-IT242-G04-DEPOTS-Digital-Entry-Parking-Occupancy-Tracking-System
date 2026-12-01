<template>
  <div>
    <h2 class="text-lg font-bold text-[#1a3b5c] mb-4">Vehicle Logs</h2>

    <!-- Filters -->
    <div class="flex flex-col md:flex-row gap-3 mb-3 md:items-end">
      <div class="flex-1">
        <label class="block text-xs text-gray-500 mb-1">Plate number</label>
        <input
          v-model="search"
          @keyup.enter="applyFilters"
          type="text"
          maxlength="20"
          placeholder="e.g. ABC 1234"
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
        />
      </div>
      <div>
        <label class="block text-xs text-gray-500 mb-1">From</label>
        <input
          v-model="fromDate"
          type="date"
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
        />
      </div>
      <div>
        <label class="block text-xs text-gray-500 mb-1">To</label>
        <input
          v-model="toDate"
          type="date"
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
        />
      </div>
      <div class="flex gap-2">
        <button
          @click="applyFilters"
          :disabled="!!dateError || loading"
          class="px-4 py-2 text-sm rounded-lg bg-[#1a3b5c] text-white hover:bg-[#15304a] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Search
        </button>
        <button
          @click="clearFilters"
          class="px-4 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
        >
          Clear
        </button>
        <button
          @click="fetchLogs(page)"
          :disabled="loading"
          class="px-4 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50"
        >
          Refresh
        </button>
      </div>
    </div>

    <p v-if="dateError" class="text-red-500 text-xs mb-2">{{ dateError }}</p>
    <p v-if="error" class="text-red-500 text-sm mb-2">{{ error }}</p>

    <p v-if="loading" class="text-gray-500 text-sm py-4 text-center">Loading logs...</p>

    <p
      v-else-if="logs.length === 0 && !error"
      class="text-gray-500 text-sm py-6 text-center"
    >
      No log entries found matching criteria.
    </p>

    <div v-else-if="logs.length > 0">
      <p class="text-xs text-gray-500 mb-2">Showing {{ firstRow }}–{{ lastRow }} of {{ total }}</p>

      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="bg-slate-100 text-[#1a3b5c]">
            <tr>
              <th class="text-left px-3 py-2">Timestamp</th>
              <th class="text-left px-3 py-2">Plate Number</th>
              <th class="text-left px-3 py-2">Driver Name</th>
              <th class="text-left px-3 py-2">Vehicle Type</th>
              <th class="text-left px-3 py-2">Event Type</th>
              <th class="text-left px-3 py-2">Gate ID</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in logs" :key="row.event_id" class="border-b">
              <td class="px-3 py-2 text-xs text-gray-600">{{ formatDateTime(row.event_time) }}</td>
              <td class="px-3 py-2 font-medium">{{ row.plate_number }}</td>
              <td class="px-3 py-2">{{ row.driver_name }}</td>
              <td class="px-3 py-2 capitalize">{{ row.vehicle_type }}</td>
              <td class="px-3 py-2">
                <span
                  :class="row.event_type === 'Entry'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-blue-100 text-blue-700'"
                  class="inline-block text-xs font-medium px-2 py-0.5 rounded-full"
                >
                  {{ row.event_type }}
                </span>
              </td>
              <td class="px-3 py-2 text-xs text-gray-600">{{ row.gate_id }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="flex items-center justify-between mt-4">
        <button
          @click="fetchLogs(page - 1)"
          :disabled="page <= 1 || loading"
          class="px-4 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Previous
        </button>
        <span class="text-sm text-gray-600">Page {{ page }} of {{ totalPages }}</span>
        <button
          @click="fetchLogs(page + 1)"
          :disabled="page >= totalPages || loading"
          class="px-4 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Next
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'

const API = import.meta.env.VITE_API_URL
const getToken = () => localStorage.getItem('depots_token')

const logs = ref([])
const page = ref(1)
const pageSize = ref(50)
const total = ref(0)
const totalPages = ref(1)
const loading = ref(false)
const error = ref('')

// What the user typed, and what was actually applied
const search = ref('')
const fromDate = ref('')
const toDate = ref('')
const applied = ref({ search: '', from: '', to: '' })

const dateError = computed(() => {
  if (fromDate.value && toDate.value && fromDate.value > toDate.value) {
    return 'Start date must not be after the end date.'
  }
  return ''
})

const firstRow = computed(() => (total.value === 0 ? 0 : (page.value - 1) * pageSize.value + 1))
const lastRow = computed(() => Math.min(page.value * pageSize.value, total.value))

const fetchLogs = async (pageNum = 1) => {
  loading.value = true
  error.value = ''

  try {
    const params = new URLSearchParams()
    if (applied.value.search) params.set('search', applied.value.search)
    if (applied.value.from) params.set('from', applied.value.from)
    if (applied.value.to) params.set('to', applied.value.to)
    params.set('page', String(pageNum))

    const res = await fetch(`${API}/api/logs?${params.toString()}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      error.value = Array.isArray(data.message)
        ? data.message.join(', ')
        : data.message || `Could not load logs (${res.status}).`
      logs.value = []
      return
    }

    logs.value = data.logs
    page.value = data.page
    pageSize.value = data.page_size
    total.value = data.total
    totalPages.value = data.total_pages
  } catch (err) {
    error.value = 'Could not reach the server.'
    logs.value = []
  } finally {
    loading.value = false
  }
}

const applyFilters = () => {
  if (dateError.value) return
  applied.value = {
    search: search.value.trim(),
    from: fromDate.value,
    to: toDate.value,
  }
  fetchLogs(1)
}

const clearFilters = () => {
  search.value = ''
  fromDate.value = ''
  toDate.value = ''
  applied.value = { search: '', from: '', to: '' }
  fetchLogs(1)
}

const formatDateTime = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString()
}

onMounted(() => fetchLogs(1))
</script>