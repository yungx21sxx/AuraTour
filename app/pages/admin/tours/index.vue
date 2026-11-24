<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import type { AleanTourBookingAdminListResponse } from '#shared/types/response/alean-tour-booking-admin.response';
  import AdminPageHeader from '~/common/admin/AdminPageHeader.vue';
  import BookingListSummary from '~/modules/Admin/Booking/components/BookingListSummary.vue';
  import TourAdminCard from '~/modules/Admin/Tour/components/TourAdminCard.vue';
  import { apiFetch } from '~/common/api/client';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN, SCOPES.MANAGER],
  });

  const { data, status, error } = await useAsyncData('admin-tour-bookings', () =>
    apiFetch<AleanTourBookingAdminListResponse>('/api/alean-tours/admin/list'),
  );

  const summary = computed(() => data.value?.summary ?? null);
  const tours = computed(() => data.value?.items ?? []);
  const isLoading = computed(() => status.value === 'pending');
  const isEmpty = computed(() => !isLoading.value && tours.value.length === 0);
  const errorMessage = computed(() => {
    if (!error.value) return null;
    return 'Не удалось загрузить заявки на туры';
  });
</script>

<template>
  <div class="space-y-5">
    <div>
      <AdminPageHeader />
      <BookingListSummary
        :summary="summary"
        :labels="{
          bookings: 'Туры',
          totalPrice: 'Сумма',
          prepay: 'Прибыль',
          nights: 'Ночи',
        }"
      />
    </div>

    <v-alert v-if="errorMessage" type="error" variant="tonal">
      {{ errorMessage }}
    </v-alert>

    <div v-else-if="isLoading" class="flex justify-center py-12">
      <v-progress-circular indeterminate color="primary" />
    </div>

    <v-alert
      v-else-if="isEmpty"
      type="info"
      variant="tonal"
      text="Заявок на туры пока нет"
    />

    <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <TourAdminCard v-for="tour in tours" :key="tour.id" :tour="tour" />
    </div>
  </div>
</template>
