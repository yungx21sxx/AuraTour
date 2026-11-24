<script setup lang="ts">
  import {
    mdiAirplane,
    mdiBedOutline,
    mdiChevronRight,
    mdiHomeOutline,
    mdiMagnify,
    mdiMapMarkerOutline,
  } from '@mdi/js';

  import type { BookingSearchMode } from '~/common/stores/useBookingData';
  import BookingSearchModeSwitch from '~/common/ui/booking/BookingSearchModeSwitch.vue';
  import useSeoBreadcrumbs from '~/modules/Search/composables/useSeoBreadcrumbs';
  import { useSearchStore } from '~/modules/Search/stores/useSearchStore';

  defineProps<{
    mode: BookingSearchMode;
    modeAlert: string | null;
  }>();

  const emit = defineEmits<{
    'change-mode': [mode: BookingSearchMode];
  }>();

  const route = useRoute();
  const isToursPage = computed(() => route.path === '/search/tours');
  const search = useSearchStore();
  const { breadcrumbs, cityName } = useSeoBreadcrumbs();
  const { seoPage } = storeToRefs(search);

  const tourBreadcrumbs = [
    { title: 'Главная', disabled: false, href: '/' },
    { title: 'Туры', disabled: true, href: '/search/tours' },
  ];

  const breadcrumbItems = computed(() => (isToursPage.value ? tourBreadcrumbs : breadcrumbs.value));

  const pageTitle = computed(() => {
    if (isToursPage.value) return 'Туры в Абхазию';
    return (
      seoPage.value?.smallTitle ??
      (cityName.value ? `${cityName.value}: поиск жилья` : 'Поиск жилья в Абхазии')
    );
  });

  function getBreadcrumbIcon(title: string, index: number) {
    if (title === 'Главная') {
      return mdiHomeOutline;
    }

    if (title === 'Туры') {
      return mdiAirplane;
    }

    if (title === 'Поиск') {
      return mdiMagnify;
    }

    return index === breadcrumbs.value.length - 1 ? mdiBedOutline : mdiMapMarkerOutline;
  }
</script>

<template>
  <header class="flex flex-col justify-center">
    <div class="wrapper">
      <v-breadcrumbs
        :items="breadcrumbItems"
        class="mt-10 overflow-x-auto px-0 py-1"
      >
        <template #item="{ item, index }">
          <v-breadcrumbs-item
            :href="item.href"
            :disabled="item.disabled"
            class="px-1 transition-colors"
            :class="
              item.disabled
                ? 'font-semibold text-md3-onSurface'
                : 'text-md3-onSurfaceVariant hover:text-md3-primary'
            "
          >
            <span class="flex items-center gap-1.5 whitespace-nowrap">
              <v-icon
                :icon="getBreadcrumbIcon(item.title, index)"
                :color="item.disabled ? 'primary' : undefined"
                size="17"
              />
              <span>{{ item.title }}</span>
            </span>
          </v-breadcrumbs-item>
        </template>

        <template #divider>
          <span
            class="mx-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-md3-primaryContainer"
          >
            <v-icon :icon="mdiChevronRight" class="text-md3-onPrimaryContainer" size="14" />
          </span>
        </template>
      </v-breadcrumbs>

      <div class="mb-6 mt-4 text-left">
        <h1 class="mb-4 text-[28px] font-semibold md:text-[32px]">
          {{ pageTitle }}
        </h1>
        <p
          v-if="!isToursPage && seoPage?.description"
          class="text-base leading-6 text-md3-onSurfaceVariant md:text-lg md:leading-7"
        >
          {{ seoPage.description }}
        </p>
      </div>

      <BookingSearchModeSwitch
        class="mb-4"
        appearance="surface"
        :model-value="mode"
        @update:model-value="emit('change-mode', $event)"
      />

      <div
        v-if="modeAlert"
        role="alert"
        class="mb-4 flex items-start gap-3 rounded-2xl border border-solid border-md3-outlineVariant bg-md3-primaryContainer px-4 py-3 text-md3-onPrimaryContainer"
      >
        <v-icon :icon="mdiAirplane" class="mt-0.5 shrink-0" size="20" aria-hidden="true" />
        <p class="m-0 text-sm leading-6">{{ modeAlert }}</p>
      </div>

      <slot />
    </div>
  </header>
</template>
