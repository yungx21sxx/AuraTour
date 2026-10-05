<script setup lang="ts">
  import { mdiArrowDownCircleOutline } from '@mdi/js';
  import TelegramIcon from '~/common/ui/icons/social/TelegramIcon.vue';
  import ConsultIcon from '~/modules/AboutPage/icons/ConsultIcon.vue';
  import AccessIcon from '../AboutPage/icons/AccessIcon.vue';
  import TransferIcon from '../AboutPage/icons/TransferIcon.vue';

  const services = [
    {
      title: 'Подбор жилья',
      description: 'Подберем проверенное жилье под ваши пожелания и бюджет.',
      icon: AccessIcon,
    },
    {
      title: 'Трансферы и экскурсии',
      description: 'Организуем поездки и маршруты с надежными партнерами.',
      icon: TransferIcon,
    },
    {
      title: 'Бесплатные консультации',
      description: 'Подскажем, куда сходить и что посмотреть на отдыхе.',
      icon: ConsultIcon,
    },
  ];
</script>

<template>
  <section>
    <!-- Services Grid -->
    <section class="my-6 md:my-8" aria-label="Наши услуги">
      <ul class="m-0 grid list-none gap-3 p-0 md:grid-cols-3 md:gap-4">
        <li
          v-for="service in services"
          :key="service.title"
          class="flex min-w-0 items-start gap-4 rounded-2xl bg-md3-surfaceContainerLow p-5 md:flex-col md:gap-4 md:p-6"
        >
          <component :is="service.icon" class="h-12 w-12 shrink-0" aria-hidden="true" />
          <div class="min-w-0">
            <h3 class="m-0 text-lg font-semibold leading-6 text-md3-onSurface">
              {{ service.title }}
            </h3>
            <p class="mb-0 mt-2 text-sm leading-6 text-md3-onSurfaceVariant">
              {{ service.description }}
            </p>
          </div>
        </li>
      </ul>
    </section>
    <section
      class="mb-6 flex flex-col items-start gap-4 md:mb-8 md:flex-row md:items-center md:justify-between md:gap-6"
      aria-labelledby="services-request-title"
    >
      <div class="min-w-0">
        <h2
          id="services-request-title"
          class="m-0 text-lg font-semibold leading-6 text-md3-onSurface"
        >
          Поможем спланировать отдых
        </h2>
        <p class="mb-0 mt-2 text-sm leading-6 text-md3-onSurfaceVariant">
          Оставьте заявку на подбор жилья или бесплатную консультацию.
        </p>
      </div>
      <v-btn
        href="#submit"
        color="primary"
        variant="flat"
        size="large"
        :append-icon="mdiArrowDownCircleOutline"
        class="btn-primary"
      >
        Оставить заявку
      </v-btn>
    </section>
    <!-- Tour Banner -->
    <section class="mb-8 md:mb-12">
      <div
        class="grid items-center gap-6 rounded-2xl bg-gradient-to-br from-[#30364f] to-[#49416b] p-6 md:rounded-3xl md:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-10"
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
          <v-btn
            class="!h-12 !rounded-xl !px-6 !text-sm !font-semibold !normal-case !text-[#30364f] max-sm:w-full"
            color="white"
            variant="flat"
            href="https://t.me/laura_tour"
            target="_blank"
            rel="noopener noreferrer"
            external
            size="large"
          >
            <template #prepend>
              <TelegramIcon class="h-5 w-5" />
            </template>
            Смотреть туры в Telegram
          </v-btn>
        </div>
      </div>
    </section>
  </section>
</template>
