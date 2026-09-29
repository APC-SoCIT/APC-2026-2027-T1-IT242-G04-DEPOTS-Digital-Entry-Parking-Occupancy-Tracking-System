<template>
  <div class="min-h-screen bg-gray-100 p-6">
    <!-- Header -->
    <div class="bg-[#1a3b5c] text-white p-6 rounded-lg mb-6 flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold">Head Admin Dashboard</h1>
        <p class="text-slate-300 text-sm">Manage BMO User account requests</p>
      </div>
      <button
        @click="handleLogout"
        class="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition text-sm"
      >
        Logout
      </button>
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
        <h2 class="text-lg font-bold text-[#1a3b5c] mb-4">Pending Registration Requests</h2>

        <p v-if="pendingUsers.length === 0" class="text-gray-500 text-sm">
          No pending requests at the moment.
        </p>

        <table v-else class="w-full text-left">
          <thead class="bg-gray-50 text-gray-600 text-sm">
            <tr>
              <th class="p-3">Full Name</th>
              <th class="p-3">APC ID</th>
              <th class="p-3">Role</th>
              <th class="p-3">Requested At</th>
              <th class="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in pendingUsers" :key="user.id" class="border-t">
              <td class="p-3">{{ user.full_name }}</td>
              <td class="p-3">{{ user.apc_id }}</td>
              <td class="p-3">{{ user.role }}</td>
              <td class="p-3 text-sm text-gray-500">{{ formatDate(user.created_at) }}</td>
              <td class="p-3 flex gap-2">
                <button
                  @click="approveUser(user.id)"
                  class="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600"
                >
                  Approve
                </button>
                <button
                  @click="rejectUser(user.id)"
                  class="bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600"
                >
                  Reject
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Tab 2: Approved Users -->
      <div v-if="activeTab === 'approved'">
        <h2 class="text-lg font-bold text-[#1a3b5c] mb-4">Approved Users</h2>

        <p v-if="approvedUsers.length === 0" class="text-gray-500 text-sm">
          No approved users yet.
        </p>

        <table v-else class="w-full text-left">
          <thead class="bg-gray-50 text-gray-600 text-sm">
            <tr>
              <th class="p-3">Full Name</th>
              <th class="p-3">APC ID</th>
              <th class="p-3">Role</th>
              <th class="p-3">Approved By</th>
              <th class="p-3">Approved At</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in approvedUsers" :key="user.id" class="border-t">
              <td class="p-3">{{ user.full_name }}</td>
              <td class="p-3">{{ user.apc_id }}</td>
              <td class="p-3">{{ user.role }}</td>
              <td class="p-3">{{ user.approved_by || '—' }}</td>
              <td class="p-3 text-sm text-gray-500">{{ formatDate(user.approved_at) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

    </div>

    <p v-if="error" class="text-red-500 text-sm mt-4 text-center">{{ error }}</p>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const activeTab = ref('pending')
const pendingUsers = ref([])
const approvedUsers = ref([])
const error = ref('')

const getToken = () => localStorage.getItem('depots_token')

const fetchPending = async () => {
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/users/pending`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
    if (res.ok) pendingUsers.value = await res.json()
  } catch (err) {
    error.value = 'Failed to load pending requests.'
  }
}

const fetchApproved = async () => {
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/users/approved`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
    if (res.ok) approvedUsers.value = await res.json()
  } catch (err) {
    error.value = 'Failed to load approved users.'
  }
}

const approveUser = async (id) => {
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/users/${id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${getToken()}` },
    })
    if (res.ok) {
      await fetchPending()
      await fetchApproved()
    }
  } catch (err) {
    error.value = 'Failed to approve user.'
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
      body: JSON.stringify({ reason: 'Rejected by admin' }),
    })
    if (res.ok) await fetchPending()
  } catch (err) {
    error.value = 'Failed to reject user.'
  }
}

const handleLogout = () => {
  localStorage.removeItem('depots_token')
  localStorage.removeItem('depots_user')
  router.push('/login')
}

const formatDate = (dateStr) => {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleString()
}

onMounted(() => {
  fetchPending()
  fetchApproved()
})
</script>