<script setup lang="ts">
  import { useId } from 'vue';

  const gradientId = useId();

  withDefaults(
    defineProps<{
      title: string;
      align?: 'center' | 'left' | 'right';
      text?: string | undefined;
      decoration?: boolean;
      fontSize?: 'md' | 'xl';
    }>(),
    {
      align: 'center',
      text: undefined,
      decoration: true,
      fontSize: 'md',
    },
  );
</script>

<template>
  <div :class="[`text-${align}`, fontSize === 'xl' ? 'mt-14 mb-10' : 'mt-10 mb-6']">
    <svg
      viewBox="0 0 64 8"
      fill="none"
      aria-hidden="true"
      v-if="decoration"
      :class="[
        'mb-2 h-2 w-16',
        align === 'center' ? 'mx-auto' : '',
        align === 'right' ? 'ml-auto' : '',
      ]"
    >
      <defs>
        <linearGradient :id="gradientId" x1="0" y1="0" x2="64" y2="0">
          <stop stop-color="var(--md3-primary)" />
          <stop offset="1" stop-color="var(--md3-secondary)" />
        </linearGradient>
      </defs>
      <path
        d="M1 4C6 0 10 0 15 4S24 8 29 4 38 0 43 4s9 4 14 0 6-4 6-4"
        :stroke="`url(#${gradientId})`"
        stroke-width="2"
        stroke-linecap="round"
      />
    </svg>
    <h2
      :class="[
        'mb-4 font-semibold',
        fontSize === 'xl' ? 'text-[30px] md:text-[32px]' : 'text-[24px] md:text-[32px]',
      ]"
    >
      {{ title }}
    </h2>
    <p v-if="text" class="text-base leading-6 text-md3-onSurfaceVariant md:text-lg md:leading-7">
      {{ text }}
    </p>
  </div>
</template>
