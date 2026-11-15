<script setup lang="ts">
  import { mdiHomeEditOutline } from '@mdi/js';
  import { LK_NAVIGATION_ITEMS } from '~/common/lk/navigation';

  const route = useRoute();

  const item = computed(() => {
    if (route.path.startsWith('/lk/edit-listing/')) {
      return {
        title: 'Редактировать объект',
        description: 'Фото, цены и описание вашего жилья.',
        icon: mdiHomeEditOutline,
      };
    }

    return LK_NAVIGATION_ITEMS.find((entry) => entry.to === route.path) ?? null;
  });

  useHead(() => ({
    title: item.value?.title,
  }));
</script>

<template>
  <header v-if="item" class="flex items-start gap-4">
    <span
      class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-md3-primaryContainer text-md3-primary"
      aria-hidden="true"
    >
      <v-icon :icon="item.icon" size="25" />
    </span>
    <div class="min-w-0">
      <h1
        class="m-0 text-2xl font-semibold leading-tight tracking-tight text-[#1b1b21] sm:text-3xl"
      >
        {{ item.title }}
      </h1>
      <p class="mb-0 mt-1 text-sm leading-6 text-[#1b1b21]">{{ item.description }}</p>
    </div>
  </header>
</template>
