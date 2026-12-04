<script setup lang="ts">
import { useBookingData } from '~/common/stores/useBookingData'
import useSearch from '~/common/stores/useSearchInitData'
import BookingSearchModeSwitch from '~/common/ui/booking/BookingSearchModeSwitch.vue'
import MenuMain from '~/common/ui/menu/components/MenuMain.vue'
import BookingMainForm from '~/modules/Booking/components/BookingMainForm.vue'
import TelegaIcon from './Icons/TelegaIcon.vue'
import VkIcon from './Icons/VkIcon.vue'

const { cities } = useSearch()
const bookingData = useBookingData()
</script>

<template>
  <header
    class="relative isolate flex min-h-[650px] flex-col justify-center bg-[#111b36] pb-14 pt-32 text-white max-[750px]:min-h-[100svh] max-[750px]:pb-9 max-[750px]:pt-28"
  >
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 -z-10 bg-[url('/main-page/banner-mobile.webp')] md:bg-[url('/main-page/banner.webp')] bg-cover bg-center bg-no-repeat"
    >
      <div class="absolute inset-0 bg-gradient-to-b from-[#0C101F]/60 to-[#0C101F]/30 md:to-[#0C101F]/40" />
    </div>

    <MenuMain variant="light" class="absolute inset-x-0 top-2 z-20 block" />

    <div class="relative mx-auto w-full max-w-[1300px] px-5">
      <h1
        class="m-0 mb-7 text-[clamp(2.45rem,5.2vw,3.65rem)] font-semibold leading-[1.08] tracking-[-0.045em] text-white"
      >
        Жилье в Абхазии <br>
        <span
          class="inline-block bg-gradient-to-r from-[#a5f3e2] via-[#c0ddff] to-[#dfc6ff] bg-clip-text pb-2 text-transparent"
        >посуточно</span>
      </h1>

      <div class="mb-9 flex flex-wrap gap-3 min-[751px]:mb-10">
        <a
          class="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-2xl border border-solid border-white/20 bg-white/[0.08] px-5 text-sm font-medium text-white no-underline shadow-[0_8px_24px_-12px_rgba(0,0,0,0.4)] backdrop-blur-md transition duration-200 hover:border-white/40 hover:bg-white/[0.16] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-safe:hover:-translate-y-0.5"
          target="_blank" rel="noopener noreferrer" href="https://vk.com/aura_tourr"
        >
          <VkIcon aria-hidden="true" class="h-3.5 w-auto shrink-0" />
          <span>ВКонтакте</span>
        </a>

        <a
          class="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-2xl border border-solid border-white/20 bg-white/[0.08] px-5 text-sm font-medium text-white no-underline shadow-[0_8px_24px_-12px_rgba(0,0,0,0.4)] backdrop-blur-md transition duration-200 hover:border-white/40 hover:bg-white/[0.16] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-safe:hover:-translate-y-0.5"
          target="_blank" rel="noopener noreferrer" href="https://t.me/laura_tour"
        >
          <TelegaIcon aria-hidden="true" class="shrink-0" />
          <span>Telegram</span>
        </a>
      </div>

      <BookingSearchModeSwitch
        class="mb-3"
        :model-value="bookingData.searchMode"
        @update:model-value="bookingData.setSearchMode"
      />

      <div class="rounded-2xl shadow-[0_24px_64px_-24px_rgba(3,7,26,0.65)]">
        <BookingMainForm />
      </div>

      <div class="mt-6 flex flex-wrap items-center gap-2 text-sm">
        <span class="mr-1 text-white/70">Например</span>
        <NuxtLink
          v-for="city of cities.slice(0, 6)" :key="city.id"
          class="inline-flex min-h-8 items-center rounded-full border border-solid border-white/15 bg-white/[0.05] px-4 py-2 text-white/90 no-underline transition-colors hover:border-white/35 hover:bg-white/[0.15] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          :aria-label="`Искать жильё в ${city.cityName}`" :to="`/search/city/${city.slug}`"
        >{{ city.cityName }}
        </NuxtLink>
      </div>
    </div>
  </header>
</template>
