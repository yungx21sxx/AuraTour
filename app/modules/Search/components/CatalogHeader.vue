<script setup lang="ts">
    
  import type { BookingSearchMode } from '~/common/stores/useBookingData';
  import BookingSearchModeSwitch from '~/common/ui/booking/BookingSearchModeSwitch.vue';
  import useSeoBreadcrumbs from '~/modules/Search/composables/useSeoBreadcrumbs';
  import { useSearchStore } from '~/modules/Search/stores/useSearchStore';

  defineProps<{
    mode: BookingSearchMode;
    modeAlert: string | null;
  }>();

  const emit = defineEmits<{
    'change-mode': [mode: BookingSearchMode];
  }>();

  const route = useRoute();
  const isToursPage = computed(() => route.path === '/search/tours');
  const search = useSearchStore();
  const { breadcrumbs, cityName } = useSeoBreadcrumbs();
  const { seoPage } = storeToRefs(search);

  const tourBreadcrumbs = [
    { title: 'Главная', disabled: false, href: '/' },
    { title: 'Туры', disabled: true, href: '/search/tours' },
  ];

  const breadcrumbItems = computed(() => (isToursPage.value ? tourBreadcrumbs : breadcrumbs.value));

  const breadcrumbNavItems = computed(() =>
    breadcrumbItems.value.map((item) => ({
      label: item.title,
      to: item.disabled ? undefined : item.href,
      class: item.disabled
        ? 'font-semibold text-secondary-900'
        : 'text-secondary-500 hover:text-primary-700',
      disabled: item.disabled,
    })),
  );

  const pageTitle = computed(() => {
    if (isToursPage.value) return 'Туры в Абхазию';
    return (
      seoPage.value?.smallTitle ??
      (cityName.value ? `${cityName.value}: поиск жилья` : 'Поиск жилья в Абхазии')
    );
  });

  function getBreadcrumbIcon(title: string, index: number) {
    if (title === 'Главная') {
      return 'i-lucide-house';
    }

    if (title === 'Туры') {
      return 'i-lucide-plane';
    }

    if (title === 'Поиск') {
      return 'i-lucide-search';
    }

    return index === breadcrumbs.value.length - 1 ? 'i-lucide-bed' : 'i-lucide-map-pin';
  }
</script>

<template>
  <header class="flex flex-col justify-center">
    <div class="wrapper">
      <UBreadcrumb
        :items="breadcrumbNavItems"
        class="mt-10 overflow-x-auto px-0 py-1"
        :ui="{ link: 'px-1 transition-colors gap-1.5' }"
      >
        <template #item-leading="{ item, index }">
          <UIcon
            :name="getBreadcrumbIcon(item.label, index)"
            class="size-[17px]"
            :class="item.disabled ? 'text-primary' : undefined"
          />
        </template>
        <template #separator>
          <span
            class="mx-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-100"
          >
            <UIcon name="i-lucide-chevron-right" class="size-3.5 text-primary-800" />
          </span>
        </template>
      </UBreadcrumb>

      <div class="mb-6 mt-4 text-left">
        <h1 class="mb-4 text-[28px] font-semibold md:text-[32px] text-primary-700">
          {{ pageTitle }}
        </h1>
        <p
          v-if="!isToursPage && seoPage?.description"
          class="text-base leading-6 text-secondary-500 md:text-lg md:leading-7"
        >
          {{ seoPage.description }}
        </p>
      </div>

      <BookingSearchModeSwitch
        class="mb-4"
        appearance="surface"
        :model-value="mode"
        @update:model-value="emit('change-mode', $event)"
      />

      <div
        v-if="modeAlert"
        role="alert"
        class="mb-4 flex items-start gap-3 rounded-2xl border border-solid border-neutral-300 bg-primary-100 px-4 py-3 text-primary-800"
      >
        <UIcon aria-hidden="true" name="i-lucide-plane" class="size-5 mt-0.5 shrink-0" />
        <p class="m-0 text-sm leading-6">{{ modeAlert }}</p>
      </div>

      <slot />
    </div>
  </header>
</template>