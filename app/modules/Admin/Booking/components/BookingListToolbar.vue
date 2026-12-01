<script setup lang="ts">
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
    <div class="flex gap-2">
      <UButton
        type="button"
        color="primary"
        :variant="view === 'table' ? 'solid' : 'outline'"
        @click="view = 'table'"
      >
        Таблица
      </UButton>
      <UButton
        type="button"
        color="primary"
        :variant="view === 'cards' ? 'solid' : 'outline'"
        @click="view = 'cards'"
      >
        Карточки
      </UButton>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <UButton color="primary" variant="solid" to="/admin/bookings/create">
        <template #leading>
          <UIcon name="i-lucide-plus" class="size-5" />
        </template>
        Создать бронь
      </UButton>
      <UButton variant="outline" color="primary" type="button" @click="emit('openFilters')">
        <template #leading>
          <UIcon name="i-lucide-funnel" class="size-5" />
        </template>
        {{ filtersOpen ? 'Свернуть фильтры' : 'Фильтры' }}
        <UBadge
          v-if="activeFilterCount"
          :label="activeFilterCount"
          color="primary"
          variant="solid"
          size="sm"
          class="ml-2"
        />
      </UButton>
    </div>
  </div>
</template>
