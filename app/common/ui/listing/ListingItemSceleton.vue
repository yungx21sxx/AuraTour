<script setup lang="ts"></script>

<template>
  <div class="listing w-full">
    <USkeleton class="listing__carousel h-[170px] w-full rounded-2xl" />
    <div class="listing__info info">
      <USkeleton class="h-24 w-full" />
    </div>
  </div>
</template>

<style scoped lang="scss">
  .listing {
    margin-bottom: 16px;
  }

  @media screen and (max-width: 630px) {
    .listing {
      display: block !important;
    }

    .info {
      margin-top: 16px;
    }
  }
</style>