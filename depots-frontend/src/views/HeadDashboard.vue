<template>
  <div class="min-h-screen bg-slate-100 flex flex-col">

    <!-- Top Bar -->
    <header class="bg-[#1a3b5c] text-white py-4 px-4 sm:px-6 shadow-md flex flex-wrap justify-between items-center gap-3">
      <div>
        <h1 class="text-xl sm:text-2xl font-bold">DEPOTS</h1>
        <p class="text-xs text-slate-300">BMO Admin Dashboard</p>
      </div>
      <div class="flex items-center gap-3">
        <span class="text-xs sm:text-sm hidden sm:inline">Welcome, {{ currentUser.full_name || 'BMO Admin' }}!</span>
        <button
          @click="handleLogout"
          class="text-xs sm:text-sm bg-white text-[#1a3b5c] min-h-11 px-3 py-2 rounded hover:bg-slate-200 transition font-medium"
        >
          Logout
        </button>
      </div>
    </header>

    <main class="flex-1 p-4 sm:p-6">

      <!-- Metrics -->
      <div class="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4 mb-6">
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-xs sm:text-sm text-gray-500">Total BMO Users</p>
          <p class="text-2xl sm:text-3xl font-bold text-[#1a3b5c]">{{ totalBmoUsers }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-xs sm:text-sm text-gray-500">Total Guards</p>
          <p class="text-2xl sm:text-3xl font-bold text-[#1a3b5c]">{{ totalGuards }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-xs sm:text-sm text-gray-500">Pending Approvals</p>
          <p class="text-2xl sm:text-3xl font-bold text-yellow-600">{{ pendingUsers.length }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-xs sm:text-sm text-gray-500">Active Accounts</p>
          <p class="text-2xl sm:text-3xl font-bold text-green-600">{{ approvedUsers.length }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-4 col-span-2 md:col-span-1">
          <p class="text-xs sm:text-sm text-gray-500">Inactive Accounts</p>
          <p class="text-2xl sm:text-3xl font-bold text-gray-500">{{ inactiveUsers.length }}</p>
        </div>
      </div>

      <!-- Tabs -->
      <div class="flex flex-wrap gap-2 sm:gap-4 mb-6">
        <button
          @click="activeTab = 'pending'"
          :class="[
            'px-4 sm:px-6 py-2.5 rounded-lg font-medium text-xs sm:text-sm transition min-h-11',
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
            'px-4 sm:px-6 py-2.5 rounded-lg font-medium text-xs sm:text-sm transition min-h-11',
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
            'px-4 sm:px-6 py-2.5 rounded-lg font-medium text-xs sm:text-sm transition min-h-11',
            activeTab === 'inactive'
              ? 'bg-[#1a3b5c] text-white'
              : 'bg-white text-[#1a3b5c] hover:bg-gray-200'
          ]"
        >
          Inactive Users ({{ inactiveUsers.length }})
        </button>
      </div>

      <!-- Tab Content -->
      <div class="bg-white rounded-lg shadow p-4 sm:p-6">

        <!-- Tab 1: Pending Requests -->
        <div v-if="activeTab === 'pending'">
          <h2 class="text-base sm:text-lg font-bold text-[#1a3b5c] mb-4">Pending Account Requests</h2>

          <p v-if="pendingUsers.length === 0" class="text-gray-500 text-sm py-4 text-center">
            No pending requests at the moment.
          </p>

          <div v-else class="overflow-x-auto">
            <table class="w-full text-sm">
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
                    <div class="flex flex-wrap gap-2 items-center">
                      <select
                        v-model="selectedRoles[u.id]"
                        class="border border-gray-300 rounded px-2 py-2 text-xs min-h-11 focus:outline-none focus:ring-1 focus:ring-[#1a3b5c]"
                      >
                        <option value="" disabled>Select role</option>
                        <option v-for="r in assignableRoles" :key="r.value" :value="r.value">{{ r.label }}</option>
                      </select>
                      <button
                        @click="approveUser(u.id)"
                        :disabled="!selectedRoles[u.id]"
                        class="bg-green-500 text-white min-h-11 px-3 py-1.5 rounded text-xs hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Approve
                      </button>
                      <button @click="openRejectModal(u)" class="bg-red-500 text-white min-h-11 px-3 py-1.5 rounded text-xs hover:bg-red-600">
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Tab 2: Active Users -->
        <div v-if="activeTab === 'approved'">
          <h2 class="text-base sm:text-lg font-bold text-[#1a3b5c] mb-4">Active Accounts</h2>

          <!-- Search + role filter -->
          <div class="flex flex-col md:flex-row gap-3 mb-3">
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Search by name or APC ID"
              class="flex-1 border border-gray-300 rounded-lg px-3 py-2.5 text-sm min-h-11 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
            />
            <select
              v-model="roleFilter"
              class="md:w-56 border border-gray-300 rounded-lg px-3 py-2.5 text-sm min-h-11 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
            >
              <option value="">All roles</option>
              <option v-for="r in roleFilterOptions" :key="r.value" :value="r.value">{{ r.label }}</option>
            </select>
            <button
              v-if="searchQuery || roleFilter"
              @click="clearFilters"
              class="px-4 py-2.5 text-sm min-h-11 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
            >
              Clear
            </button>
          </div>
          <p class="text-xs text-gray-500 mb-3">Showing {{ filteredApproved.length }} of {{ approvedUsers.length }}</p>

          <p v-if="approvedUsers.length === 0" class="text-gray-500 text-sm py-4 text-center">
            No active accounts yet.
          </p>
          <p v-else-if="filteredApproved.length === 0" class="text-gray-500 text-sm py-4 text-center">
            No users match your search.
          </p>

          <div v-else class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-slate-100 text-[#1a3b5c]">
                <tr>
                  <th class="text-left px-3 py-2">Full Name</th>
                  <th class="text-left px-3 py-2">APC ID</th>
                  <th class="text-left px-3 py-2">Contact</th>
                  <th class="text-left px-3 py-2">Role</th>
                  <th class="text-left px-3 py-2">Status</th>
                  <th class="text-left px-3 py-2">Last Login</th>
                  <th class="text-left px-3 py-2">Approved At</th>
                  <th class="text-left px-3 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="u in filteredApproved" :key="u.id" class="border-b">
                  <td class="px-3 py-2 font-medium">{{ u.full_name }}</td>
                  <td class="px-3 py-2">{{ u.apc_id }}</td>
                  <td class="px-3 py-2 text-xs text-gray-600">{{ u.contact_number || '—' }}</td>
                  <td class="px-3 py-2 capitalize">{{ formatRole(u.user_type) }}</td>
                  <td class="px-3 py-2">
                    <span class="inline-block bg-green-100 text-green-700 text-xs font-medium px-2 py-0.5 rounded-full">Active</span>
                  </td>
                  <td class="px-3 py-2 text-xs text-gray-500">{{ formatLastLogin(u.last_login_at) }}</td>
                  <td class="px-3 py-2 text-xs text-gray-500">{{ formatDate(u.approved_at) }}</td>
                  <td class="px-3 py-2">
                    <div class="flex flex-wrap gap-2">
                      <button
                        @click="openEditAccount(u)"
                        class="bg-[#1a3b5c] text-white min-h-11 px-2.5 py-1.5 rounded text-xs hover:bg-[#15304a]"
                      >
                        Edit Account
                      </button>
                      <button
                        v-if="canChangeRole(u)"
                        @click="openEditRole(u)"
                        class="bg-blue-600 text-white min-h-11 px-2.5 py-1.5 rounded text-xs hover:bg-blue-700"
                      >
                        Edit Role
                      </button>
                      <button
                        v-if="canDeactivate(u)"
                        @click="openDeactivateModal(u)"
                        class="bg-red-500 text-white min-h-11 px-2.5 py-1.5 rounded text-xs hover:bg-red-600"
                      >
                        Deactivate
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Tab 3: Inactive Users -->
        <div v-if="activeTab === 'inactive'">
          <h2 class="text-base sm:text-lg font-bold text-[#1a3b5c] mb-4">Inactive Accounts</h2>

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
                      class="bg-green-500 text-white min-h-11 px-3 py-1.5 rounded text-xs hover:bg-green-600"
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

    <!-- Reject Modal -->
    <div
      v-if="showRejectModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
      @click.self="closeRejectModal"
    >
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <h3 class="text-lg font-bold text-[#1a3b5c] mb-1">Reject Account Request</h3>
        <p class="text-sm text-gray-600 mb-4">
          You are about to reject
          <span class="font-semibold">{{ rejectTarget?.full_name }}</span>
          ({{ rejectTarget?.apc_id }}). They will see the reason when they try to log in.
        </p>

        <label class="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
        <select
          v-model="rejectReason"
          class="w-full min-h-11 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
        >
          <option value="" disabled>Select a reason</option>
          <option v-for="r in rejectReasons" :key="r.value" :value="r.value">{{ r.label }}</option>
        </select>

        <div class="mt-3">
          <label class="block text-sm font-medium text-gray-700 mb-1">
            {{ rejectReason === 'other' ? 'Please specify *' : 'Remarks (optional)' }}
          </label>
          <textarea
            v-model="rejectNote"
            rows="3"
            maxlength="200"
            placeholder="Type remarks..."
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
          ></textarea>
          <p class="text-xs text-gray-400 text-right">{{ rejectNote.length }}/200</p>
        </div>

        <p v-if="rejectError" class="text-red-500 text-sm mt-2">{{ rejectError }}</p>

        <div class="flex justify-end gap-3 mt-5">
          <button @click="closeRejectModal" class="min-h-11 px-4 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200">
            Cancel
          </button>
          <button
            @click="confirmReject"
            :disabled="!canConfirmReject || rejectLoading"
            class="min-h-11 px-4 py-2 text-sm rounded-lg bg-red-500 text-white hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ rejectLoading ? 'Rejecting...' : 'Confirm Rejection' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Edit Account Modal -->
    <div
      v-if="showEditModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
      @click.self="closeEditModal"
    >
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <h3 class="text-lg font-bold text-[#1a3b5c] mb-1">Edit Account</h3>
        <p class="text-sm text-gray-600 mb-4">APC ID: {{ editTarget?.apc_id }}</p>

        <label class="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
        <input
          v-model="editName"
          type="text"
          maxlength="100"
          class="w-full min-h-11 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
        />
        <p v-if="!editNameValid" class="text-red-500 text-xs mt-1">Full name must be 2 to 100 characters.</p>

        <label class="block text-sm font-medium text-gray-700 mb-1 mt-3">Contact Number</label>
        <input
          v-model="editContact"
          type="text"
          maxlength="20"
          placeholder="e.g. 0917 123 4567"
          class="w-full min-h-11 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
        />
        <p v-if="!editContactValid" class="text-red-500 text-xs mt-1">
          Use digits, +, spaces, dashes or parentheses (7 to 20 characters).
        </p>

        <div class="mt-3">
          <label class="block text-sm font-medium text-gray-700 mb-1">Status</label>
          <span class="inline-block bg-green-100 text-green-700 text-xs font-medium px-2 py-0.5 rounded-full">Active</span>
          <p class="text-xs text-gray-500 mt-1">To change the status, use Deactivate (a reason is required).</p>
        </div>

        <p v-if="editError" class="text-red-500 text-sm mt-3">{{ editError }}</p>

        <div class="flex justify-end gap-3 mt-5">
          <button @click="closeEditModal" class="min-h-11 px-4 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200">
            Cancel
          </button>
          <button
            @click="confirmEditAccount"
            :disabled="!canSaveEdit || editLoading"
            class="min-h-11 px-4 py-2 text-sm rounded-lg bg-[#1a3b5c] text-white hover:bg-[#15304a] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ editLoading ? 'Saving...' : 'Save Changes' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Edit Role Modal -->
    <div
      v-if="showRoleModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
      @click.self="closeRoleModal"
    >
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <h3 class="text-lg font-bold text-[#1a3b5c] mb-1">Edit Role</h3>
        <p class="text-sm text-gray-600 mb-4">
          <span class="font-semibold">{{ roleTarget?.full_name }}</span> ({{ roleTarget?.apc_id }}) is currently
          <span class="font-semibold">{{ formatRole(roleTarget?.user_type) }}</span>.
        </p>

        <label class="block text-sm font-medium text-gray-700 mb-1">New Role *</label>
        <select
          v-model="newRole"
          class="w-full min-h-11 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
        >
          <option value="" disabled>Select a role</option>
          <option v-for="r in assignableRoles" :key="r.value" :value="r.value">{{ r.label }}</option>
        </select>
        <p class="text-xs text-gray-500 mt-2">
          The role changes right away. The BMO Admin role cannot be assigned here.
        </p>

        <p v-if="roleError" class="text-red-500 text-sm mt-3">{{ roleError }}</p>

        <div class="flex justify-end gap-3 mt-5">
          <button @click="closeRoleModal" class="min-h-11 px-4 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200">
            Cancel
          </button>
          <button
            @click="confirmChangeRole"
            :disabled="!canSaveRole || roleLoading"
            class="min-h-11 px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ roleLoading ? 'Saving...' : 'Change Role' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Deactivate Modal -->
    <div
      v-if="showDeactivateModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
      @click.self="closeDeactivateModal"
    >
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <h3 class="text-lg font-bold text-[#1a3b5c] mb-1">Deactivate Account</h3>
        <p class="text-sm text-gray-600 mb-4">
          You are about to deactivate
          <span class="font-semibold">{{ deactivateTarget?.full_name }}</span>
          ({{ deactivateTarget?.apc_id }}). They will no longer be able to log in or use the system. Their history is kept
          and the account can be reactivated later.
        </p>

        <label class="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
        <select
          v-model="deactivateReason"
          class="w-full min-h-11 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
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
            class="min-h-11 px-4 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
          >
            Cancel
          </button>
          <button
            @click="confirmDeactivate"
            :disabled="!canConfirmDeactivate || deactivateLoading"
            class="min-h-11 px-4 py-2 text-sm rounded-lg bg-red-500 text-white hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ deactivateLoading ? 'Deactivating...' : 'Confirm Deactivation' }}
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useNotify } from '../composables/useNotify'

const router = useRouter()
const notify = useNotify()
const currentUser = ref({})
const pendingUsers = ref([])
const approvedUsers = ref([])
const inactiveUsers = ref([])
const activeTab = ref('pending')
const selectedRoles = ref({})

// Search + filter (Active Users tab)
const searchQuery = ref('')
const roleFilter = ref('')

const assignableRoles = [
  { value: 'student', label: 'Student' },
  { value: 'faculty', label: 'Faculty' },
  { value: 'staff', label: 'Staff' },
  { value: 'guard', label: 'Security Guard' },
  { value: 'bmo_user', label: 'BMO User' },
]
const roleFilterOptions = [...assignableRoles, { value: 'bmo_admin', label: 'BMO Admin' }]

// Reject modal state
const showRejectModal = ref(false)
const rejectTarget = ref(null)
const rejectReason = ref('')
const rejectNote = ref('')
const rejectError = ref('')
const rejectLoading = ref(false)

const rejectReasons = [
  { value: 'unclear_id', label: 'APC ID is unclear or unreadable' },
  { value: 'mismatch', label: 'Name or APC ID does not match the uploaded ID' },
  { value: 'duplicate', label: 'Duplicate account' },
  { value: 'not_member', label: 'Not a member of the APC community' },
  { value: 'other', label: 'Other (please specify)' },
]

// Edit account modal state
const contactPattern = /^[0-9+\-\s()]{7,20}$/
const showEditModal = ref(false)
const editTarget = ref(null)
const editName = ref('')
const editContact = ref('')
const editError = ref('')
const editLoading = ref(false)

// Edit role modal state
const showRoleModal = ref(false)
const roleTarget = ref(null)
const newRole = ref('')
const roleError = ref('')
const roleLoading = ref(false)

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

const filteredApproved = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return approvedUsers.value.filter(u => {
    if (roleFilter.value && u.user_type !== roleFilter.value) return false
    if (!q) return true
    return (
      (u.full_name || '').toLowerCase().includes(q) ||
      (u.apc_id || '').toLowerCase().includes(q)
    )
  })
})

const canConfirmReject = computed(() => {
  if (!rejectReason.value) return false
  if (rejectReason.value === 'other' && rejectNote.value.trim().length < 3) return false
  return true
})

const editNameValid = computed(() => {
  const n = editName.value.trim()
  return n.length >= 2 && n.length <= 100
})
const editContactValid = computed(() => {
  const c = editContact.value.trim()
  return c === '' || contactPattern.test(c)
})
const editChanged = computed(() => {
  if (!editTarget.value) return false
  return (
    editName.value.trim() !== (editTarget.value.full_name || '') ||
    editContact.value.trim() !== (editTarget.value.contact_number || '')
  )
})
const canSaveEdit = computed(() => editNameValid.value && editContactValid.value && editChanged.value)

const canSaveRole = computed(() => {
  if (!newRole.value || !roleTarget.value) return false
  return newRole.value !== roleTarget.value.user_type
})

const canConfirmDeactivate = computed(() => {
  if (!deactivateReason.value) return false
  if (deactivateReason.value === 'other' && deactivateNote.value.trim().length < 3) return false
  return true
})

const getToken = () => localStorage.getItem('depots_token')

const showToast = (msg, type) => notify.show(msg, type)

const errorMessage = (data, fallback) => {
  if (!data) return fallback
  return Array.isArray(data.message) ? data.message.join(', ') : data.message || fallback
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
      const data = await res.json().catch(() => ({}))
      showToast(errorMessage(data, 'Failed to approve user.'))
    }
  } catch (err) {
    showToast('Failed to approve user.')
  }
}

// ----- Reject (pending) -----
const openRejectModal = (u) => {
  rejectTarget.value = u
  rejectReason.value = ''
  rejectNote.value = ''
  rejectError.value = ''
  showRejectModal.value = true
}

const closeRejectModal = () => {
  if (rejectLoading.value) return
  showRejectModal.value = false
  rejectTarget.value = null
}

const buildRejectReason = () => {
  const found = rejectReasons.find(r => r.value === rejectReason.value)
  const note = rejectNote.value.trim()
  if (rejectReason.value === 'other') return `Other: ${note}`
  return note ? `${found.label} — ${note}` : found.label
}

const confirmReject = async () => {
  if (!canConfirmReject.value || !rejectTarget.value) return

  rejectLoading.value = true
  rejectError.value = ''

  try {
    const res = await fetch(
      `${import.meta.env.VITE_API_URL}/api/users/${rejectTarget.value.id}/reject`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${getToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason: buildRejectReason() }),
      },
    )
    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      rejectError.value = errorMessage(data, 'Failed to reject user.')
      return
    }

    showToast('Account rejected.')
    showRejectModal.value = false
    rejectTarget.value = null
    await fetchPending()
  } catch (err) {
    rejectError.value = 'Server error. Please try again.'
  } finally {
    rejectLoading.value = false
  }
}

// ----- Edit account -----
const openEditAccount = (u) => {
  editTarget.value = u
  editName.value = u.full_name || ''
  editContact.value = u.contact_number || ''
  editError.value = ''
  showEditModal.value = true
}

const closeEditModal = () => {
  if (editLoading.value) return
  showEditModal.value = false
  editTarget.value = null
}

const confirmEditAccount = async () => {
  if (!canSaveEdit.value || !editTarget.value) return

  editLoading.value = true
  editError.value = ''

  try {
    const res = await fetch(
      `${import.meta.env.VITE_API_URL}/api/users/${editTarget.value.id}/account`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${getToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          full_name: editName.value.trim(),
          contact_number: editContact.value.trim(),
        }),
      },
    )
    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      editError.value = errorMessage(data, 'Failed to update account.')
      return
    }

    if (editTarget.value.id === currentUser.value.id) {
      currentUser.value = { ...currentUser.value, full_name: data.user.full_name }
      localStorage.setItem('depots_user', JSON.stringify(currentUser.value))
    }

    showToast('Account updated.')
    showEditModal.value = false
    editTarget.value = null
    await fetchApproved()
  } catch (err) {
    editError.value = 'Server error. Please try again.'
  } finally {
    editLoading.value = false
  }
}

// ----- Edit role -----
const canChangeRole = (u) => {
  return u.user_type !== 'bmo_admin' && u.id !== currentUser.value.id
}

const openEditRole = (u) => {
  roleTarget.value = u
  newRole.value = ''
  roleError.value = ''
  showRoleModal.value = true
}

const closeRoleModal = () => {
  if (roleLoading.value) return
  showRoleModal.value = false
  roleTarget.value = null
}

const confirmChangeRole = async () => {
  if (!canSaveRole.value || !roleTarget.value) return

  roleLoading.value = true
  roleError.value = ''

  try {
    const res = await fetch(
      `${import.meta.env.VITE_API_URL}/api/users/${roleTarget.value.id}/role`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${getToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ role: newRole.value }),
      },
    )
    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      roleError.value = errorMessage(data, 'Failed to change role.')
      return
    }

    showToast(data.message || 'Role changed.')
    showRoleModal.value = false
    roleTarget.value = null
    await fetchApproved()
  } catch (err) {
    roleError.value = 'Server error. Please try again.'
  } finally {
    roleLoading.value = false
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
      deactivateError.value = errorMessage(data, 'Failed to deactivate user.')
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
      showToast(errorMessage(data, 'Failed to reactivate user.'))
    }
  } catch (err) {
    showToast('Failed to reactivate user.')
  }
}

const clearFilters = () => {
  searchQuery.value = ''
  roleFilter.value = ''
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