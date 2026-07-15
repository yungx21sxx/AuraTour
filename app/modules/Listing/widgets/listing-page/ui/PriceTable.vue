<script setup lang="ts">
  import type { PropType } from 'vue';
  import type { IRoomResponse } from '~/modules/Listing/entities/listing/model/response.types';

  const props = defineProps({
    rooms: {
      type: Array as PropType<IRoomResponse[]>,
      required: true,
      default: () => [],
    },
  });

  const currentYear = new Date().getFullYear();
  const months = [
    'Январь',
    'Февраль',
    'Март',
    'Апрель',
    'Май',
    'Июнь',
    'Июль',
    'Август',
    'Сентябрь',
    'Октябрь',
    'Ноябрь',
    'Декабрь',
  ];

  const getPriceForMonth = (room: IRoomResponse, targetMonth: number) => {
    const periods = room.pricePeriods.filter((period) => {
      const periodStart = new Date(currentYear, period.startMonth - 1, period.startDay);
      const periodEnd = new Date(currentYear, period.endMonth - 1, period.endDay);
      const monthStart = new Date(currentYear, targetMonth, 1);
      const monthEnd = new Date(currentYear, targetMonth + 1, 0);

      return periodStart <= monthEnd && periodEnd >= monthStart;
    });

    if (!periods.length) return '-';

    return Math.min(...periods.map((period) => period.price)).toLocaleString('ru-RU');
  };
</script>

<template>
  <v-table>
    <thead>
      <tr>
        <th class="text-left">Номер</th>
        <th v-for="(month, monthIndex) in months" :key="month" class="text-center">
          {{ month }} {{ currentYear }}
        </th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="room in props.rooms" :key="room.id">
        <td class="font-weight-bold text-left pa-4">
          {{ room.name }}
        </td>
        <td
          v-for="(month, monthIndex) in months"
          :key="`${room.id}-${month}`"
          class="text-center pa-4"
        >
          {{ getPriceForMonth(room, monthIndex) }}
        </td>
      </tr>
    </tbody>
  </v-table>
</template>

<style scoped>
  td {
    min-width: 120px;
  }
</style>
