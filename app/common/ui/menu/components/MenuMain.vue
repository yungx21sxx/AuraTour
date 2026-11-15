<script setup lang="ts">
  import type { IHotelSearchItem } from '#shared/types/response/search.response';
  import {
    mdiAccountCircleOutline,
    mdiHeartOutline,
    mdiHomeCityOutline,
    mdiHomeVariantOutline,
    mdiLogout,
    mdiMagnify,
    mdiMenu,
    mdiViewDashboardOutline,
  } from '@mdi/js';
  import { useAuth } from '~/common/auth/useAuth';
  import useAuthModal from '~/common/auth/useAuthModal';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import useSearch from '~/common/stores/useSearchInitData';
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
  const isStaff = computed(() =>
    authUser.value ? ['ADMIN', 'MANAGER'].includes(authUser.value.role) : false,
  );
  const accountName = computed(() =>
    [authUser.value?.name, authUser.value?.surname].filter(Boolean).join(' '),
  );
  const accountLinkClass =
    'flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-[10px] border-0 bg-transparent px-2.5 py-2 text-left font-[inherit] text-sm font-medium text-[#1b1b21] no-underline hover:bg-md3-primaryContainer hover:text-md3-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-md3-primary';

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
  <nav class="nav max-[730px]:py-[7px]" :class="variant === 'light' ? 'nav--light' : 'nav--dark'">
    <div class="wrapper flex items-center">
      <NuxtLink
        to="/"
        external
        class="flex w-fit items-center rounded-lg no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        :class="
          variant === 'light' ? 'focus-visible:outline-white' : 'focus-visible:outline-md3-primary'
        "
        aria-label="Главная страница"
      >
        <MainLogo class="nav__logo h-7 w-auto max-[730px]:h-[27px]" :variant="variant" />
      </NuxtLink>
      <div class="ml-4 flex items-center max-[500px]:ml-auto">
        <button
          type="button"
          class="mr-2 flex h-10 w-[280px] cursor-pointer items-center gap-2 rounded-full border border-solid px-3.5 text-left font-[inherit] text-sm leading-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 max-[730px]:w-auto max-[730px]:max-w-[280px] max-[730px]:flex-1 max-[500px]:max-w-none"
          :class="
            variant === 'light'
              ? 'border-white/15 bg-white/10 text-white/90 hover:border-white/35 hover:bg-white/20 hover:text-white focus-visible:outline-white'
              : 'border-[rgba(27,27,33,0.18)] bg-transparent text-[#46464f] hover:border-[rgba(27,27,33,0.35)] focus-visible:outline-md3-primary'
          "
          @click="isSearchModalOpen = true"
        >
          <v-icon :icon="mdiMagnify" size="20" />
          <span>Поиск жилья</span>
        </button>
        <v-btn class="nav__link" :color="color" variant="text" aria-label="О нас" to="/about">
          О нас
        </v-btn>
        <v-btn class="nav__link" :color="color" variant="text" aria-label="Помощь" to="/help">
          Помощь
        </v-btn>
      </div>
      <div class="ml-auto flex items-center max-[730px]:hidden">
        <v-btn
          variant="text"
          :prepend-icon="mdiHeartOutline"
          :color="color"
          to="/favorites"
          aria-label="Избранное"
        >
          Избранное
        </v-btn>
        <v-btn
          v-if="!authUser"
          variant="text"
          :prepend-icon="mdiAccountCircleOutline"
          :color="color"
          @click="openAuthModal"
        >
          Войти
        </v-btn>
        <v-menu
          v-else
          open-on-hover
          open-on-click
          location="bottom end"
          transition="fade-transition"
        >
          <template #activator="{ props }">
            <v-btn
              variant="text"
              :prepend-icon="mdiAccountCircleOutline"
              v-bind="props"
              :color="color"
            >
              {{ authUser.name }}
            </v-btn>
          </template>
          <v-card
            class="w-[280px] border border-solid border-[#e4e1e9] bg-white p-2 text-[#1b1b21]"
            rounded="xl"
            elevation="0"
          >
            <div class="flex items-center gap-2.5 px-2 pb-3 pt-2">
              <v-avatar v-if="authUser.avatar" size="40">
                <v-img :alt="accountName" :src="authUser.avatar" />
              </v-avatar>
              <span
                v-else
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-md3-primary text-base font-semibold text-white"
                aria-hidden="true"
              >
                {{ authUser.name[0] }}
              </span>
              <div class="min-w-0">
                <p class="m-0 truncate text-sm font-semibold leading-tight">{{ accountName }}</p>
                <p class="m-0 mt-0.5 truncate text-xs leading-snug text-[#46464f]">
                  {{ authUser.email }}
                </p>
              </div>
            </div>
            <div class="flex flex-col gap-0.5 border-0 border-t border-solid border-[#e4e1e9] pt-2">
              <NuxtLink v-if="isStaff" to="/admin" :class="accountLinkClass">
                <v-icon :icon="mdiViewDashboardOutline" size="18" />
                Админка
              </NuxtLink>
              <NuxtLink to="/lk/profile" :class="accountLinkClass">
                <v-icon :icon="mdiAccountCircleOutline" size="18" />
                Личный кабинет
              </NuxtLink>
              <NuxtLink to="/lk/listings" :class="accountLinkClass">
                <v-icon :icon="mdiHomeCityOutline" size="18" />
                Мои объекты
              </NuxtLink>
              <button type="button" :class="accountLinkClass" @click="logout">
                <v-icon :icon="mdiLogout" size="18" />
                Выйти
              </button>
            </div>
          </v-card>
        </v-menu>
        <div class="flex items-center">
          <VBtn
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
            target="_blank"
            href="https://t.me/laura_tour"
          >
            <TelegaMenuIcon :variant="variant" />
          </VBtn>
        </div>
        <v-btn
          :variant="variant === 'light' ? 'outlined' : 'flat'"
          :prepend-icon="mdiHomeVariantOutline"
          :color="variant === 'light' ? 'white' : 'primary'"
          class="nav__btn ml-2.5"
          rounded="pill"
          to="/sdat-zhile"
        >
          Сдать жилье
        </v-btn>
      </div>
      <v-btn
        :icon="mdiMenu"
        density="comfortable"
        variant="tonal"
        aria-label="Открыть меню"
        :color="variant !== 'light' ? 'primary' : 'white'"
        class="nav__burger ml-auto max-[500px]:ml-2 max-[1060px]:[&_svg]:h-[30px] max-[1060px]:[&_svg]:w-auto"
        @click="open"
      />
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

<style scoped>
  .nav :deep(.v-btn:focus-visible) {
    outline: 2px solid var(--md3-primary);
    outline-offset: 2px;
  }

  .nav--light :deep(.v-btn:focus-visible) {
    outline-color: #fff;
  }

  .nav__burger {
    display: none;
  }

  @media (max-width: 1060px) {
    .nav__link,
    .nav__btn {
      display: none !important;
    }

    .nav__burger {
      display: inline-flex;
    }
  }
</style>
