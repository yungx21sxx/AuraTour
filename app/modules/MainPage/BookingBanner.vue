<script setup lang="ts">
  import useSearch from '~/common/stores/useSearchInitData';
import MenuMain from '~/common/ui/menu/components/MenuMain.vue';
import BookingMainForm from '~/modules/Booking/components/BookingMainForm.vue';
import TelegaIcon from './Icons/TelegaIcon.vue';
import VkIcon from './Icons/VkIcon.vue';

  const { cities } = useSearch();
</script>

<template>
  <header
    class="relative isolate flex min-h-[650px] flex-col justify-center bg-[#111b36] pb-14 pt-32 text-white max-[750px]:min-h-[100svh] max-[750px]:pb-9 max-[750px]:pt-28"
  >
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-[radial-gradient(ellipse_at_85%_25%,rgba(45,180,183,0.5),transparent_48%),radial-gradient(ellipse_at_55%_95%,rgba(112,79,211,0.65),transparent_58%),radial-gradient(ellipse_at_5%_55%,rgba(57,83,175,0.55),transparent_60%),radial-gradient(ellipse_at_100%_100%,rgba(51,98,162,0.6),transparent_50%)]"
    >
      <div
        class="absolute -right-24 -top-52 h-[680px] w-[680px] rounded-full border border-solid border-white/[0.08] max-[750px]:-right-96"
      ></div>
      <div
        class="absolute -right-44 -top-72 h-[840px] w-[840px] rounded-full border border-solid border-white/[0.05] max-[750px]:-right-[464px]"
      ></div>
      <div
        class="absolute inset-0 bg-gradient-to-b from-[#111b36]/40 via-transparent to-[#111b36]/20"
      ></div>
    </div>

    <MenuMain variant="light" class="absolute inset-x-0 top-2 z-20 block" />

    <div class="relative mx-auto w-full max-w-[1260px] px-5">
      <h1
        class="m-0 mb-7 text-[clamp(2.85rem,5.2vw,4.25rem)] font-semibold leading-[1.08] tracking-[-0.045em] text-white"
      >
        Жилье в Абхазии <br />
        <span
          class="inline-block bg-gradient-to-r from-[#a5f3e2] via-[#c0ddff] to-[#dfc6ff] bg-clip-text pb-2 text-transparent"
          >посуточно</span
        >
      </h1>

      <div class="mb-9 flex flex-wrap gap-3 min-[751px]:mb-10">
        <a
          class="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-2xl border border-solid border-white/20 bg-white/[0.08] px-5 text-sm font-medium text-white no-underline shadow-[0_8px_24px_-12px_rgba(0,0,0,0.4)] backdrop-blur-md transition duration-200 hover:border-white/40 hover:bg-white/[0.16] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-safe:hover:-translate-y-0.5"
          target="_blank"
          rel="noopener noreferrer"
          href="https://vk.com/aura_tourr"
        >
          <VkIcon aria-hidden="true" class="h-3.5 w-auto shrink-0" />
          <span>ВКонтакте</span>
        </a>

        <a
          class="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-2xl border border-solid border-sky-200/30 bg-gradient-to-br from-sky-500 to-blue-600 px-5 text-sm font-medium text-white no-underline shadow-[0_8px_28px_-8px_rgba(14,165,233,0.55)] transition duration-200 hover:brightness-110 hover:shadow-[0_12px_32px_-8px_rgba(14,165,233,0.7)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-safe:hover:-translate-y-0.5"
          target="_blank"
          rel="noopener noreferrer"
          href="https://t.me/laura_tour"
        >
          <TelegaIcon aria-hidden="true" class="shrink-0" />
          <span>Telegram</span>
        </a>
      </div>

      <div
        class="rounded-2xl shadow-[0_24px_64px_-24px_rgba(3,7,26,0.65)]"
      >
        <BookingMainForm />
      </div>

      <div class="mt-6 flex flex-wrap items-center gap-2 text-sm">
        <span class="mr-1 text-white/70">Например</span>
        <NuxtLink
          v-for="city of cities.slice(0, 6)"
          :key="city.id"
          class="inline-flex min-h-10 items-center rounded-full border border-solid border-white/15 bg-white/[0.05] px-4 py-2 text-white/90 no-underline transition-colors hover:border-white/35 hover:bg-white/[0.15] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          :aria-label="`Искать жильё в ${city.cityName}`"
          :to="`/search/city/${city.slug}`"
          >{{ city.cityName }}</NuxtLink
        >
      </div>
    </div>
  </header>
</template>
