<script setup lang="ts">
  import { mdiArrowLeft } from '@mdi/js';
  import type { RouteLocationRaw } from 'vue-router';

  interface Props {
    pageLabel: string;
    pageTitle: string;
    backLink: RouteLocationRaw;
    backButtonText: string;
    submitSuccess: boolean;
    successTitle: string;
    successText: string;
    successButtonText: string;
  }

  defineProps<Props>();
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-6 md:px-6 min-h-[calc(100vh-328px)]">
    <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <div class="text-sm text-slate-500">{{ pageLabel }}</div>
        <h1 class="mt-1 text-3xl font-semibold text-slate-900">{{ pageTitle }}</h1>
      </div>

      <v-btn :prepend-icon="mdiArrowLeft" variant="outlined" rounded="xl" :to="backLink">
        {{ backButtonText }}
      </v-btn>
    </div>

    <div v-if="submitSuccess" class="mx-auto mt-20 max-w-2xl">
      <div class="rounded-3xl border border-slate-200 bg-white px-6 py-8 text-center shadow-sm">
        <div class="text-2xl font-semibold text-slate-900">{{ successTitle }}</div>
        <p class="mt-3 text-slate-500">{{ successText }}</p>
        <div class="mt-6 flex justify-center">
          <v-btn color="primary" rounded="xl" :to="backLink">{{ successButtonText }}</v-btn>
        </div>
      </div>
    </div>

    <div v-else class="grid gap-6 lg:grid-cols-[1.08fr_0.92fr]">
      <section class="space-y-6">
        <slot name="summary" />
        <slot name="trip-params" />
        <slot name="form" />
      </section>

      <aside class="order-first lg:order-none">
        <slot name="sidebar" />
      </aside>
    </div>
  </div>
</template>
