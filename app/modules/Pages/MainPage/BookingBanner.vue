<script setup lang="ts">
  import BookingMainForm from '~/modules/Booking/components/BookingMainForm.vue';
  import {
    mdiArrowRight,
    mdiArrowRightBoldBoxOutline,
    mdiArrowRightCircleOutline,
    mdiMagnify,
  } from '@mdi/js';
  import MenuMain from '~/modules/Menu/components/MenuMain.vue';
  import useSearch from '~/modules/Booking/composables/useSearch';
  import BonusProgramModal from '~/modules/Common/BonusProgramModal.vue';
  import InstIcon from '~/modules/Pages/MainPage/Icons/InstIcon.vue';
  import TelegaIcon from '~/modules/Pages/MainPage/Icons/TelegaIcon.vue';
  import VkIcon from '~/modules/Pages/MainPage/Icons/VkIcon.vue';
  import LiqiudGlassCard from '~/modules/Common/UI/LiqiudGlassCard.vue';

  const { searchData } = useSearch();

  const bonusProgramInfo = ref(false);

  prerenderRoutes(['/search']);
</script>

<template>
  <header class="banner">
    <div class="banner__body">
      <MenuMain variant="light" class="banner__menu mt-1" />
      <div class="banner__wrapper wrapper">
        <h1 class="banner__title">
          Жилье в Абхазии <br />
          посуточно
        </h1>
        <div class="flex gap-2 md:mb-12 mb-10">
          <v-btn
            variant="outlined"
            color="white"
            target="_blank"
            external
            href="https://vk.com/aura_tourr"
          >
            <VkIcon class="vk-icon mr-2" />
            <span class="text-white">ВКонтакте</span>
          </v-btn>

          <v-btn
            variant="outlined"
            color="white"
            target="_blank"
            external
            href="https://t.me/laura_tour"
          >
            <TelegaIcon class="mr-2" />
            <span class="text-white">Telegram</span>
          </v-btn>
        </div>
        <div class="booking__form">
          <BookingMainForm />
        </div>
        <div class="banner__cities">
          <v-chip-group show-arrow>
            <div style="display: flex; align-items: center; margin-right: 10px">Например</div>
            <v-chip
              v-for="city of searchData.cities.slice(0, 6)"
              :key="city.id"
              variant="outlined"
              :aria-label="`Искать жильё в ${city.cityName}`"
              :to="`/search/city/${city.slug}`"
              >{{ city.cityName }}</v-chip
            >
          </v-chip-group>
        </div>
      </div>
    </div>
  </header>
  <!--	<BonusProgramModal v-model="bonusProgramInfo"/>-->
</template>

<style lang="scss" scoped>
  .vk-icon {
    height: 14px;
  }

  .mobile-btn {
  }

  .banner__wrapper {
    padding: 0 20px;
  }

  .banner {
    height: 600px;
    background-image:
      linear-gradient(to bottom, rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.1)),
      url('/main-page/banner.webp');
    background-size: cover;
    background-position: center;
    padding-top: 32px;

    @media screen and (max-width: 750px) {
      padding-top: 0;
    }

    &__menu {
      display: block;
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
    }

    .share__title {
      color: rgba(white, 0.9);
      margin-bottom: 16px;
      font-weight: 500;
      font-size: 18px;
    }

    .share__link {
      display: flex;
      gap: 10px;
      color: #ffffff;
      align-items: center;
    }

    .divider {
      width: 1px;
      height: 24px;
      background: rgba(white, 0.8);
    }

    .share__links {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-bottom: 32px;
    }

    &__title {
      font-size: clamp(26px, 8vw, 42px);
      color: #ffffff;
      /* line-height: 56px; */
      font-weight: 500;
      margin-bottom: 20px;
    }

    &__info {
      border-left: 3px solid #f2a30f;
      padding: 4px 0 4px 12px;
      margin-bottom: 32px;

      p {
        font-size: 20px;
        color: #fff;
        margin-bottom: 8px;
      }

      button {
        color: #f2a30f;
      }
    }
    &__body {
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    &__cities {
      color: white;
      margin-top: 32px;
    }

    .booking__form_mobile {
      display: none;
    }

    @media screen and (max-width: 750px) {
      height: 100svh;

      background-image:
        linear-gradient(to bottom, rgba(0, 0, 0, 0.45), rgba(0, 0, 0, 0.3)),
        url('/main-page/banner.webp');
      &__body {
        //display: block;
        //padding: 108px 0 64px 0;
        padding-top: 64px;
      }

      .booking__form_desktop {
        display: none;
      }

      .booking__form_mobile {
        display: block;
      }

      .banner__menu_desktop {
        display: none;
      }

      .banner__menu_mobile {
        display: block;
      }

      &__title {
        //font-size: 30px;
        margin-bottom: 16px;
      }

      &__info {
        padding: 2px 0 2px 8px;
        p {
          font-size: 16px;
          margin-bottom: 4px;
        }
      }
    }

    @media screen and (max-height: 620px) {
      padding: 32px 0;
      height: auto;
    }
  }
</style>
