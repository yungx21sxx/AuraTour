<script setup lang="ts"></script>

<template>
  <div class="loader">
    <div
      class="h-10 w-10 animate-spin rounded-full border-2 border-primary-700 border-t-transparent"
      aria-hidden="true"
    />
  </div>
</template>

<style scoped lang="scss">
  .loader {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 400px;
  }
</style>
