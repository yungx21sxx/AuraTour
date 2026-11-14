<template>
  <v-card
    class="update-score-form rounded-[28px] border border-slate-200 bg-white shadow-sm"
    max-width="560"
    elevation="0"
  >
    <v-card-text class="pa-6 pa-md-7">
      <div class="mb-6 flex items-start gap-4">
        <v-avatar color="amber-lighten-4" size="52">
          <v-icon :icon="mdiFormatListNumbered" color="amber-darken-2" size="26" />
        </v-avatar>

        <div>
          <div class="text-overline text-slate-500">Управление каталогом</div>
          <h3 class="text-h5 font-weight-bold text-slate-900">Позиция объекта</h3>
          <p class="mt-2 text-body-2 text-slate-500">
            Укажите место объекта в каталоге. Рейтинг будет рассчитан автоматически.
          </p>
        </div>
      </div>

      <div class="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="rounded-3xl border border-amber-200 bg-amber-50/80 p-4">
          <div class="mb-2 flex items-center gap-2 text-caption font-weight-bold text-amber-800">
            <v-icon :icon="mdiMapMarkerPath" size="16" />
            Текущая позиция
          </div>
          <div class="text-h5 font-weight-bold text-slate-900">
            {{ currentPosition ?? '...' }}
          </div>
        </div>

        <div class="rounded-3xl border border-sky-200 bg-sky-50/80 p-4">
          <div class="mb-2 flex items-center gap-2 text-caption font-weight-bold text-sky-800">
            <v-icon :icon="mdiViewList" size="16" />
            Объектов в каталоге
          </div>
          <div class="text-h5 font-weight-bold text-slate-900">
            {{ positionPreview?.totalListings ?? '...' }}
          </div>
        </div>
      </div>

      <div class="mb-6 rounded-3xl border border-slate-200 bg-slate-50/70 p-4">
        <div class="mb-3 text-subtitle-1 font-weight-medium text-slate-900">Новая позиция</div>

        <v-number-input
          v-model="position"
          label="Место в каталоге"
          :min="1"
          :max="positionPreview?.totalListings"
          :loading="previewMutation.isLoading.value"
          variant="outlined"
          density="comfortable"
          rounded="xl"
          hide-details
          :prepend-inner-icon="mdiFormatListNumbered"
          class="mb-3"
          @update:model-value="onPositionInput"
        />

        <div class="flex flex-wrap gap-2 text-body-2 text-slate-500">
          <v-chip size="small" variant="tonal" color="primary" rounded="lg">
            Диапазон: 1-{{ positionPreview?.totalListings ?? '...' }}
          </v-chip>
          <v-chip v-if="isChanged" size="small" variant="tonal" color="warning" rounded="lg">
            Есть несохраненные изменения
          </v-chip>
        </div>
      </div>

      <v-alert
        v-if="previewMutation.error.value"
        class="mb-6"
        type="error"
        variant="tonal"
        text="Не удалось получить соседей для выбранной позиции"
      />

      <div v-if="visiblePreview" class="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div class="mb-3 flex items-center gap-2 font-weight-bold text-emerald-800">
            <v-icon :icon="mdiArrowUpBold" size="18" />
            Сверху
          </div>
          <div v-if="visiblePreview.neighbors.above.length" class="space-y-2">
            <div
              v-for="neighbor in visiblePreview.neighbors.above"
              :key="neighbor.id"
              class="flex items-start gap-3 rounded-2xl bg-white/80 p-3"
            >
              <v-chip size="x-small" color="emerald" variant="tonal">
                {{ neighbor.position }}
              </v-chip>
              <span class="text-body-2 text-slate-700">{{ neighbor.title }}</span>
            </div>
          </div>
          <div v-else class="text-body-2 text-slate-500">Выше объектов нет</div>
        </div>

        <div class="rounded-3xl border border-rose-200 bg-rose-50/70 p-4">
          <div class="mb-3 flex items-center gap-2 font-weight-bold text-rose-800">
            <v-icon :icon="mdiArrowDownBold" size="18" />
            Снизу
          </div>
          <div v-if="visiblePreview.neighbors.below.length" class="space-y-2">
            <div
              v-for="neighbor in visiblePreview.neighbors.below"
              :key="neighbor.id"
              class="flex items-start gap-3 rounded-2xl bg-white/80 p-3"
            >
              <v-chip size="x-small" color="rose" variant="tonal">
                {{ neighbor.position }}
              </v-chip>
              <span class="text-body-2 text-slate-700">{{ neighbor.title }}</span>
            </div>
          </div>
          <div v-else class="text-body-2 text-slate-500">Ниже объектов нет</div>
        </div>
      </div>

      <div class="space-y-3">
        <v-btn
          block
          color="primary"
          variant="flat"
          rounded="xl"
          size="large"
          :loading="saveMutation.isLoading.value"
          :disabled="!isValidPosition || !isChanged"
          @click="savePosition"
        >
          Сохранить
        </v-btn>

        <v-btn
          block
          variant="outlined"
          rounded="xl"
          size="large"
          :disabled="saveMutation.isLoading.value || !isChanged"
          @click="resetPosition"
        >
          Сбросить
        </v-btn>
      </div>
    </v-card-text>

    <v-snackbar v-model="successSnackbar" color="success" timeout="2500">
      Позиция объекта успешно обновлена
    </v-snackbar>

    <v-snackbar v-model="errorSnackbar" color="error" timeout="3000">
      Не удалось сохранить позицию
    </v-snackbar>
  </v-card>
</template>

<script setup lang="ts">
  import { useMutation } from '@pinia/colada';
  import {
    mdiArrowDownBold,
    mdiArrowUpBold,
    mdiFormatListNumbered,
    mdiMapMarkerPath,
    mdiViewList,
  } from '@mdi/js';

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
