<script setup lang="ts">
    </script>

<template>
  <section
    class="relative overflow-hidden min-h-[250px] rounded-2xl md:rounded-3xl bg-[url('/main-page/pass-background-mob.webp')] sm:bg-[url('/main-page/pass-background.webp')] bg-center bg-cover ring-1 ring-neutral-300 mt-12"
    itemscope
    itemtype="https://schema.org/Service"
  >
    <div
      class="absolute inset-0 bg-gradient-to-b from-black/50 via-black/35 to-black/10 sm:from-black/30 sm:via-black/20 sm:to-black/10"
    ></div>

    <div class="relative z-10 px-4 py-10 sm:p-8 md:p-10 max-w-2xl text-white">
      <h2
        itemprop="name"
        class="leading-normal font-semibold text-3xl md:text-4xl mb-4 md:mb-6 text-white"
      >
        Сдать жилье на АураТур
      </h2>
      <p itemprop="description" class="mt-3 sm:mt-4 text-base sm:text-xl">
        Мы возьмем на себя полное обслуживание, поиск гостей и гарантируем высокую заполняемость.
      </p>
      <UButton
        class="mt-5 sm:mt-6 rounded-xl"
        color="primary"
        size="lg"
        itemprop="provider"
        to="/sdat-zhile"
      >
        Подробнее
        <template #trailing>
          <UIcon name="i-lucide-key" class="size-[18px]" />
        </template>
      </UButton>
    </div>

    <div
      class="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,_rgba(255,255,255,0.08),_transparent_60%)]"
    ></div>
  </section>
</template>
