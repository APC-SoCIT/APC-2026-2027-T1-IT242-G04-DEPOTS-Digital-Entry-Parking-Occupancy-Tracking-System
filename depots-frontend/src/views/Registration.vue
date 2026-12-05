<template>
  <div class="min-h-screen bg-slate-100 flex flex-col">

    <!-- Top Bar -->
    <header class="bg-[#1a3b5c] text-white py-4 px-6 shadow-md flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold">DEPOTS</h1>
        <p class="text-xs text-slate-300">Vehicle & RFID Registration</p>
      </div>
      <div class="flex items-center gap-4">
        <router-link to="/dashboard" class="text-sm hover:underline">Dashboard</router-link>
        <router-link to="/analytics" class="text-sm hover:underline">Analytics</router-link>
        <router-link to="/" class="text-sm bg-white text-[#1a3b5c] px-3 py-1 rounded hover:bg-slate-200 transition">
          Logout
        </router-link>
      </div>
    </header>

    <!-- Main -->
    <main class="flex-1 p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">

      <!-- LEFT: Registration Form -->
      <div class="bg-white rounded-lg shadow p-6">
        <h2 class="text-lg font-semibold text-[#1a3b5c] mb-4">New Registration</h2>

        <form @submit.prevent="handleRegister" class="space-y-3">

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
            <input v-model="form.fullName" type="text" placeholder="Juan Dela Cruz"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">APC ID Number</label>
            <input v-model="form.apcId" type="text" placeholder="APC-00214"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <select v-model="form.role"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]">
              <option value="">Select role</option>
              <option value="Student">Student</option>
              <option value="Faculty">Faculty</option>
              <option value="Staff">Staff</option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Vehicle Type</label>
            <select v-model="form.vehicleType"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]">
              <option value="">Select vehicle type</option>
              <option value="Sedan">Sedan</option>
              <option value="SUV">SUV</option>
              <option value="Motorcycle">Motorcycle</option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Plate Number</label>
            <input v-model="form.plate" type="text" placeholder="NBY 2214"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">OR/CR Number</label>
            <input v-model="form.orcr" type="text" placeholder="OR-4471203"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">School Year</label>
            <input v-model="form.schoolYear" type="text" placeholder="2026–2027"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Card Expiry Date</label>
            <input v-model="form.expiry" type="date"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
          </div>

          <button type="submit"
            class="w-full bg-[#1a3b5c] text-white font-semibold py-2 rounded-lg hover:bg-[#15304a] transition">
            Register
          </button>
        </form>

        <!-- RFID Assignment -->
        <div class="mt-6 p-4 bg-slate-100 rounded-lg border-2 border-dashed border-[#1a3b5c]">
          <h3 class="text-sm font-semibold text-[#1a3b5c] mb-2">RFID Card Assignment</h3>
          <p class="text-xs text-gray-500">Tap card on reader to bind ID... waiting</p>
          <div class="w-6 h-6 border-2 border-[#1a3b5c] border-t-transparent rounded-full animate-spin mt-2"></div>
        </div>
      </div>

      <!-- RIGHT: Registered Vehicles -->
      <div class="bg-white rounded-lg shadow p-6">
        <h2 class="text-lg font-semibold text-[#1a3b5c] mb-4">Registered Vehicles</h2>

        <!-- Search + Filter -->
        <div class="flex gap-2 mb-4">
          <input v-model="search" type="text" placeholder="Search name, plate, or ID..."
            class="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
          <select v-model="roleFilter"
            class="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]">
            <option value="">All Roles</option>
            <option value="Student">Student</option>
            <option value="Faculty">Faculty</option>
            <option value="Staff">Staff</option>
          </select>
        </div>

        <!-- Table -->
        <div class="overflow-y-auto max-h-96">
          <table class="w-full text-sm">
            <thead class="bg-slate-100 text-[#1a3b5c]">
              <tr>
                <th class="text-left px-2 py-2">Name</th>
                <th class="text-left px-2 py-2">APC ID</th>
                <th class="text-left px-2 py-2">Role</th>
                <th class="text-left px-2 py-2">Plate</th>
                <th class="text-left px-2 py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="v in filteredVehicles" :key="v.apcId" class="border-b hover:bg-slate-50">
                <td class="px-2 py-2">{{ v.name }}</td>
                <td class="px-2 py-2">{{ v.apcId }}</td>
                <td class="px-2 py-2">{{ v.role }}</td>
                <td class="px-2 py-2">{{ v.plate }}</td>
                <td class="px-2 py-2">
                  <span :class="v.status === 'Active' ? 'text-green-600' : 'text-red-600'" class="font-medium">
                    {{ v.status }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </main>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useNotify } from '../composables/useNotify'

const notify = useNotify()

const form = ref({
  fullName: '',
  apcId: '',
  role: '',
  vehicleType: '',
  plate: '',
  orcr: '',
  schoolYear: '',
  expiry: '',
})

const search = ref('')
const roleFilter = ref('')

const vehicles = ref([
  { name: 'M. Santos', apcId: 'APC-00214', role: 'Faculty', plate: 'NBY 2214', status: 'Active' },
  { name: 'R. Dizon', apcId: 'APC-00871', role: 'Student', plate: 'ABK 8890', status: 'Active' },
  { name: 'L. Torres', apcId: 'APC-00933', role: 'Staff', plate: 'NDL 1123', status: 'Active' },
  { name: 'K. Ramos', apcId: 'APC-01042', role: 'Student', plate: 'GJT 4402', status: 'Expired' },
  { name: 'A. Reyes', apcId: 'APC-00559', role: 'Faculty', plate: 'SAB 7761', status: 'Active' },
  { name: 'D. Villar', apcId: 'APC-01187', role: 'Staff', plate: 'TMP 0031', status: 'Expired' },
])

const filteredVehicles = computed(() => {
  return vehicles.value.filter(v => {
    const matchSearch =
      v.name.toLowerCase().includes(search.value.toLowerCase()) ||
      v.plate.toLowerCase().includes(search.value.toLowerCase()) ||
      v.apcId.toLowerCase().includes(search.value.toLowerCase())
    const matchRole = roleFilter.value === '' || v.role === roleFilter.value
    return matchSearch && matchRole
  })
})

const handleRegister = () => {
  if (!form.value.fullName || !form.value.apcId || !form.value.plate) {
    notify.error('Please fill in all required fields.')
    return
  }

  vehicles.value.push({
    name: form.value.fullName,
    apcId: form.value.apcId,
    role: form.value.role || 'Student',
    plate: form.value.plate,
    status: 'Active',
  })

  form.value = {
    fullName: '',
    apcId: '',
    role: '',
    vehicleType: '',
    plate: '',
    orcr: '',
    schoolYear: '',
    expiry: '',
  }

  notify.success('Registration Successful!')
}
</script>
