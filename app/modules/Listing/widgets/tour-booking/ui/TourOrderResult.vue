<script setup lang="ts">
  import { mdiAirplane, mdiArrowLeft } from '@mdi/js';
  import type { RouteLocationRaw } from 'vue-router';
  import { useTourOrderStore } from '~/modules/Listing/features/tour-booking';

  const props = defineProps<{
    backTo: RouteLocationRaw;
  }>();

  const tourOrder = useTourOrderStore();

  async function leaveResult(): Promise<void> {
    tourOrder.clearAll();
    await navigateTo(props.backTo);
  }
</script>

<template>
  <div
    class="flex min-h-[calc(100svh-56px-270px-4.5rem)] w-full flex-col items-center justify-center px-4 py-6 text-center"
  >
    <div role="status" aria-live="polite" class="flex w-full max-w-md flex-col items-center">
      <svg viewBox="0 0 320 148" class="h-36 w-full max-w-[320px]" aria-hidden="true">
        <circle cx="168" cy="158" r="88" class="fill-md3-primaryContainer" />
        <path
          class="route fill-none stroke-md3-primary"
          d="M40 116C104 118 146 78 258 30"
          stroke-width="2.5"
          stroke-linecap="round"
          pathLength="1"
        />
        <circle cx="40" cy="116" r="4.5" class="fill-md3-primary" />
        <g class="plane" transform="translate(258 30) rotate(68) scale(1.2)">
          <path :d="mdiAirplane" class="fill-md3-primary" transform="translate(-12 -12)" />
        </g>
      </svg>
      <h1
        class="m-0 text-[2.15rem] mt-2 font-semibold leading-[0.9] tracking-[-0.045em] text-md3-onSurface sm:text-[4.25rem]"
      >
        Заявка<br />принята
      </h1>
      <p class="mb-0 mt-4 max-w-[26ch] text-base leading-7 text-md3-onSurfaceVariant">
        С вами свяжутся для подтверждения.
      </p>
      <v-btn
        class="mt-8"
        color="primary"
        :prepend-icon="mdiArrowLeft"
        @click="leaveResult"
      >
        Вернуться к отелю
      </v-btn>
    </div>
  </div>
</template>

<style scoped>
  .route {
    stroke-dasharray: 1;
    stroke-dashoffset: 0;
  }

  @media (prefers-reduced-motion: no-preference) {
    .route {
      stroke-dashoffset: 1;
      animation: route-draw 1.15s cubic-bezier(0.22, 0.8, 0.28, 1) forwards;
    }

    .plane {
      animation: plane-in 1.15s cubic-bezier(0.22, 0.8, 0.28, 1) both;
    }
  }

  @keyframes route-draw {
    to {
      stroke-dashoffset: 0;
    }
  }

  @keyframes plane-in {
    0%,
    62% {
      opacity: 0;
    }

    100% {
      opacity: 1;
    }
  }
</style>
