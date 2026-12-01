<script setup lang="ts">
  import AppModal from '~/common/ui/base/AppModal.vue';
    import { DatePicker } from 'v-calendar';
  import useBooking from '~/modules/Booking/composables/useBooking';
  
  const { isMobileOrTablet } = useDevice();
  interface IDateRange {
    start: Date | null;
    end: Date | null;
  }

  type CalendarRangeModel =
    | {
        start: Date;
        end: Date;
      }
    | undefined;

  const { beautifyDate } = useBooking();

  const range = defineModel<IDateRange>('range', { required: true });
  const isOpen = defineModel<boolean>('isOpen', { required: true });
  const calendarRange = computed<CalendarRangeModel>({
    get: () => {
      if (!range.value.start || !range.value.end) {
        return undefined;
      }

      return {
        start: range.value.start,
        end: range.value.end,
      };
    },
    set: (value) => {
      const nextRange =
        value && typeof value === 'object' && 'start' in value && 'end' in value ? value : null;

      range.value = {
        start: nextRange?.start ? new Date(nextRange.start) : null,
        end: nextRange?.end ? new Date(nextRange.end) : null,
      };
    },
  });
</script>

<template>
  <AppModal
    v-model:open="isOpen"
    title="Выберите даты"
    :mode="isMobileOrTablet ? 'drawer' : 'modal'"
    modal-class="max-w-[600px]"
  >
          <p v-if="range.start && range.end" class="m-0 text-sm text-secondary-500">
            {{ beautifyDate(range.start) }} — {{ beautifyDate(range.end) }}
          </p>
          <div class="modal__date">
            <DatePicker
              v-model.range="calendarRange"
              expanded
              :rows="isMobileOrTablet ? 1 : 1"
              :columns="isMobileOrTablet ? 1 : 2"
            />
          </div>
    <template #footer>
      <UButton color="primary" block @click="isOpen = false">Сохранить</UButton>
    </template>
  </AppModal>
</template>

<style scoped lang="scss">
  .header__title {
    display: flex;
    align-items: center;
    gap: 32px;
  }

  .header__dates {
    margin-top: 8px;
    margin-bottom: 16px;
  }

  .modal_mobile {
    .modal__date {
      max-height: calc(100svh - 16px - 116px - 85px);
      overflow-y: scroll;
    }
  }

  .modal__footer {
    max-width: 400px;
    width: 100%;
    margin: 16px auto;
    display: block;
  }
</style>