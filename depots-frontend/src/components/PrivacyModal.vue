<template>
  <div v-if="isOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
    <div class="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
      
      <div class="bg-[#1a3b5c] text-white p-4 flex justify-between items-center">
        <h2 class="text-xl font-bold">Data Privacy Notice</h2>
        <button @click="$emit('close')" class="text-white hover:text-gray-300 text-2xl leading-none">&times;</button>
      </div>

      <div class="p-6 overflow-y-auto text-sm text-gray-700 space-y-4">
        <p>In compliance with the <strong>Data Privacy Act of 2012 (RA 10173)</strong>, this notice explains how DEPOTS collects and uses your information.</p>
        
        <div>
          <h3 class="font-bold text-gray-900">1. What we collect</h3>
          <p>Full Name, APC ID, APC Email, Vehicle Plate Number, and OR/CR document image.</p>
        </div>

        <div>
          <h3 class="font-bold text-gray-900">2. Purpose</h3>
          <p>To verify your identity, grant parking access, and track occupancy in APC Basement 1.</p>
        </div>

        <div>
          <h3 class="font-bold text-gray-900">3. Who can access it</h3>
          <p>You (own data only), Security Guards (entry/exit logs), BMO Admin (account management), and BMO User (vehicle approvals).</p>
        </div>

        <div>
          <h3 class="font-bold text-gray-900">4. Storage & Security</h3>
          <p>Data is stored securely in Supabase with JWT-protected access. Passwords are hashed using bcrypt and are never stored in plain text.</p>
        </div>

        <div>
          <h3 class="font-bold text-gray-900">5. Your Rights</h3>
          <p>You have the right to access, correct, or request deletion of your data. Contact the DEPOTS team or BMO Admin to exercise these rights.</p>
        </div>
      </div>

      <div class="p-4 border-t bg-gray-50 text-right">
        <button @click="$emit('close')" class="bg-[#1a3b5c] text-white px-6 py-2 rounded-lg font-semibold hover:bg-[#15304a]">
          Close
        </button>
      </div>

    </div>
  </div>
</template>

<script setup>
defineProps({
  isOpen: Boolean
})
defineEmits(['close'])
</script>