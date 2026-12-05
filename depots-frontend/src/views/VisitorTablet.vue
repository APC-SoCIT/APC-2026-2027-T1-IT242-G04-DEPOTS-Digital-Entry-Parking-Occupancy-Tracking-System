<template>
  <div class="min-h-screen bg-slate-100 flex flex-col">

    <!-- Header -->
    <header class="bg-[#1a3b5c] text-white py-4 px-6 shadow-md flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold">DEPOTS</h1>
        <p class="text-xs text-slate-300">Visitor Registration – Guard Tablet</p>
      </div>
      <router-link to="/guard-display" class="text-sm bg-white text-[#1a3b5c] px-3 py-1 rounded hover:bg-slate-200 transition">
        Guard Display
      </router-link>
    </header>

    <!-- Main -->
    <main class="flex-1 p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">

      <!-- LEFT: Visitor Form -->
      <div class="bg-white rounded-lg shadow p-6">
        <h2 class="text-lg font-semibold text-[#1a3b5c] mb-4">Log Arriving Visitor</h2>

        <form @submit.prevent="handleIssue" class="space-y-4">

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Visitor Name</label>
            <input v-model="form.name" type="text" placeholder="e.g. Maria Santos"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Plate Number</label>
            <input v-model="form.plate" type="text" placeholder="e.g. XYZ-5678"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]" />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Purpose</label>
            <select v-model="form.purpose"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]">
              <option value="">Select purpose</option>
              <option value="Meeting">Meeting</option>
              <option value="Delivery">Delivery / Logistics</option>
              <option value="Event">Event</option>
              <option value="Personal">Personal</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <button type="submit"
            class="w-full bg-[#1a3b5c] text-white font-semibold py-2 rounded-lg hover:bg-[#15304a] transition">
            Give Temporary Card
          </button>

          <p class="text-xs text-gray-500 text-center mt-2">
            Card is for barrier access only – no data stored on the card.
          </p>
        </form>
      </div>

      <!-- RIGHT: Recently Issued Cards -->
      <div class="bg-white rounded-lg shadow p-6">
        <h2 class="text-lg font-semibold text-[#1a3b5c] mb-4">Recently Given Cards</h2>

        <div v-if="issuedCards.length === 0" class="text-sm text-gray-400 text-center py-8">
          No cards issued yet.
        </div>

        <ul v-else class="divide-y divide-gray-200">
          <li v-for="(card, index) in issuedCards" :key="index" class="py-3 flex justify-between items-center">
            <div>
              <p class="font-medium text-sm">{{ card.name }}</p>
              <p class="text-xs text-gray-500">{{ card.plate }} – {{ card.time }}</p>
            </div>
            <button
              @click="markReturned(index)"
              class="text-xs bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600 transition"
            >
              Returned
            </button>
          </li>
        </ul>

        <div v-if="issuedCards.length > 0" class="mt-4 text-xs text-gray-500 text-right">
          Total active: {{ issuedCards.length }}
        </div>
      </div>

    </main>

    <!-- Footer -->
    <footer class="bg-white border-t py-3 px-6 text-xs text-gray-500 flex justify-between">
      <span>DEPOTS v2.1 – Building Management Office</span>
      <span>No login required – Guard tablet</span>
    </footer>

  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useNotify } from '../composables/useNotify'

const notify = useNotify()

const form = ref({
  name: '',
  plate: '',
  purpose: '',
})

const issuedCards = ref([
  { name: 'Johnathan Doe', plate: 'NVA-8912', time: '10:42 PM' },
  { name: 'Maria Santos', plate: 'XYZ-4321', time: '10:15 PM' },
  { name: 'Robert Ling', plate: 'PQR-7788', time: '09:30 PM' },
])

const handleIssue = () => {
  if (!form.value.name || !form.value.plate || !form.value.purpose) {
    notify.error('Please fill in all fields.')
    return
  }

  const now = new Date()
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  issuedCards.value.unshift({
    name: form.value.name,
    plate: form.value.plate,
    time: timeStr,
  })

  form.value = { name: '', plate: '', purpose: '' }

  notify.success('Temporary card issued successfully.')
}

const markReturned = (index) => {
  issuedCards.value.splice(index, 1)
}
</script>
