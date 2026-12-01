<script setup lang="ts">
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
        <circle cx="168" cy="158" r="88" class="fill-primary-100" />
        <path
          class="route fill-none stroke-primary-700"
          d="M40 116C104 118 146 78 258 30"
          stroke-width="2.5"
          stroke-linecap="round"
          pathLength="1"
        />
        <circle cx="40" cy="116" r="4.5" class="fill-primary-700" />
        <g class="plane" transform="translate(258 30) rotate(68) scale(1.2)">
          <g transform="translate(-12 -12)" class="text-primary-700"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8L4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1l3 2l2 3l1-1v-3l3-2l3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2"/></g>
        </g>
      </svg>
      <h1
        class="m-0 text-[2.15rem] mt-2 font-semibold leading-[0.9] tracking-[-0.045em] text-secondary-900 sm:text-[4.25rem]"
      >
        Заявка<br />принята
      </h1>
      <p class="mb-0 mt-4 max-w-[26ch] text-base leading-7 text-secondary-500">
        С вами свяжутся для подтверждения.
      </p>
      <UButton class="mt-8" color="primary" @click="leaveResult">
        <template #leading>
          <UIcon name="i-lucide-arrow-left" class="size-5" />
        </template>
        Вернуться к отелю
      </UButton>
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
