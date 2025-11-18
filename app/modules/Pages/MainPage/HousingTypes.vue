<script setup>
  import ListingsSlider from '~/modules/Listing/components/shared/ListingsSlider.vue';
  import useSearch from '~/modules/Booking/composables/useSearch.js';

  const housingTypes = shallowRef(null);
  const loaded = ref(false);

  // Состояние для модального окна
  const isModalOpen = ref(false);
  const currentListing = ref({
    id: null,
    source: null,
    cid: null,
  });

  const { searchData } = useSearch();

  onMounted(async () => {
    housingTypes.value = await $fetch('/api/listings/all-types', {
      transform: (housingTypes) => housingTypes.filter((type) => type.totalCount > 0),
    });
    loaded.value = true;
  });
</script>

<template>
  <div class="types mt-14">
    <div class="types__catalog">
      <!-- Отображаем каждый тип жилья как отдельную секцию -->
      <div
        v-for="housingType of searchData.listingTypes"
        :key="housingType.id"
        class="types__section"
      >
        <!-- Заголовок типа жилья -->
        <div class="w-[60px] h-[4px] bg-primary rounded-[2px] mb-4"></div>
        <h2 class="types__heading">{{ housingType.name }}</h2>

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
