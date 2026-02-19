<script setup lang="ts">
  import { mdiArrowLeftCircleOutline } from '@mdi/js';
  import { DatePicker as VCalendarDatePicker } from 'v-calendar';
  import { useBookingQueryUtils } from '~/modules/Booking/composables/useBookingQueryUtils';
  import useAppTheme from '~/modules/Common/useAppTheme';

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

  const localModelValue = computed({
    get: () => props.modelValue,
    set: (value: boolean) => emit('update:modelValue', value),
  });

  // Приводим модель диапазона к типу any, чтобы удовлетворить типизацию v-calendar
  // и позволить значениям быть null до выбора пользователем
  const range = ref<any>({
    start: props.dateFrom ?? null,
    end: props.dateTo ?? null,
  });

  const error = ref(false);
  const calendarReady = ref(!isMobile.value);
  const calendarDelayTimer = ref<ReturnType<typeof setTimeout> | null>(null);

  // Обновляем range при изменении пропсов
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

    // на десктопе можно позволить v-calendar самому
    return undefined;
  });

  const { theme } = useAppTheme();
  const today = new Date();

  const maxDate = new Date();
  maxDate.setFullYear(today.getFullYear() + 1);

  const datePickerComponent = computed(() =>
    isMobile.value ? AsyncDatePicker : VCalendarDatePicker,
  );

  watch(
    () => [localModelValue.value, isMobile.value],
    ([isOpen, isMobile]) => {
      if (calendarDelayTimer.value) {
        clearTimeout(calendarDelayTimer.value);
        calendarDelayTimer.value = null;
      }
      if (!isMobile) {
        calendarReady.value = true;
        return;
      }
      calendarReady.value = false;
      calendarDelayTimer.value = setTimeout(() => {
        calendarReady.value = Boolean(isOpen);
        calendarDelayTimer.value = null;
      }, 250);
    },
    { immediate: true },
  );
</script>

<template>
  <v-dialog v-model="localModelValue" :fullscreen="isMobile" width="600px">
    <v-card>
      <v-card-item>
        <div
          :class="[
            'modal',
            {
              modal_desktop: !isMobile,
              modal_mobile: isMobile,
            },
          ]"
        >
          <div class="modal__header header">
            <div class="header__title">
              <v-btn
                :icon="mdiArrowLeftCircleOutline"
                variant="tonal"
                @click="localModelValue = false"
              />
              <h3>Выберите даты</h3>
            </div>
            <div v-if="!range.start && !range.end" class="header__dates dates">
              <h2 class="header__date">Заезд</h2>
              <p>Введите даты поездки чтобы увидеть цены</p>
            </div>
            <div v-else class="header__dates">
              <h2 class="header__date">
                {{ beautifyDate(range.start || new Date()) }} -
                {{ beautifyDate(range.end || new Date()) }}
              </h2>
              <p>
                {{ calculateDaysBetweenDates(range.start || new Date(), range.end || new Date()) }}
              </p>
            </div>
          </div>

          <div class="modal__date">
            <Suspense>
              <template #default>
                <component
                  :is="datePickerComponent"
                  v-if="calendarReady"
                  v-model.range="range"
                  transparent
                  :is-dark="theme === 'dark'"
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

          <v-alert v-if="error" type="error" class="mb-4">
            Пожалуйста, выберите даты заезда и выезда
          </v-alert>

          <v-btn v-if="calendarReady" class="modal__footer" @click="save">Сохранить</v-btn>
        </div>
      </v-card-item>
    </v-card>
  </v-dialog>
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
