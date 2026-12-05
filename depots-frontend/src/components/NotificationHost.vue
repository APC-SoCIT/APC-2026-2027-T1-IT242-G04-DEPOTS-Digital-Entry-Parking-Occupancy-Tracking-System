<template>
  <div
    class="fixed inset-x-0 top-4 z-[100] flex flex-col items-center px-4 pointer-events-none"
    aria-live="assertive"
  >
    <transition-group name="toast" tag="div" class="flex flex-col items-center gap-3 w-full">
      <div
        v-for="n in notifications"
        :key="n.id"
        role="alert"
        :class="styles[n.type].box"
        class="pointer-events-auto w-full max-w-lg rounded-xl shadow-2xl border-l-8 px-5 py-4 flex items-start gap-4"
      >
        <span
          :class="styles[n.type].icon"
          class="flex-none w-10 h-10 rounded-full flex items-center justify-center text-xl font-black text-white"
        >
          {{ styles[n.type].symbol }}
        </span>

        <div class="flex-1 min-w-0">
          <p class="text-xs font-bold uppercase tracking-wide opacity-70">{{ styles[n.type].label }}</p>
          <p class="text-base md:text-lg font-semibold break-words">{{ n.message }}</p>
        </div>

        <button
          @click="remove(n.id)"
          aria-label="Close notification"
          class="flex-none text-2xl leading-none opacity-50 hover:opacity-100"
        >
          &times;
        </button>
      </div>
    </transition-group>
  </div>
</template>

<script setup>
import { useNotify } from '../composables/useNotify'

const { notifications, remove } = useNotify()

const styles = {
  success: {
    box: 'bg-green-50 border-green-500 text-green-900',
    icon: 'bg-green-500',
    symbol: '✓',
    label: 'Success',
  },
  error: {
    box: 'bg-red-50 border-red-500 text-red-900',
    icon: 'bg-red-500',
    symbol: '!',
    label: 'Error',
  },
  warning: {
    box: 'bg-amber-50 border-amber-500 text-amber-900',
    icon: 'bg-amber-500',
    symbol: '!',
    label: 'Warning',
  },
  info: {
    box: 'bg-blue-50 border-blue-500 text-blue-900',
    icon: 'bg-blue-500',
    symbol: 'i',
    label: 'Notice',
  },
}
</script>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.25s ease;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(-16px);
}
</style>