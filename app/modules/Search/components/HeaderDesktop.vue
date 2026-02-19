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
    display: flex;
    flex-direction: column;
    justify-content: center;

    &__breadcrumbs {
      margin-bottom: 12px !important;
      margin-top: 40px;
    }

    &__title {
      color: rgb(var(--v-theme-primary));
      font-size: 40px;
      margin-bottom: 24px;
    }

    @media screen and (max-width: 950px) {
      &__title {
        font-size: 28px;
      }

      &__breadcrumbs {
        margin-bottom: 12px !important;
        margin-top: 24px;
      }

      &__types {
        margin-top: 16px;
      }
    }

    @media screen and (max-width: 440px) {
      height: fit-content;
      &__title {
        font-size: 28px;
      }
    }
  }
</style>
