<script setup lang="ts">
  import ListingItemCatalog from '~/modules/Listing/components/shared/ListingItemCatalog.vue';

  definePageMeta({
    layout: 'admin',
    middleware: ['admin-only'],
  });

  const { data: listings } = await useFetch('/api/listings/moderation');
</script>

<template>
  <div v-if="listings" class="wrapper">
    <h2 class="mb-4">Объекты на модерации</h2>
    <v-alert v-if="listings.length === 0" class="mb-4" type="info">Пока нет объектов</v-alert>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <ListingItemCatalog
        v-for="listing of listings"
        :key="listing.id"
        :listing="listing"
        target="lk"
      />
    </div>
  </div>
</template>

<style scoped lang="scss"></style>
