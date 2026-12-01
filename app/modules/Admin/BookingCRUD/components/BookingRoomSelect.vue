<script setup lang="ts">
  import type { BookingRoomOption } from '~/modules/Admin/BookingCRUD/composables/useBookingCrud';

  defineProps<{
    rooms: BookingRoomOption[];
  }>();

  const roomId = defineModel<number | null>({ required: true });
</script>

<template>
  <div>
    <div class="mb-2 text-base font-semibold text-slate-900">Номер</div>
    <div class="flex flex-col gap-1.5" role="radiogroup" aria-label="Номер">
      <label
        v-for="room in rooms"
        :key="room.id"
        class="flex cursor-pointer items-start gap-2 rounded-xl border px-3 py-2 transition-colors"
        :class="
          roomId === room.id
            ? 'border-primary-700 bg-primary-100 ring-2 ring-primary-700'
            : 'border-neutral-300 bg-white'
        "
      >
        <input
          v-model="roomId"
          class="mt-1 size-4 shrink-0 accent-primary-700"
          type="radio"
          name="admin-booking-room"
          :value="room.id"
        />
        <span class="min-w-0">
          <span class="block font-semibold text-slate-900">{{ room.name }}</span>
          <span v-if="room.meta" class="mt-1 block text-sm text-slate-500">{{ room.meta }}</span>
        </span>
      </label>
    </div>
  </div>
</template>
