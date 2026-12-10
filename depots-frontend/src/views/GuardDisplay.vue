<template>
  <div class="min-h-screen bg-slate-900 text-white flex flex-col">

    <!-- Top Bar -->
    <header class="bg-[#0f2338] py-4 px-4 sm:px-6 shadow-md flex flex-wrap justify-between items-center gap-3">
      <div>
        <h1 class="text-xl sm:text-2xl font-bold">DEPOTS</h1>
        <p class="text-xs text-slate-400">Guard Display — Level 1</p>
      </div>
      <div class="flex items-center gap-3 sm:gap-4">
        <span class="text-sm hidden sm:inline">Welcome, {{ currentUser.full_name || 'Guard' }}!</span>
        <button
          type="button"
          @click="showSimBox = !showSimBox"
          class="text-xs sm:text-sm bg-yellow-500/20 text-yellow-300 border border-yellow-500/60 min-h-11 px-3 py-2 rounded hover:bg-yellow-500/30 transition font-medium"
        >
          {{ showSimBox ? 'Hide Simulation' : 'Show Simulation' }}
        </button>
        <button
          @click="handleLogout"
          class="text-sm bg-white text-[#0f2338] min-h-11 px-4 py-2 rounded hover:bg-slate-200 transition font-medium"
        >
          Logout
        </button>
      </div>
    </header>

    <!-- BARRIER OPEN banner -->
    <div
      v-if="barrierState === 'open'"
      class="bg-amber-500 text-black text-center py-3 px-4 sm:px-6 font-bold tracking-wide text-sm sm:text-base"
    >
      BARRIER OPEN — EMERGENCY OVERRIDE ({{ overrideReasonLabel(barrierReason) }})
    </div>

    <!-- PARKING FULL banner -->
    <div
      v-if="isParkingFull"
      class="bg-red-600 text-white text-center py-4 px-4 sm:px-6 font-black text-xl sm:text-3xl tracking-widest animate-pulse"
    >
      PARKING FULL — ENTRY BLOCKED
    </div>

    <main class="flex-1 p-4 sm:p-6">

      <!-- SIMULATION BOX (For Testing & Demo Fallback) -->
      <div
        v-if="showSimBox"
        class="mb-6 p-4 bg-yellow-900/40 border border-yellow-600 rounded-lg shadow-sm space-y-3"
      >
        <div class="flex items-center justify-between gap-2">
          <p class="text-sm text-yellow-300 font-bold">🛠️ Hardware Simulation (Testing &amp; Demo Fallback)</p>
        </div>

        <div class="flex flex-col md:flex-row gap-3">
          <input
            v-model="simCardUid"
            @keyup.enter="simulateTap"
            type="text"
            placeholder="Gate tap: card UID (registered user or visitor card)"
            class="flex-1 min-h-11 border border-yellow-600 rounded-lg px-4 py-3 text-sm text-black bg-white focus:outline-none focus:ring-2 focus:ring-yellow-500"
          />
          <button
            @click="simulateTap"
            class="min-h-11 bg-yellow-500 text-black px-6 py-3 rounded-lg text-sm font-bold hover:bg-yellow-400 transition shrink-0"
          >
            Simulate Gate Tap
          </button>
        </div>

        <div class="flex flex-col md:flex-row gap-3">
          <input
            v-model="simExitId"
            @keyup.enter="simulateExit"
            type="text"
            placeholder="Exit: plate number or card UID (e.g., ABC 1234)"
            class="flex-1 min-h-11 border border-yellow-600 rounded-lg px-4 py-3 text-sm text-black bg-white focus:outline-none focus:ring-2 focus:ring-yellow-500"
          />
          <button
            @click="simulateExit"
            class="min-h-11 bg-blue-500 text-white px-6 py-3 rounded-lg text-sm font-bold hover:bg-blue-400 transition shrink-0"
          >
            Simulate Exit
          </button>
        </div>
      </div>

      <!-- Metrics -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <div class="bg-[#1a3b5c] rounded-lg shadow p-4 text-center">
          <p class="text-xs sm:text-sm text-slate-300">Total Slots</p>
          <p class="text-3xl sm:text-4xl font-bold">{{ summary.total }}</p>
        </div>
        <div class="bg-[#1a3b5c] rounded-lg shadow p-4 text-center">
          <p class="text-xs sm:text-sm text-slate-300">Available</p>
          <p class="text-3xl sm:text-4xl font-bold text-green-400">{{ summary.available }}</p>
        </div>
        <div class="bg-[#1a3b5c] rounded-lg shadow p-4 text-center">
          <p class="text-xs sm:text-sm text-slate-300">Occupied</p>
          <p class="text-3xl sm:text-4xl font-bold text-red-400">{{ summary.occupied }}</p>
        </div>
        <div class="bg-[#1a3b5c] rounded-lg shadow p-4 text-center">
          <p class="text-xs sm:text-sm text-slate-300">Unavailable</p>
          <p class="text-3xl sm:text-4xl font-bold text-blue-400">{{ summary.unavailable }}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">

        <!-- Slot Map -->
        <div class="lg:col-span-2 bg-[#1a3b5c] rounded-lg shadow p-4">
          <h2 class="text-base sm:text-lg font-semibold mb-3">Basement Slot Map — Level 1</h2>

          <p v-if="slotsError" class="text-red-300 text-sm mb-2">{{ slotsError }}</p>
          <p v-if="slotsLoading" class="text-slate-300 text-sm">Loading slots...</p>
          <p v-else-if="slots.length === 0 && !slotsError" class="text-slate-300 text-sm">
            No slots found. Seed the parking_slots table first.
          </p>

          <div class="grid grid-cols-5 sm:grid-cols-10 gap-2">
            <button
              v-for="slot in slots"
              :key="slot.id"
              type="button"
              @click="openPopover(slot, $event)"
              :class="slotClass(slot)"
              class="min-h-11 h-12 rounded flex items-center justify-center text-white text-xs font-bold transition hover:ring-2 hover:ring-white"
            >
              {{ slot.slot_label }}
            </button>
          </div>
          <div class="flex flex-wrap gap-3 sm:gap-4 mt-4 text-xs sm:text-sm">
            <span class="flex items-center gap-1"><span class="w-4 h-4 bg-green-500 rounded"></span> Free</span>
            <span class="flex items-center gap-1"><span class="w-4 h-4 bg-red-500 rounded"></span> Occupied</span>
            <span class="flex items-center gap-1"><span class="w-4 h-4 bg-blue-500 rounded"></span> Unavailable</span>
            <span class="flex items-center gap-1"><span class="w-4 h-4 bg-gray-500 rounded"></span> Unknown</span>
          </div>
          <p class="text-xs text-slate-400 mt-2">Click a slot to see its status or manage it. Syncs automatically every 5 seconds.</p>
        </div>

        <!-- Right column -->
        <div class="space-y-6">

          <!-- Emergency Override -->
          <div class="bg-[#1a3b5c] rounded-lg shadow p-4">
            <div class="flex items-center justify-between flex-wrap gap-2 mb-3">
              <h2 class="text-base sm:text-lg font-semibold">Emergency Override</h2>
              <span
                :class="barrierState === 'open' ? 'bg-red-600' : 'bg-green-700'"
                class="text-xs px-3 py-1.5 rounded font-bold"
              >
                Barrier: {{ barrierState === 'open' ? 'OPEN' : 'CLOSED' }}
              </span>
            </div>

            <div v-if="barrierState === 'open'" class="space-y-3">
              <p class="text-sm text-slate-200">
                Opened for: <span class="font-semibold">{{ overrideReasonLabel(barrierReason) }}</span>
              </p>
              <p class="text-xs text-slate-400">Since {{ formatDateTime(barrierSince) }}</p>
              <button
                @click="openOverrideConfirm('close')"
                class="w-full min-h-11 bg-white text-[#0f2338] font-semibold py-3 rounded-lg hover:bg-slate-200 transition"
              >
                Close Barrier
              </button>
            </div>

            <div v-else class="space-y-3">
              <div>
                <label class="block text-xs text-slate-300 mb-1">Reason *</label>
                <select
                  v-model="overrideReason"
                  class="w-full min-h-11 bg-[#0f2338] border border-slate-600 rounded-lg px-3 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white"
                >
                  <option value="" disabled>Select a reason</option>
                  <option v-for="r in overrideReasons" :key="r.value" :value="r.value">{{ r.label }}</option>
                </select>
              </div>
              <button
                @click="openOverrideConfirm('open')"
                :disabled="!overrideReason"
                class="w-full min-h-11 bg-red-500 text-white font-semibold py-3 rounded-lg hover:bg-red-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Open Barrier
              </button>
            </div>

            <p class="text-xs text-slate-400 mt-3">
              Every barrier override is logged with your account and synced to the gate controller.
            </p>
          </div>

          <!-- Visitor Registration -->
          <div class="bg-[#1a3b5c] rounded-lg shadow p-4">
            <h2 class="text-base sm:text-lg font-semibold mb-3">Log Arriving Visitor</h2>
            <form @submit.prevent="handleRegisterVisitor" class="space-y-3">
              <div>
                <label class="block text-xs text-slate-300 mb-1">Visitor Name</label>
                <input v-model="visitorForm.name" type="text" placeholder="e.g. Juan Dela Cruz"
                  class="w-full min-h-11 bg-[#0f2338] border border-slate-600 rounded-lg px-3 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white" />
              </div>
              <div>
                <label class="block text-xs text-slate-300 mb-1">Plate Number</label>
                <input v-model="visitorForm.plate_number" type="text" placeholder="e.g. ABC 1234"
                  class="w-full min-h-11 bg-[#0f2338] border border-slate-600 rounded-lg px-3 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white" />
              </div>
              <div>
                <label class="block text-xs text-slate-300 mb-1">Purpose</label>
                <select v-model="visitorForm.purpose"
                  class="w-full min-h-11 bg-[#0f2338] border border-slate-600 rounded-lg px-3 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white">
                  <option value="">Select purpose</option>
                  <option value="Meeting">Meeting</option>
                  <option value="Delivery">Delivery</option>
                  <option value="Guest">Guest</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label class="block text-xs text-slate-300 mb-1">Temporary Card UID</label>
                <input v-model="visitorForm.temp_card_uid" type="text" placeholder="e.g. VIS-0001"
                  class="w-full min-h-11 bg-[#0f2338] border border-slate-600 rounded-lg px-3 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white" />
              </div>
              <button type="submit" :disabled="visitorLoading"
                class="w-full min-h-11 bg-white text-[#0f2338] font-semibold py-3 rounded-lg hover:bg-slate-200 transition disabled:opacity-50">
                {{ visitorLoading ? 'Submitting...' : 'Give Temporary Card' }}
              </button>
              <p v-if="visitorError" class="text-red-400 text-xs text-center">{{ visitorError }}</p>
              <p v-if="visitorSuccess" class="text-green-400 text-xs text-center">{{ visitorSuccess }}</p>
            </form>
            <p class="text-xs text-slate-400 mt-3 text-center">Card is for barrier access only — no data stored on the card.</p>
          </div>

        </div>

      </div>

      <!-- Recently Given Cards -->
      <div class="bg-[#1a3b5c] rounded-lg shadow p-4 mt-6">
        <h2 class="text-base sm:text-lg font-semibold mb-3">Recently Given Cards</h2>

        <p v-if="recentVisitors.length === 0" class="text-slate-400 text-sm py-4 text-center">
          No visitors registered yet.
        </p>

        <ul v-else class="divide-y divide-slate-700">
          <li v-for="v in recentVisitors" :key="v.id" class="py-3 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
            <div>
              <p class="font-medium">{{ v.name }}</p>
              <p class="text-xs text-slate-400">{{ v.plate_number }} — {{ v.purpose }}</p>
              <p class="text-xs text-slate-500">Card {{ v.temp_card_uid }} · {{ formatTime(v.entry_time) }}</p>
            </div>
            <div class="flex items-center gap-3">
              <span
                :class="visitorStatus(v).cls"
                class="text-xs px-3 py-1.5 rounded text-white font-medium"
              >
                {{ visitorStatus(v).label }}
              </span>
              <button
                v-if="!v.card_returned && !v.is_inside"
                @click="returnCard(v.id)"
                class="min-h-11 bg-white text-[#0f2338] text-xs px-4 py-2 rounded hover:bg-slate-200 transition font-medium"
              >
                Return Card
              </button>
            </div>
          </li>
        </ul>

        <p class="text-xs text-slate-400 mt-3 text-right">Total active: {{ activeCards }}</p>
      </div>

    </main>

    <!-- SLOT POPOVER -->
    <div v-if="popoverSlot" class="fixed inset-0 z-40" @click="closePopover"></div>
    <div
      v-if="popoverSlot"
      :style="popoverStyle"
      class="fixed z-40 bg-white text-gray-800 rounded-lg shadow-2xl p-4 text-left"
    >
      <div class="flex items-center justify-between mb-2">
        <p class="font-bold text-[#1a3b5c]">Slot {{ popoverSlot.slot_label }}</p>
        <span
          :class="{
            'bg-green-100 text-green-700': slotState(popoverSlot) === 'free',
            'bg-red-100 text-red-700': slotState(popoverSlot) === 'occupied',
            'bg-blue-100 text-blue-700': slotState(popoverSlot) === 'unavailable',
            'bg-gray-200 text-gray-600': slotState(popoverSlot) === 'unknown',
          }"
          class="text-xs font-medium px-2 py-0.5 rounded-full capitalize"
        >
          {{ slotState(popoverSlot) }}
        </span>
      </div>

      <p class="text-xs text-gray-500 mb-3">{{ popoverSlot.level || 'Level 1' }}</p>

      <div v-if="popoverSlot.is_unavailable" class="text-xs text-gray-600 mb-3 space-y-1">
        <p><span class="font-medium">Reason:</span> {{ unavailableReasonLabel(popoverSlot.unavailable_reason) }}</p>
        <p v-if="popoverSlot.unavailable_note"><span class="font-medium">Note:</span> {{ popoverSlot.unavailable_note }}</p>
        <p><span class="font-medium">Since:</span> {{ formatDateTime(popoverSlot.unavailable_at) }}</p>
      </div>

      <button
        v-if="popoverSlot.is_unavailable"
        @click="openClearConfirm"
        class="w-full min-h-11 bg-blue-600 text-white text-sm py-2 rounded-lg hover:bg-blue-700 transition"
      >
        Clear Override
      </button>

      <button
        v-else-if="popoverSlot.status === 'free'"
        @click="openUnavailableModal"
        class="w-full min-h-11 bg-[#1a3b5c] text-white text-sm py-2 rounded-lg hover:bg-[#15304a] transition"
      >
        Mark Unavailable
      </button>

      <p v-else class="text-xs text-gray-500">
        This slot is {{ popoverSlot.status === 'occupied' ? 'occupied and cannot be marked unavailable.' : 'not in a free state.' }}
      </p>
    </div>

    <!-- MARK UNAVAILABLE MODAL -->
    <div
      v-if="showUnavailableModal"
      class="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
      @click.self="closeUnavailableModal"
    >
      <div class="bg-white text-gray-800 rounded-xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <h3 class="text-lg font-bold text-[#1a3b5c] mb-1">Mark Slot Unavailable</h3>
        <p class="text-sm text-gray-600 mb-4">
          Slot <span class="font-semibold">{{ popoverSlot?.slot_label }}</span> will be blocked from use until you clear the override.
        </p>

        <label class="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
        <select
          v-model="unavailableReason"
          class="w-full min-h-11 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
        >
          <option value="" disabled>Select a reason</option>
          <option v-for="r in unavailableReasons" :key="r.value" :value="r.value">{{ r.label }}</option>
        </select>

        <div v-if="unavailableReason === 'other'" class="mt-3">
          <label class="block text-sm font-medium text-gray-700 mb-1">Please specify *</label>
          <textarea
            v-model="unavailableNote"
            rows="3"
            maxlength="200"
            placeholder="Type the reason..."
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3b5c]"
          ></textarea>
          <p class="text-xs text-gray-400 text-right">{{ unavailableNote.length }}/200</p>
        </div>

        <p v-if="unavailableError" class="text-red-500 text-sm mt-3">{{ unavailableError }}</p>

        <div class="flex justify-end gap-3 mt-5">
          <button @click="closeUnavailableModal" class="min-h-11 px-4 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200">
            Cancel
          </button>
          <button
            @click="confirmUnavailable"
            :disabled="!canConfirmUnavailable || unavailableLoading"
            class="min-h-11 px-4 py-2 text-sm rounded-lg bg-[#1a3b5c] text-white hover:bg-[#15304a] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ unavailableLoading ? 'Saving...' : 'Mark Unavailable' }}
          </button>
        </div>
      </div>
    </div>

    <!-- CLEAR OVERRIDE CONFIRM -->
    <div
      v-if="showClearConfirm"
      class="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
      @click.self="closeClearConfirm"
    >
      <div class="bg-white text-gray-800 rounded-xl shadow-2xl w-full max-w-sm p-6 max-h-[90vh] overflow-y-auto">
        <h3 class="text-lg font-bold text-[#1a3b5c] mb-2">Clear Override?</h3>
        <p class="text-sm text-gray-600">
          Slot <span class="font-semibold">{{ popoverSlot?.slot_label }}</span> will return to its normal state and can be used again.
        </p>
        <p v-if="clearError" class="text-red-500 text-sm mt-3">{{ clearError }}</p>
        <div class="flex justify-end gap-3 mt-5">
          <button @click="closeClearConfirm" class="min-h-11 px-4 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200">
            Cancel
          </button>
          <button
            @click="confirmClear"
            :disabled="clearLoading"
            class="min-h-11 px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {{ clearLoading ? 'Clearing...' : 'Clear Override' }}
          </button>
        </div>
      </div>
    </div>

    <!-- EMERGENCY OVERRIDE CONFIRM -->
    <div
      v-if="showOverrideConfirm"
      class="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
      @click.self="closeOverrideConfirm"
    >
      <div class="bg-white text-gray-800 rounded-xl shadow-2xl w-full max-w-sm p-6 max-h-[90vh] overflow-y-auto">
        <h3 class="text-lg font-bold text-[#1a3b5c] mb-2">
          {{ overrideAction === 'open' ? 'Open the barrier?' : 'Close the barrier?' }}
        </h3>
        <p v-if="overrideAction === 'open'" class="text-sm text-gray-600">
          The barrier will be opened for
          <span class="font-semibold">{{ overrideReasonLabel(overrideReason) }}</span>.
          This is saved with your account and the time.
        </p>
        <p v-else class="text-sm text-gray-600">
          The barrier will return to its normal closed state. This is also saved in the log.
        </p>
        <p v-if="overrideError" class="text-red-500 text-sm mt-3">{{ overrideError }}</p>
        <div class="flex justify-end gap-3 mt-5">
          <button @click="closeOverrideConfirm" class="min-h-11 px-4 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200">
            Cancel
          </button>
          <button
            @click="confirmOverride"
            :disabled="overrideLoading"
            :class="overrideAction === 'open' ? 'bg-red-500 hover:bg-red-600' : 'bg-[#1a3b5c] hover:bg-[#15304a]'"
            class="min-h-11 px-4 py-2 text-sm rounded-lg text-white disabled:opacity-50"
          >
            {{ overrideLoading ? 'Saving...' : (overrideAction === 'open' ? 'Open Barrier' : 'Close Barrier') }}
          </button>
        </div>
      </div>
    </div>

    <!-- GATE POPUP (large, full screen, tap anywhere to close) -->
    <div
      v-if="showPopup"
      class="fixed inset-0 bg-black/85 flex items-center justify-center p-4 z-[90] overflow-y-auto"
      @click="dismissPopup"
    >

      <!-- Access denied -->
      <div
        v-if="popupType === 'denied'"
        class="bg-white rounded-2xl shadow-2xl p-6 sm:p-12 w-full max-w-2xl text-center border-t-[14px] border-red-600 max-h-[90vh] overflow-y-auto"
      >
        <div class="mx-auto mb-4 w-20 h-20 rounded-full bg-red-600 text-white text-5xl font-black flex items-center justify-center">✕</div>
        <h2 class="text-3xl sm:text-6xl font-black text-red-600 mb-4">ACCESS DENIED</h2>
        <p class="text-lg sm:text-2xl text-gray-700 font-medium">{{ popupData.message }}</p>
        <p class="text-sm text-gray-400 mt-6">Tap anywhere to close</p>
      </div>

      <!-- Parking full -->
      <div
        v-else-if="popupType === 'full'"
        class="bg-white rounded-2xl shadow-2xl p-6 sm:p-12 w-full max-w-2xl text-center border-t-[14px] border-red-600 max-h-[90vh] overflow-y-auto"
      >
        <div class="mx-auto mb-4 w-20 h-20 rounded-full bg-red-600 text-white text-5xl font-black flex items-center justify-center">P</div>
        <h2 class="text-3xl sm:text-6xl font-black text-red-600 mb-4">PARKING FULL</h2>
        <p class="text-lg sm:text-2xl text-gray-700 font-medium">Entry is blocked. No slots are available.</p>
        <p class="text-sm text-gray-400 mt-6">Tap anywhere to close</p>
      </div>

      <!-- Exit recorded -->
      <div
        v-else-if="popupType === 'exit'"
        class="bg-white rounded-2xl shadow-2xl p-6 sm:p-12 w-full max-w-2xl text-center border-t-[14px] border-blue-500 max-h-[90vh] overflow-y-auto"
      >
        <div class="mx-auto mb-4 w-20 h-20 rounded-full bg-blue-500 text-white text-5xl font-black flex items-center justify-center">➜</div>
        <h2 class="text-3xl sm:text-6xl font-black text-blue-600 mb-2">EXIT RECORDED</h2>
        <p class="text-base sm:text-lg text-gray-500 mb-6">Have a safe trip.</p>

        <div class="bg-gray-100 rounded-xl p-4 mb-4">
          <p class="text-2xl sm:text-4xl font-bold text-[#1a3b5c]">{{ popupData.full_name }}</p>
          <p v-if="popupData.is_visitor" class="text-base sm:text-lg text-gray-500 mt-1">Visitor</p>
        </div>

        <p class="text-sm text-gray-500">Vehicle Plate</p>
        <p class="text-4xl sm:text-7xl font-black text-[#1a3b5c] mb-4">{{ popupData.plate_number }}</p>

        <div class="grid grid-cols-2 gap-3">
          <div class="bg-blue-50 border border-blue-200 rounded-xl py-3">
            <p class="text-xs sm:text-sm text-blue-700">Slot Freed</p>
            <p class="text-2xl sm:text-3xl font-bold text-blue-700">{{ popupData.slot_label || '—' }}</p>
          </div>
          <div class="bg-blue-50 border border-blue-200 rounded-xl py-3">
            <p class="text-xs sm:text-sm text-blue-700">Time Inside</p>
            <p class="text-2xl sm:text-3xl font-bold text-blue-700">{{ formatMinutes(popupData.duration_minutes) }}</p>
          </div>
        </div>
        <p class="text-sm text-gray-400 mt-6">Tap anywhere to close</p>
      </div>

      <!-- Access granted -->
      <div
        v-else
        class="bg-white rounded-2xl shadow-2xl p-6 sm:p-12 w-full max-w-2xl text-center border-t-[14px] border-green-500 max-h-[90vh] overflow-y-auto"
      >
        <div class="mx-auto mb-4 w-20 h-20 rounded-full bg-green-500 text-white text-5xl font-black flex items-center justify-center">✓</div>
        <h2 class="text-3xl sm:text-6xl font-black text-green-600 mb-2">ACCESS GRANTED</h2>
        <p class="text-base sm:text-lg text-gray-500 mb-6">Please proceed to park.</p>

        <div class="bg-gray-100 rounded-xl p-4 mb-4">
          <p class="text-2xl sm:text-4xl font-bold text-[#1a3b5c]">{{ popupData.full_name }}</p>
          <p class="text-lg sm:text-xl font-medium text-gray-700 capitalize">{{ formatRole(popupData.role) }}</p>
          <p v-if="popupData.is_visitor" class="text-base sm:text-lg text-gray-500 mt-1">Purpose: {{ popupData.purpose }}</p>
          <p v-else class="text-base sm:text-lg text-gray-500 mt-1">APC ID: {{ popupData.apc_id }}</p>
        </div>

        <p class="text-sm text-gray-500">Vehicle Plate</p>
        <p class="text-4xl sm:text-7xl font-black text-[#1a3b5c]">{{ popupData.plate_number }}</p>
        <p class="text-base sm:text-lg font-medium text-gray-700 capitalize mb-4">{{ popupData.vehicle_type }}</p>

        <div v-if="popupData.slot_label" class="bg-green-50 border border-green-200 rounded-xl py-3">
          <p class="text-xs sm:text-sm text-green-700">Assigned Slot</p>
          <p class="text-4xl sm:text-5xl font-black text-green-700">{{ popupData.slot_label }}</p>
        </div>
        <p class="text-sm text-gray-400 mt-6">Tap anywhere to close</p>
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

const API = import.meta.env.VITE_API_URL
const getToken = () => localStorage.getItem('depots_token')
const authHeaders = () => ({ Authorization: `Bearer ${getToken()}` })
const jsonHeaders = () => ({ ...authHeaders(), 'Content-Type': 'application/json' })

const showToast = (msg, type) => notify.show(msg, type)

const errorMessage = (data, fallback) => {
  if (!data) return fallback
  return Array.isArray(data.message) ? data.message.join(', ') : data.message || fallback
}

// ----- Gate popup (granted / denied / full / exit) -----
const showPopup = ref(false)
const popupType = ref('granted')
const popupData = ref({})
let popupTimer = null

const showGatePopup = (type, data, ms = 6000) => {
  popupType.value = type
  popupData.value = data || {}
  showPopup.value = true
  if (popupTimer) clearTimeout(popupTimer)
  popupTimer = setTimeout(() => { showPopup.value = false }, ms)
}

const dismissPopup = () => {
  if (popupTimer) clearTimeout(popupTimer)
  showPopup.value = false
}

// ----- Slots -----
const slots = ref([])
const summary = ref({ total: 0, available: 0, occupied: 0, unavailable: 0 })
const slotsLoading = ref(true)
const slotsError = ref('')

const isParkingFull = computed(() => summary.value.total > 0 && summary.value.available === 0)

const fetchSlots = async () => {
  try {
    const res = await fetch(`${API}/api/slots`, { headers: authHeaders() })
    if (res.ok) {
      const data = await res.json()
      slots.value = data.slots
      summary.value = data.summary
      slotsError.value = ''
    } else {
      const errData = await res.json().catch(() => ({}))
      slotsError.value = `Could not load slots (${res.status}): ${errorMessage(errData, 'Unknown error')}`
    }
  } catch (err) {
    slotsError.value = 'Could not reach the server.'
  } finally {
    slotsLoading.value = false
  }
}

const slotState = (slot) => {
  if (slot.is_unavailable) return 'unavailable'
  if (slot.status === 'free' || slot.status === 'occupied') return slot.status
  return 'unknown'
}

const slotClass = (slot) => {
  const state = slotState(slot)
  return {
    free: 'bg-green-500',
    occupied: 'bg-red-500',
    unavailable: 'bg-blue-500',
    unknown: 'bg-gray-500',
  }[state]
}

// ----- Slot popover + mark unavailable + clear override -----
const popoverSlotId = ref(null)
const popoverStyle = ref({})
const popoverSlot = computed(() => slots.value.find(s => s.id === popoverSlotId.value) || null)

const showUnavailableModal = ref(false)
const unavailableReason = ref('')
const unavailableNote = ref('')
const unavailableError = ref('')
const unavailableLoading = ref(false)
const showClearConfirm = ref(false)
const clearError = ref('')
const clearLoading = ref(false)

const unavailableReasons = [
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'reserved_event', label: 'Reserved Event' },
  { value: 'other', label: 'Other (please specify)' },
]

const canConfirmUnavailable = computed(() => {
  if (!unavailableReason.value) return false
  if (unavailableReason.value === 'other' && unavailableNote.value.trim().length < 3) return false
  return true
})

const unavailableReasonLabel = (value) => {
  const found = unavailableReasons.find(r => r.value === value)
  return found ? found.label : (value || '—')
}

const openPopover = (slot, event) => {
  const rect = event.currentTarget.getBoundingClientRect()
  const maxWidth = 240
  const width = Math.min(maxWidth, window.innerWidth - 16)
  let left = rect.left + rect.width / 2 - width / 2
  left = Math.max(8, Math.min(left, window.innerWidth - width - 8))

  const spaceBelow = window.innerHeight - rect.bottom
  popoverStyle.value = spaceBelow < 240
    ? { left: `${left}px`, bottom: `${window.innerHeight - rect.top + 8}px`, width: `${width}px` }
    : { left: `${left}px`, top: `${rect.bottom + 8}px`, width: `${width}px` }

  popoverSlotId.value = slot.id
}

const closePopover = () => {
  popoverSlotId.value = null
}

const openUnavailableModal = () => {
  unavailableReason.value = ''
  unavailableNote.value = ''
  unavailableError.value = ''
  showUnavailableModal.value = true
}

const closeUnavailableModal = () => {
  if (unavailableLoading.value) return
  showUnavailableModal.value = false
}

const confirmUnavailable = async () => {
  if (!canConfirmUnavailable.value || !popoverSlot.value) return

  unavailableLoading.value = true
  unavailableError.value = ''

  try {
    const res = await fetch(`${API}/api/slots/${popoverSlot.value.id}/unavailable`, {
      method: 'PATCH',
      headers: jsonHeaders(),
      body: JSON.stringify({
        reason: unavailableReason.value,
        note: unavailableReason.value === 'other' ? unavailableNote.value.trim() : undefined,
      }),
    })
    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      unavailableError.value = errorMessage(data, 'Failed to mark slot unavailable.')
      await fetchSlots()
      return
    }

    showToast(data.message || 'Slot marked unavailable.', 'success')
    showUnavailableModal.value = false
    closePopover()
    await fetchSlots()
  } catch (err) {
    unavailableError.value = 'Server error. Please try again.'
  } finally {
    unavailableLoading.value = false
  }
}

const openClearConfirm = () => {
  clearError.value = ''
  showClearConfirm.value = true
}

const closeClearConfirm = () => {
  if (clearLoading.value) return
  showClearConfirm.value = false
}

const confirmClear = async () => {
  if (!popoverSlot.value) return

  clearLoading.value = true
  clearError.value = ''

  try {
    const res = await fetch(`${API}/api/slots/${popoverSlot.value.id}/clear-override`, {
      method: 'PATCH',
      headers: authHeaders(),
    })
    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      clearError.value = errorMessage(data, 'Failed to clear override.')
      await fetchSlots()
      return
    }

    showToast(data.message || 'Override cleared.', 'success')
    showClearConfirm.value = false
    closePopover()
    await fetchSlots()
  } catch (err) {
    clearError.value = 'Server error. Please try again.'
  } finally {
    clearLoading.value = false
  }
}

// ----- Simulation: gate tap + exit -----
const showSimBox = ref(true)
const simCardUid = ref('')
const simExitId = ref('')

const simulateTap = async () => {
  const uid = simCardUid.value.trim()
  if (!uid) {
    notify.warning('Please enter a card UID.')
    return
  }

  try {
    const res = await fetch(`${API}/api/rfid/gate-tap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cardUid: uid })
    })

    const data = await res.json().catch(() => ({}))

    if (res.ok && data.parking_full) {
      simCardUid.value = ''
      showGatePopup('full', {}, 8000)
      await refreshData()
    } else if (res.ok && data.valid) {
      simCardUid.value = ''
      showGatePopup('granted', data.user, 6000)
      await refreshData()
    } else {
      showGatePopup('denied', { message: errorMessage(data, 'Invalid or unregistered card.') }, 8000)
    }
  } catch (err) {
    console.error(err)
    showGatePopup('denied', { message: 'Could not reach the server. Nothing was recorded.' }, 8000)
  }
}

const simulateExit = async () => {
  const id = simExitId.value.trim()
  if (!id) {
    notify.warning('Please enter a plate number or card UID.')
    return
  }

  try {
    const res = await fetch(`${API}/api/gate/exit`, {
      method: 'POST',
      headers: jsonHeaders(),
      body: JSON.stringify({ identifier: id })
    })

    const data = await res.json().catch(() => ({}))

    if (res.ok && data.exit) {
      simExitId.value = ''
      showGatePopup('exit', data.exit, 6000)
      await refreshData()
    } else {
      notify.error(errorMessage(data, 'Could not record the exit.'))
    }
  } catch (err) {
    console.error(err)
    notify.error('Could not reach the server. Nothing was recorded.')
  }
}

// ----- Emergency override -----
const barrierState = ref('closed')
const barrierSince = ref(null)
const barrierReason = ref(null)
const overrideReason = ref('')
const showOverrideConfirm = ref(false)
const overrideAction = ref('open')
const overrideLoading = ref(false)
const overrideError = ref('')

const overrideReasons = [
  { value: 'emergency', label: 'Emergency' },
  { value: 'hardware_failure', label: 'Hardware Failure' },
  { value: 'vip_access', label: 'VIP Access' },
]

const overrideReasonLabel = (value) => {
  const found = overrideReasons.find(r => r.value === value)
  return found ? found.label : (value || '—')
}

const fetchBarrier = async () => {
  try {
    const res = await fetch(`${API}/api/gate/barrier-state`, { headers: authHeaders() })
    if (res.ok) {
      const data = await res.json()
      barrierState.value = data.state
      barrierSince.value = data.since
      barrierReason.value = data.reason
    }
  } catch (err) {
    console.error('Failed to fetch barrier state:', err)
  }
}

const openOverrideConfirm = (action) => {
  overrideAction.value = action
  overrideError.value = ''
  showOverrideConfirm.value = true
}

const closeOverrideConfirm = () => {
  if (overrideLoading.value) return
  showOverrideConfirm.value = false
}

const confirmOverride = async () => {
  overrideLoading.value = true
  overrideError.value = ''

  try {
    const res = await fetch(`${API}/api/gate/emergency-override`, {
      method: 'POST',
      headers: jsonHeaders(),
      body: JSON.stringify({
        action: overrideAction.value,
        reason: overrideAction.value === 'open' ? overrideReason.value : undefined,
      }),
    })
    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      overrideError.value = errorMessage(data, 'Failed to apply the override.')
      return
    }

    showToast(data.message || 'Done.', 'success')
    showOverrideConfirm.value = false
    overrideReason.value = ''
    await fetchBarrier()
  } catch (err) {
    overrideError.value = 'Server error. Please try again.'
  } finally {
    overrideLoading.value = false
  }
}

// ----- Visitors -----
const recentVisitors = ref([])
const visitorForm = ref({ name: '', plate_number: '', purpose: '', temp_card_uid: '' })
const visitorError = ref('')
const visitorSuccess = ref('')
const visitorLoading = ref(false)

const activeCards = computed(() => recentVisitors.value.filter(v => !v.card_returned).length)

const fetchVisitors = async () => {
  try {
    const res = await fetch(`${API}/api/visitors`, { headers: authHeaders() })
    if (res.ok) recentVisitors.value = await res.json()
  } catch (err) {
    console.error('Failed to fetch visitors:', err)
  }
}

const visitorStatus = (v) => {
  if (v.card_returned) return { label: 'Returned', cls: 'bg-green-600' }
  if (v.is_inside) return { label: 'Inside', cls: 'bg-blue-600' }
  if (v.exit_time) return { label: 'Exited', cls: 'bg-slate-500' }
  return { label: 'Card issued', cls: 'bg-yellow-600' }
}

const handleRegisterVisitor = async () => {
  visitorError.value = ''
  visitorSuccess.value = ''

  const f = visitorForm.value
  if (!f.name.trim() || !f.plate_number.trim() || !f.purpose || !f.temp_card_uid.trim()) {
    visitorError.value = 'Please fill in all fields.'
    notify.warning('Please fill in all visitor fields.')
    return
  }
  if (!/^[A-Za-z0-9:_-]{4,64}$/.test(f.temp_card_uid.trim())) {
    visitorError.value = 'Card UID must be 4 to 64 characters (letters, numbers, - _ :).'
    notify.warning(visitorError.value)
    return
  }

  visitorLoading.value = true

  try {
    const res = await fetch(`${API}/api/visitors`, {
      method: 'POST',
      headers: jsonHeaders(),
      body: JSON.stringify({
        name: f.name.trim(),
        plate_number: f.plate_number.trim(),
        purpose: f.purpose,
        temp_card_uid: f.temp_card_uid.trim(),
      }),
    })
    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      visitorError.value = errorMessage(data, 'Failed to register visitor.')
      notify.error(visitorError.value)
      return
    }

    visitorSuccess.value = data.message || 'Temporary card issued successfully.'
    showToast('Visitor registered. Temporary card issued.', 'success')
    visitorForm.value = { name: '', plate_number: '', purpose: '', temp_card_uid: '' }
    await fetchVisitors()
  } catch (err) {
    visitorError.value = 'Failed to register visitor.'
    notify.error(visitorError.value)
  } finally {
    visitorLoading.value = false
  }
}

const returnCard = async (id) => {
  try {
    const res = await fetch(`${API}/api/visitors/${id}/return`, {
      method: 'PATCH',
      headers: authHeaders(),
    })
    const data = await res.json().catch(() => ({}))

    if (res.ok) {
      showToast('Card returned.', 'success')
    } else {
      showToast(errorMessage(data, 'Failed to return card.'), 'error')
    }
    await fetchVisitors()
  } catch (err) {
    showToast('Failed to return card.', 'error')
  }
}

// ----- Refresh everything -----
const refreshData = async () => {
  await Promise.all([fetchSlots(), fetchVisitors(), fetchBarrier()])
}

let refreshTimer = null

// ----- Formatting helpers -----
const formatRole = (role) => {
  if (!role) return 'N/A'
  if (role === 'bmo_user') return 'BMO User'
  if (role === 'guard') return 'Security Guard'
  return role
}

const formatTime = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const formatDateTime = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString()
}

const formatMinutes = (mins) => {
  if (mins === null || mins === undefined) return '-'
  if (mins < 1) return 'under 1 min'
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (h > 0) return `${h} hr ${m} min`
  return `${m} min`
}

const handleLogout = () => {
  localStorage.removeItem('depots_token')
  localStorage.removeItem('depots_user')
  router.push('/login')
}

onMounted(() => {
  const stored = localStorage.getItem('depots_user')
  if (stored) currentUser.value = JSON.parse(stored)
  refreshData()
  refreshTimer = setInterval(refreshData, 5000)
})

onUnmounted(() => {
  if (refreshTimer) clearInterval(refreshTimer)
  if (popupTimer) clearTimeout(popupTimer)
})
</script>