<script setup lang="ts">
  import AppModal from '~/common/ui/base/AppModal.vue';
      import { useAuthUser } from '~/common/auth/useAuthUser';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import { formatDate } from '~/common/lib/listing/dates';
  import DateRangePickModal from '~/common/ui/base/DateRangePickModal.vue';
  import type { CloseDatesDTO } from '#shared/types/dto/booking.dto';
  import { apiFetch } from '~/common/api/client';

  const { listing, mainListingData } = useListing();
  const authUser = useAuthUser();
  const chosenRoomId = ref<number | null>(null);
  const isOpen = defineModel<boolean>({ required: true });

  const comment = ref<null | string>(null);
  const dateRange = ref<{ start: Date | null; end: Date | null }>({
    start: null,
    end: null,
  });
  const datePickerModal = ref(false);
  const isLoading = ref(false);
  const error = ref(false);

  const roomItems = computed(() =>
    (listing.value?.rooms ?? []).map((room) => ({ label: room.name, value: room.id })),
  );

  const createCloseDates = async () => {
    const closedBy = authUser.value && authUser.value.role === 'ADMIN' ? 'ADMIN' : 'LANDLORD';
    if (!dateRange.value.start || !dateRange.value.end || !mainListingData.value) {
      return;
    }
    const closeDatesDTO: CloseDatesDTO = {
      checkIn: dateRange.value.start,
      checkOut: dateRange.value.end,
      listingId: mainListingData.value.id,
      closedBy: closedBy,
      comment: comment.value ?? undefined,
      roomId: chosenRoomId.value ?? undefined,
    };
    try {
      isLoading.value = true;
      await apiFetch('/api/bookings/closed-dates/create', {
        method: 'POST',
        body: closeDatesDTO,
      });
      await refreshNuxtData('closed-dates');
      isLoading.value = false;
      comment.value = null;
      dateRange.value.start = null;
      dateRange.value.end = null;
      isOpen.value = false;
    } catch {
      error.value = true;
    }
  };
</script>

<template>
  <AppModal v-model:open="isOpen" title="Добавить даты закрытия" modal-class="max-w-[500px]">
        <div class="space-y-4">
          <button
            type="button"
            class="mb-4 flex w-full cursor-pointer items-center gap-4 rounded-xl bg-neutral-200 px-4 py-2"
            @click="datePickerModal = true"
          >
            <UIcon name="i-lucide-calendar" class="size-[22px]" />
            <span v-if="dateRange.start && dateRange.end">
              {{ formatDate(dateRange.start) }} - {{ formatDate(dateRange.end) }}
            </span>
            <span v-else>Выберите даты проживания</span>
          </button>
          <DateRangePickModal v-model:range="dateRange" v-model:is-open="datePickerModal" />

          <UFormField label="Комментарий (необязательно)">
            <UTextarea
              :model-value="comment ?? undefined"
              :rows="3"
              @update:model-value="comment = $event == null ? null : String($event)"
            />
          </UFormField>

          <UFormField v-if="listing?.isHotelType" label="Выберите номер" required>
            <USelect
              :model-value="chosenRoomId ?? undefined"
              :items="roomItems"
              @update:model-value="chosenRoomId = $event == null ? null : Number($event)"
              value-key="value"
              label-key="label"
            />
          </UFormField>
        </div>

        <UButton class="mt-4" color="primary" :loading="isLoading" @click="createCloseDates">
          Создать
        </UButton>
        <UAlert v-if="error" color="error" variant="subtle" class="mt-4" description="Что-то пошло не так" />
  </AppModal>
</template>