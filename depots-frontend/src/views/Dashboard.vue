<template>
  <div class="min-h-screen bg-slate-100 flex flex-col">

    <!-- Top Bar -->
    <header class="bg-[#1a3b5c] text-white py-4 px-6 shadow-md flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold">DEPOTS</h1>
        <p class="text-xs text-slate-300">Admin Dashboard</p>
      </div>
      <div class="flex items-center gap-4">
        <span class="text-sm">{{ currentUser.fullName || 'BMO Administrator' }}</span>
        <router-link to="/registration" class="text-sm hover:underline">Registration</router-link>
        <router-link to="/analytics" class="text-sm hover:underline">Analytics</router-link>
        <router-link to="/" class="text-sm bg-white text-[#1a3b5c] px-3 py-1 rounded hover:bg-slate-200 transition">
          Logout
        </router-link>
      </div>
    </header>

    <!-- Main -->
    <main class="flex-1 p-6">

      <!-- Full Alert -->
      <div v-if="isFull" class="bg-red-600 text-white text-center py-3 rounded-lg mb-4 font-semibold">
        PARKING FULL – No available slots
      </div>

      <!-- Metrics -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-sm text-gray-500">Total Slots</p>
          <p class="text-3xl font-bold text-[#1a3b5c]">{{ totalSlots }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-sm text-gray-500">Available Slots</p>
          <p class="text-3xl font-bold text-green-600">{{ availableSlots }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-sm text-gray-500">Daily Entries</p>
          <p class="text-3xl font-bold text-[#1a3b5c]">{{ dailyEntries }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-sm text-gray-500">Avg. Entry Time</p>
          <p class="text-3xl font-bold text-[#1a3b5c]">1.8s</p>
        </div>
      </div>

      <!-- Slot Map + Recent Entries -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">

        <!-- Slot Map -->
        <div class="lg:col-span-2 bg-white rounded-lg shadow p-4">
          <h2 class="text-lg font-semibold text-[#1a3b5c] mb-3">Live Slot Map – Basement 1</h2>
          <div class="grid grid-cols-10 gap-2">
            <div
              v-for="slot in slots"
              :key="slot.id"
              :class="{
                'bg-green-500': slot.status === 'free',
                'bg-red-500': slot.status === 'occupied',
                'bg-gray-400': slot.status === 'unknown',
              }"
              class="h-10 rounded flex items-center justify-center text-white text-xs font-bold"
            >
              {{ slot.id }}
            </div>
          </div>
          <div class="flex gap-4 mt-4 text-sm">
            <span class="flex items-center gap-1">
              <span class="w-4 h-4 bg-green-500 rounded"></span> Free
            </span>
            <span class="flex items-center gap-1">
              <span class="w-4 h-4 bg-red-500 rounded"></span> Occupied
            </span>
            <span class="flex items-center gap-1">
              <span class="w-4 h-4 bg-gray-400 rounded"></span> Unknown
            </span>
          </div>
        </div>

        <!-- Recent Entries -->
        <div class="bg-white rounded-lg shadow p-4">
          <h2 class="text-lg font-semibold text-[#1a3b5c] mb-3">Recent Entries</h2>
          <ul class="divide-y divide-gray-200">
            <li v-for="entry in recentEntries" :key="entry.time" class="py-2 text-sm">
              <p class="font-medium">{{ entry.name }} <span class="text-gray-500 text-xs">({{ entry.role }})</span></p>
              <p class="text-gray-500 text-xs">{{ entry.time }} – {{ entry.plate }}</p>
            </li>
          </ul>
        </div>
      </div>

      <!-- Charts -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">

        <!-- Peak Hours -->
        <div class="bg-white rounded-lg shadow p-4">
          <h2 class="text-lg font-semibold text-[#1a3b5c] mb-3">Peak Hours</h2>
          <div class="flex items-end gap-2 h-40">
            <div v-for="hour in peakHours" :key="hour.label" class="flex-1 flex flex-col items-center">
              <div :style="{ height: hour.value + '%' }" class="w-full bg-[#1a3b5c] rounded-t"></div>
              <p class="text-xs text-gray-500 mt-2">{{ hour.label }}</p>
            </div>
          </div>
        </div>

        <!-- User Type Breakdown -->
        <div class="bg-white rounded-lg shadow p-4">
          <h2 class="text-lg font-semibold text-[#1a3b5c] mb-3">User Type Breakdown</h2>
          <ul class="space-y-2 text-sm">
            <li v-for="user in userBreakdown" :key="user.label" class="flex justify-between">
              <span>{{ user.label }}</span>
              <span class="font-medium">{{ user.value }}%</span>
            </li>
          </ul>
        </div>

      </div>

    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'

const currentUser = ref({})

const slots = ref(
  Array.from({ length: 50 }, (_, i) => ({
    id: i + 1,
    status: Math.random() > 0.4 ? 'occupied' : 'free',
  }))
)

const totalSlots = computed(() => slots.value.length)
const availableSlots = computed(() => slots.value.filter(s => s.status === 'free').length)
const isFull = computed(() => availableSlots.value === 0)
const dailyEntries = 318

const recentEntries = [
  { time: '08:41', name: 'M. Santos', role: 'Faculty', plate: 'NBY 2214' },
  { time: '08:39', name: 'R. Dizon', role: 'Student', plate: 'ABK 8890' },
  { time: '08:36', name: 'L. Torres', role: 'Staff', plate: 'NDL 1123' },
  { time: '08:33', name: 'K. Ramos', role: 'Student', plate: 'GJT 4402' },
  { time: '08:29', name: 'A. Reyes', role: 'Faculty', plate: 'SAB 7761' },
]

const peakHours = [
  { label: '7am', value: 40 },
  { label: '8am', value: 90 },
  { label: '9am', value: 70 },
  { label: '10am', value: 55 },
  { label: '11am', value: 35 },
  { label: '12pm', value: 25 },
  { label: '1pm', value: 60 },
]

const userBreakdown = [
  { label: 'Faculty', value: 45 },
  { label: 'Student', value: 30 },
  { label: 'Visitor', value: 17 },
  { label: 'Other', value: 8 },
]

onMounted(() => {
  const stored = localStorage.getItem('depots_current_user')
  if (stored) {
    currentUser.value = JSON.parse(stored)
  }
})
</script>