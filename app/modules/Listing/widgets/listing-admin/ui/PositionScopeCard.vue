<script setup lang="ts">
import type { ListingPositionNeighbor } from '#shared/types/response/listing-position.response'

defineProps<{
  title: string
  description: string
  position: number | null
  currentPosition: number | null
  totalListings: number | null
  neighbors: {
    above: ListingPositionNeighbor[]
    below: ListingPositionNeighbor[]
  } | null
  previewLoading: boolean
  saveLoading: boolean
  previewError: boolean
  saveError: boolean
  saved: boolean
  changed: boolean
  valid: boolean
}>()

const emit = defineEmits<{
  'update:position': [value: number | string | null]
  'save': []
  'reset': []
}>()
</script>

<template>
  <section class="rounded-3xl border border-slate-200 bg-slate-50/70 p-4">
    <div class="mb-4">
      <h4 class="text-lg font-bold text-slate-900">
        {{ title }}
      </h4>
      <p class="mt-1 text-sm text-slate-500">
        {{ description }}
      </p>
    </div>

    <div class="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div class="rounded-2xl border border-amber-200 bg-amber-50/80 p-3">
        <div class="text-xs font-bold text-amber-800">
          Текущая позиция
        </div>
        <div class="text-2xl font-bold text-slate-900">
          {{ currentPosition ?? '...' }}
        </div>
      </div>
      <div class="rounded-2xl border border-sky-200 bg-sky-50/80 p-3">
        <div class="text-xs font-bold text-sky-800">
          Объектов в списке
        </div>
        <div class="text-2xl font-bold text-slate-900">
          {{ totalListings ?? '...' }}
        </div>
      </div>
    </div>

    <UFormField label="Новая позиция" class="mb-3 w-full">
      <UInput
        :model-value="position"
        type="number"
        :min="1"
        :max="totalListings ?? undefined"
        :loading="previewLoading"
        class="w-full"
        @update:model-value="emit('update:position', $event)"
      />
    </UFormField>

    <div class="mb-3 flex flex-wrap gap-2 text-sm text-slate-500">
      <UBadge size="sm" variant="soft" color="primary">
        Диапазон: 1-{{ totalListings ?? '...' }}
      </UBadge>
      <UBadge v-if="changed" size="sm" variant="soft" color="warning">
        Есть несохраненные изменения
      </UBadge>
      <UBadge v-if="saved" size="sm" variant="soft" color="success">
        Сохранено
      </UBadge>
    </div>

    <UAlert
      v-if="previewError"
      color="error"
      variant="subtle"
      description="Не удалось получить соседей для выбранной позиции"
      class="mb-3"
    />
    <UAlert
      v-if="saveError"
      color="error"
      variant="subtle"
      description="Не удалось сохранить позицию"
      class="mb-3"
    />

    <div v-if="neighbors" class="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div class="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3">
        <div class="mb-2 font-bold text-emerald-800">
          Сверху
        </div>
        <div v-if="neighbors.above.length" class="space-y-2">
          <div
            v-for="neighbor in neighbors.above"
            :key="neighbor.id"
            class="flex items-start gap-3 rounded-2xl bg-white/80 p-3"
          >
            <UBadge size="sm" color="success" variant="soft">
              {{ neighbor.position }}
            </UBadge>
            <span class="text-sm text-slate-700">{{ neighbor.title }}</span>
          </div>
        </div>
        <div v-else class="text-sm text-slate-500">
          Выше объектов нет
        </div>
      </div>
      <div class="rounded-2xl border border-rose-200 bg-rose-50/70 p-3">
        <div class="mb-2 font-bold text-rose-800">
          Снизу
        </div>
        <div v-if="neighbors.below.length" class="space-y-2">
          <div
            v-for="neighbor in neighbors.below"
            :key="neighbor.id"
            class="flex items-start gap-3 rounded-2xl bg-white/80 p-3"
          >
            <UBadge size="sm" color="error" variant="soft">
              {{ neighbor.position }}
            </UBadge>
            <span class="text-sm text-slate-700">{{ neighbor.title }}</span>
          </div>
        </div>
        <div v-else class="text-sm text-slate-500">
          Ниже объектов нет
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <UButton
        color="primary"
        variant="solid"
        :loading="saveLoading"
        :disabled="!valid || !changed"
        @click="emit('save')"
      >
        Сохранить
      </UButton>
      <UButton
        variant="outline"
        :disabled="saveLoading || !changed"
        @click="emit('reset')"
      >
        Сбросить
      </UButton>
    </div>
  </section>
</template>
