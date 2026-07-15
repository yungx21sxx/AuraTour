<script setup lang="ts">
  import type { IListingItemResponse } from '#shared/types/response/listing.response';
  import { numberToVariantsString } from '~/common/lib/listing/stringTransformers';
  import VTitle from '~/common/ui/base/VTitle.vue';
  import ListingsSlider from '~/common/ui/listing/ListingsSlider.vue';
  import useSearch from '~/modules/Booking/composables/useSearch';

  type HousingTypeListing = {
    id: number;
    name: string;
    value: string;
    listings: IListingItemResponse[];
    totalCount: number;
  };

  const EMPTY_HOUSING_TYPES: HousingTypeListing[] = [];

  const housingTypesQuery = useQuery<HousingTypeListing[]>({
    key: () => ['listings', 'all-types'],
    query: () => $fetch<HousingTypeListing[]>('/api/listings/all-types'),
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 30,
  });

  const { listingTypes } = useSearch();
  const housingTypes = computed(
    () =>
      housingTypesQuery.data.value?.filter((housingType) => housingType.totalCount > 0) ??
      EMPTY_HOUSING_TYPES,
  );
  const loaded = computed(() => !housingTypesQuery.isPending.value);
</script>

<template>
  <div class="types mt-14">
    <div class="types__catalog">
      <!-- Отображаем каждый тип жилья как отдельную секцию -->
      <div v-for="housingType of listingTypes" :key="housingType.id" class="types__section">
        <!-- Заголовок типа жилья -->
        <VTitle :title="housingType.name" align="left" />

        <!-- Слайдер с объектами данного типа -->
        <div itemscope itemtype="https://schema.org/CollectionPage" class="types__list">
          <ListingsSlider
            :key="housingType.id"
            :all-types-with-listings="housingTypes"
            :type-id="housingType.id"
            :is-loaded="loaded"
          >
            <template #action>
              <v-btn
                color="primary"
                variant="outlined"
                :to="`/search/type/${housingType.slug}`"
                class="types__btn btn-outlined"
              >
                Смотреть {{ numberToVariantsString(housingType.listingsCount) }}
              </v-btn>
            </template>
          </ListingsSlider>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
  .types {
    &__title {
      font-size: 32px;
      margin-top: 42px;
      text-align: center;
    }

    &__section {
      margin-bottom: 42px; // Отступ между секциями
    }

    &__heading {
      font-size: 32px;
      color: var(--md3-onSurface);
      margin-bottom: 24px;
      font-weight: 500;
    }

    @media screen and (max-width: 650px) {
      &__title {
        font-size: 24px;
      }

      &__heading {
        font-size: 24px;
        margin-bottom: 20px;
      }

      &__btn {
        width: 100% !important;
      }

      &__section {
        margin-bottom: 38px;
      }
    }
  }
</style>
