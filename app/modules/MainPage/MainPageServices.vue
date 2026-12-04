<script setup lang="ts">
import TelegramIcon from '~/common/ui/icons/social/TelegramIcon.vue'
import ConsultIcon from '~/modules/AboutPage/icons/ConsultIcon.vue'
import AccessIcon from '../AboutPage/icons/AccessIcon.vue'
import TransferIcon from '../AboutPage/icons/TransferIcon.vue'

const services = [
  {
    title: 'Подбор жилья',
    description: 'Подберем проверенное жилье под ваши пожелания и бюджет.',
    icon: AccessIcon,
    surface: 'bg-[linear-gradient(155deg,#a5f3e266_0%,#f3fffb66_58%)]',
    mark: '-right-8 -top-10 size-32 rounded-full bg-[#6fd9c4]/40',
    glyph: '[&_rect]:!fill-[#0e8f84]'
  },
  {
    title: 'Трансферы и экскурсии',
    description: 'Организуем поездки и маршруты с надежными партнерами.',
    icon: TransferIcon,
    surface: 'bg-[linear-gradient(205deg,#ffffff66_8%,#c0ddff66_100%)]',
    mark: '-bottom-12 -left-8 h-28 w-44 rounded-[100%] bg-[#8ec4ff]/40',
    glyph: '[&_rect]:!fill-[#3a6fbf]'
  },
  {
    title: 'Бесплатные консультации',
    description: 'Подскажем, куда сходить и что посмотреть на отдыхе.',
    icon: ConsultIcon,
    surface: 'bg-[linear-gradient(160deg,#f7f1ff66_0%,#dfc6ff66_100%)]',
    mark: 'right-5 top-5 size-14 rounded-full border-8 border-[#c9a6f5]/40',
    glyph: '[&_rect]:!fill-[#7a52b8]'
  }
]
</script>

<template>
  <section>
    <!-- Services Grid -->
    <section class="my-6 md:my-8" aria-label="Наши услуги">
      <ul class="m-0 grid list-none gap-3 p-0 md:grid-cols-3 md:gap-4">
        <li
          v-for="service in services"
          :key="service.title"
          class="relative flex min-w-0 items-start gap-4 overflow-hidden rounded-3xl border border-primary-200 p-5 md:flex-col md:gap-5 md:p-6"
          :class="service.surface"
        >
          <span
            class="pointer-events-none absolute"
            :class="service.mark"
            aria-hidden="true"
          />
          <component
            :is="service.icon"
            class="relative h-12 w-12 shrink-0"
            :class="service.glyph"
            aria-hidden="true"
          />
          <div class="relative min-w-0">
            <h3 class="m-0 text-lg font-semibold leading-6 text-secondary-900">
              {{ service.title }}
            </h3>
            <p class="mb-0 mt-2 text-sm leading-6 text-secondary-500">
              {{ service.description }}
            </p>
          </div>
        </li>
      </ul>
    </section>
    <section
      class="mb-6 flex flex-col items-start gap-4 border-y border-primary-100 py-5 md:mb-8 md:flex-row md:items-center md:gap-6 md:py-6"
      aria-labelledby="services-request-title"
    >
      <div class="flex min-w-0 flex-1 items-center gap-5">
        <div class="min-w-0">
          <h2
            id="services-request-title"
            class="m-0 flex items-center gap-3 text-xl font-semibold leading-6 text-primary-600"
          >
            <span class="flex w-7 shrink-0 flex-col gap-1" aria-hidden="true">
              <span class="h-0.5 w-full rounded-full bg-primary-600" />
              <span class="h-0.5 w-4 rounded-full bg-tertiary-400" />
            </span>
            Поможем спланировать отдых
          </h2>
          <p class="mb-0 mt-2 ps-10 text-sm leading-6 text-secondary-500">
            Оставьте заявку на подбор жилья или бесплатную консультацию.
          </p>
        </div>
        <span
          class="hidden h-px min-w-8 flex-1 bg-gradient-to-r from-primary-200 to-transparent md:block"
          aria-hidden="true"
        />
      </div>
      <UButton href="#submit" color="primary">
        Оставить заявку
        <template #trailing>
          <UIcon name="i-lucide-circle-arrow-down" class="size-5" />
        </template>
      </UButton>
    </section>
    <!-- Tour Banner -->
    <section class="mb-8 md:mb-12">
      <div
        class="grid items-center gap-6 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-800 p-6 md:rounded-3xl md:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-10"
      >
        <article class="min-w-0">
          <p class="mb-2 mt-0 text-xs font-semibold uppercase tracking-widest text-white/60">
            Отдых с полным сопровождением
          </p>
          <h2 class="m-0 text-2xl font-semibold leading-tight text-white md:text-[28px]">
            Авторские туры по Абхазии
          </h2>
          <p class="mb-0 mt-3 max-w-2xl text-sm leading-6 text-white/80 md:text-base">
            Организуем встречу в аэропорту, проживание и экскурсии. Новые маршруты и даты публикуем
            в Telegram.
          </p>
        </article>
        <div class="flex flex-col items-start gap-2 lg:items-center">
          <UButton
            color="neutral"
            variant="ghost"
            size="lg"
            class="tour-telegram-btn h-12 rounded-xl px-6 text-sm font-semibold shadow-sm max-sm:w-full"
            href="https://t.me/laura_tour"
            target="_blank"
            rel="noopener noreferrer"
          >
            <template #leading>
              <TelegramIcon class="h-5 w-5" />
            </template>
            Смотреть туры в Telegram
          </UButton>
        </div>
      </div>
    </section>
  </section>
</template>

<style>
  .tour-telegram-btn {
    background-image: none !important;
    background-color: #fff !important;
    color: var(--color-secondary-900) !important;
  }

  .tour-telegram-btn:hover {
    background-image: none !important;
    background-color: var(--color-neutral-100) !important;
  }
</style>
