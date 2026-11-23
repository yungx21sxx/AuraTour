<script setup lang="ts">
  import { mdiAirplane } from '@mdi/js';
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
    <v-alert
      v-if="filtersActive && listingsCount < 10"
      type="warning"
      color="secondaryContainer"
      title="У вас есть активные фильтры!"
      text="Попробуйте сбросить их, чтобы увидеть все объекты."
    >
      <div class="mt-4">
        <v-btn color="onSecondaryContainer" @click="emit('reset')">Сбросить фильтры</v-btn>
      </div>
    </v-alert>
    <v-alert
      v-else
      :title="catalogKind === 'tours' ? 'Туры закончились' : 'Объекты закончились'"
      type="success"
    />
  </div>
  <section
    v-else-if="listingsCount === 0 && catalogKind === 'tours' && !filtering"
    class="mx-auto mt-2 max-w-xl rounded-[28px] border border-solid border-md3-outlineVariant bg-md3-surfaceContainerLow px-6 py-8 text-md3-onSurface sm:px-8"
  >
    <div
      class="flex h-14 w-14 items-center justify-center rounded-2xl bg-md3-primaryContainer text-md3-onPrimaryContainer"
      aria-hidden="true"
    >
      <v-icon :icon="mdiAirplane" size="28" />
    </div>
    <h2 class="mb-2 mt-5 text-[1.65rem] font-semibold leading-tight tracking-[-0.03em]">
      {{ tourSearch ? 'На эти даты туров нет' : 'Маршрут ещё не задан' }}
    </h2>
    <p class="m-0 max-w-md text-base leading-7 text-md3-onSurfaceVariant">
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
      <button
        v-for="day in suggestions"
        :key="day"
        type="button"
        class="rounded-full bg-md3-primaryContainer px-3 py-1.5 text-sm text-md3-onPrimaryContainer"
        @click="emit('select-departure', day)"
      >
        {{ formatSuggestion(day) }}
      </button>
    </div>
  </section>
</template>
