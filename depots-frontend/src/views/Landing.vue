<template>
  <div class="min-h-screen bg-gradient-to-b from-slate-100 to-slate-200 flex flex-col">

    <!-- Header -->
    <header class="bg-[#1a3b5c] text-white py-4 px-6 shadow-md">
      <h1 class="text-2xl font-bold">DEPOTS</h1>
      <p class="text-sm text-slate-300">Digital Entry & Parking Occupancy Tracking System</p>
    </header>

    <!-- Main Content -->
    <main class="flex-1 p-6">

      <!-- Metrics -->
      <div class="grid grid-cols-3 gap-4 mb-6">
        <div class="bg-white rounded-lg shadow p-4 text-center">
          <p class="text-sm text-gray-500">Total Slots</p>
          <p class="text-3xl font-bold text-[#1a3b5c]">50</p>
        </div>
        <div class="bg-white rounded-lg shadow p-4 text-center">
          <p class="text-sm text-gray-500">Available</p>
          <p class="text-3xl font-bold text-green-600">18</p>
        </div>
        <div class="bg-white rounded-lg shadow p-4 text-center">
          <p class="text-sm text-gray-500">Occupied</p>
          <p class="text-3xl font-bold text-red-600">32</p>
        </div>
      </div>

      <!-- Slot Map -->
      <div class="bg-white rounded-lg shadow p-4 mb-6">
        <h2 class="text-lg font-semibold text-[#1a3b5c] mb-3">Basement Slot Map</h2>
        <div class="grid grid-cols-10 gap-2">
          <div
            v-for="slot in slots"
            :key="slot.id"
            :class="slot.occupied ? 'bg-red-500' : 'bg-green-500'"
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
        </div>
      </div>

      <!-- Recent Entries -->
      <div class="bg-white rounded-lg shadow p-4 mb-6">
        <h2 class="text-lg font-semibold text-[#1a3b5c] mb-3">Recent Entries</h2>
        <ul class="divide-y divide-gray-200">
          <li v-for="entry in recentEntries" :key="entry.time" class="py-2 flex justify-between text-sm">
            <span class="text-gray-500">{{ entry.time }}</span>
            <span class="font-medium">{{ entry.name }}</span>
            <span class="text-gray-600">{{ entry.plate }}</span>
          </li>
        </ul>
      </div>

    </main>

    <!-- Footer with BMO Sign In -->
    <footer class="bg-white border-t py-4 px-6 flex justify-between items-center">
      <p class="text-xs text-gray-500">DEPOTS v2.1 – Building Management Office – Asia Pacific College</p>
      <div class="flex gap-3">
        <router-link
          to="/guard-display"
          class="border border-[#1a3b5c] text-[#1a3b5c] text-sm px-4 py-2 rounded hover:bg-[#1a3b5c] hover:text-white transition"
        >
          Guard Display
        </router-link>
        <router-link
          to="/login"
          class="bg-[#1a3b5c] text-white text-sm px-4 py-2 rounded hover:bg-[#15304a] transition"
        >
          BMO Sign In
        </router-link>
      </div>
    </footer>

  </div>
</template>

<script setup>
const slots = Array.from({ length: 50 }, (_, i) => ({
  id: i + 1,
  occupied: Math.random() > 0.5,
}))

const recentEntries = [
  { time: '08:41', name: 'M. Santos', plate: 'NBY 2214' },
  { time: '08:39', name: 'R. Dizon', plate: 'ABK 8890' },
  { time: '08:36', name: 'L. Torres', plate: 'NDL 1123' },
  { time: '08:33', name: 'K. Ramos', plate: 'GJT 4402' },
]
</script>