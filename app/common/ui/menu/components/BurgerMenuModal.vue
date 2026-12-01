<script setup lang="ts">
  import type { NavigationMenuItem } from '@nuxt/ui';
  import { useAuth } from '~/common/auth/useAuth';
  import useAuthModal from '~/common/auth/useAuthModal';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import BookingSearchLocation from '~/common/ui/booking/BookingSearchLocation.vue';
  import useSearch from '~/common/stores/useSearchInitData';
  import type {
    ICitySearchItem,
    IHotelSearchItem,
    IListingTypeSearchItem,
  } from '#shared/types/response/search.response';
  import useBurgerMenu from '~/common/ui/menu/composables/useBurgerMenu';
  import MainLogo from '~/common/ui/menu/icons/MainLogo.vue';

  const { cities, listingTypes } = useSearch();
  const authUser = useAuthUser();
  const { logout } = useAuth();
  const { burgerMenuIsOpen, close } = useBurgerMenu();
  const { openAuthModal } = useAuthModal();
  const route = useRoute();

  const searchCities = computed<ICitySearchItem[]>(() => cities.value);
  const searchListingTypes = computed<IListingTypeSearchItem[]>(() => listingTypes.value);
  const isSearchActive = ref(false);
  const popularCities = computed(() => cities.value.slice(0, 6));

  const isStaff = computed(() =>
    authUser.value ? ['ADMIN', 'MANAGER'].includes(authUser.value.role) : false,
  );
  const accountName = computed(() =>
    [authUser.value?.name, authUser.value?.surname].filter(Boolean).join(' '),
  );

  const navLinks = [
    { to: '/search', icon: 'i-lucide-search', label: 'Каталог' },
    { to: '/favorites', icon: 'i-lucide-heart', label: 'Избранное' },
    { to: '/help', icon: 'i-lucide-life-buoy', label: 'Помощь' },
    { to: '/about', icon: 'i-lucide-info', label: 'О нас' },
  ];

  const menuUi = {
    label: 'px-3 pt-4 pb-1 text-sm font-medium text-secondary-500',
    link: 'min-h-11! gap-3! overflow-hidden rounded-xl px-3! py-2.5! text-base! font-medium text-secondary-900! hover:text-secondary-900! hover:before:bg-secondary-900/8! data-[active]:text-primary-900! data-[active]:before:bg-primary-100!',
    linkLeadingIcon:
      'size-5 text-primary-600! group-hover:text-primary-700! group-data-[active]:text-primary-800!',
    separator: 'hidden',
  };

  function isCurrent(path: string) {
    return route.path === path || route.path.startsWith(`${path}/`);
  }

  function onLogout() {
    close();
    logout();
  }

  const accountLinks = computed(() => {
    const links = [
      { to: '/lk/profile', icon: 'i-lucide-circle-user', label: 'Личный кабинет' },
      { to: '/lk/listings', icon: 'i-lucide-building', label: 'Мои объекты' },
    ];

    if (isStaff.value) {
      links.unshift({ to: '/admin', icon: 'i-lucide-layout-dashboard', label: 'Админка' });
    }

    return links;
  });

  const menuItems = computed<NavigationMenuItem[]>(() =>
    navLinks.map((item) => ({
      label: item.label,
      icon: item.icon,
      to: item.to,
      active: isCurrent(item.to),
      onSelect: close,
    })),
  );

  const accountMenuItems = computed<NavigationMenuItem[]>(() => [
    ...accountLinks.value.map((item) => ({
      label: item.label,
      icon: item.icon,
      to: item.to,
      active: isCurrent(item.to),
      onSelect: close,
    })),
    {
      label: 'Выйти',
      icon: 'i-lucide-log-out',
      onSelect: onLogout,
      ui: {
        link: 'text-error-700! hover:text-error-700! hover:before:bg-error-700/8! data-[active]:text-error-700!',
        linkLeadingIcon:
          'text-error-700! group-hover:text-error-700! group-data-[active]:text-error-700!',
      },
    },
  ]);

  const panelClass =
    'h-dvh max-h-dvh w-[min(360px,calc(100vw-16px))] max-w-none overflow-hidden rounded-s-none rounded-e-2xl bg-neutral-50 p-0 shadow-none ring-0 data-[state=open]:duration-500 data-[state=closed]:duration-200 data-[state=open]:ease-[cubic-bezier(0.05,0.7,0.1,1)] data-[state=closed]:ease-[cubic-bezier(0.3,0,1,1)]';

  const focusClass =
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700';

  const filledClass =
    'inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-full border-0 bg-primary-700 px-6 font-[inherit] text-sm font-medium tracking-[0.1px] text-white no-underline hover:bg-primary-800 active:bg-primary-900 ' +
    focusClass;

  const tonalClass =
    'inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-full border-0 bg-tertiary-100 px-6 font-[inherit] text-sm font-medium tracking-[0.1px] text-tertiary-800 no-underline hover:bg-tertiary-200 active:bg-tertiary-300 ' +
    focusClass;

  const chipClass =
    'inline-flex h-7 cursor-pointer items-center rounded-full bg-primary-100 px-3 text-sm font-medium tracking-[0.1px] text-primary-800 no-underline hover:bg-primary-200 ' +
    focusClass;

  const titleClass = 'm-0 px-2 pt-3 pb-1.5 text-sm font-medium tracking-[0.1px]';
  const accountCardClass =
    'mt-2 overflow-hidden rounded-2xl bg-white px-1 pb-1 shadow-[inset_0_0_0_1px_var(--color-primary-300)]';
  const accountRowClass =
    '-mx-1 mb-1 flex items-center gap-2.5 bg-primary-100 px-3.5 py-3 text-primary-900';
  const accountNameClass =
    'm-0 truncate text-sm font-medium leading-5 tracking-[0.15px] text-primary-900';
  const accountEmailClass = 'm-0 truncate text-xs leading-4 tracking-[0.25px] text-primary-800';
  const searchClass =
    "[&_.search-input_[data-slot='base']]:h-11 [&_.search-input_[data-slot='base']]:bg-white [&_.search-input_[data-slot='base']]:shadow-[inset_0_0_0_1px_var(--color-primary-200)]";

  function handleSearchInput(value: string | null) {
    isSearchActive.value = value ? value.trim().length > 0 : false;
  }

  function handleSearchActive() {
    isSearchActive.value = true;
  }

  async function onCitySelect(city: ICitySearchItem) {
    await navigateTo(`/search/city/${city.slug}`);
    close();
  }

  async function onListingTypeSelect(type: IListingTypeSearchItem) {
    await navigateTo(`/search/type/${type.slug}`);
    close();
  }

  async function onHotelSelect(hotel: IHotelSearchItem) {
    await navigateTo(
      hotel.sourceType === 'ALEAN' ? `/hotel/${hotel.CID}` : `/listing/${hotel.id}`,
      { external: true },
    );
    close();
  }
</script>

<template>
  <USlideover
    v-model:open="burgerMenuIsOpen"
    side="left"
    title="Меню"
    description="Навигация по сайту"
    :close="false"
    :ui="{ overlay: 'bg-secondary-950/32', content: panelClass }"
  >
    <template #content>
      <div
        class="flex h-dvh flex-col bg-[linear-gradient(180deg,var(--color-primary-50)_0%,var(--color-neutral-50)_32%,var(--color-tertiary-50)_100%)] text-secondary-900"
      >
        <header
          class="flex min-h-13 shrink-0 items-center justify-between ps-4 pe-1 pt-[env(safe-area-inset-top)]"
        >
          <NuxtLink
            to="/"
            external
            class="flex items-center rounded-full"
            :class="focusClass"
            aria-label="Главная"
            @click="close"
          >
            <MainLogo variant="dark" class="h-7 w-auto" />
          </NuxtLink>
          <button
            type="button"
            class="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-secondary-900 hover:bg-secondary-900/8 active:bg-secondary-900/12"
            :class="focusClass"
            aria-label="Закрыть"
            @click="close"
          >
            <UIcon name="i-lucide-x" class="size-6" />
          </button>
        </header>

        <div
          class="min-h-0 flex-1 overflow-y-auto px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        >
          <BookingSearchLocation
            :class="searchClass"
            :cities="searchCities"
            :listing-types="searchListingTypes"
            :only-search="true"
            @input="handleSearchInput"
            @active="handleSearchActive"
            @city-select="onCitySelect"
            @listing-type-select="onListingTypeSelect"
            @hotel-select="onHotelSelect"
          />

          <div v-show="!isSearchActive" class="mt-2">
            <UNavigationMenu
              :items="menuItems"
              orientation="vertical"
              :external-icon="false"
              :ui="menuUi"
              class="w-full"
            />

            <section v-if="!authUser" class="flex flex-col gap-2 px-1">
              <button type="button" :class="filledClass" @click="openAuthModal">
                <UIcon name="i-lucide-log-in" class="size-4" />
                Войти
              </button>
              <NuxtLink to="/sdat-zhile" :class="tonalClass" @click="close">
                <UIcon name="i-lucide-house" class="size-4" />
                Сдать жилье
              </NuxtLink>
            </section>

            <section v-else :class="accountCardClass">
              <div :class="accountRowClass">
                <UAvatar
                  v-if="authUser.avatar"
                  :src="authUser.avatar"
                  :alt="accountName"
                  size="sm"
                />
                <UAvatar
                  v-else
                  :alt="accountName"
                  size="sm"
                  class="bg-primary-700 text-sm font-medium text-white"
                  :text="authUser.name?.[0]"
                />
                <div class="min-w-0">
                  <p :class="accountNameClass">{{ accountName }}</p>
                  <p :class="accountEmailClass">{{ authUser.email }}</p>
                </div>
              </div>

              <UNavigationMenu
                :items="accountMenuItems"
                orientation="vertical"
                :external-icon="false"
                :ui="menuUi"
                class="w-full"
              />
            </section>
            <NuxtLink v-if="authUser" to="/sdat-zhile" :class="[tonalClass, 'mt-2']" @click="close">
              <UIcon name="i-lucide-house" class="size-4" />
              Сдать жилье
            </NuxtLink>

            <section v-if="popularCities.length">
              <h2 :class="[titleClass, 'text-primary-700']">Города</h2>
              <div class="flex flex-wrap gap-2 px-1">
                <NuxtLink
                  v-for="city of popularCities"
                  :key="city.id"
                  :to="`/search/city/${city.slug}`"
                  external
                  :class="chipClass"
                  @click="close"
                >
                  {{ city.cityName }}
                </NuxtLink>
              </div>
            </section>

            <section v-if="listingTypes.length">
              <h2 :class="[titleClass, 'text-tertiary-700']">Типы жилья</h2>
              <div class="flex flex-wrap gap-2 px-1">
                <NuxtLink
                  v-for="type of listingTypes"
                  :key="type.id"
                  :to="`/search/type/${type.slug}`"
                  external
                  :class="[chipClass, 'bg-tertiary-100 text-tertiary-800 hover:bg-tertiary-200']"
                  @click="close"
                >
                  {{ type.name }}
                </NuxtLink>
              </div>
            </section>
          </div>
        </div>
      </div>
    </template>
  </USlideover>
</template>
