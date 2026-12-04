<script setup lang="ts">
defineProps<{
  cityItems: { label: string, value: number }[]
  sourceItems: { label: string, value: 'MANUAL' | 'ALEAN' }[]
  managerItems: { label: string, value: number | 'none' }[]
  housingTypeItems: { label: string, value: number }[]
  pricePeriodItems: { label: string, value: 'with' | 'without' }[]
  hasFilters: boolean
}>()

const emit = defineEmits<{
  reset: []
}>()
const cityId = defineModel<number | null>('cityId', { required: true })
const sourceType = defineModel<'MANUAL' | 'ALEAN' | null>('sourceType', { required: true })
const managerId = defineModel<number | 'none' | null>('managerId', { required: true })
const housingTypeId = defineModel<number | null>('housingTypeId', { required: true })
const pricePeriods = defineModel<'with' | 'without' | null>('pricePeriods', { required: true })
</script>

<template>
  <div>
    <div v-if="hasFilters" class="mb-4 flex justify-end">
      <UButton
        color="neutral"
        variant="ghost"
        size="xs"
        @click="emit('reset')"
      >
        Сбросить
      </UButton>
    </div>

    <div class="flex flex-col gap-3">
      <UFormField label="Город">
        <USelectMenu
          :model-value="cityId ?? undefined"
          :items="cityItems"
          value-key="value"
          label-key="label"
          clear
          class="w-full"
          @update:model-value="cityId = $event ?? null"
        />
      </UFormField>
      <UFormField label="Тип объекта">
        <USelectMenu
          :model-value="sourceType ?? undefined"
          :items="sourceItems"
          value-key="value"
          label-key="label"
          :search-input="false"
          clear
          class="w-full"
          @update:model-value="sourceType = $event === 'MANUAL' || $event === 'ALEAN' ? $event : null"
        />
      </UFormField>
      <UFormField label="Менеджер">
        <USelectMenu
          :model-value="managerId ?? undefined"
          :items="managerItems"
          value-key="value"
          label-key="label"
          :search-input="false"
          clear
          class="w-full"
          @update:model-value="managerId = $event ?? null"
        />
      </UFormField>
      <UFormField label="Тип жилья">
        <USelectMenu
          :model-value="housingTypeId ?? undefined"
          :items="housingTypeItems"
          value-key="value"
          label-key="label"
          :search-input="false"
          clear
          class="w-full"
          @update:model-value="housingTypeId = $event ?? null"
        />
      </UFormField>
      <UFormField label="Периоды цен">
        <USelectMenu
          :model-value="pricePeriods ?? undefined"
          :items="pricePeriodItems"
          value-key="value"
          label-key="label"
          :search-input="false"
          clear
          class="w-full"
          @update:model-value="pricePeriods = $event === 'with' || $event === 'without' ? $event : null"
        />
      </UFormField>
    </div>
  </div>
</template>
