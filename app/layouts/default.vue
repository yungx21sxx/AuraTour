<template>
  <MenuFixed />
  <div class="main">
    <slot />
  </div>
  <CFooter />
</template>

<script setup lang="ts">
  import MenuFixed from '~/modules/Menu/components/MenuFixed.vue';
</script>

<style lang="scss">
  .main {
    min-height: calc(100svh - 56px - 270px);
  }
</style>
