<script setup lang="ts">
  import useSearch from '~/modules/Booking/composables/useSearch';
  import VTitle from '~/modules/Common/UI/VTitle.vue';
  import ListingsSlider from '~/modules/Listing/components/shared/ListingsSlider.vue';
  import type { IListingPreviewResponse } from '~~/types/response.types';

  type HousingTypeListing = {
    id: number;
    name: number;
    value: number;
    listings: IListingPreviewResponse[];
    totalCount: number;
  };

  const housingTypes = shallowRef<HousingTypeListing[] | null>(null);
  const loaded = ref(false);

  // Состояние для модального окна
  const isModalOpen = ref(false);
  const currentListing = ref({
    id: null,
    source: null,
    cid: null,
  });

  const { listingTypes } = useSearch();

  onMounted(async () => {
    const fetchedHousingTypes = await $fetch<HousingTypeListing[]>('/api/listings/all-types');
    housingTypes.value = fetchedHousingTypes.filter((type) => type.totalCount > 0);
    loaded.value = true;
  });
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
