<template>
  <UCard
    class="update-score-form max-w-[560px] rounded-[28px] border border-slate-200 bg-white shadow-sm"
  >
    <div class="p-6 md:p-7">
      <div class="mb-6 flex items-start gap-4">
        <UAvatar class="bg-amber-100" size="xl">
          <UIcon name="i-lucide-list-ordered" class="size-[26px] text-amber-700" />
        </UAvatar>

        <div>
          <div class="text-xs font-medium uppercase tracking-wider text-slate-500">Управление каталогом</div>
          <h3 class="text-2xl font-bold text-slate-900">Позиция объекта</h3>
          <p class="mt-2 text-sm text-slate-500">
            Укажите место объекта в каталоге. Рейтинг будет рассчитан автоматически.
          </p>
        </div>
      </div>

      <div class="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="rounded-3xl border border-amber-200 bg-amber-50/80 p-4">
          <div class="mb-2 flex items-center gap-2 text-xs font-bold text-amber-800">
            <UIcon name="i-lucide-route" class="size-4" />
            Текущая позиция
          </div>
          <div class="text-2xl font-bold text-slate-900">
            {{ currentPosition ?? '...' }}
          </div>
        </div>

        <div class="rounded-3xl border border-sky-200 bg-sky-50/80 p-4">
          <div class="mb-2 flex items-center gap-2 text-xs font-bold text-sky-800">
            <UIcon name="i-lucide-list" class="size-4" />
            Объектов в каталоге
          </div>
          <div class="text-2xl font-bold text-slate-900">
            {{ positionPreview?.totalListings ?? '...' }}
          </div>
        </div>
      </div>

      <div class="mb-6 rounded-3xl border border-slate-200 bg-slate-50/70 p-4">
        <div class="mb-3 text-base font-medium text-slate-900">Новая позиция</div>

        <UFormField label="Место в каталоге" class="mb-3 w-full">
          <UInput
            v-model="position"
            type="number"
            :min="1"
            :max="positionPreview?.totalListings"
            :loading="previewMutation.isLoading.value"
            class="w-full"
            @update:model-value="onPositionInput"
          />
        </UFormField>

        <div class="flex flex-wrap gap-2 text-sm text-slate-500">
          <UBadge size="sm" variant="soft" color="primary">
            Диапазон: 1-{{ positionPreview?.totalListings ?? '...' }}
          </UBadge>
          <UBadge v-if="isChanged" size="sm" variant="soft" color="warning">
            Есть несохраненные изменения
          </UBadge>
        </div>
      </div>

      <UAlert
        v-if="previewMutation.error.value"
        color="error"
        variant="subtle"
        description="Не удалось получить соседей для выбранной позиции"
      />

      <div v-if="visiblePreview" class="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div class="mb-3 flex items-center gap-2 font-bold text-emerald-800">
            <UIcon name="i-lucide-arrow-up" class="size-[18px]" />
            Сверху
          </div>
          <div v-if="visiblePreview.neighbors.above.length" class="space-y-2">
            <div
              v-for="neighbor in visiblePreview.neighbors.above"
              :key="neighbor.id"
              class="flex items-start gap-3 rounded-2xl bg-white/80 p-3"
            >
              <UBadge size="sm" color="success" variant="soft">
                {{ neighbor.position }}
              </UBadge>
              <span class="text-sm text-slate-700">{{ neighbor.title }}</span>
            </div>
          </div>
          <div v-else class="text-sm text-slate-500">Выше объектов нет</div>
        </div>

        <div class="rounded-3xl border border-rose-200 bg-rose-50/70 p-4">
          <div class="mb-3 flex items-center gap-2 font-bold text-rose-800">
            <UIcon name="i-lucide-arrow-down" class="size-[18px]" />
            Снизу
          </div>
          <div v-if="visiblePreview.neighbors.below.length" class="space-y-2">
            <div
              v-for="neighbor in visiblePreview.neighbors.below"
              :key="neighbor.id"
              class="flex items-start gap-3 rounded-2xl bg-white/80 p-3"
            >
              <UBadge size="sm" color="error" variant="soft">
                {{ neighbor.position }}
              </UBadge>
              <span class="text-sm text-slate-700">{{ neighbor.title }}</span>
            </div>
          </div>
          <div v-else class="text-sm text-slate-500">Ниже объектов нет</div>
        </div>
      </div>

      <div class="space-y-3">
        <UButton
          block
          color="primary"
          variant="solid"

          size="lg"
          :loading="saveMutation.isLoading.value"
          :disabled="!isValidPosition || !isChanged"
          @click="savePosition"
        >
          Сохранить
        </UButton>

        <UButton
          block
          variant="outline"

          size="lg"
          :disabled="saveMutation.isLoading.value || !isChanged"
          @click="resetPosition"
        >
          Сбросить
        </UButton>
      </div>
    </div>

    

    
  </UCard>
</template>

<script setup lang="ts">
import { useMutation } from '@pinia/colada';
    
  import type { ListingPositionResponse } from '#shared/types/response/listing-position.response';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import { apiFetch } from '~/common/api/client';

  const { mainListingData } = useListing();

  const position = ref<number | null>(null);
  const currentPosition = ref<number | null>(null);
  const successSnackbar = ref(false);
  const errorSnackbar = ref(false);
  let previewTimer: ReturnType<typeof setTimeout> | null = null;

  const previewMutation = useMutation({
    mutation: (requestedPosition: number | null) => {
      const listingId = mainListingData.value?.id;
      if (!listingId) {
        return Promise.reject(new Error('Объект не загружен'));
      }

      return apiFetch<ListingPositionResponse>(`/api/listing/${listingId}/listing-position`, {
        method: 'POST',
        body: requestedPosition === null ? {} : { position: requestedPosition },
      });
    },
  });

  const saveMutation = useMutation({
    mutation: (requestedPosition: number) => {
      const listingId = mainListingData.value?.id;
      if (!listingId) {
        return Promise.reject(new Error('Объект не загружен'));
      }

      return apiFetch<ListingPositionResponse>(`/api/listing/${listingId}/update-score`, {
        method: 'POST',
        body: { position: requestedPosition },
      });
    },
  });

  const positionPreview = computed(() => previewMutation.data.value);
  const isValidPosition = computed(
    () =>
      Number.isInteger(position.value) &&
      position.value !== null &&
      position.value >= 1 &&
      position.value <= (positionPreview.value?.totalListings ?? 0),
  );
  const isChanged = computed(
    () => position.value !== null && position.value !== currentPosition.value,
  );
  const visiblePreview = computed(() =>
    positionPreview.value?.position === position.value ? positionPreview.value : null,
  );

  async function loadPositionPreview(requestedPosition: number | null) {
    try {
      return await previewMutation.mutateAsync(requestedPosition);
    } catch (error) {
      console.error('Ошибка при получении позиции:', error);
      return null;
    }
  }

  function onPositionInput(value: number | null) {
    if (previewTimer) {
      clearTimeout(previewTimer);
    }

    if (
      !Number.isInteger(value) ||
      value === null ||
      value < 1 ||
      value > (positionPreview.value?.totalListings ?? 0)
    ) {
      return;
    }

    previewTimer = setTimeout(() => {
      void loadPositionPreview(value);
    }, 300);
  }

  async function resetPosition() {
    position.value = currentPosition.value;
    await loadPositionPreview(currentPosition.value);
  }

  async function savePosition() {
    if (!isValidPosition.value || position.value === null) {
      return;
    }

    try {
      const result = await saveMutation.mutateAsync(position.value);
      currentPosition.value = result.position;
      position.value = result.position;
      if (mainListingData.value) {
        mainListingData.value.score = result.score;
      }
      await loadPositionPreview(result.position);
      successSnackbar.value = true;
    } catch (error) {
      console.error('Ошибка при сохранении позиции:', error);
      errorSnackbar.value = true;
    }
  }

  onMounted(async () => {
    const result = await loadPositionPreview(null);
    if (!result) {
      return;
    }

    currentPosition.value = result.position;
    position.value = result.position;
  });

  onBeforeUnmount(() => {
    if (previewTimer) {
      clearTimeout(previewTimer);
    }
  });
</script>
