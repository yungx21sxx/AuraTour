<script setup lang="ts">
  import {
    mdiBedOutline,
    mdiChevronRight,
    mdiHomeOutline,
    mdiMagnify,
    mdiMapMarkerOutline,
  } from '@mdi/js';

  import FilterFormBookingInfo from '~/modules/Search/components/filters/FilterFormBookingInfo.vue';
  import useSeoBreadcrumbs from '~/modules/Search/composables/useSeoBreadcrumbs';
  import { useSearchStore } from '~/modules/Search/stores/useSearchStore';

  const { breadcrumbs, cityName } = useSeoBreadcrumbs();
  const { seoPage } = storeToRefs(useSearchStore());

  function getBreadcrumbIcon(title: string, index: number) {
    if (title === 'Главная') {
      return mdiHomeOutline;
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
        :items="breadcrumbs"
        class="mt-12 md:mt-10 overflow-x-auto px-0 py-1 max-[950px]:mb-3 max-[950px]:mt-6"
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
        <h1 class="mb-4 text-[24px] font-semibold md:text-[32px]">
          {{
            seoPage?.smallTitle ?? (cityName ? `${cityName}: поиск жилья` : 'Поиск жилья в Абхазии')
          }}
        </h1>
        <p
          v-if="seoPage?.description"
          class="text-base leading-6 text-md3-onSurfaceVariant md:text-lg md:leading-7"
        >
          {{ seoPage.description }}
        </p>
      </div>

      <FilterFormBookingInfo />
    </div>
  </header>
</template>
