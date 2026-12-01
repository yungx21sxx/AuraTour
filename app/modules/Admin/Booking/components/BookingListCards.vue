<script setup lang="ts">
  import type { BookingAdminListItemResponse } from '#shared/types/response/booking.response';
  import { useIntersectionObserver } from '@vueuse/core';
  import { ref, watch } from 'vue';
  import FullBookingItemAdmin from '~/modules/Admin/Booking/components/FullBookingItemAdmin.vue';

  const props = defineProps<{
    bookings: BookingAdminListItemResponse[];
    loading: boolean;
    empty: boolean;
  }>();

  const emit = defineEmits<{
    load: [event: { done: (status: 'ok' | 'empty' | 'loading' | 'error') => void }];
    update: [];
  }>();

  const loadMoreRef = ref<HTMLElement | null>(null);
  const loadingMore = ref(false);
  const loadStopped = ref(false);
  const loadError = ref(false);
  const intersecting = ref(false);

  watch(
    () => props.bookings,
    (next, prev) => {
      if (!prev) return;
      const appended = next.length > prev.length && next[0]?.id === prev[0]?.id;
      if (!appended) {
        loadStopped.value = false;
        loadError.value = false;
      }
    },
  );

  function requestLoad(force = false) {
    if (loadStopped.value || loadingMore.value) return;
    if (!force && !intersecting.value) return;
    const lengthAtStart = props.bookings.length;
    loadingMore.value = true;
    loadError.value = false;
    emit('load', {
      done(status) {
        loadingMore.value = false;
        if (status === 'empty') {
          loadStopped.value = true;
          return;
        }
        if (status === 'error') {
          loadError.value = true;
          loadStopped.value = true;
          return;
        }
        if (status === 'ok' && props.bookings.length !== lengthAtStart) requestLoad();
      },
    });
  }

  useIntersectionObserver(
    loadMoreRef,
    (entries) => {
      intersecting.value = entries.some((entry) => entry.isIntersecting);
      if (intersecting.value) requestLoad();
    },
    { rootMargin: '200px' },
  );

  function retryLoad() {
    loadStopped.value = false;
    loadError.value = false;
    requestLoad(true);
  }
</script>

<template>
  <div v-if="loading" class="flex justify-center py-12">
    <div
      class="size-8 animate-spin rounded-full border-2 border-primary-200 border-t-primary-700"
      role="status"
      aria-label="Загрузка"
    />
  </div>
  <UAlert
    v-else-if="empty"
    color="info"
    variant="subtle"
    description="По текущим фильтрам бронирования не найдены"
  />
  <div v-else>
    <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <FullBookingItemAdmin
        v-for="booking in bookings"
        :key="booking.id"
        :booking="booking"
        @on-update="emit('update')"
      />
    </div>
    <div ref="loadMoreRef" class="h-8">
      <div v-if="loadingMore" class="mt-4 h-1 w-full animate-pulse rounded bg-primary-200" />
      <div v-else-if="loadError" class="mt-4 flex justify-center">
        <UButton type="button" color="primary" variant="outline" @click="retryLoad">
          Повторить
        </UButton>
      </div>
    </div>
  </div>
</template>
