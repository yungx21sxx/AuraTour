<script setup lang="tsx">
      import createEmblaCarouselVue from 'embla-carousel-vue';
  import { WheelGesturesPlugin } from 'embla-carousel-wheel-gestures';
  import type { IListingItemResponse } from '#shared/types/response/listing.response';
  import ListingItemSmall from '~/common/ui/listing/ListingItemSmall.vue';
  import { numberToVariantsString } from '#shared/utils/wordForms';
  import { useListingPageContext } from '~/modules/Listing/features/listing-session';
  import { apiFetch } from '~/common/api/client';
  import VTitle from '~/common/ui/base/VTitle.vue';
  const { document } = useListingPageContext();
  const mainListingData = computed(() => document.value?.listing ?? null);
  const route = useRoute();

  const loaded = ref(false);
  const targetRef = ref<HTMLElement | null>(null);
  const data = ref<{ listings: IListingItemResponse[]; totalCount: number } | null>(null);
  const pending = ref(false);
  const similarListings = computed(() => data.value?.listings ?? []);

  // Функция для загрузки данных
  async function fetchSimilarListings() {
    if (!mainListingData.value?.type?.id || !mainListingData.value?.id) return;

    try {
      pending.value = true;
      const response = await apiFetch<{ listings: IListingItemResponse[]; totalCount: number }>(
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
    <VTitle title="Похожие объекты" align="left" />
    <div class="embla">
      <div ref="emblaRef" class="embla__viewport">
        <div class="embla__container">
          <template v-if="pending">
            <div v-for="n in 5" :key="`skeleton-${n}`" class="embla__slide">
              <USkeleton class="listings-swiper__skeleton mr-4 h-[250px] w-[280px] rounded-2xl" />
            </div>
          </template>

          <template v-else-if="data">
            <div v-for="listingItem in similarListings" :key="listingItem.id" class="embla__slide">
              <ListingItemSmall
                class="listings-swiper__listing"
                :listing="listingItem"
                mobile
                external
                :modal="false"
              />
            </div>
          </template>
        </div>
      </div>
    </div>

    <div class="listings-swiper__footer">
      <div class="btns">
        <UButton color="neutral" variant="soft" square aria-label="Влево" @click="scrollPrev">
          <UIcon name="i-lucide-arrow-left" class="size-[22px]" />
        </UButton>
        <UButton color="neutral" variant="soft" square aria-label="Вправо" @click="scrollNext">
          <UIcon name="i-lucide-arrow-right" class="size-[22px]" />
        </UButton>
      </div>
      <div class="footer__action">
        <UButton v-if="!pending && data" class="types__btn" color="primary" variant="soft" @click="goToCategory">
          Смотреть {{ numberToVariantsString(data.totalCount) }}
        </UButton>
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
