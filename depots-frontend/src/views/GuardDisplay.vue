<template>
  <div class="min-h-screen bg-[#0f2338] text-white flex flex-col">

    <!-- Header -->
    <header class="bg-[#1a3b5c] py-3 px-6 shadow-md flex justify-between items-center">
      <h1 class="text-2xl font-bold">DEPOTS – Live Parking Status</h1>
      <div class="flex items-center gap-4">
        <p class="text-sm text-slate-300">Basement 1 – Guard Display</p>
        <router-link to="/visitor-tablet" class="text-sm bg-white text-[#1a3b5c] px-3 py-1 rounded hover:bg-slate-200 transition">
          Visitor Registration
        </router-link>
      </div>
    </header>

    <!-- Main -->
    <main class="flex-1 p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">

      <!-- Slot Map -->
      <div class="lg:col-span-2 bg-[#1a3b5c] rounded-lg p-4">
        <h2 class="text-lg font-semibold mb-3">Basement Slot Map – Level 1</h2>
        <div class="grid grid-cols-10 gap-2">
          <div
            v-for="slot in slots"
            :key="slot.id"
            :class="{
              'bg-green-500': slot.status === 'free',
              'bg-red-500': slot.status === 'occupied',
            }"
            class="h-14 rounded flex items-center justify-center text-white text-sm font-bold shadow"
          >
            {{ slot.label }}
          </div>
        </div>

        <div class="flex gap-6 mt-5 text-sm">
          <span class="flex items-center gap-2">
            <span class="w-5 h-5 bg-green-500 rounded"></span> Free
          </span>
          <span class="flex items-center gap-2">
            <span class="w-5 h-5 bg-red-500 rounded"></span> Occupied
          </span>
        </div>
      </div>

      <!-- Recent Entries -->
      <div class="bg-[#1a3b5c] rounded-lg p-4">
        <h2 class="text-lg font-semibold mb-3">Recent Entries</h2>
        <ul class="divide-y divide-slate-600">
          <li v-for="entry in recentEntries" :key="entry.time" class="py-3">
            <p class="text-sm font-medium">{{ entry.name }}</p>
            <p class="text-xs text-slate-300">{{ entry.time }} – {{ entry.plate }}</p>
          </li>
        </ul>
      </div>

    </main>

    <!-- Footer -->
    <footer class="bg-[#1a3b5c] py-3 px-6 text-xs text-slate-300 flex justify-between">
      <span>DEPOTS v2.1 – Building Management Office</span>
      <span>Auto-refreshes every 5 seconds</span>
    </footer>

  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const slots = ref([])
const recentEntries = ref([
  { time: '08:41', name: 'M. Santos', plate: 'NBY 2214' },
  { time: '08:39', name: 'R. Dizon', plate: 'ABK 8890' },
  { time: '08:36', name: 'L. Torres', plate: 'NDL 1123' },
  { time: '08:33', name: 'K. Ramos', plate: 'GJT 4402' },
  { time: '08:29', name: 'A. Reyes', plate: 'SAB 7761' },
])

const generateSlots = () => {
  const rows = ['A', 'B', 'C', 'D', 'E']
  const result = []
  rows.forEach(row => {
    for (let i = 1; i <= 10; i++) {
      result.push({
        id: `${row}${i}`,
        label: `${row}${i}`,
        status: Math.random() > 0.45 ? 'occupied' : 'free',
      })
    }
  })
  slots.value = result
}

let interval = null

onMounted(() => {
  generateSlots()
  interval = setInterval(generateSlots, 5000)
})

onUnmounted(() => {
  if (interval) clearInterval(interval)
})
</script>