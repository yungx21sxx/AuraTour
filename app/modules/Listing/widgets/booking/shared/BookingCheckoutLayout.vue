<script setup lang="ts">
  import { mdiArrowLeft, mdiCalendarCheckOutline } from '@mdi/js';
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
  <div
    class="mx-auto max-w-[1250px] px-4 pt-8 md:px-6 min-h-[calc(100vh-328px)]"
    :class="{
      'lg:grid lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-x-6': !submitSuccess,
    }"
  >
    <header class="min-w-0 pb-6 md:mb-8 lg:col-start-1 lg:row-start-1">
      <v-btn variant="text" :to="backLink" :prepend-icon="mdiArrowLeft" class="mb-5">
        {{ backButtonText }}
      </v-btn>

      <div class="flex items-start gap-3 md:gap-4">
        <div
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-md3-primaryContainer text-md3-onPrimaryContainer md:h-14 md:w-14"
          aria-hidden="true"
        >
          <v-icon :icon="mdiCalendarCheckOutline" size="26" />
        </div>
        <div class="min-w-0">
          <p class="m-0 text-xs font-medium leading-5 text-slate-500 md:text-sm">
            {{ pageLabel }}
          </p>
          <h1
            class="mb-0 mt-1 break-words text-xl font-semibold leading-tight tracking-tight text-slate-900 md:text-[28px]"
          >
            {{ pageTitle }}
          </h1>
        </div>
      </div>
    </header>
    <v-divider class="mb-6" />

    <div v-if="submitSuccess" class="mx-auto mt-20 max-w-2xl">
      <div class="rounded-3xl border border-slate-200 bg-white px-6 py-8 text-center shadow-sm">
        <div class="text-2xl font-semibold text-slate-900">{{ successTitle }}</div>
        <p class="mt-3 text-slate-500">{{ successText }}</p>
        <div class="mt-6 flex justify-center">
          <v-btn color="primary" rounded="xl" :to="backLink">{{ successButtonText }}</v-btn>
        </div>
      </div>
    </div>

    <template v-else>
      <aside class="mb-6 min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mb-0">
        <slot name="sidebar" />
      </aside>

      <section class="min-w-0 space-y-6 lg:col-start-1 lg:row-start-2">
        <slot name="summary" />
        <slot name="trip-params" />
        <slot name="form" />
      </section>
    </template>
  </div>
</template>
