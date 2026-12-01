<script setup lang="ts">
      import { apiFetch } from '~/common/api/client';
  import { parseLocalDate } from '#shared/booking/stayQuery';
  import type { CatalogKind } from '~/modules/Search/stores/useSearchStore';

  const props = defineProps<{
    listingsCount: number;
    hasMore: boolean;
    filtering: boolean;
    filtersActive: boolean;
    catalogKind: CatalogKind;
    tourSearch: boolean;
    departure: {
      departCityCid: string;
      checkIn: string;
      checkOut: string;
    } | null;
  }>();

  const emit = defineEmits<{
    reset: [];
    'select-departure': [day: string];
  }>();

  const suggestions = ref<string[]>([]);
  const suggestionsLoading = ref(false);
  let suggestionRequest = 0;

  const emptyTours = computed(
    () =>
      props.listingsCount === 0 &&
      props.catalogKind === 'tours' &&
      !props.filtering &&
      props.tourSearch &&
      props.departure !== null,
  );

  function formatSuggestion(day: string) {
    const date = parseLocalDate(day);
    if (!date) return day;

    return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' })
      .format(date)
      .replace('.', '');
  }

  watch(
    () =>
      emptyTours.value && props.departure
        ? `${props.departure.departCityCid}|${props.departure.checkIn}|${props.departure.checkOut}`
        : null,
    async (key) => {
      const requestId = ++suggestionRequest;
      suggestions.value = [];
      if (!key || !props.departure) {
        suggestionsLoading.value = false;
        return;
      }

      const { departCityCid, checkIn, checkOut } = props.departure;
      suggestionsLoading.value = true;

      try {
        const response = await apiFetch<{ dates: string[] }>('/api/alean-tours/departure-dates', {
          method: 'POST',
          body: { departCityCid, checkIn, checkOut },
          alerts: false,
        });
        if (requestId !== suggestionRequest) return;
        suggestions.value = response.dates;
      } catch {
        if (requestId !== suggestionRequest) return;
        suggestions.value = [];
      } finally {
        if (requestId === suggestionRequest) suggestionsLoading.value = false;
      }
    },
    { immediate: true },
  );
</script>

<template>
  <div v-if="listingsCount > 0 && !hasMore && !filtering" class="mt-8">
    <UAlert
      v-if="filtersActive && listingsCount < 10"
      color="warning"
      variant="soft"
      title="У вас есть активные фильтры!"
      description="Попробуйте сбросить их, чтобы увидеть все объекты."
      class="mb-4"
    >
      <template #actions>
        <UButton color="neutral" variant="soft" @click="emit('reset')">Сбросить фильтры</UButton>
      </template>
    </UAlert>
    <UAlert
      v-else
      :title="catalogKind === 'tours' ? 'Туры закончились' : 'Объекты закончились'"
      color="success"
      variant="soft"
    />
  </div>
  <section
    v-else-if="listingsCount === 0 && catalogKind === 'tours' && !filtering"
    class="mx-auto mt-2 max-w-xl rounded-[28px] border border-solid border-neutral-300 bg-neutral-50 px-6 py-8 text-secondary-900 sm:px-8"
  >
    <div
      class="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-100 text-primary-800"
      aria-hidden="true"
    >
      <UIcon name="i-lucide-plane" class="size-7" />
    </div>
    <h2 class="mb-2 mt-5 text-[24px] font-semibold leading-tight tracking-[-0.03em]">
      {{ tourSearch ? 'На эти даты туров нет' : 'Маршрут ещё не задан' }}
    </h2>
    <p class="m-0 max-w-md text-base leading-7 text-secondary-500">
      {{
        !tourSearch
          ? 'Выберите, откуда вылетаете и куда прилетаете, укажите даты и нажмите «Найти туры».'
          : suggestionsLoading
            ? 'Смотрим вылеты на 10 дней раньше и позже выбранных дат.'
            : suggestions.length > 0
              ? 'На выбранный заезд туров нет. Рядом есть вылеты — дата заезда сменится, число ночей останется тем же.'
              : 'Смените город вылета, направление или даты поездки и снова нажмите «Найти туры».'
      }}
    </p>
    <div v-if="tourSearch && suggestions.length > 0" class="mt-5 flex flex-wrap gap-2">
      <UButton
        v-for="day in suggestions"
        :key="day"
        color="primary"
        variant="outline"
        size="sm"
        @click="emit('select-departure', day)"
      >
        {{ formatSuggestion(day) }}
      </UButton>
    </div>
  </section>
</template>