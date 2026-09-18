<template>
  <div class="min-h-screen bg-slate-100 flex flex-col">

    <!-- Top Bar -->
    <header class="bg-[#1a3b5c] text-white py-4 px-6 shadow-md flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold">DEPOTS</h1>
        <p class="text-xs text-slate-300">Parking Analytics</p>
      </div>
      <div class="flex items-center gap-4">
        <router-link to="/dashboard" class="text-sm hover:underline">Dashboard</router-link>
        <router-link to="/registration" class="text-sm hover:underline">Registration</router-link>
        <router-link to="/" class="text-sm bg-white text-[#1a3b5c] px-3 py-1 rounded hover:bg-slate-200 transition">
          Logout
        </router-link>
      </div>
    </header>

    <!-- Main -->
    <main class="flex-1 p-6">

      <!-- Period Filter -->
      <div class="flex justify-between items-center mb-6">
        <h2 class="text-xl font-semibold text-[#1a3b5c]">Parking Analytics</h2>
        <div class="flex gap-2">
          <button
            v-for="period in ['Week', 'Month', 'Semester']"
            :key="period"
            @click="selectedPeriod = period"
            :class="selectedPeriod === period ? 'bg-[#1a3b5c] text-white' : 'bg-white text-[#1a3b5c]'"
            class="px-4 py-2 text-sm rounded-lg border border-[#1a3b5c] hover:bg-[#1a3b5c] hover:text-white transition"
          >
            {{ period }}
          </button>
        </div>
      </div>

      <!-- Summary Metrics -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-sm text-gray-500">Total Entries</p>
          <p class="text-3xl font-bold text-[#1a3b5c]">1,284</p>
        </div>
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-sm text-gray-500">Peak Occupancy</p>
          <p class="text-3xl font-bold text-[#1a3b5c]">92%</p>
        </div>
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-sm text-gray-500">Average Daily</p>
          <p class="text-3xl font-bold text-[#1a3b5c]">214</p>
        </div>
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-sm text-gray-500">Unauthorized Attempts</p>
          <p class="text-3xl font-bold text-red-600">7</p>
        </div>
      </div>

      <!-- Charts Row 1 -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">

        <!-- Stacked Bar Chart -->
        <div class="bg-white rounded-lg shadow p-4">
          <h3 class="text-lg font-semibold text-[#1a3b5c] mb-3">Daily Entries by User Type</h3>
          <div class="flex items-end gap-2 h-48">
            <div v-for="day in dailyEntries" :key="day.label" class="flex-1 flex flex-col items-center">
              <div class="w-full flex flex-col justify-end h-40">
                <div :style="{ height: day.students + '%' }" class="w-full bg-blue-500"></div>
                <div :style="{ height: day.faculty + '%' }" class="w-full bg-[#1a3b5c]"></div>
                <div :style="{ height: day.staff + '%' }" class="w-full bg-green-500"></div>
                <div :style="{ height: day.visitors + '%' }" class="w-full bg-yellow-500"></div>
              </div>
              <p class="text-xs text-gray-500 mt-2">{{ day.label }}</p>
            </div>
          </div>
          <div class="flex gap-4 mt-4 text-xs">
            <span class="flex items-center gap-1"><span class="w-3 h-3 bg-blue-500"></span> Students</span>
            <span class="flex items-center gap-1"><span class="w-3 h-3 bg-[#1a3b5c]"></span> Faculty</span>
            <span class="flex items-center gap-1"><span class="w-3 h-3 bg-green-500"></span> Staff</span>
            <span class="flex items-center gap-1"><span class="w-3 h-3 bg-yellow-500"></span> Visitors</span>
          </div>
        </div>

        <!-- Line Chart -->
        <div class="bg-white rounded-lg shadow p-4">
          <h3 class="text-lg font-semibold text-[#1a3b5c] mb-3">Average Hourly Entry Patterns</h3>
          <div class="flex items-end gap-2 h-48">
            <div v-for="hour in hourlyPattern" :key="hour.label" class="flex-1 flex flex-col items-center">
              <div :style="{ height: hour.value + '%' }" class="w-full bg-[#1a3b5c] rounded-t"></div>
              <p class="text-xs text-gray-500 mt-2">{{ hour.label }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Charts Row 2 -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">

        <!-- Donut Chart -->
        <div class="bg-white rounded-lg shadow p-4">
          <h3 class="text-lg font-semibold text-[#1a3b5c] mb-3">User Type Distribution</h3>
          <div class="flex items-center gap-6">
            <div class="relative w-40 h-40">
              <div class="w-40 h-40 rounded-full"
                style="background: conic-gradient(#1a3b5c 0% 45%, #3b82f6 45% 75%, #22c55e 75% 92%, #eab308 92% 100%);">
              </div>
              <div class="absolute inset-6 bg-white rounded-full flex items-center justify-center">
                <p class="text-xs text-gray-500">Users</p>
              </div>
            </div>
            <ul class="space-y-2 text-sm">
              <li v-for="u in userDistribution" :key="u.label" class="flex items-center gap-2">
                <span :class="u.color" class="w-3 h-3 rounded-full"></span>
                <span>{{ u.label }}</span>
                <span class="font-medium">{{ u.value }}%</span>
              </li>
            </ul>
          </div>
        </div>

        <!-- Weekly Occupancy Trend -->
        <div class="bg-white rounded-lg shadow p-4">
          <h3 class="text-lg font-semibold text-[#1a3b5c] mb-3">Weekly Occupancy Trend</h3>
          <div class="flex items-end gap-2 h-48">
            <div v-for="day in weeklyTrend" :key="day.label" class="flex-1 flex flex-col items-center">
              <div :style="{ height: day.value + '%' }" class="w-full bg-green-500 rounded-t"></div>
              <p class="text-xs text-gray-500 mt-2">{{ day.label }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- AI Insights Panel -->
      <div class="bg-[#1a3b5c] text-white rounded-lg shadow p-6 mt-6">
        <h3 class="text-lg font-semibold mb-3">AI Insights</h3>
        <ul class="space-y-2 text-sm">
          <li>🔔 Peak hour detected: 8:00–9:00 AM</li>
          <li>📉 Low utilization period: 12:00–1:00 PM</li>
          <li>⚡ Average entry time: 1.8 seconds (target: under 2 seconds)</li>
          <li>⚠️ Unauthorized access attempts: 7 (all blocked)</li>
        </ul>
      </div>

    </main>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const selectedPeriod = ref('Week')

const dailyEntries = [
  { label: 'Mon', students: 50, faculty: 30, staff: 15, visitors: 10 },
  { label: 'Tue', students: 45, faculty: 35, staff: 20, visitors: 12 },
  { label: 'Wed', students: 30, faculty: 25, staff: 10, visitors: 8 },
  { label: 'Thu', students: 48, faculty: 32, staff: 18, visitors: 14 },
  { label: 'Fri', students: 52, faculty: 28, staff: 22, visitors: 16 },
]

const hourlyPattern = [
  { label: '7am', value: 40 },
  { label: '8am', value: 90 },
  { label: '9am', value: 70 },
  { label: '10am', value: 55 },
  { label: '11am', value: 35 },
  { label: '12pm', value: 25 },
  { label: '1pm', value: 60 },
  { label: '2pm', value: 45 },
]

const userDistribution = [
  { label: 'Faculty', value: 45, color: 'bg-[#1a3b5c]' },
  { label: 'Student', value: 30, color: 'bg-blue-500' },
  { label: 'Staff', value: 17, color: 'bg-green-500' },
  { label: 'Visitors', value: 8, color: 'bg-yellow-500' },
]

const weeklyTrend = [
  { label: 'W1', value: 60 },
  { label: 'W2', value: 75 },
  { label: 'W3', value: 55 },
  { label: 'W4', value: 80 },
]
</script>