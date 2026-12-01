<script setup lang="ts">
    import type { BookingSearchMode } from '~/common/stores/useBookingData';
  
  const props = withDefaults(
    defineProps<{
      modelValue: BookingSearchMode;
      appearance?: 'overlay' | 'surface';
    }>(),
    {
      appearance: 'overlay',
    },
  );

  const emit = defineEmits<{
    'update:modelValue': [mode: BookingSearchMode];
  }>();

  const modes: { value: BookingSearchMode; label: string; icon: string }[] = [
    { value: 'housing', label: 'Жильё', icon: 'i-lucide-building' },
    { value: 'tours', label: 'Туры', icon: 'i-lucide-plane' },
  ];
</script>

<template>
  <div
    class="inline-flex rounded-2xl border border-solid p-1"
    :class="
      props.appearance === 'surface'
        ? 'border-neutral-300 bg-neutral-50 shadow-sm'
        : 'border-white/25 bg-white/90 shadow-[0_12px_32px_-18px_rgba(3,7,26,0.8)] backdrop-blur-md'
    "
    role="group"
    aria-label="Что ищем"
  >
    <button
      v-for="mode in modes"
      :key="mode.value"
      type="button"
      class="inline-flex min-h-10 items-center gap-2 rounded-xl px-4 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      :class="[
        props.appearance === 'surface'
          ? 'focus-visible:outline-primary-700'
          : 'focus-visible:outline-white',
        modelValue === mode.value
          ? 'bg-primary-700 font-medium text-white'
          : 'text-black hover:text-secondary-900',
      ]"
      :aria-pressed="modelValue === mode.value"
      @click="emit('update:modelValue', mode.value)"
    >
      <UIcon aria-hidden="true" :name="mode.icon" class="size-[18px] text-current" />
      {{ mode.label }}
    </button>
  </div>
</template>