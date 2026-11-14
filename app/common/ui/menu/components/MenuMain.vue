<script setup lang="ts">
  import type { IHotelSearchItem } from '#shared/types/response/search.response';
  import {
    mdiAccountCircleOutline,
    mdiHeartOutline,
    mdiHomeVariantOutline,
    mdiInformationOutline,
    mdiLogout,
    mdiMagnify,
    mdiMenu,
  } from '@mdi/js';
  import { useAuth } from '~/common/auth/useAuth';
  import useAuthModal from '~/common/auth/useAuthModal';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import useSearch from '~/common/stores/useSearchInitData';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import BtnSecondary from '~/common/ui/base/BtnSecondary.vue';
  import BurgerMenuModal from '~/common/ui/menu/components/BurgerMenuModal.vue';
  import useBurgerMenu from '~/common/ui/menu/composables/useBurgerMenu';
  import InstMenuIcon from '~/common/ui/menu/icons/InstMenuIcon.vue';
  import MainLogo from '~/common/ui/menu/icons/MainLogo.vue';
  import TelegaMenuIcon from '~/common/ui/menu/icons/TelegaMenuIcon.vue';
  import type { MenuVariants } from '~/common/ui/menu/types/menu.types';
  import BookingSearchLocationModal from '~/modules/Booking/components/BookingSearchLocationModal.vue';
  import type {
    ICitySearchItem,
    IListingTypeSearchItem,
  } from '#shared/types/response/search.response';

  const { open } = useBurgerMenu();
  const { openAuthModal } = useAuthModal();
  const { logout } = useAuth();

  const authUser = useAuthUser();
  const { variant = 'dark' } = defineProps<{
    variant?: MenuVariants;
  }>();

  const { cities, listingTypes } = useSearch();
  const color = computed(() => (variant === 'light' ? '#fff' : 'onSurface'));
  const isSearchModalOpen = ref(false);

  async function onCitySelect(city: ICitySearchItem) {
    await navigateTo(`/search/city/${city.slug}`);
    isSearchModalOpen.value = false;
  }

  async function onListingTypeSelect(type: IListingTypeSearchItem) {
    await navigateTo(`/search/type/${type.slug}`);
    isSearchModalOpen.value = false;
  }

  async function onHotelSelect(hotel: IHotelSearchItem) {
    await navigateTo(
      hotel.sourceType === 'ALEAN' ? `/hotel/${hotel.CID}` : `/listing/${hotel.id}`,
      { external: true },
    );
    isSearchModalOpen.value = false;
  }
</script>

<template>
  <nav class="nav">
    <div class="wrapper nav__body">
      <NuxtLink
        to="/"
        external
        style="
          width: fit-content;
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding-top: 2px;
        "
        aria-label="Главная страница"
      >
        <MainLogo class="nav__logo" :variant="variant" />
      </NuxtLink>
      <div class="nav__links">
        <v-btn
          class="nav__search"
          variant="outlined"
          :color="variant !== 'light' ? 'primary' : 'white'"
          :prepend-icon="mdiMagnify"
          @click="isSearchModalOpen = true"
        >
          Поиск жилья
        </v-btn>
        <v-btn
          class="nav__link"
          :color="color"
          :prepend-icon="mdiHomeVariantOutline"
          variant="text"
          aria-label="О нас"
          to="/about"
          >О нас</v-btn
        >
        <v-btn
          :prepend-icon="mdiInformationOutline"
          class="nav__link"
          :color="color"
          variant="text"
          aria-label="Помощь"
          to="/help"
          >Помощь</v-btn
        >
      </div>
      <div class="nav__right">
        <v-btn
          class="nav__cities"
          variant="text"
          :prepend-icon="mdiHeartOutline"
          :color="color"
          to="/favorites"
          aria-label="Избранное"
        >
          Избранное
        </v-btn>
        <div
          :class="[
            'divider',
            {
              divider_dark: variant === 'dark',
            },
          ]"
        ></div>
        <v-btn
          v-if="!authUser"
          class="nav__cities"
          variant="text"
          :prepend-icon="mdiAccountCircleOutline"
          :color="color"
          @click="openAuthModal"
        >
          Войти
        </v-btn>
        <v-menu v-else open-on-hover transition="scale-transition">
          <template #activator="{ props }">
            <v-btn
              class="nav__search search"
              variant="text"
              :prepend-icon="mdiAccountCircleOutline"
              v-bind="props"
              :color="color"
            >
              {{ authUser.name }}
            </v-btn>
          </template>
          <v-card min-width="300" elevation="1">
            <v-card-item>
              <v-list>
                <v-list-item
                  :title="`${authUser.name} ${authUser.surname || ''}`"
                  :subtitle="authUser.email"
                >
                  <template #prepend>
                    <v-avatar v-if="authUser?.avatar">
                      <v-img :src="authUser?.avatar" />
                    </v-avatar>
                    <v-avatar v-else color="#7059FF">{{ authUser.name[0] }}</v-avatar>
                  </template>
                </v-list-item>
              </v-list>
              <v-divider></v-divider>
              <v-list>
                <v-list-item>
                  <BtnPrimary
                    v-if="['MANAGER', 'ADMIN'].includes(authUser.role)"
                    :prepend-icon="mdiAccountCircleOutline"
                    href="/admin"
                    block
                    class="mb-2"
                    >Админка</BtnPrimary
                  >
                  <BtnPrimary
                    v-if="authUser"
                    :prepend-icon="mdiAccountCircleOutline"
                    href="/lk/profile"
                    block
                    >Личный кабинет</BtnPrimary
                  >
                </v-list-item>
                <v-list-item>
                  <BtnSecondary block href="/lk/listings" :prepend-icon="mdiHomeVariantOutline"
                    >Мои объекты</BtnSecondary
                  >
                </v-list-item>
                <v-list-item>
                  <BtnSecondary block :prepend-icon="mdiLogout" @click="logout">Выйти</BtnSecondary>
                </v-list-item>
              </v-list>
            </v-card-item>
          </v-card>
        </v-menu>
        <div
          :class="[
            'divider',
            {
              divider_dark: variant === 'dark',
            },
          ]"
        ></div>
        <VBtn
          class="ml-1 mr-2"
          icon
          variant="text"
          external
          aria-label="Instagram"
          target="_blank"
          href="https://www.instagram.com/aura_tur_abkhazia?igsh=ejVkeXV2dDV2YzB0"
        >
          <InstMenuIcon :variant="variant" />
        </VBtn>
        <VBtn
          icon
          variant="text"
          aria-label="Telegram"
          external
          class="telega"
          target="_blank"
          href="https://t.me/laura_tour"
        >
          <TelegaMenuIcon :variant="variant" />
        </VBtn>
        <v-btn
          variant="outlined"
          :prepend-icon="mdiHomeVariantOutline"
          :color="variant !== 'light' ? 'primary' : 'white'"
          class="nav__btn"
          to="/sdat-zhile"
          >Сдать жилье</v-btn
        >
      </div>
      <v-btn
        :icon="mdiMenu"
        density="comfortable"
        variant="tonal"
        aria-label="Open menu"
        :color="variant !== 'light' ? 'primary' : 'white'"
        class="nav__burger"
        @click="open"
      >
      </v-btn>
    </div>
    <BookingSearchLocationModal
      v-model="isSearchModalOpen"
      :cities="cities"
      :listing-types="listingTypes"
      @select-city="onCitySelect"
      @select-listing-type="onListingTypeSelect"
      @select-hotel="onHotelSelect"
    />
    <BurgerMenuModal />
  </nav>
</template>

<style lang="scss" scoped>
  .telega {
    margin-left: -6px;
  }

  .nav {
    //padding: 8px 0;

    &__burger {
      display: none;
    }
    &__body {
      display: flex;
      align-items: center;
    }
    &__logo {
      height: 28px;
      width: auto;
    }
    &__links {
      margin-left: 16px;
    }
    &__right {
      margin-left: auto;
      display: flex;
      align-items: center;
    }

    .divider {
      background: rgba(white, 0.4);
      height: 24px;
      width: 1px;

      &_dark {
        background: rgb(220, 220, 220);
      }
    }
    &__btn {
      margin-left: 10px;
    }

    @media screen and (max-width: 1060px) {
      &__link {
        display: none;
      }
      &__btn {
        display: none;
      }
      &__burger {
        display: block;
        margin-left: auto;

        svg {
          height: 30px;
          width: auto;
        }
      }
    }
    @media screen and (max-width: 730px) {
      padding: 7px 0;
      &__right,
      .divider {
        display: none;
      }
      &__logo {
        height: 27px;
        width: auto;
      }
    }
    @media screen and (max-width: 500px) {
      &__search {
        font-size: 14px !important;
      }
      &__links {
        margin-left: auto;
      }

      &__burger {
        margin-left: 8px;
      }
    }
  }
</style>
