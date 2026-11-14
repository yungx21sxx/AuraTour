<script setup lang="ts">
  import { mdiCalendarMonthOutline, mdiClose } from '@mdi/js';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import { formatDate } from '~/common/lib/listing/dates';
  import DateRangePickModal from '~/common/ui/base/DateRangePickModal.vue';
  import type { CloseDatesDTO } from '#shared/types/dto/booking.dto';
  import { apiFetch } from '~/common/api/client';

  const { listing, mainListingData } = useListing();
  const authUser = useAuthUser();
  const { isMobile } = useDevice();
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
    } catch (e) {
      error.value = true;
    }
  };
</script>

<template>
  <v-dialog v-model="isOpen" :fullscreen="isMobile" max-width="500px">
    <v-card>
      <v-toolbar>
        <v-btn :icon="mdiClose" @click="isOpen = false"></v-btn>
        <v-toolbar-title>Добавить даты закрытия</v-toolbar-title>
      </v-toolbar>
      <v-card-text>
        <div
          class="bg-md3-surfaceVariant py-2 px-4 mb-4 flex items-center gap-4 rounded-xl"
          @click="datePickerModal = true"
        >
          <v-icon :icon="mdiCalendarMonthOutline"></v-icon>
          <span v-if="dateRange.start && dateRange.end"
            >{{ formatDate(dateRange.start) }} - {{ formatDate(dateRange.end) }}</span
          >
          <span v-else>Выберите даты проживания</span>
        </div>
        <DateRangePickModal v-model:range="dateRange" v-model:is-open="datePickerModal" />
        <v-textarea v-model="comment" label="Комментарий (необязательно)" />
        <v-select
          v-if="listing?.isHotelType"
          v-model="chosenRoomId"
          :items="listing?.rooms ?? []"
          item-title="name"
          item-value="id"
          label="Выберите номер"
          required
        ></v-select>
      </v-card-text>
      <v-card-actions>
        <v-btn color="primary" @click="createCloseDates">Создать</v-btn>
      </v-card-actions>
      <v-alert v-if="error" type="error">Что-то пошло не так</v-alert>
    </v-card>
  </v-dialog>
</template>

<style scoped lang="scss"></style>
