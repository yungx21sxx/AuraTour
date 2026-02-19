<!-- grey-lighten-4 -->

<script setup lang="ts">
  import BookingSearchLocation from '~/modules/Booking/components/BookingSearchLocation.vue';
  import useBurgerMenu from '~/modules/Menu/composables/useBurgerMenu';
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import {
    mdiAccountCircleOutline,
    mdiAccountLockOpen,
    mdiClose,
    mdiHeartOutline,
    mdiLifebuoy,
    mdiInformationVariant,
    mdiHomeVariantOutline,
    mdiHomeSearchOutline,
    mdiLogin,
    mdiLogout,
    mdiWeatherNight,
    mdiWeatherSunny,
    mdiWhiteBalanceSunny,
    mdiHome,
    mdiCity,
    mdiHomeVariant,
    mdiMapMarker,
  } from '@mdi/js';
  import MainLogo from '~/modules/Menu/icons/MainLogo.vue';
  import useSearch from '~/modules/Booking/composables/useSearch';
  import useAuthModal from '~/modules/Auth/composables/useAuthModal';
  import { useAuth } from '~/modules/Auth/composables/useAuth';
  import useLandLordModal from '~/modules/Common/useLandLordModal';
  import useAppTheme from '~/modules/Common/useAppTheme';
  import type {
    ICitySearchItem,
    IListingTypeSearchItem,
  } from '~/modules/Booking/types/response.types';
  import type { IHotelSearchItem } from '~~/types/search.types';
  const { searchData } = useSearch();
  const menu = ref(true);
  const authUser = useAuthUser();
  const { isMobile } = useDevice();

  const { logout } = useAuth();
  const { burgerMenuIsOpen, open, close } = useBurgerMenu();
  const menuPosition = ref(1);

  const { openAuthModal } = useAuthModal();

  const landLordModal = useLandLordModal();

  const appTheme = useAppTheme();
  const theme = appTheme?.theme || ref('light');

  // Состояние для поиска
  const isSearchActive = ref(false);

  // Обработчик ввода в поиске
  function handleSearchInput(value: string | null) {
    isSearchActive.value = value ? value.trim().length > 0 : false;
  }

  // Обработчик активации поиска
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
  <v-dialog
    v-model="burgerMenuIsOpen"
    :fullscreen="isMobile"
    max-width="600px"
    transition="scroll-x-transition"
  >
    <v-card class="burger-menu-card">
      <div
        class="flex items-center justify-between px-4 py-4 bg-md3-surface border-b border-md3-outlineVariant"
      >
        <NuxtLink to="/" external class="flex items-center">
          <MainLogo :variant="theme === 'dark' ? 'light' : 'dark'" class="h-7 w-auto" />
        </NuxtLink>
        <v-icon :icon="mdiClose" class="burger-menu-close" @click="close"></v-icon>
      </div>
      <v-divider></v-divider>
      <div class="flex-1 overflow-y-auto p-0">
        <div class="flex flex-col gap-4 p-4 bg-md3-surface h-full">
          <div class="mb-4 h-full">
            <BookingSearchLocation
              :cities="(searchData?.cities || []) as ICitySearchItem[]"
              :listing-types="(searchData?.listingTypes || []) as IListingTypeSearchItem[]"
              :only-search="true"
              @input="handleSearchInput"
              @active="handleSearchActive"
              @city-select="onCitySelect"
              @listing-type-select="onListingTypeSelect"
              @hotel-select="onHotelSelect"
            />
          </div>

          <div v-show="!isSearchActive" class="flex flex-col gap-6">
            <!-- Навигация -->
            <div class="flex flex-col mb-6">
              <h3
                class="text-xs font-medium text-md3-onSurfaceVariant m-0 mb-2 uppercase tracking-wider"
              >
                Навигация
              </h3>
              <div class="flex flex-col gap-1">
                <NuxtLink
                  to="/search"
                  external
                  class="flex items-center gap-3 py-2 px-0 rounded-none no-underline text-md3-onSurface bg-transparent border-none transition-all duration-200 cursor-pointer hover:bg-transparent hover:text-md3-primary"
                  @click="close"
                >
                  <div
                    class="flex items-center justify-center w-10 h-10 rounded-lg bg-md3-primaryContainer flex-shrink-0 mr-3 opacity-70"
                  >
                    <v-icon
                      :icon="mdiHomeSearchOutline"
                      size="24"
                      class="text-md3-onPrimaryContainer"
                    />
                  </div>
                  <div class="flex flex-col gap-0.5 flex-1">
                    <span class="text-sm font-medium text-md3-onSurface leading-normal mb-0.5"
                      >Каталог</span
                    >
                    <span
                      class="text-xs font-normal text-md3-onSurfaceVariant leading-tight opacity-70"
                      >Найти жилье</span
                    >
                  </div>
                </NuxtLink>

                <NuxtLink
                  to="/favorites"
                  external
                  class="flex items-center gap-3 py-2 px-0 rounded-none no-underline text-md3-onSurface bg-transparent border-none transition-all duration-200 cursor-pointer hover:bg-transparent hover:text-md3-primary"
                  @click="close"
                >
                  <div
                    class="flex items-center justify-center w-10 h-10 rounded-lg bg-md3-primaryContainer flex-shrink-0 mr-3 opacity-70"
                  >
                    <v-icon :icon="mdiHeartOutline" size="24" class="text-md3-onPrimaryContainer" />
                  </div>
                  <div class="flex flex-col gap-0.5 flex-1">
                    <span class="text-sm font-medium text-md3-onSurface leading-normal mb-0.5"
                      >Избранное</span
                    >
                    <span
                      class="text-xs font-normal text-md3-onSurfaceVariant leading-tight opacity-70"
                      >Сохраненные объекты</span
                    >
                  </div>
                </NuxtLink>

                <NuxtLink
                  to="/help"
                  external
                  class="flex items-center gap-3 py-2 px-0 rounded-none no-underline text-md3-onSurface bg-transparent border-none transition-all duration-200 cursor-pointer hover:bg-transparent hover:text-md3-primary"
                  @click="close"
                >
                  <div
                    class="flex items-center justify-center w-10 h-10 rounded-lg bg-md3-primaryContainer flex-shrink-0 mr-3 opacity-70"
                  >
                    <v-icon :icon="mdiLifebuoy" size="24" class="text-md3-onPrimaryContainer" />
                  </div>
                  <div class="flex flex-col gap-0.5 flex-1">
                    <span class="text-sm font-medium text-md3-onSurface leading-normal mb-0.5"
                      >Помощь</span
                    >
                    <span
                      class="text-xs font-normal text-md3-onSurfaceVariant leading-tight opacity-70"
                      >Поддержка и FAQ</span
                    >
                  </div>
                </NuxtLink>

                <NuxtLink
                  to="/about"
                  external
                  class="flex items-center gap-3 py-2 px-0 rounded-none no-underline text-md3-onSurface bg-transparent border-none transition-all duration-200 cursor-pointer hover:bg-transparent hover:text-md3-primary"
                  @click="close"
                >
                  <div
                    class="flex items-center justify-center w-10 h-10 rounded-lg bg-md3-primaryContainer flex-shrink-0 mr-3 opacity-70"
                  >
                    <v-icon
                      :icon="mdiInformationVariant"
                      size="24"
                      class="text-md3-onPrimaryContainer"
                    />
                  </div>
                  <div class="flex flex-col gap-0.5 flex-1">
                    <span class="text-sm font-medium text-md3-onSurface leading-normal mb-0.5"
                      >О нас</span
                    >
                    <span
                      class="text-xs font-normal text-md3-onSurfaceVariant leading-tight opacity-70"
                      >Информация о сервисе</span
                    >
                  </div>
                </NuxtLink>
              </div>
            </div>

            <v-divider></v-divider>

            <!-- Настройки -->
            <div class="flex flex-col">
              <h3
                class="text-xs font-medium text-md3-onSurfaceVariant m-0 mb-2 uppercase tracking-wider"
              >
                Настройки
              </h3>
              <div
                class="flex items-center justify-between py-2 px-0 border-none bg-transparent cursor-pointer transition-all duration-200 hover:bg-transparent hover:text-md3-primary"
                @click="appTheme?.toggleTheme()"
              >
                <div class="flex items-center gap-3 flex-1">
                  <div
                    class="flex items-center justify-center w-10 h-10 rounded-lg bg-md3-primaryContainer flex-shrink-0 mr-3 opacity-70"
                  >
                    <v-icon
                      :icon="appTheme?.theme.value === 'dark' ? mdiWeatherNight : mdiWeatherSunny"
                      size="24"
                      class="text-md3-onPrimaryContainer"
                    />
                  </div>
                  <div class="flex flex-col gap-0.5 flex-1">
                    <span class="text-sm font-medium text-md3-onSurface leading-normal mb-0.5"
                      >Тема оформления</span
                    >
                    <span
                      class="text-xs font-normal text-md3-onSurfaceVariant leading-tight opacity-70"
                      >{{ appTheme?.theme.value === 'dark' ? 'Темная' : 'Светлая' }}</span
                    >
                  </div>
                </div>
                <v-switch
                  v-model="theme"
                  class="ml-2"
                  color="primary"
                  true-value="dark"
                  false-value="light"
                  :false-icon="mdiWhiteBalanceSunny"
                  :true-icon="mdiWeatherNight"
                  hide-details
                  inset
                ></v-switch>
              </div>
            </div>

            <v-divider></v-divider>

            <!-- Аккаунт -->
            <div v-show="!isSearchActive" class="mb-6">
              <template v-if="!authUser">
                <h3
                  class="text-xs font-medium text-md3-onSurfaceVariant m-0 mb-2 uppercase tracking-wider"
                >
                  Аккаунт
                </h3>
                <div class="flex flex-col gap-2">
                  <v-btn
                    variant="elevated"
                    color="primary"
                    size="large"
                    class="burger-menu-btn-primary"
                    @click="openAuthModal"
                  >
                    <v-icon :icon="mdiLogin" start size="20" />
                    Войти
                  </v-btn>
                  <v-btn
                    variant="outlined"
                    color="primary"
                    size="large"
                    class="burger-menu-btn-outlined"
                    @click="landLordModal = true"
                  >
                    <v-icon :icon="mdiHomeVariantOutline" start size="20" />
                    Сдать жилье
                  </v-btn>
                </div>
              </template>

              <template v-else>
                <div class="burger-menu-user-card">
                  <div class="flex-shrink-0">
                    <v-avatar size="64" color="primary" class="burger-menu-avatar">
                      {{ authUser.name[0] }}
                    </v-avatar>
                  </div>
                  <div class="flex-1 ml-4">
                    <h3 class="text-lg font-bold text-md3-onSurface m-0 mb-1 leading-tight">
                      {{ `${authUser.name} ${authUser.surname || ''}` }}
                    </h3>
                    <p
                      class="text-sm font-medium text-md3-onSurfaceVariant m-0 leading-tight opacity-80"
                    >
                      {{ authUser.email }}
                    </p>
                  </div>
                </div>

                <div class="flex flex-col gap-1">
                  <NuxtLink
                    v-if="['MANAGER', 'ADMIN'].includes(authUser.role)"
                    :prepend-icon="mdiAccountLockOpen"
                    href="/admin/bookings"
                    class="flex items-center gap-3 py-2 px-0 rounded-none no-underline text-md3-onSurface bg-transparent border-none transition-all duration-200 cursor-pointer hover:bg-transparent hover:text-md3-primary"
                  >
                    <div
                      class="flex items-center justify-center w-10 h-10 rounded-lg bg-md3-primaryContainer flex-shrink-0 mr-3 opacity-70"
                    >
                      <v-icon
                        :icon="mdiAccountLockOpen"
                        size="24"
                        class="text-md3-onPrimaryContainer"
                      />
                    </div>
                    <div class="flex flex-col gap-0.5 flex-1">
                      <span class="text-sm font-medium text-md3-onSurface leading-normal mb-0.5"
                        >Админка</span
                      >
                      <span
                        class="text-xs font-normal text-md3-onSurfaceVariant leading-tight opacity-70"
                        >Управление системой</span
                      >
                    </div>
                  </NuxtLink>

                  <NuxtLink
                    :prepend-icon="mdiAccountCircleOutline"
                    href="/lk/profile"
                    class="flex items-center gap-3 py-2 px-0 rounded-none no-underline text-md3-onSurface bg-transparent border-none transition-all duration-200 cursor-pointer hover:bg-transparent hover:text-md3-primary"
                  >
                    <div
                      class="flex items-center justify-center w-10 h-10 rounded-lg bg-md3-primaryContainer flex-shrink-0 mr-3 opacity-70"
                    >
                      <v-icon
                        :icon="mdiAccountCircleOutline"
                        size="24"
                        class="text-md3-onPrimaryContainer"
                      />
                    </div>
                    <div class="flex flex-col gap-0.5 flex-1">
                      <span class="text-sm font-medium text-md3-onSurface leading-normal mb-0.5"
                        >Личный кабинет</span
                      >
                      <span
                        class="text-xs font-normal text-md3-onSurfaceVariant leading-tight opacity-70"
                        >Профиль и настройки</span
                      >
                    </div>
                  </NuxtLink>

                  <NuxtLink
                    href="/lk/listings"
                    :prepend-icon="mdiHomeVariantOutline"
                    class="flex items-center gap-3 py-2 px-0 rounded-none no-underline text-md3-onSurface bg-transparent border-none transition-all duration-200 cursor-pointer hover:bg-transparent hover:text-md3-primary"
                  >
                    <div
                      class="flex items-center justify-center w-10 h-10 rounded-lg bg-md3-primaryContainer flex-shrink-0 mr-3 opacity-70"
                    >
                      <v-icon
                        :icon="mdiHomeVariantOutline"
                        size="24"
                        class="text-md3-onPrimaryContainer"
                      />
                    </div>
                    <div class="flex flex-col gap-0.5 flex-1">
                      <span class="text-sm font-medium text-md3-onSurface leading-normal mb-0.5"
                        >Мои объекты</span
                      >
                      <span
                        class="text-xs font-normal text-md3-onSurfaceVariant leading-tight opacity-70"
                        >Управление недвижимостью</span
                      >
                    </div>
                  </NuxtLink>

                  <div
                    class="flex items-center gap-3 py-2 px-0 rounded-none no-underline text-md3-onSurface bg-transparent border-none transition-all duration-200 cursor-pointer hover:bg-md3-errorContainer"
                    @click="logout"
                  >
                    <div
                      class="flex items-center justify-center w-10 h-10 rounded-lg bg-md3-primaryContainer flex-shrink-0 mr-3 opacity-70"
                    >
                      <v-icon :icon="mdiLogout" size="24" class="text-md3-onPrimaryContainer" />
                    </div>
                    <div class="flex flex-col gap-0.5 flex-1">
                      <span class="text-sm font-medium text-md3-onSurface leading-normal mb-0.5"
                        >Выйти</span
                      >
                      <span
                        class="text-xs font-normal text-md3-onSurfaceVariant leading-tight opacity-70"
                        >Завершить сеанс</span
                      >
                    </div>
                  </div>
                </div>
              </template>
            </div>

            <v-divider />
            <!-- Популярные направления -->
            <div v-show="!isSearchActive" class="burger-menu-section">
              <div class="burger-menu-section-header">
                <div class="burger-menu-section-icon">
                  <v-icon :icon="mdiMapMarker" size="20" class="text-md3-primary" />
                </div>
                <h3 class="burger-menu-section-title">Популярные направления</h3>
              </div>
              <div class="burger-menu-chips-grid">
                <v-chip
                  v-for="city of searchData.cities.slice(0, 6)"
                  :key="city.id"
                  variant="outlined"
                  external
                  :href="`/search/city/${city.slug}`"
                  class="burger-menu-chip-enhanced"
                >
                  <v-icon :icon="mdiCity" start size="16" />
                  {{ city.cityName }}
                </v-chip>
              </div>
            </div>

            <!-- Типы жилья -->
            <div v-show="!isSearchActive" class="burger-menu-section mb-8">
              <div class="burger-menu-section-header">
                <div class="burger-menu-section-icon">
                  <v-icon :icon="mdiHomeVariant" size="20" class="text-md3-primary" />
                </div>
                <h3 class="burger-menu-section-title">Типы жилья</h3>
              </div>
              <div class="burger-menu-chips-grid">
                <v-chip
                  v-for="type of searchData.listingTypes"
                  :key="type.id"
                  variant="outlined"
                  external
                  :href="`/search/type/${type.slug}`"
                  class="burger-menu-chip-enhanced"
                >
                  <v-icon :icon="mdiHome" start size="16" />
                  {{ type.name }}
                </v-chip>
              </div>
            </div>
          </div>
        </div>
      </div>
    </v-card>
  </v-dialog>
</template>

<style lang="scss" scoped>
  .burger-menu-card {
    height: 100vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .burger-menu-close {
    color: rgb(var(--v-theme-on-surface));

    &:hover {
      color: rgb(var(--v-theme-primary));
    }
  }

  .burger-menu-btn-primary {
    height: 48px;
    border-radius: 12px;
    font-size: 14px;
    font-weight: 600;
    text-transform: none;
    letter-spacing: normal;
    background: linear-gradient(135deg, rgb(var(--v-theme-primary)), rgb(var(--v-theme-tertiary)));
    color: rgb(var(--v-theme-on-primary));
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);

    &:hover {
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
    }
  }

  .burger-menu-btn-outlined {
    height: 48px;
    border-radius: 12px;
    font-size: 14px;
    font-weight: 600;
    text-transform: none;
    letter-spacing: normal;
    border: 2px solid rgb(var(--v-theme-primary));
    color: rgb(var(--v-theme-primary));
  }

  .burger-menu-user-card {
    display: flex;
    align-items: center;
    padding: 16px 0;
    margin-bottom: 16px;
    position: relative;

    &::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 1px;
      background: linear-gradient(
        90deg,
        transparent 0%,
        rgb(var(--v-theme-outline-variant)) 20%,
        rgb(var(--v-theme-outline-variant)) 80%,
        transparent 100%
      );
    }
  }

  .burger-menu-avatar {
    background: linear-gradient(135deg, rgb(var(--v-theme-primary)), rgb(var(--v-theme-tertiary)));
    color: rgb(var(--v-theme-on-primary));
    box-shadow: 0 4px 12px rgba(var(--v-theme-primary), 0.3);
    border: 3px solid rgb(var(--v-theme-surface));
  }

  .burger-menu-section-header {
    display: flex;
    align-items: center;
    margin-bottom: 16px;
    gap: 12px;
  }

  .burger-menu-section-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 10px;
    background: rgba(var(--v-theme-primary), 0.1);
    border: 1px solid rgba(var(--v-theme-primary), 0.2);
  }

  .burger-menu-section-title {
    font-size: 16px;
    font-weight: 600;
    color: rgb(var(--v-theme-on-surface));
    margin: 0;
    letter-spacing: 0.5px;
  }

  .burger-menu-chips-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .burger-menu-chip-enhanced {
    border-radius: 12px;
    font-weight: 500;
    font-size: 13px;
    height: 36px;
    transition: all 0.3s ease;
    border: 1.5px solid rgba(var(--v-theme-outline), 0.6);
    background: rgba(var(--v-theme-surface), 0.8);
    backdrop-filter: blur(8px);

    &:hover {
      transform: translateY(-2px) scale(1.02);
      box-shadow: 0 6px 16px rgba(var(--v-theme-primary), 0.15);
      border-color: rgb(var(--v-theme-primary));
      background: rgba(var(--v-theme-primary-container), 0.1);
    }

    .v-icon {
      opacity: 0.7;
      transition: opacity 0.3s ease;
    }

    &:hover .v-icon {
      opacity: 1;
      color: rgb(var(--v-theme-primary));
    }
  }

  .burger-menu-chip {
    border-radius: 8px;
    font-weight: 500;
    transition: all 0.3s ease;

    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    }
  }
</style>
