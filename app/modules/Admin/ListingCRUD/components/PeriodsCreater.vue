<script setup lang="ts">
  import type { PricePeriodCreateDTO } from '#shared/types/dto/listing-create.dto';
    import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
    defineProps<{
    preview?: boolean;
  }>();

  const pricePeriods = defineModel<PricePeriodCreateDTO[]>({
    required: true,
  });

  type PeriodDraft = {
    startDay: number | null;
    endDay: number | null;
    startMonth: number | null;
    endMonth: number | null;
    price: number | null;
  };

  const currentDatesRange = ref<PeriodDraft>({
    startDay: null,
    endDay: null,
    startMonth: null,
    endMonth: null,
    price: null,
  });

  const months = [
    { index: 1, label: 'Январь' },
    { index: 2, label: 'Февраль' },
    { index: 3, label: 'Март' },
    { index: 4, label: 'Апрель' },
    { index: 5, label: 'Май' },
    { index: 6, label: 'Июнь' },
    { index: 7, label: 'Июль' },
    { index: 8, label: 'Август' },
    { index: 9, label: 'Сентябрь' },
    { index: 10, label: 'Октябрь' },
    { index: 11, label: 'Ноябрь' },
    { index: 12, label: 'Декабрь' },
  ];

  const monthItems = months.map((month) => ({
    label: month.label,
    value: month.index,
  }));

  const wholeMonth = ref(false);
  const selectedMonth = ref<number | null>(null);

  function getDaysInMonth(month: number) {
    return new Date(new Date().getFullYear(), month, 0).getDate();
  }

  function isOverlapping(period1: PricePeriodCreateDTO, period2: PricePeriodCreateDTO) {
    const toDays = (day: number, month: number) => (month - 1) * 31 + day;

    const p1Start = toDays(period1.startDay, period1.startMonth);
    const p1End = toDays(period1.endDay, period1.endMonth);
    const p2Start = toDays(period2.startDay, period2.startMonth);
    const p2End = toDays(period2.endDay, period2.endMonth);

    // Проверяем пересечения
    return (
      (p1Start <= p2End && p1End >= p2Start) || // Пересечение
      (p2Start <= p1End && p2End >= p1Start) // Один внутри другого
    );
  }

  function checkOverlappingRanges(ranges: PricePeriodCreateDTO[]) {
    for (let i = 0; i < ranges.length; i++) {
      for (let j = i + 1; j < ranges.length; j++) {
        const currentPeriod = ranges[i];
        const nextPeriod = ranges[j];

        if (!currentPeriod || !nextPeriod) {
          continue;
        }

        if (isOverlapping(currentPeriod, nextPeriod)) {
          return true; // Есть пересечения
        }
      }
    }
    return false; // Нет пересечений
  }

  function isValidPeriod(period: PricePeriodCreateDTO) {
    const toDays = (day: number, month: number) => (month - 1) * 31 + day;

    const start = toDays(period.startDay, period.startMonth);
    const end = toDays(period.endDay, period.endMonth);

    return start <= end;
  }
  const createPricePeriod = () => {
    if (!currentDatesRange.value.price) {
      alert('Введите цену');
      return;
    }

    let nextPeriod: PricePeriodCreateDTO;

    if (wholeMonth.value) {
      if (!selectedMonth.value) {
        alert('Выберите месяц');
        return;
      }

      nextPeriod = {
        price: currentDatesRange.value.price,
        startDay: 1,
        endDay: getDaysInMonth(selectedMonth.value),
        startMonth: selectedMonth.value,
        endMonth: selectedMonth.value,
      };
    } else {
      if (
        !currentDatesRange.value.startDay ||
        !currentDatesRange.value.startMonth ||
        !currentDatesRange.value.endDay ||
        !currentDatesRange.value.endMonth
      ) {
        alert('Выберите даты');
        return;
      }

      nextPeriod = {
        price: currentDatesRange.value.price,
        startDay: currentDatesRange.value.startDay,
        endDay: currentDatesRange.value.endDay,
        startMonth: currentDatesRange.value.startMonth,
        endMonth: currentDatesRange.value.endMonth,
      };
    }

    if (!isValidPeriod(nextPeriod)) {
      alert('Некорректные даты');
      return;
    }

    if (checkOverlappingRanges([...pricePeriods.value, nextPeriod])) {
      alert('Периоды пересекаются');
      return;
    }

    pricePeriods.value.push(nextPeriod);

    currentDatesRange.value = {
      startDay: null,
      endDay: null,
      startMonth: null,
      endMonth: null,
      price: null,
    };
    selectedMonth.value = null;
  };

  function formatDate(day: number, month: number) {
    const months = [
      'января',
      'февраля',
      'марта',
      'апреля',
      'мая',
      'июня',
      'июля',
      'августа',
      'сентября',
      'октября',
      'ноября',
      'декабря',
    ];

    if (month < 1 || month > 12) {
      return 'Некорректный номер месяца';
    }

    const daysInMonth = new Date(new Date().getFullYear(), month, 0).getDate();
    if (day < 1 || day > daysInMonth) {
      return 'Некорректная дата';
    }

    return `${day} ${months[month - 1]}`;
  }

  const tab = ref(1);
  const jsonDateInput = ref<string | null>(null);

  const periodTabs = [
    { label: 'Ручной ввод', value: 1 },
    { label: 'JSON', value: 2 },
  ];

  const createPeriodsFromJson = () => {
    if (!jsonDateInput.value) {
      alert('Введите данные');
      return;
    }

    try {
      const parsed: unknown = JSON.parse(jsonDateInput.value);
      if (!Array.isArray(parsed)) {
        throw new Error('Данные не являются массивом');
      }
      for (const period of parsed) {
        if (
          typeof period !== 'object' ||
          period === null ||
          typeof period.startDay !== 'number' ||
          typeof period.startMonth !== 'number' ||
          typeof period.endDay !== 'number' ||
          typeof period.endMonth !== 'number' ||
          typeof period.price !== 'number'
        ) {
          throw new Error('Некорректные данные');
        }

        const parsedPeriod: PricePeriodCreateDTO = {
          startDay: period.startDay,
          startMonth: period.startMonth,
          endDay: period.endDay,
          endMonth: period.endMonth,
          price: period.price,
        };

        if (!isValidPeriod(parsedPeriod)) {
          throw new Error(
            `Некорректные даты, ${formatDate(parsedPeriod.startDay, parsedPeriod.startMonth)} - ${formatDate(parsedPeriod.endDay, parsedPeriod.endMonth)}`,
          );
        }
        if (checkOverlappingRanges([...pricePeriods.value, parsedPeriod])) {
          throw new Error('Периоды пересекаются');
        }

        pricePeriods.value.push(parsedPeriod);
      }
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : 'Некорректные данные');
    }

    jsonDateInput.value = null;
  };
</script>

<template>
  <section class="flex flex-col gap-3">
    <UTabs v-model="tab" :content="false" :items="periodTabs" />

    <div v-if="tab === 1">
      <USwitch v-model="wholeMonth" class="mt-4" color="primary" label="Весь месяц" />
      <template v-if="wholeMonth">
        <UFormField label="Месяц" class="mt-4 w-full">
          <USelect
            :model-value="selectedMonth ?? undefined"
            class="w-full"
            @update:model-value="selectedMonth = $event == null ? null : Number($event)"
            :items="monthItems"
            value-key="value"
            label-key="label"
          />
        </UFormField>
      </template>
      <template v-else>
        <div class="mt-4">
          <div class="mb-4 text-lg font-semibold leading-tight">Начало</div>
          <div class="flex gap-4 max-[500px]:flex-col max-[500px]:gap-0">
            <UFormField label="Число" class="w-full min-w-[150px] flex-1 max-[500px]:flex-none">
              <UInputNumber v-model="currentDatesRange.startDay" class="w-full" />
            </UFormField>
            <UFormField label="Месяц" class="w-full min-w-[150px] flex-1 max-[500px]:flex-none">
              <USelect
                :model-value="currentDatesRange.startMonth ?? undefined"
                class="w-full"
                @update:model-value="
                  currentDatesRange.startMonth = $event == null ? null : Number($event)
                "
                :items="monthItems"
                value-key="value"
                label-key="label"
              />
            </UFormField>
          </div>
        </div>
        <div>
          <div class="mb-4 text-lg font-semibold leading-tight">Конец</div>
          <div class="flex gap-4 max-[500px]:flex-col max-[500px]:gap-0">
            <UFormField label="Число" class="w-full min-w-[150px] flex-1 max-[500px]:flex-none">
              <UInputNumber v-model="currentDatesRange.endDay" class="w-full" />
            </UFormField>
            <UFormField label="Месяц" class="w-full min-w-[150px] flex-1 max-[500px]:flex-none">
              <USelect
                :model-value="currentDatesRange.endMonth ?? undefined"
                class="w-full"
                @update:model-value="
                  currentDatesRange.endMonth = $event == null ? null : Number($event)
                "
                :items="monthItems"
                value-key="value"
                label-key="label"
              />
            </UFormField>
          </div>
        </div>
      </template>
      <UFormField label="Цена" class="w-full">
        <UInputNumber v-model="currentDatesRange.price" class="w-full" />
      </UFormField>
      <BtnPrimary @click="createPricePeriod">Добавить период</BtnPrimary>
    </div>
    <div v-if="tab === 2">
      <p class="mt-4">Тип данных:</p>
      <code class="mt-4 mb-4">
        PricePeriod { startDay: number, endDay: number, startMonth: number, endMonth: number,
        price: number }
      </code>
      <UFormField class="w-full">
        <UTextarea
          :model-value="jsonDateInput ?? undefined"
          class="w-full"
          @update:model-value="jsonDateInput = $event == null ? null : String($event)"
        />
      </UFormField>
      <UButton type="button" @click="createPeriodsFromJson">Создать периоды</UButton>
    </div>

    <div class="mt-6 flex w-full flex-wrap gap-4">
      <div
        v-for="(pricePeriod, index) in pricePeriods"
        :key="`${pricePeriod.startDay}-${pricePeriod.startMonth}-${index}`"
        class="flex items-center gap-4 py-2"
      >
        <UIcon name="i-lucide-calendar" class="size-6" />
        <div>
          <div class="mb-1 text-lg font-semibold leading-tight">
            {{ formatDate(pricePeriod.startDay, pricePeriod.startMonth) }} -
            {{ formatDate(pricePeriod.endDay, pricePeriod.endMonth) }}
          </div>
          <div class="text-sm text-[#6a6d81]">
            {{ pricePeriod.price.toLocaleString() }} руб. за ночь
          </div>
        </div>
        <UButton
          type="button"
          class="mr-4"
          variant="ghost"
          square
          size="sm"
          aria-label="Удалить период"
          @click="pricePeriods.splice(index, 1)"
        >
          <UIcon name="i-lucide-x" class="size-4" />
        </UButton>
      </div>
    </div>
  </section>
</template>
