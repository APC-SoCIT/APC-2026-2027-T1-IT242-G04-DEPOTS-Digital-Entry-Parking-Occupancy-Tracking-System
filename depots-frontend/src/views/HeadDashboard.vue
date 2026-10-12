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
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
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
          <p class="text-sm text-gray-500">Approved Accounts</p>
          <p class="text-3xl font-bold text-green-600">{{ approvedUsers.length }}</p>
        </div>
      </div>

      <!-- Tabs -->
      <div class="flex gap-4 mb-6">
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
          Approved Users ({{ approvedUsers.length }})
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

        <!-- Tab 2: Approved Users -->
        <div v-if="activeTab === 'approved'">
          <h2 class="text-lg font-bold text-[#1a3b5c] mb-4">Approved Accounts</h2>

          <p v-if="approvedUsers.length === 0" class="text-gray-500 text-sm py-4 text-center">
            No approved accounts yet.
          </p>

          <table v-else class="w-full text-sm">
            <thead class="bg-slate-100 text-[#1a3b5c]">
              <tr>
                <th class="text-left px-3 py-2">Full Name</th>
                <th class="text-left px-3 py-2">APC ID</th>
                <th class="text-left px-3 py-2">Role</th>
                <th class="text-left px-3 py-2">Approved By</th>
                <th class="text-left px-3 py-2">Approved At</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="u in approvedUsers" :key="u.id" class="border-b">
                <td class="px-3 py-2 font-medium">{{ u.full_name }}</td>
                <td class="px-3 py-2">{{ u.apc_id }}</td>
                <td class="px-3 py-2 capitalize">{{ formatRole(u.user_type) }}</td>
                <td class="px-3 py-2 text-xs text-gray-500">{{ truncateId(u.approved_by) }}</td>
                <td class="px-3 py-2 text-xs text-gray-500">{{ formatDate(u.approved_at) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

      </div>

    </main>

    <!-- Toast -->
    <div v-if="toast" class="fixed bottom-6 right-6 bg-[#1a3b5c] text-white px-6 py-3 rounded-lg shadow-lg">
      {{ toast }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const currentUser = ref({})
const pendingUsers = ref([])
const approvedUsers = ref([])
const activeTab = ref('pending')
const toast = ref('')
const selectedRoles = ref({})

const totalBmoUsers = computed(() =>
  approvedUsers.value.filter(u => u.user_type === 'bmo_user').length
)
const totalGuards = computed(() =>
  approvedUsers.value.filter(u => u.user_type === 'guard').length
)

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

const handleLogout = () => {
  localStorage.removeItem('depots_token')
  localStorage.removeItem('depots_user')
  router.push('/login')
}

const formatRole = (type) => {
  if (!type) return '—'
  if (type === 'bmo_user') return 'BMO User'
  if (type === 'guard') return 'Security Guard'
  return type.charAt(0).toUpperCase() + type.slice(1)
}

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString()
}

const truncateId = (id) => {
  if (!id) return '-'
  return id.substring(0, 8) + '...'
}

onMounted(() => {
  const stored = localStorage.getItem('depots_user')
  if (stored) currentUser.value = JSON.parse(stored)
  fetchPending()
  fetchApproved()
})
</script>