<script setup lang="ts">
  import { mdiFilterVariant, mdiPlus } from '@mdi/js';
  import type { BookingListView } from '~/modules/Admin/Booking/model/bookingList.types';

  defineProps<{
    activeFilterCount: number;
    filtersOpen: boolean;
  }>();

  const view = defineModel<BookingListView>('view', { required: true });

  const emit = defineEmits<{
    openFilters: [];
  }>();
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-3">
    <v-btn-toggle
      v-model="view"
      mandatory
      color="primary"
      density="comfortable"
      divided
      variant="outlined"
    >
      <v-btn value="table">Таблица</v-btn>
      <v-btn value="cards">Карточки</v-btn>
    </v-btn-toggle>

    <div class="flex flex-wrap items-center gap-2">
      <v-btn color="primary" variant="flat" to="/admin/bookings/create" :prepend-icon="mdiPlus">
        Создать бронь
      </v-btn>
      <v-btn
        variant="outlined"
        color="primary"
        :prepend-icon="mdiFilterVariant"
        @click="emit('openFilters')"
      >
        {{ filtersOpen ? 'Свернуть фильтры' : 'Фильтры' }}
        <v-badge
          v-if="activeFilterCount"
          :content="activeFilterCount"
          color="primary"
          inline
          class="ml-2"
        />
      </v-btn>
    </div>
  </div>
</template>
