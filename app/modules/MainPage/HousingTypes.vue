<script setup lang="ts">
  import type { IListingItemResponse } from '#shared/types/response/listing.response';
  import { numberToVariantsString } from '#shared/utils/wordForms';
  import useSearch from '~/common/stores/useSearchInitData';
  import VTitle from '~/common/ui/base/VTitle.vue';
  import ListingsSlider from '~/common/ui/listing/ListingsSlider.vue';
  import { apiFetch } from '~/common/api/client';

  type HousingTypeListing = {
    id: number;
    name: string;
    value: string;
    listings: IListingItemResponse[];
    totalCount: number;
  };

  const EMPTY_HOUSING_TYPES: HousingTypeListing[] = [];
  const sectionRef = ref<HTMLElement | null>(null);
  const shouldLoad = ref(false);
  let observer: IntersectionObserver | null = null;

  const housingTypesQuery = useQuery<HousingTypeListing[]>({
    key: () => ['listings', 'all-types'],
    query: () => apiFetch<HousingTypeListing[]>('/api/listings/all-types'),
    enabled: () => import.meta.client && shouldLoad.value,
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 30,
  });

  onMounted(() => {
    if (!sectionRef.value) return;

    if (!('IntersectionObserver' in window)) {
      shouldLoad.value = true;
      return;
    }

    observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          shouldLoad.value = true;
          observer?.disconnect();
          observer = null;
        }
      },
      { rootMargin: '300px 0px' },
    );
    observer.observe(sectionRef.value);
  });

  onBeforeUnmount(() => {
    observer?.disconnect();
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
  <div ref="sectionRef" class="types mt-14">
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
              <UButton
                color="primary"
                variant="outline"
                :to="`/search/type/${housingType.slug}`"
                class="types__btn btn-outlined"
              >
                Смотреть {{ numberToVariantsString(housingType.listingsCount) }}
              </UButton>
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
      color: var(--secondary-900);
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
