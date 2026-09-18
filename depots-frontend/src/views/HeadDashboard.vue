<template>
  <div class="min-h-screen bg-slate-100 flex flex-col">

    <!-- Top Bar -->
    <header class="bg-[#1a3b5c] text-white py-4 px-6 shadow-md flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold">DEPOTS</h1>
        <p class="text-xs text-slate-300">BMO Head Admin – Sir Mervin Quilang</p>
      </div>
      <router-link to="/" class="text-sm bg-white text-[#1a3b5c] px-3 py-1 rounded hover:bg-slate-200 transition">
        Logout
      </router-link>
    </header>

    <!-- Main -->
    <main class="flex-1 p-6">

      <!-- Summary Metrics -->
      <div class="grid grid-cols-3 gap-4 mb-6">
        <div class="bg-white rounded-lg shadow p-4 text-center">
          <p class="text-sm text-gray-500">Pending Approvals</p>
          <p class="text-3xl font-bold text-orange-500">{{ pendingAccounts.length }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-4 text-center">
          <p class="text-sm text-gray-500">Approved BMO Accounts</p>
          <p class="text-3xl font-bold text-green-600">{{ approvedAccounts.length }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-4 text-center">
          <p class="text-sm text-gray-500">Total BMO Staff</p>
          <p class="text-3xl font-bold text-[#1a3b5c]">{{ approvedAccounts.length + pendingAccounts.length }}</p>
        </div>
      </div>

      <!-- Pending Approvals -->
      <div class="bg-white rounded-lg shadow p-6 mb-6">
        <h2 class="text-lg font-semibold text-[#1a3b5c] mb-4">Pending BMO Account Approvals</h2>

        <div v-if="pendingAccounts.length === 0" class="text-sm text-gray-400 text-center py-8">
          No pending approvals.
        </div>

        <div v-else class="space-y-4">
          <div v-for="(acc, index) in pendingAccounts" :key="index"
            class="border border-gray-200 rounded-lg p-4 flex justify-between items-start">

            <!-- Account Details -->
            <div class="flex-1">
              <p class="font-semibold text-[#1a3b5c]">{{ acc.fullName }}</p>
              <p class="text-sm text-gray-600">APC ID: {{ acc.apcId }}</p>
              <p class="text-sm text-gray-600">Email: {{ acc.email }}</p>
              <p class="text-sm text-gray-600">Role: {{ acc.role }}</p>
              <p class="text-sm text-gray-600">Department: {{ acc.department }}</p>
              <p class="text-xs text-gray-400 mt-1">
                ID Picture: {{ acc.idPictureName || 'Not uploaded' }}
              </p>
              <p class="text-xs text-gray-400">Submitted: {{ formatDate(acc.submittedAt) }}</p>
            </div>

            <!-- Actions -->
            <div class="flex gap-2 ml-4">
              <button @click="approveAccount(index)"
                class="bg-green-500 text-white text-sm px-4 py-2 rounded hover:bg-green-600 transition">
                Approve
              </button>
              <button @click="rejectAccount(index)"
                class="bg-red-500 text-white text-sm px-4 py-2 rounded hover:bg-red-600 transition">
                Reject
              </button>
            </div>

          </div>
        </div>
      </div>

      <!-- Approved Accounts -->
      <div class="bg-white rounded-lg shadow p-6">
        <h2 class="text-lg font-semibold text-[#1a3b5c] mb-4">Approved BMO Accounts</h2>

        <div v-if="approvedAccounts.length === 0" class="text-sm text-gray-400 text-center py-8">
          No approved accounts yet.
        </div>

        <table v-else class="w-full text-sm">
          <thead class="bg-slate-100 text-[#1a3b5c]">
            <tr>
              <th class="text-left px-3 py-2">Name</th>
              <th class="text-left px-3 py-2">APC ID</th>
              <th class="text-left px-3 py-2">Email</th>
              <th class="text-left px-3 py-2">Role</th>
              <th class="text-left px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(acc, index) in approvedAccounts" :key="index" class="border-b hover:bg-slate-50">
              <td class="px-3 py-2">{{ acc.fullName }}</td>
              <td class="px-3 py-2">{{ acc.apcId }}</td>
              <td class="px-3 py-2">{{ acc.email }}</td>
              <td class="px-3 py-2">{{ acc.role }}</td>
              <td class="px-3 py-2 text-green-600 font-medium">Approved</td>
            </tr>
          </tbody>
        </table>
      </div>

    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'

const pendingAccounts = ref([])
const approvedAccounts = ref([])

const loadData = () => {
  pendingAccounts.value = JSON.parse(localStorage.getItem('depots_pending_bmo') || '[]')
  approvedAccounts.value = JSON.parse(localStorage.getItem('depots_approved_bmo') || '[]')
}

const approveAccount = (index) => {
  const account = pendingAccounts.value[index]
  account.status = 'approved'
  approvedAccounts.value.push(account)
  pendingAccounts.value.splice(index, 1)

  localStorage.setItem('depots_pending_bmo', JSON.stringify(pendingAccounts.value))
  localStorage.setItem('depots_approved_bmo', JSON.stringify(approvedAccounts.value))
}

const rejectAccount = (index) => {
  pendingAccounts.value.splice(index, 1)
  localStorage.setItem('depots_pending_bmo', JSON.stringify(pendingAccounts.value))
}

const formatDate = (iso) => {
  if (!iso) return ''
  return new Date(iso).toLocaleString()
}

onMounted(() => {
  loadData()
})
</script>