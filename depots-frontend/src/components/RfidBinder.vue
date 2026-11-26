<template>
  <div class="border-2 border-dashed border-gray-400 rounded-lg p-6 flex flex-col items-center justify-center bg-gray-50">
    
    <div v-if="!isScanning && !isSaving" class="text-center">
      <p class="text-sm text-gray-600 mb-3">Ready to bind a physical RFID card.</p>
      <button 
        @click="startScanning" 
        class="bg-[#1a3b5c] text-white px-4 py-2 rounded-lg hover:bg-[#15304a] transition font-medium"
      >
        Tap APC ID Now
      </button>
    </div>

    <!-- Hidden Input for USB Reader -->
    <input 
      ref="hiddenInput"
      v-model="buffer"
      @keyup.enter="submitCard"
      class="opacity-0 absolute pointer-events-none w-0 h-0" 
      type="text" 
    />

    <div v-if="isScanning" class="text-center">
      <p class="text-blue-500 font-medium animate-pulse">Waiting for card tap...</p>
    </div>

    <div v-if="isSaving" class="text-center">
      <p class="text-blue-500 font-medium">Saving to database...</p>
    </div>

    <div v-if="errorMessage" class="mt-3 text-red-500 text-sm font-medium">
      {{ errorMessage }}
    </div>

    <div v-if="successMessage" class="mt-3 text-green-600 text-sm font-medium">
      {{ successMessage }}
    </div>

  </div>
</template>

<script setup>
import { ref, nextTick } from 'vue';

const props = defineProps({
  userId: {
    type: String,
    required: true
  }
});

const emit = defineEmits(['card-bound']);

const hiddenInput = ref(null);
const buffer = ref('');
const isScanning = ref(false);
const isSaving = ref(false);
const errorMessage = ref('');
const successMessage = ref('');
let scanTimeout = null;

const startScanning = async () => {
  buffer.value = '';
  errorMessage.value = '';
  successMessage.value = '';
  isScanning.value = true;

  // Focus the hidden input so the USB reader types into it
  await nextTick();
  if (hiddenInput.value) {
    hiddenInput.value.focus();
  }

  // Timeout if the user takes more than 5 seconds to tap
  scanTimeout = setTimeout(() => {
    isScanning.value = false;
    errorMessage.value = 'Scan timed out. Please try again.';
  }, 5000);
};

const submitCard = async () => {
  if (scanTimeout) clearTimeout(scanTimeout);
  isScanning.value = false;

  const cardUid = buffer.value.trim();

  // Validate: 8 to 12 digits only
  if (!/^\d{8,12}$/.test(cardUid)) {
    errorMessage.value = 'Invalid card format. Please tap again.';
    return;
  }

  isSaving.value = true;
  errorMessage.value = '';

  try {
    const token = localStorage.getItem('depots_token');
    // Make sure this URL matches your backend URL
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/rfid/bind`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        registeredUserId: props.userId,
        cardUid: cardUid
      })
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || 'Failed to bind card.');
    }

    successMessage.value = '✓ RFID Card successfully bound!';
    buffer.value = '';
    
    // Emit event so the parent component can refresh
    emit('card-bound');
    
  } catch (err) {
    errorMessage.value = err.message;
  } finally {
    isSaving.value = false;
  }
};
</script>