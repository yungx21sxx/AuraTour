<script setup lang="ts">
  import useLandLordModal from '~/modules/Common/useLandLordModal';

  const landLordModal = useLandLordModal();
</script>

<template>
  <section
    class="relative overflow-hidden min-h-[250px] rounded-2xl md:rounded-3xl bg-[url('/main-page/pass-background-mob.webp')] sm:bg-[url('/main-page/pass-background.webp')] bg-center bg-cover ring-1 ring-md3-outlineVariant mt-12"
    itemscope
    itemtype="https://schema.org/Service"
  >
    <div
      class="absolute inset-0 bg-gradient-to-b from-black/40 via-black/25 to-black/10 sm:from-black/30 sm:via-black/20 sm:to-black/10"
    ></div>

    <div class="relative z-10 p-6 sm:p-8 md:p-10 max-w-2xl text-md3-white">
      <h2
        itemprop="name"
        class="text-2xl sm:text-3xl md:text-4xl text-white font-semibold leading-tight tracking-tight"
      >
        Сдать жилье на АураТур
      </h2>
      <p itemprop="description" class="mt-3 sm:mt-4 text-base sm:text-lg opacity-90">
        Мы возьмем на себя полное обслуживание, поиск гостей и гарантируем высокую заполняемость.
      </p>
      <v-btn
        class="mt-5 sm:mt-6 bg-md3-primary text-md3-onPrimary rounded-xl h-12 px-6 shadow-md"
        color="primaryFixedDim"
        itemprop="provider"
        @click="landLordModal = true"
      >
        Подробнее
      </v-btn>
    </div>

    <div
      class="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,_rgba(255,255,255,0.08),_transparent_60%)]"
    ></div>
  </section>
</template>
