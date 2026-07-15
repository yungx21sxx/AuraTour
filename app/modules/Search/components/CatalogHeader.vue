<script setup lang="ts">
  import MenuMain from '~/common/ui/menu/components/MenuMain.vue';
  import FilterFormBookingInfo from '~/modules/Search/components/filters/FilterFormBookingInfo.vue';
  import useSeoBreadcrumbs from '~/modules/Search/composables/useSeoBreadcrumbs';
  import useSeoStore from '~/modules/Search/stores/useSeoStore';

  const { breadcrumbs, cityName } = useSeoBreadcrumbs();
  const { seoPage } = useSeoStore();
</script>

<template>
  <MenuMain class="mt-4" />
  <header class="flex flex-col justify-center">
    <div class="wrapper">
      <v-breadcrumbs :items="breadcrumbs" class="mb-3 mt-10 max-[950px]:mb-3 max-[950px]:mt-6" />
      <template v-if="seoPage">
        <h1 class="text-[40px] max-[950px]:text-[28px] text-md3-primary mb-4 max-[950px]:mb-2">
          {{ seoPage.smallTitle }}
        </h1>
        <p
          class="seo-description mb-8 max-md:text-sm pl-4 text-md3-onSecondaryContainer border leading-relaxed border-l-4 border-md3-primary"
        >
          {{ seoPage.description }}
        </p>
      </template>
      <template v-else>
        <h1 class="text-[40px] max-[950px]:text-[28px] text-md3-primary mb-6">
          {{ cityName ? `${cityName}: поиск жилья` : 'Поиск жилья в Абхазии' }}
        </h1>
      </template>
      <FilterFormBookingInfo />
    </div>
  </header>
</template>

<style scoped lang="scss">
  .seo-description {
    border-left: 4px solid var(--md3-primary);
  }
</style>
