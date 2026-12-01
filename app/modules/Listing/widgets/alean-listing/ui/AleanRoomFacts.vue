<script setup lang="ts">
  import type { RoomCategory } from '#shared/types/response/alean.response';
  import InfoRow from '../../listing-page/ui/InfoRow.vue';
  import ContentTree from './ContentTree.vue';

  defineProps<{
    room: RoomCategory;
  }>();
</script>

<template>
  <div class="mt-6">
    <InfoRow label="Тип номера" :value="room.RoomTypeName" />
    <InfoRow label="Доп. место" :value="room.ExtSeatKind" />
    <InfoRow label="Кол-во осн. мест" :value="room.BaseSeatQuantity" />
    <InfoRow label="Кол-во доп. мест" :value="room.ExtSeatQuantity" />
    <InfoRow v-if="room.RoomArea" label="Площадь" :value="`${room.RoomArea} м²`" />
    <ContentTree v-if="room.InteriorList" :list="room.InteriorList" />
  </div>
</template>
