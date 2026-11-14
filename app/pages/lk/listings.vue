<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import type { IListingCatalogResponse } from '#shared/types/response/listing.response';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import ListingItemCatalog from '~/common/ui/listing/ListingItemCatalog.vue';
  import { apiFetch } from '~/common/api/client';

  definePageMeta({
    layout: 'lk',
    requiredScopes: [SCOPES.AUTH],
  });
  const authUser = useAuthUser();

  const { data: listingsList, refresh } = await useAsyncData('user-listings', () =>
    apiFetch<IListingCatalogResponse>(`/api/users/${authUser.value?.id}/listings`),
  );
</script>

<template>
  <div>
    <h2 class="title mb-4">Мои объекты</h2>
    <v-alert
      v-if="listingsList && listingsList.count === 0"
      class="mb-4"
      type="info"
      title="У вас пока нет объектов"
    ></v-alert>
    <BtnPrimary class="mb-4" href="/lk/create-listing">Загрузить объект</BtnPrimary>
    <div v-if="listingsList" class="grid md:grid-cols-2 lg:grid-cols-3 grid-cols-1 gap-4">
      <ListingItemCatalog
        v-for="listing of listingsList.listings"
        :key="listing.id"
        target="lk"
        :listing="listing"
      />
    </div>
  </div>
</template>

<style scoped lang="scss"></style>
