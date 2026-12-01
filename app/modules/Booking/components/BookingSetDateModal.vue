<script setup lang="ts">
      import { DatePicker as VCalendarDatePicker } from 'v-calendar';
  import { useBookingQueryUtils } from '~/modules/Booking/composables/useBookingQueryUtils';
  import AppModal from '~/common/ui/base/AppModal.vue';

  const AsyncDatePicker = defineAsyncComponent(() =>
    import('v-calendar').then((m) => m.DatePicker),
  );

  interface Props {
    modelValue: boolean;
    dateFrom: Date | null;
    dateTo: Date | null;
  }

  interface Emits {
    (e: 'update:modelValue', value: boolean): void;
    (e: 'save', dates: { from: Date; to: Date }): void;
  }

  const props = defineProps<Props>();
  const emit = defineEmits<Emits>();

  const { isMobileOrTablet } = useDevice();
  const isMobile = computed(() => Boolean(isMobileOrTablet));
  const { beautifyDate, calculateDaysBetweenDates } = useBookingQueryUtils();

  const isOpen = computed({
    get: () => props.modelValue,
    set: (value: boolean) => emit('update:modelValue', value),
  });

  const range = ref<any>({
    start: props.dateFrom ?? null,
    end: props.dateTo ?? null,
  });

  const error = ref(false);
  const calendarReady = ref(!isMobile.value);
  const calendarDelayTimer = ref<ReturnType<typeof setTimeout> | null>(null);

  watch(
    () => [props.dateFrom, props.dateTo],
    ([newFrom, newTo]) => {
      range.value = {
        start: newFrom ?? null,
        end: newTo ?? null,
      };
    },
  );

  function save() {
    if (!range.value.start || !range.value.end) {
      error.value = true;
      return;
    }
    error.value = false;
    emit('save', {
      from: range.value.start,
      to: range.value.end,
    });
    emit('update:modelValue', false);
  }

  const initialPage = computed(() => {
    if (isMobile.value) {
      const now = new Date();
      return {
        month: now.getMonth() + 1,
        year: now.getFullYear(),
      };
    }

    return undefined;
  });

  const today = new Date();

  const maxDate = new Date();
  maxDate.setFullYear(today.getFullYear() + 1);

  const datePickerComponent = computed(() =>
    isMobile.value ? AsyncDatePicker : VCalendarDatePicker,
  );

  watch(
    () => [isOpen.value, isMobile.value],
    ([open, mobile]) => {
      if (calendarDelayTimer.value) {
        clearTimeout(calendarDelayTimer.value);
        calendarDelayTimer.value = null;
      }
      if (!mobile) {
        calendarReady.value = true;
        return;
      }
      calendarReady.value = false;
      calendarDelayTimer.value = setTimeout(() => {
        calendarReady.value = Boolean(open);
        calendarDelayTimer.value = null;
      }, 250);
    },
    { immediate: true },
  );
</script>

<template>
  <AppModal v-model:open="isOpen" title="Выберите даты" modal-class="max-w-[600px]">
    <div v-if="!range.start && !range.end" class="mb-4">
      <p class="m-0 text-sm text-secondary-500">Введите даты поездки чтобы увидеть цены</p>
    </div>
    <div v-else class="mb-4">
      <p class="m-0 text-base font-semibold text-secondary-900">
        {{ beautifyDate(range.start || new Date()) }} -
        {{ beautifyDate(range.end || new Date()) }}
      </p>
      <p class="m-0 mt-1 text-sm text-secondary-500">
        {{ calculateDaysBetweenDates(range.start || new Date(), range.end || new Date()) }}
      </p>
    </div>

    <div :class="isMobile ? 'max-h-[60vh] overflow-y-auto' : ''">
      <Suspense>
        <template #default>
          <component
            :is="datePickerComponent"
            v-if="calendarReady"
            v-model.range="range"
            transparent
            :min-date="today"
            :max-date="maxDate"
            :initial-page="initialPage"
            expanded
            :rows="isMobileOrTablet ? 12 : 1"
            :columns="isMobileOrTablet ? 1 : 2"
            :nav-visibility="isMobileOrTablet ? 'hidden' : 'visible'"
          />
        </template>
        <template #fallback>
          <div class="min-h-[270px]" />
        </template>
      </Suspense>
    </div>

    <UAlert
      v-if="error"
      color="error"
      variant="soft"
      title="Пожалуйста, выберите даты заезда и выезда"
      class="mt-4"
    />

    <template #footer>
      <UButton v-if="calendarReady" color="primary" block class="rounded-full" @click="save">
        Сохранить
      </UButton>
    </template>
  </AppModal>
</template>
