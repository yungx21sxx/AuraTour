<script setup lang="ts">
  import FilterFormBookingInfo from '~/modules/Search/components/filters/FilterFormBookingInfo.vue';
  import MenuMain from '~/modules/Menu/components/MenuMain.vue';
  import useSearch from '~/modules/Booking/composables/useSearch';
  import useFilters from '~/modules/Search/composables/useFilters';

  const { searchData } = useSearch();
  const { chosenFilters, filtersInitData } = useFilters();

  const route = useRoute();
  const citySlug = (route.params.citySlug as string) || null;
  const typeSlug = (route.params.typeSlug as string) || null;
  const cityName = searchData.value.cities.find((city) => city.slug === citySlug)?.cityName;

  const breadcrumbs = [
    {
      title: 'Главная',
      disabled: false,
      href: '/',
    },
    {
      title: 'Выбрать жилье',
      disabled: true,
      href: '',
    },
  ];
</script>

<template>
  <header class="header">
    <MenuMain class="mt-2" />
    <div class="wrapper header__body">
      <v-breadcrumbs :items="breadcrumbs" class="header__breadcrumbs" />
      <h1 v-if="cityName" class="header__title text-md3-secondaryFixedDim">
        {{ cityName }}: поиск жилья
      </h1>
      <h1 v-else class="header__title text-md3-secondaryFixedDim">Поиск жилья в Абхазии</h1>
      <FilterFormBookingInfo />
    </div>
  </header>
</template>

<style scoped lang="scss">
  .header {
    //background: $bg-card;

    &__breadcrumbs {
      margin-bottom: 12px;
      margin-top: 40px;
    }

    &__title {
      @apply text-md3-primary;
      font-size: 38px;
      //font-weight: 500;
      margin-bottom: 24px;
      @media screen and (max-width: 600px) {
        margin-bottom: 24px;
        font-size: 28px;
      }
    }

    &__body {
      margin-top: 24px;
    }
  }
</style>
