<script setup lang="ts">
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import ListingItemCatalog from '~/modules/Listing/components/shared/ListingItemCatalog.vue';
  import BtnPrimary from '~/modules/Common/UI/BtnPrimary.vue';
  import type { IListingCatalogResponse } from '#shared/types/response/listing.response';

  definePageMeta({
    layout: 'lk',
    middleware: ['auth-user-only'],
  });
  const authUser = useAuthUser();

  const { data: listingsList, refresh } = await useAsyncData('user-listings', () =>
    $fetch<IListingCatalogResponse>(`/api/users/${authUser.value?.id}/listings`),
  );
</script>

<template>
  <h2 class="title mb-4">Мои объекты</h2>
  <v-alert
    v-if="listingsList && !listingsList.count === 0"
    class="mb-4"
    type="info"
    title="У вас пока нет объектов"
  ></v-alert>
  <BtnPrimary class="mb-4" href="/lk/create-listing">Загрузить объект</BtnPrimary>
  <div class="grid md:grid-cols-2 lg:grid-cols-3 grid-cols-1 gap-4">
    <ListingItemCatalog v-for="listing of listingsList.listings" target="lk" :listing="listing" />
  </div>
</template>

<style scoped lang="scss"></style>
