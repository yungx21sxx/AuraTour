<script setup lang="tsx">
  import { mdiArrowLeft, mdiArrowRight } from '@mdi/js';
  import createEmblaCarouselVue from 'embla-carousel-vue';
  import { WheelGesturesPlugin } from 'embla-carousel-wheel-gestures';
  import ListingItemSmall from '~/modules/Listing/components/shared/ListingItemSmall.vue';
  import useListing from '~/modules/Listing/composables/useListing';

  // Тип для похожих объектов (возвращается из transformResponse)
  interface SimilarListingItem {
    CID: string | null;
    id: number;
    address: string;
    city: string;
    photos: string[];
    reviewCount: number;
    averageRating: number;
    isHotel: boolean;
    places: number | null;
    area: number | null;
    title: string;
    sourceType: 'ALEAN' | 'MANUAL';
    seaDistance: string;
    minPrice: number;
    calculatedPrices: any;
    roomCount: number | null;
    // Добавляем недостающие поля для совместимости с IListingItemResponse
    createdAt?: string;
    validated?: boolean;
    avatar?: string | null;
    dailyPrice?: number;
    totalPrice?: number | null;
    type?: string;
    isHotelType?: boolean;
    distanceList?: any[];
    infrastructure?: string[] | null;
  }

  const { listing, mainListingData } = useListing();
  const route = useRoute();

  const loaded = ref(false);
  const targetRef = ref<HTMLElement | null>(null);
  const data = ref<{ listings: SimilarListingItem[]; totalCount: number } | null>(null);
  const pending = ref(false);

  // Функция для загрузки данных
  async function fetchSimilarListings() {
    if (!mainListingData.value?.type?.id || !mainListingData.value?.id) return;

    try {
      pending.value = true;
      const response = await $fetch<{ listings: SimilarListingItem[]; totalCount: number }>(
        '/api/listings/similar',
        {
          method: 'POST',
          body: {
            typeId: mainListingData.value.type.id,
            listingId: mainListingData.value.id,
          },
        },
      );
      data.value = response;
    } catch (error) {
      console.error('Error fetching similar listings:', error);
      data.value = null;
    } finally {
      pending.value = false;
    }
  }

  // Отслеживание пересечения
  onMounted(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting && !loaded.value) {
          loaded.value = true;
          fetchSimilarListings();
        }
      },
      { threshold: 0.1 },
    );
    if (targetRef.value) observer.observe(targetRef.value);
    // Сохраняем observer для возможности переиспользования
    onBeforeUnmount(() => {
      observer.disconnect();
    });
  });

  // Отслеживание изменения объекта
  watch(
    () => mainListingData.value?.id,
    (newId, oldId) => {
      if (newId && newId !== oldId) {
        // Сбрасываем состояние загрузки и данные
        loaded.value = false;
        data.value = null;
        pending.value = false;

        // Если компонент в области видимости, загружаем данные
        if (targetRef.value) {
          const observer = new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (entry?.isIntersecting && !loaded.value) {
                loaded.value = true;
                fetchSimilarListings();
                observer.disconnect();
              }
            },
            { threshold: 0.1 },
          );
          observer.observe(targetRef.value);
        }
      }
    },
    { immediate: false },
  );

  async function goToCategory() {
    const listingTypeId = mainListingData.value?.type?.id;
    if (!listingTypeId) return;

    await navigateTo(
      {
        path: '/search',
        query: {
          ...route.query,
          housingTypesId: [listingTypeId],
        },
      },
      {
        external: true,
      },
    );
  }

  const [emblaRef, emblaApi] = createEmblaCarouselVue(
    {
      align: 'start',
      containScroll: 'trimSnaps',
      dragFree: true,
    },
    [WheelGesturesPlugin()],
  );

  const scrollPrev = () => emblaApi.value?.scrollPrev();
  const scrollNext = () => emblaApi.value?.scrollNext();
</script>

<template>
  <div ref="targetRef" class="similar">
    <h2 class="similar__title">Похожие объекты</h2>
    <div class="embla">
      <div ref="emblaRef" class="embla__viewport">
        <div class="embla__container">
          <div v-for="n in 5" v-if="pending" :key="`skeleton-${n}`" class="embla__slide">
            <v-skeleton-loader
              class="listings-swiper__skeleton mr-4"
              type="card, list-item-two-line"
              width="280"
              height="250"
            />
          </div>
          <div
            v-for="(listing, index) in data.listings"
            v-else-if="!pending && data"
            :key="listing.id"
            class="embla__slide"
          >
            <ListingItemSmall
              class="listings-swiper__listing"
              :listing="listing as any"
              mobile
              external
              :modal="false"
            />
          </div>
        </div>
      </div>
    </div>

    <div class="listings-swiper__footer">
      <div class="btns">
        <v-btn :icon="mdiArrowLeft" variant="tonal" aria-label="Влево" @click="scrollPrev" />
        <v-btn :icon="mdiArrowRight" variant="tonal" aria-label="Вправо" @click="scrollNext" />
      </div>
      <div class="footer__action">
        <v-btn v-if="!pending && data" class="types__btn" elevation="0" @click="goToCategory"
          >Смотреть {{ numberToVariantsString(data.totalCount) }}</v-btn
        >
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
  .similar {
    &__title {
      font-size: 24px;
      margin-bottom: 24px;
    }
  }

  .map-loading {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 500px;

    @media screen and (max-width: 600px) {
      height: 350px;
    }
  }

  .embla {
    overflow: hidden;
    position: relative;
  }

  .embla__viewport {
    overflow: hidden;
    width: 100%;
  }

  .embla__container {
    display: flex;
    gap: 16px;
  }

  .embla__slide {
    flex: 0 0 auto;
    width: fit-content;
    display: flex;
    justify-content: center;
    align-items: center;
    padding-bottom: 16px;
  }

  .listings-swiper__footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 16px;
    margin-top: 16px;
  }

  .btns {
    display: flex;
    align-items: center;
    gap: 16px;
  }
</style>
