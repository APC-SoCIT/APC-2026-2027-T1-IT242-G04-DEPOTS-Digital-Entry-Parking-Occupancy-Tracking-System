<template>
  <div class="min-h-screen bg-slate-100 flex flex-col">

    <!-- Top Bar -->
    <header class="bg-[#1a3b5c] text-white py-4 px-6 shadow-md flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold">DEPOTS</h1>
        <p class="text-xs text-slate-300">BMO Admin Dashboard</p>
      </div>
      <div class="flex items-center gap-4">
        <span class="text-sm">Welcome, {{ currentUser.full_name || 'BMO Admin' }}!</span>
        <button @click="handleLogout" class="text-sm bg-white text-[#1a3b5c] px-3 py-1 rounded hover:bg-slate-200 transition">
          Logout
        </button>
      </div>
    </header>

    <main class="flex-1 p-6">

      <!-- Metrics -->
      <div class="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-sm text-gray-500">Total BMO Users</p>
          <p class="text-3xl font-bold text-[#1a3b5c]">{{ totalBmoUsers }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-sm text-gray-500">Total Guards</p>
          <p class="text-3xl font-bold text-[#1a3b5c]">{{ totalGuards }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-sm text-gray-500">Pending Approvals</p>
          <p class="text-3xl font-bold text-yellow-600">{{ pendingUsers.length }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-sm text-gray-500">Active Accounts</p>
          <p class="text-3xl font-bold text-green-600">{{ approvedUsers.length }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-sm text-gray-500">Inactive Accounts</p>
          <p class="text-3xl font-bold text-gray-500">{{ inactiveUsers.length }}</p>
        </div>
      </div>

      <!-- Tabs -->
      <div class="flex flex-wrap gap-4 mb-6">
        <button
          @click="activeTab = 'pending'"
          :class="[
            'px-6 py-2 rounded-lg font-medium transition',
            activeTab === 'pending'
              ? 'bg-[#1a3b5c] text-white'
              : 'bg-white text-[#1a3b5c] hover:bg-gray-200'
          ]"
        >
          Pending Requests ({{ pendingUsers.length }})
        </button>
        <button
          @click="activeTab = 'approved'"
          :class="[
            'px-6 py-2 rounded-lg font-medium transition',
            activeTab === 'approved'
              ? 'bg-[#1a3b5c] text-white'
              : 'bg-white text-[#1a3b5c] hover:bg-gray-200'
          ]"
        >
          Active Users ({{ approvedUsers.length }})
        </button>
        <button
          @click="activeTab = 'inactive'"
          :class="[
            'px-6 py-2 rounded-lg font-medium transition',
            activeTab === 'inactive'
              ? 'bg-[#1a3b5c] text-white'
              : 'bg-white text-[#1a3b5c] hover:bg-gray-200'
          ]"
        >
          Inactive Users ({{ inactiveUsers.length }})
        </button>
      </div>

      <!-- Tab Content -->
      <div class="bg-white rounded-lg shadow p-6">

        <!-- Tab 1: Pending Requests -->
        <div v-if="activeTab === 'pending'">
          <h2 class="text-lg font-bold text-[#1a3b5c] mb-4">Pending Account Requests</h2>

          <p v-if="pendingUsers.length === 0" class="text-gray-500 text-sm py-4 text-center">
            No pending requests at the moment.
          </p>

          <table v-else class="w-full text-sm">
            <thead class="bg-slate-100 text-[#1a3b5c]">
              <tr>
                <th class="text-left px-3 py-2">Full Name</th>
                <th class="text-left px-3 py-2">APC ID</th>
                <th class="text-left px-3 py-2">APC ID File</th>
                <th class="text-left px-3 py-2">Submitted</th>
                <th class="text-left px-3 py-2">Assign Role & Action</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="u in pendingUsers" :key="u.id" class="border-b">
                <td class="px-3 py-2 font-medium">{{ u.full_name }}</td>
                <td class="px-3 py-2">{{ u.apc_id }}</td>
                <td class="px-3 py-2">
                  <a
                    v-if="u.id_url"
                    :href="u.id_url"
                    target="_blank"
                    class="text-blue-600 text-xs underline hover:text-blue-800"
                  >
                    View APC ID
                  </a>
                  <span v-else class="text-gray-400 text-xs">No file</span>
                </td>
                <td class="px-3 py-2 text-xs text-gray-500">{{ formatDate(u.created_at) }}</td>
                <td class="px-3 py-2">
                  <div class="flex gap-2 items-center">
                    <select
                      v-model="selectedRoles[u.id]"
                      class="border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-[#1a3b5c]"
                    >
                      <option value="" disabled>Select role</option>
                      <option value="student">Student</option>
                      <option value="faculty">Faculty</option>
                      <option value="staff">Staff</option>
                      <option value="guard">Security Guard</option>
                      <option value="bmo_user">BMO User</option>
                    </select>
                    <button
                      @click="approveUser(u.id)"
                      :disabled="!selectedRoles[u.id]"
                      class="bg-green-500 text-white px-3 py-1 rounded text-xs hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Approve
                    </button>
                    <button @click="rejectUser(u.id)" class="bg-red-500 text-white px-3 py-1 rounded text-xs hover:bg-red-600">
                      Reject
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Tab 2: Active Users -->
        <div v-if="activeTab === 'approved'">
          <h2 class="text-lg font-bold text-[#1a3b5c] mb-4">Active Accounts</h2>

          <p v-if="approvedUsers.length === 0" class="text-gray-500 text-sm py-4 text-center">
            No active accounts yet.
          </p>

          <div v-else class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-slate-100 text-[#1a3b5c]">
                <tr>
                  <th class="text-left px-3 py-2">Full Name</th>
                  <th class="text-left px-3 py-2">APC ID</th>
                  <th class="text-left px-3 py-2">Role</th>
                  <th class="text-left px-3 py-2">Status</th>
                  <th class="text-left px-3 py-2">Last Login</th>
                  <th class="text-left px-3 py-2">Approved By</th>
                  <th class="text-left px-3 py-2">Approved At</th>
                  <th class="text-left px-3 py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="u in approvedUsers" :key="u.id" class="border-b">
                  <td class="px-3 py-2 font-medium">{{ u.full_name }}</td>
                  <td class="px-3 py-2">{{ u.apc_id }}</td>
                  <td class="px-3 py-2 capitalize">{{ formatRole(u.user_type) }}</td>
                  <td class="px-3 py-2">
                    <span class="inline-block bg-green-100 text-green-700 text-xs font-medium px-2 py-0.5 rounded-full">Active</span>
                  </td>
                  <td class="px-3 py-2 text-xs text-gray-500">{{ formatLastLogin(u.last_login_at) }}</td>
                  <td class="px-3 py-2 text-xs text-gray-500">{{ truncateId(u.approved_by) }}</td>
                  <td class="px-3 py-2 text-xs text-gray-500">{{ formatDate(u.approved_at) }}</td>
                  <td class="px-3 py-2">
                    <button
                      v-if="canDeactivate(u)"
                      @click="openDeactivateModal(u)"
                      class="bg-red-500 text-white px-3 py-1 rounded text-xs hover:bg-red-600"
                    >
                      Deactivate
                    </button>
                    <span v-else class="text-gray-400 text-xs">—</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Tab 3: Inactive Users -->
        <div v-if="activeTab === 'inactive'">
          <h2 class="text-lg font-bold text-[#1a3b5c] mb-4">Inactive Accounts</h2>

          <p v-if="inactiveUsers.length === 0" class="text-gray-500 text-sm py-4 text-center">
            No inactive accounts.
          </p>

          <div v-else class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-slate-100 text-[#1a3b5c]">
                <tr>
                  <th class="text-left px-3 py-2">Full Name</th>
                  <th class="text-left px-3 py-2">APC ID</th>
                  <th class="text-left px-3 py-2">Role</th>
                  <th class="text-left px-3 py-2">Status</th>
                  <th class="text-left px-3 py-2">Inactive For</th>
                  <th class="text-left px-3 py-2">Deactivated On</th>
                  <th class="text-left px-3 py-2">Reason</th>
                  <th class="text-left px-3 py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="u in inactiveUsers" :key="u.id" class="border-b">
                  <td class="px-3 py-2 font-medium">{{ u.full_name }}</td>
                  <td class="px-3 py-2">{{ u.apc_id }}</td>
                  <td class="px-3 py-2 capitalize">{{ formatRole(u.user_type) }}</td>
                  <td class="px-3 py-2">
                    <span class="inline-block bg-gray-200 text-gray-600 text-xs font-medium px-2 py-0.5 rounded-full">Inactive</span>
                  </td>
                  <td class="px-3 py-2 text-xs text-gray-700 font-medium">{{ formatDuration(u.deactivated_at) }}</td>
                  <td class="px-3 py-2 text-xs text-gray-500">{{ formatDateTime(u.deactivated_at) }}</td>
                  <td class="px-3 py-2 text-xs text-gray-600">
                    <span>{{ reasonLabel(u.deactivation_reason) }}</span>
                    <span v-if="u.deactivation_note" class="block text-gray-500 italic">"{{ u.deactivation_note }}"</span>
                  </td>
                  <td class="px-3 py-2">
                    <button
                      @click="reactivateUser(u)"
                      class="bg-green-500 text-white px-3 py-1 rounded text-xs hover:bg-green-600"
                    >
                      Reactivate
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

      </div>

    </main>

    <!-- Deactivate Modal -->
    <div
      v-if="showDeactivateModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
      @click.self="closeDeactivateModal"
    >
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
        <h3 class="text-lg font-bold text-[#1a3b5c] mb-1">Deactivate Account</h3>
        <p class="text-sm text-gray-600 mb-4">
          You are about to deactivate
          <span class="font-semibold">{{ deactivateTarget?.full_name }}</span>
          ({{ deactivateTarget?.apc_id }}). They will no longer be able to log in. Their history is kept
          and the account can be reactivated later.
        </p>

        <label class="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
        <select
          v-model="deactivateReason"
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
        >
          <option value="" disabled>Select a reason</option>
          <option v-for="r in deactivationReasons" :key="r.value" :value="r.value">{{ r.label }}</option>
        </select>

        <div v-if="deactivateReason === 'other'" class="mt-3">
          <label class="block text-sm font-medium text-gray-700 mb-1">Please specify *</label>
          <textarea
            v-model="deactivateNote"
            rows="3"
            maxlength="300"
            placeholder="Type the reason..."
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
          ></textarea>
          <p class="text-xs text-gray-400 text-right">{{ deactivateNote.length }}/300</p>
        </div>

        <p v-if="deactivateError" class="text-red-500 text-sm mt-3">{{ deactivateError }}</p>

        <div class="flex justify-end gap-3 mt-5">
          <button
            @click="closeDeactivateModal"
            class="px-4 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
          >
            Cancel
          </button>
          <button
            @click="confirmDeactivate"
            :disabled="!canConfirmDeactivate || deactivateLoading"
            class="px-4 py-2 text-sm rounded-lg bg-red-500 text-white hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ deactivateLoading ? 'Deactivating...' : 'Deactivate' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Toast -->
    <div v-if="toast" class="fixed bottom-6 right-6 bg-[#1a3b5c] text-white px-6 py-3 rounded-lg shadow-lg">
      {{ toast }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const currentUser = ref({})
const pendingUsers = ref([])
const approvedUsers = ref([])
const inactiveUsers = ref([])
const activeTab = ref('pending')
const toast = ref('')
const selectedRoles = ref({})

// Deactivate modal state
const showDeactivateModal = ref(false)
const deactivateTarget = ref(null)
const deactivateReason = ref('')
const deactivateNote = ref('')
const deactivateError = ref('')
const deactivateLoading = ref(false)

const deactivationReasons = [
  { value: 'transferred_school', label: 'Transferring to another school' },
  { value: 'inactive_user', label: 'Inactive user' },
  { value: 'left_institution', label: 'Leaving the institution' },
  { value: 'resigned', label: 'Resigned' },
  { value: 'other', label: 'Other (please specify)' },
]

// Keeps "inactive for..." and "last login..." fresh without reloading
const now = ref(Date.now())
let timer = null

const totalBmoUsers = computed(() =>
  approvedUsers.value.filter(u => u.user_type === 'bmo_user').length
)
const totalGuards = computed(() =>
  approvedUsers.value.filter(u => u.user_type === 'guard').length
)

const canConfirmDeactivate = computed(() => {
  if (!deactivateReason.value) return false
  if (deactivateReason.value === 'other' && deactivateNote.value.trim().length < 3) return false
  return true
})

const getToken = () => localStorage.getItem('depots_token')

const showToast = (msg) => {
  toast.value = msg
  setTimeout(() => { toast.value = '' }, 3000)
}

const fetchPending = async () => {
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/users/pending`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
    if (res.ok) pendingUsers.value = await res.json()
  } catch (err) {
    console.error('Failed to fetch pending users:', err)
  }
}

const fetchApproved = async () => {
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/users/approved`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
    if (res.ok) approvedUsers.value = await res.json()
  } catch (err) {
    console.error('Failed to fetch approved users:', err)
  }
}

const fetchInactive = async () => {
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/users/inactive`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
    if (res.ok) inactiveUsers.value = await res.json()
  } catch (err) {
    console.error('Failed to fetch inactive users:', err)
  }
}

const approveUser = async (id) => {
  const role = selectedRoles.value[id]
  if (!role) {
    showToast('Please select a role before approving.')
    return
  }
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/users/${id}/approve`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${getToken()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ role }),
    })
    if (res.ok) {
      showToast(`Account approved with role: ${formatRole(role)}.`)
      delete selectedRoles.value[id]
      await fetchPending()
      await fetchApproved()
    } else {
      const data = await res.json()
      showToast(data.message || 'Failed to approve user.')
    }
  } catch (err) {
    showToast('Failed to approve user.')
  }
}

const rejectUser = async (id) => {
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/users/${id}/reject`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${getToken()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reason: 'Rejected by BMO Admin' }),
    })
    if (res.ok) {
      showToast('Account rejected.')
      await fetchPending()
    }
  } catch (err) {
    showToast('Failed to reject user.')
  }
}

// ----- Deactivate / Reactivate -----
const canDeactivate = (u) => {
  return u.user_type !== 'bmo_admin' && u.id !== currentUser.value.id
}

const openDeactivateModal = (u) => {
  deactivateTarget.value = u
  deactivateReason.value = ''
  deactivateNote.value = ''
  deactivateError.value = ''
  showDeactivateModal.value = true
}

const closeDeactivateModal = () => {
  if (deactivateLoading.value) return
  showDeactivateModal.value = false
  deactivateTarget.value = null
}

const confirmDeactivate = async () => {
  if (!canConfirmDeactivate.value || !deactivateTarget.value) return

  deactivateLoading.value = true
  deactivateError.value = ''

  try {
    const res = await fetch(
      `${import.meta.env.VITE_API_URL}/api/users/${deactivateTarget.value.id}/deactivate`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${getToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reason: deactivateReason.value,
          note: deactivateReason.value === 'other' ? deactivateNote.value.trim() : undefined,
        }),
      },
    )

    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      deactivateError.value = Array.isArray(data.message)
        ? data.message.join(', ')
        : data.message || 'Failed to deactivate user.'
      return
    }

    showToast(`${deactivateTarget.value.full_name} has been deactivated.`)
    showDeactivateModal.value = false
    deactivateTarget.value = null
    await fetchApproved()
    await fetchInactive()
  } catch (err) {
    deactivateError.value = 'Server error. Please try again.'
  } finally {
    deactivateLoading.value = false
  }
}

const reactivateUser = async (u) => {
  if (!window.confirm(`Reactivate ${u.full_name}? They will be able to log in again.`)) return

  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/users/${u.id}/reactivate`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${getToken()}` },
    })
    if (res.ok) {
      showToast(`${u.full_name} has been reactivated.`)
      await fetchApproved()
      await fetchInactive()
    } else {
      const data = await res.json().catch(() => ({}))
      showToast(data.message || 'Failed to reactivate user.')
    }
  } catch (err) {
    showToast('Failed to reactivate user.')
  }
}

const handleLogout = () => {
  localStorage.removeItem('depots_token')
  localStorage.removeItem('depots_user')
  router.push('/login')
}

// ----- Formatting helpers -----
const formatRole = (type) => {
  if (!type) return '—'
  if (type === 'bmo_user') return 'BMO User'
  if (type === 'bmo_admin') return 'BMO Admin'
  if (type === 'guard') return 'Security Guard'
  return type.charAt(0).toUpperCase() + type.slice(1)
}

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString()
}

const formatDateTime = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString()
}

const truncateId = (id) => {
  if (!id) return '-'
  return id.substring(0, 8) + '...'
}

// "3 days, 4 hrs" / "5 hrs, 12 min" / "20 min"
const formatDuration = (dateStr) => {
  if (!dateStr) return '-'
  const diff = Math.max(0, now.value - new Date(dateStr).getTime())
  const totalMinutes = Math.floor(diff / 60000)
  const days = Math.floor(totalMinutes / 1440)
  const hours = Math.floor((totalMinutes % 1440) / 60)
  const minutes = totalMinutes % 60

  if (totalMinutes < 1) return 'less than a minute'
  if (days > 0) return `${days} day${days !== 1 ? 's' : ''}, ${hours} hr${hours !== 1 ? 's' : ''}`
  if (hours > 0) return `${hours} hr${hours !== 1 ? 's' : ''}, ${minutes} min`
  return `${minutes} min`
}

const formatLastLogin = (dateStr) => {
  if (!dateStr) return 'Never logged in'
  return `${formatDuration(dateStr)} ago`
}

const reasonLabel = (value) => {
  const found = deactivationReasons.find(r => r.value === value)
  return found ? found.label : (value || '—')
}

onMounted(() => {
  const stored = localStorage.getItem('depots_user')
  if (stored) currentUser.value = JSON.parse(stored)
  fetchPending()
  fetchApproved()
  fetchInactive()
  timer = setInterval(() => { now.value = Date.now() }, 60000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>