<script setup>
import NotificationHost from './components/NotificationHost.vue'
</script>

<template>
  <div>
    <router-view />
    <NotificationHost />
  </div>
</template>

<script>
export default { name: 'App' }
</script>