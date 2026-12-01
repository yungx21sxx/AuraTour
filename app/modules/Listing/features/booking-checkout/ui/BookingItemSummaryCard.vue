<script setup lang="ts">
  
  interface Props {
    title: string;
    address?: string | null;
    imageUrl?: string | null;
    imageAlt?: string;
    badgeText?: string | null;
    fallbackIcon?: string;
    fallbackIconClass?: string;
    fallbackWrapperClass?: string;
    compact?: boolean;
  }

  withDefaults(defineProps<Props>(), {
    address: '',
    imageUrl: null,
    imageAlt: '',
    badgeText: null,
    fallbackIcon: '',
    fallbackIconClass: 'text-slate-600',
    fallbackWrapperClass: 'bg-slate-100',
    compact: false,
  });
</script>

<template>
  <div class="flex items-start" :class="compact ? 'gap-3' : 'gap-4'">
    <div
      v-if="imageUrl"
      class="shrink-0 overflow-hidden bg-slate-100"
      :class="compact ? 'h-20 w-28 rounded-2xl' : 'h-24 w-32 rounded-2xl'"
    >
      <img :src="imageUrl" :alt="imageAlt || title" class="h-full w-full object-cover" />
    </div>

    <div
      v-else
      :class="[
        'flex shrink-0 items-center justify-center',
        compact ? 'h-10 w-10 rounded-xl' : 'h-12 w-12 rounded-2xl',
        fallbackWrapperClass,
      ]"
    >
      <UIcon v-if="fallbackIcon" :name="fallbackIcon" class="size-6" :class="fallbackIconClass" />
    </div>

    <div class="min-w-0">
      <div class="text-lg font-semibold text-secondary-900">
        {{ title }}
      </div>
      <div
        v-if="address"
        class="text-sm text-secondary-500"
        :class="compact ? 'mt-0.5' : 'mt-1'"
      >
        {{ address }}
      </div>
      <div v-if="badgeText" class="mt-3 text-sm font-medium text-slate-700">
        {{ badgeText }}
      </div>
    </div>
  </div>
</template>
