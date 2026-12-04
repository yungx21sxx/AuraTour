<script setup lang="ts">
import type { ICitySearchItem, IHotelSearchItem, IListingTypeSearchItem } from '#shared/types/response/search.response'
import type { MenuVariants } from '~/common/ui/menu/types/menu.types'
import { useAuth } from '~/common/auth/useAuth'
import useAuthModal from '~/common/auth/useAuthModal'
import { useAuthUser } from '~/common/auth/useAuthUser'
import useSearch from '~/common/stores/useSearchInitData'
import BurgerMenuModal from '~/common/ui/menu/components/BurgerMenuModal.vue'
import useBurgerMenu from '~/common/ui/menu/composables/useBurgerMenu'
import MainLogo from '~/common/ui/menu/icons/MainLogo.vue'
import TelegaMenuIcon from '~/common/ui/menu/icons/TelegaMenuIcon.vue'
import BookingSearchLocationModal from '~/modules/Booking/components/BookingSearchLocationModal.vue'
import VkIcon from '~/modules/MainPage/Icons/VkIcon.vue'

const { variant = 'dark' } = defineProps<{
  variant?: MenuVariants
}>()
const { open } = useBurgerMenu()
const { openAuthModal } = useAuthModal()
const { logout } = useAuth()

const authUser = useAuthUser()
const { cities, listingTypes } = useSearch()
const isSearchModalOpen = ref(false)
const accountMenuOpen = ref(false)
const navBtnClass = computed(() =>
  variant === 'light'
    ? 'shrink-0 whitespace-nowrap px-2 py-1 text-white hover:text-white/90'
    : 'shrink-0 whitespace-nowrap px-2 py-1 text-secondary-900 hover:text-primary-700'
)
const isStaff = computed(() =>
  authUser.value
    ? ['ADMIN', 'MANAGER'].includes(authUser.value.role)
    : false
)
const accountName = computed(() =>
  [authUser.value?.name, authUser.value?.surname].filter(Boolean).join(' ')
)
const accountLinkClass
  = 'flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl border-0 bg-transparent px-2.5 py-2 text-left font-[inherit] text-sm font-medium text-secondary-900 no-underline hover:bg-primary-50 hover:text-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700'

async function onCitySelect(city: ICitySearchItem) {
  await navigateTo(`/search/city/${city.slug}`)
  isSearchModalOpen.value = false
}

async function onListingTypeSelect(type: IListingTypeSearchItem) {
  await navigateTo(`/search/type/${type.slug}`)
  isSearchModalOpen.value = false
}

async function onHotelSelect(hotel: IHotelSearchItem) {
  await navigateTo(
    hotel.sourceType === 'ALEAN'
      ? `/hotel/${hotel.CID}`
      : `/listing/${hotel.id}`,
    { external: true }
  )
  isSearchModalOpen.value = false
}
</script>

<template>
  <nav class="nav max-[730px]:py-[7px]" :class="variant === 'light' ? 'nav--light' : 'nav--dark'">
    <div class="wrapper flex items-center">
      <NuxtLink
        to="/" external
        class="flex w-fit items-center rounded-lg no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        :class="variant === 'light' ? 'focus-visible:outline-white' : 'focus-visible:outline-primary-700'
        " aria-label="Главная страница"
      >
        <MainLogo class="nav__logo h-7 w-auto max-[730px]:h-[27px]" :variant="variant" />
      </NuxtLink>
      <div class="ml-6 flex min-w-0 items-center gap-4 max-[500px]:ml-auto">
        <button
          type="button"
          class="flex h-10 w-[240px] shrink cursor-pointer items-center gap-2 rounded-full border border-solid px-3.5 text-left font-[inherit] text-sm leading-none whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 min-[1280px]:w-[280px] max-[730px]:w-auto max-[730px]:max-w-[280px] max-[730px]:flex-1 max-[500px]:max-w-none"
          :class="variant === 'light'
            ? 'border-white/15 bg-white/10 text-white/90 hover:border-white/35 hover:bg-white/20 hover:text-white focus-visible:outline-white'
            : 'border-[rgba(27,27,33,0.18)] bg-transparent text-[#46464f] hover:border-[rgba(27,27,33,0.35)] focus-visible:outline-primary-700'
          " @click="isSearchModalOpen = true"
        >
          <UIcon name="i-lucide-search" class="size-5" />
          <span>Поиск жилья</span>
        </button>
        <div class="flex items-center gap-1">
          <UButton
            class="nav__link"
            :class="navBtnClass"
            variant="ghost"
            aria-label="О нас"
            to="/about"
          >
            О нас
          </UButton>
          <UButton
            class="nav__link"
            :class="navBtnClass"
            variant="ghost"
            aria-label="Помощь"
            to="/help"
          >
            Помощь
          </UButton>
        </div>
      </div>
      <div class="ml-auto flex items-center gap-5 max-[730px]:hidden">
        <div class="flex items-center gap-1">
          <UButton
            :class="navBtnClass"
            variant="ghost"
            to="/favorites"
            aria-label="Избранное"
          >
            <template #leading>
              <UIcon name="i-lucide-heart" class="size-[18px]" />
            </template>
            Избранное
          </UButton>
          <UButton
            v-if="!authUser"
            :class="navBtnClass"
            variant="ghost"
            @click="openAuthModal"
          >
            <template #leading>
              <UIcon name="i-lucide-circle-user" class="size-[18px]" />
            </template>
            Войти
          </UButton>
          <UPopover v-else v-model:open="accountMenuOpen" :ui="{ content: 'w-[280px] p-2' }">
            <UButton :class="navBtnClass" variant="ghost">
              <template #leading>
                <UIcon name="i-lucide-circle-user" class="size-[18px]" />
              </template>
              {{ authUser.name }}
            </UButton>
            <template #content>
              <div class="flex items-center gap-3 px-2.5 py-2">
                <UAvatar v-if="authUser.avatar" :src="authUser.avatar" :alt="accountName" size="md" />
                <UAvatar
                  v-else
                  :alt="accountName"
                  size="md"
                  class="bg-primary-700 text-white"
                  :text="authUser.name[0]"
                />
                <div class="min-w-0">
                  <p class="m-0 truncate text-sm font-semibold leading-tight text-secondary-900">
                    {{ accountName }}
                  </p>
                  <p class="m-0 mt-0.5 truncate text-xs leading-snug text-secondary-500">
                    {{ authUser.email }}
                  </p>
                </div>
              </div>
              <div class="mt-1 flex flex-col gap-0.5 border-t border-neutral-200 pt-1">
                <NuxtLink
                  v-if="isStaff"
                  to="/admin"
                  :class="accountLinkClass"
                  @click="accountMenuOpen = false"
                >
                  <UIcon name="i-lucide-layout-dashboard" class="size-[18px] text-primary-700" />
                  Админка
                </NuxtLink>
                <NuxtLink to="/lk/profile" :class="accountLinkClass" @click="accountMenuOpen = false">
                  <UIcon name="i-lucide-circle-user" class="size-[18px] text-primary-700" />
                  Личный кабинет
                </NuxtLink>
                <NuxtLink to="/lk/listings" :class="accountLinkClass" @click="accountMenuOpen = false">
                  <UIcon name="i-lucide-building" class="size-[18px] text-primary-700" />
                  Мои объекты
                </NuxtLink>
                <button
                  type="button"
                  class="text-error-700 hover:bg-error-50 hover:text-error-700" :class="[accountLinkClass]"
                  @click="logout"
                >
                  <UIcon name="i-lucide-log-out" class="size-[18px]" />
                  Выйти
                </button>
              </div>
            </template>
          </UPopover>
        </div>
        <div class="flex items-center gap-1">
          <UButton
            variant="ghost"
            external
            aria-label="ВКонтакте"
            target="_blank"
            class="px-1.5 py-1"
            :class="variant === 'light' ? 'text-white' : 'text-primary-700'"
            to="https://vk.com/aura_tourr"
          >
            <VkIcon :class="variant === 'light' ? '[&_path]:fill-white' : '[&_path]:fill-primary-700'" />
          </UButton>
          <UButton
            variant="ghost"
            aria-label="Telegram"
            external
            target="_blank"
            class="px-1.5 py-1"
            to="https://t.me/laura_tour"
          >
            <TelegaMenuIcon :variant="variant" />
          </UButton>
        </div>
        <UButton
          :variant="variant === 'light' ? 'outline' : 'solid'"
          :color="variant === 'light' ? 'neutral' : 'primary'"
          class="nav__btn shrink-0 whitespace-nowrap rounded-full" :class="[variant === 'light' ? 'text-white border-white' : '']"
          to="/sdat-zhile"
        >
          <template #leading>
            <UIcon name="i-lucide-house" class="size-[18px]" />
          </template>
          Сдать жилье
        </UButton>
      </div>
      <UButton
        color="neutral"
        variant="ghost"
        aria-label="Открыть меню"
        class="nav__burger ml-auto size-10 justify-center rounded-full border border-solid p-0"
        :class="variant === 'light'
          ? 'border-white/15 bg-white/10 text-white hover:border-white/35 hover:bg-white/20'
          : 'border-[rgba(27,27,33,0.18)] bg-transparent text-[#46464f] hover:border-[rgba(27,27,33,0.35)] hover:bg-transparent'"
        @click="open"
      >
        <UIcon name="i-lucide-menu" class="size-5" />
      </UButton>
    </div>
    <BookingSearchLocationModal
      v-model="isSearchModalOpen" :cities="cities" :listing-types="listingTypes"
      @select-city="onCitySelect" @select-listing-type="onListingTypeSelect" @select-hotel="onHotelSelect"
    />
    <BurgerMenuModal />
  </nav>
</template>

<style scoped>
.nav__burger {
  display: none;
  margin-left: 0 !important;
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
