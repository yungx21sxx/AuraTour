<script setup lang="ts">
import type { PricePeriodCreateDTO } from '#shared/types/dto/listing-create.dto'

defineProps<{
  preview?: boolean
}>()

const pricePeriods = defineModel<PricePeriodCreateDTO[]>({
  required: true
})

interface PeriodDraft {
  startDay: number | null
  endDay: number | null
  startMonth: number | null
  endMonth: number | null
  price: number | null
}

const currentDatesRange = ref<PeriodDraft>({
  startDay: null,
  endDay: null,
  startMonth: null,
  endMonth: null,
  price: null
})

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
  { index: 12, label: 'Декабрь' }
]

const monthItems = months.map(month => ({
  label: month.label,
  value: month.index
}))

const wholeMonth = ref(false)
const selectedMonth = ref<number | null>(null)

function getDaysInMonth(month: number) {
  return new Date(new Date().getFullYear(), month, 0).getDate()
}

function isOverlapping(period1: PricePeriodCreateDTO, period2: PricePeriodCreateDTO) {
  const toDays = (day: number, month: number) => (month - 1) * 31 + day

  const p1Start = toDays(period1.startDay, period1.startMonth)
  const p1End = toDays(period1.endDay, period1.endMonth)
  const p2Start = toDays(period2.startDay, period2.startMonth)
  const p2End = toDays(period2.endDay, period2.endMonth)

  // Проверяем пересечения
  return (
    (p1Start <= p2End && p1End >= p2Start) // Пересечение
    || (p2Start <= p1End && p2End >= p1Start) // Один внутри другого
  )
}

function checkOverlappingRanges(ranges: PricePeriodCreateDTO[]) {
  for (let i = 0; i < ranges.length; i++) {
    for (let j = i + 1; j < ranges.length; j++) {
      const currentPeriod = ranges[i]
      const nextPeriod = ranges[j]

      if (!currentPeriod || !nextPeriod) {
        continue
      }

      if (isOverlapping(currentPeriod, nextPeriod)) {
        return true // Есть пересечения
      }
    }
  }
  return false // Нет пересечений
}

function isValidPeriod(period: PricePeriodCreateDTO) {
  const toDays = (day: number, month: number) => (month - 1) * 31 + day

  const start = toDays(period.startDay, period.startMonth)
  const end = toDays(period.endDay, period.endMonth)

  return start <= end
}
function createPricePeriod() {
  formError.value = null

  if (!currentDatesRange.value.price) {
    fail('Введите цену за ночь')
    return
  }

  let nextPeriod: PricePeriodCreateDTO

  if (wholeMonth.value) {
    if (!selectedMonth.value) {
      fail('Выберите месяц')
      return
    }

    nextPeriod = {
      price: currentDatesRange.value.price,
      startDay: 1,
      endDay: getDaysInMonth(selectedMonth.value),
      startMonth: selectedMonth.value,
      endMonth: selectedMonth.value
    }
  } else {
    if (
      !currentDatesRange.value.startDay
      || !currentDatesRange.value.startMonth
      || !currentDatesRange.value.endDay
      || !currentDatesRange.value.endMonth
    ) {
      fail('Выберите даты начала и конца')
      return
    }

    nextPeriod = {
      price: currentDatesRange.value.price,
      startDay: currentDatesRange.value.startDay,
      endDay: currentDatesRange.value.endDay,
      startMonth: currentDatesRange.value.startMonth,
      endMonth: currentDatesRange.value.endMonth
    }
  }

  if (!isValidPeriod(nextPeriod)) {
    fail('Дата конца раньше даты начала')
    return
  }

  if (checkOverlappingRanges([...pricePeriods.value, nextPeriod])) {
    fail('Этот период пересекается с уже добавленным')
    return
  }

  pricePeriods.value.push(nextPeriod)

  currentDatesRange.value = {
    startDay: null,
    endDay: null,
    startMonth: null,
    endMonth: null,
    price: null
  }
  selectedMonth.value = null
}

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
    'декабря'
  ]

  if (month < 1 || month > 12) {
    return 'Некорректный номер месяца'
  }

  const daysInMonth = new Date(new Date().getFullYear(), month, 0).getDate()
  if (day < 1 || day > daysInMonth) {
    return 'Некорректная дата'
  }

  return `${day} ${months[month - 1]}`
}

const tab = ref(1)
const jsonDateInput = ref<string | null>(null)
const formError = ref<string | null>(null)
const errorEl = useTemplateRef<HTMLElement>('errorEl')

const periodTabs = [
  { label: 'Ручной ввод', value: 1 },
  { label: 'JSON', value: 2 }
]

const jsonSample = '[{ "startDay": 1, "endDay": 15, "startMonth": 6, "endMonth": 6, "price": 4500 }]'

watch(tab, () => {
  formError.value = null
})

function fail(message: string) {
  formError.value = message
  nextTick(() => {
    errorEl.value?.focus()
  })
}

function createPeriodsFromJson() {
  formError.value = null

  if (!jsonDateInput.value) {
    fail('Вставьте JSON с периодами')
    return
  }

  try {
    const parsed: unknown = JSON.parse(jsonDateInput.value)
    if (!Array.isArray(parsed)) {
      throw new Error('Данные не являются массивом')
    }
    for (const period of parsed) {
      if (
        typeof period !== 'object'
        || period === null
        || typeof period.startDay !== 'number'
        || typeof period.startMonth !== 'number'
        || typeof period.endDay !== 'number'
        || typeof period.endMonth !== 'number'
        || typeof period.price !== 'number'
      ) {
        throw new Error('Некорректные данные')
      }

      const parsedPeriod: PricePeriodCreateDTO = {
        startDay: period.startDay,
        startMonth: period.startMonth,
        endDay: period.endDay,
        endMonth: period.endMonth,
        price: period.price
      }

      if (!isValidPeriod(parsedPeriod)) {
        throw new Error(
          `Некорректные даты, ${formatDate(parsedPeriod.startDay, parsedPeriod.startMonth)} - ${formatDate(parsedPeriod.endDay, parsedPeriod.endMonth)}`
        )
      }
      if (checkOverlappingRanges([...pricePeriods.value, parsedPeriod])) {
        throw new Error('Периоды пересекаются')
      }

      pricePeriods.value.push(parsedPeriod)
    }
  } catch (error) {
    fail(error instanceof Error ? error.message : 'Некорректный JSON')
  }

  jsonDateInput.value = null
}
</script>

<template>
  <section class="flex w-full min-w-0 flex-col gap-4">
    <UTabs v-model="tab" :content="false" :items="periodTabs" />

    <form
      v-if="tab === 1"
      class="flex flex-col gap-4 rounded-xl bg-neutral-50 p-4"
      @submit.prevent="createPricePeriod"
    >
      <USwitch v-model="wholeMonth" color="primary" label="Весь месяц" />

      <UFormField v-if="wholeMonth" label="Месяц">
        <USelect
          :model-value="selectedMonth ?? undefined"
          class="w-full"
          :items="monthItems"
          value-key="value"
          label-key="label"
          @update:model-value="selectedMonth = $event == null ? null : Number($event)"
        />
      </UFormField>

      <div v-else class="flex flex-col gap-4">
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <UFormField label="Число начала" class="min-w-0">
            <UInputNumber v-model="currentDatesRange.startDay" class="w-full" :min="1" :max="31" />
          </UFormField>
          <UFormField label="Месяц начала" class="min-w-0">
            <USelect
              :model-value="currentDatesRange.startMonth ?? undefined"
              class="w-full"
              :items="monthItems"
              value-key="value"
              label-key="label"
              @update:model-value="currentDatesRange.startMonth = $event == null ? null : Number($event)"
            />
          </UFormField>
        </div>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <UFormField label="Число конца" class="min-w-0">
            <UInputNumber v-model="currentDatesRange.endDay" class="w-full" :min="1" :max="31" />
          </UFormField>
          <UFormField label="Месяц конца" class="min-w-0">
            <USelect
              :model-value="currentDatesRange.endMonth ?? undefined"
              class="w-full"
              :items="monthItems"
              value-key="value"
              label-key="label"
              @update:model-value="currentDatesRange.endMonth = $event == null ? null : Number($event)"
            />
          </UFormField>
        </div>
      </div>

      <UFormField label="Цена за ночь, руб." class="min-w-0 sm:max-w-xs">
        <UInputNumber v-model="currentDatesRange.price" class="w-full" :min="1" />
      </UFormField>
      <div>
        <UButton type="submit">
          Добавить период
        </UButton>
      </div>

      <div v-if="formError" ref="errorEl" tabindex="-1" class="outline-none">
        <UAlert color="error" variant="subtle" :description="formError" />
      </div>
    </form>

    <form
      v-else
      class="flex flex-col gap-4 rounded-xl bg-neutral-50 p-4"
      @submit.prevent="createPeriodsFromJson"
    >
      <UAlert
        color="neutral"
        variant="subtle"
        title="Формат"
        :description="jsonSample"
      />
      <UTextarea
        :model-value="jsonDateInput ?? undefined"
        class="w-full"
        :rows="6"
        placeholder="Вставьте JSON"
        @update:model-value="jsonDateInput = $event == null ? null : String($event)"
      />
      <div>
        <UButton type="submit">
          Создать периоды
        </UButton>
      </div>
      <div v-if="formError" ref="errorEl" tabindex="-1" class="outline-none">
        <UAlert color="error" variant="subtle" :description="formError" />
      </div>
    </form>

    <div
      v-if="pricePeriods.length === 0"
      class="rounded-xl border border-dashed border-neutral-300 px-4 py-6 text-center text-sm text-secondary-500"
    >
      Периодов пока нет
    </div>

    <ul v-else class="flex flex-col gap-2">
      <li
        v-for="(pricePeriod, index) in pricePeriods"
        :key="`${pricePeriod.startDay}-${pricePeriod.startMonth}-${index}`"
        class="flex items-center gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3"
      >
        <UIcon name="i-lucide-calendar" class="size-5 shrink-0 text-secondary-500" />
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-medium text-secondary-900">
            {{ formatDate(pricePeriod.startDay, pricePeriod.startMonth) }}
            —
            {{ formatDate(pricePeriod.endDay, pricePeriod.endMonth) }}
          </p>
          <p class="text-sm text-secondary-500">
            {{ pricePeriod.price.toLocaleString('ru-RU') }} руб. за ночь
          </p>
        </div>
        <UButton
          type="button"
          variant="ghost"
          color="neutral"
          square
          size="sm"
          aria-label="Удалить период"
          @click="pricePeriods.splice(index, 1)"
        >
          <UIcon name="i-lucide-x" class="size-4" />
        </UButton>
      </li>
    </ul>
  </section>
</template>
