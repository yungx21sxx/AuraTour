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
  }

  withDefaults(defineProps<Props>(), {
    address: '',
    imageUrl: null,
    imageAlt: '',
    badgeText: null,
    fallbackIcon: '',
    fallbackIconClass: 'text-slate-600',
    fallbackWrapperClass: 'bg-slate-100',
  });
</script>

<template>
  <div class="rounded-3xl border border-slate-200 bg-white shadow-sm">
    <div class="p-5">
      <div class="flex items-start gap-4">
        <div v-if="imageUrl" class="h-24 w-32 shrink-0 overflow-hidden rounded-2xl bg-slate-100">
          <img :src="imageUrl" :alt="imageAlt || title" class="h-full w-full object-cover" />
        </div>

        <div
          v-else
          :class="[
            'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl',
            fallbackWrapperClass,
          ]"
        >
          <v-icon v-if="fallbackIcon" :icon="fallbackIcon" :class="fallbackIconClass" />
        </div>

        <div class="min-w-0">
          <div class="text-lg font-semibold text-slate-900">{{ title }}</div>
          <div v-if="address" class="mt-1 text-sm text-slate-500">{{ address }}</div>
          <div v-if="badgeText" class="mt-3 text-sm font-medium text-slate-700">
            {{ badgeText }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
