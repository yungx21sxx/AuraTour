<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import type { IListingCatalogResponse } from '#shared/types/response/listing.response';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import ListingItemCatalog from '~/common/ui/listing/ListingItemCatalog.vue';
  import { apiFetch } from '~/common/api/client';
  import LkPageHeader from '~/common/lk/LkPageHeader.vue';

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
  <div class="flex flex-col gap-6">
    <LkPageHeader />
    <UAlert
      v-if="listingsList && listingsList.count === 0"
      class="mb-4"
      color="info"
      variant="subtle"
      title="У вас пока нет объектов"
    />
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
