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
    <v-radio-group v-model="roomId" hide-details color="primary" density="compact">
      <div
        v-for="room in rooms"
        :key="room.id"
        class="mb-1.5 rounded-xl border px-2 py-1 transition-colors"
        :class="
          roomId === room.id
            ? 'border-md3-primary bg-md3-primaryContainer'
            : 'border-md3-outlineVariant bg-white'
        "
      >
        <v-radio :value="room.id" class="!flex-none" density="compact">
          <template #label>
            <span class="min-w-0">
              <span class="block font-semibold text-slate-900">{{ room.name }}</span>
              <span v-if="room.meta" class="mt-1 block text-sm text-slate-500">{{
                room.meta
              }}</span>
            </span>
          </template>
        </v-radio>
      </div>
    </v-radio-group>
  </div>
</template>
