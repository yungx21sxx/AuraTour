<template>
  <v-card
    class="update-score-form rounded-[28px] border border-slate-200 bg-white shadow-sm"
    max-width="560"
    elevation="0"
  >
    <v-card-text class="pa-6 pa-md-7">
      <div class="mb-6 flex items-start gap-4">
        <v-avatar color="amber-lighten-4" size="52">
          <v-icon :icon="mdiStar" color="amber-darken-2" size="26" />
        </v-avatar>

        <div>
          <div class="text-overline text-slate-500">Управление рейтингом</div>
          <h3 class="text-h5 font-weight-bold text-slate-900">Редактирование рейтинга</h3>
          <p class="mt-2 text-body-2 text-slate-500">
            Измените рейтинг объекта и сразу посмотрите, как изменится его позиция в каталоге.
          </p>
        </div>
      </div>

      <div class="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="rounded-3xl border border-amber-200 bg-amber-50/80 p-4">
          <div class="mb-2 flex items-center gap-2 text-caption font-weight-bold text-amber-800">
            <v-icon :icon="mdiStar" size="16" />
            Текущий рейтинг
          </div>
          <div class="text-h5 font-weight-bold text-slate-900">{{ mainListingData.score }}</div>
        </div>

        <div class="rounded-3xl border border-emerald-200 bg-emerald-50/80 p-4">
          <div class="mb-2 flex items-center gap-2 text-caption font-weight-bold text-emerald-800">
            <v-icon :icon="mdiArrowUpBold" size="16" />
            Максимальный рейтинг
          </div>
          <div class="text-h5 font-weight-bold text-slate-900">
            {{ mainListingData.highestScore }}
          </div>
        </div>

        <div class="rounded-3xl border border-rose-200 bg-rose-50/80 p-4">
          <div class="mb-2 flex items-center gap-2 text-caption font-weight-bold text-rose-800">
            <v-icon :icon="mdiArrowDownBold" size="16" />
            Минимальный рейтинг
          </div>
          <div class="text-h5 font-weight-bold text-slate-900">
            {{ mainListingData.lowestScore }}
          </div>
        </div>

        <div class="rounded-3xl border border-sky-200 bg-sky-50/80 p-4">
          <div class="mb-2 flex items-center gap-2 text-caption font-weight-bold text-sky-800">
            <v-icon :icon="mdiListBox" size="16" />
            Позиция в каталоге
          </div>
          <div class="text-h5 font-weight-bold text-slate-900">
            {{ position?.globalPosition ?? '...' }}
          </div>
          <div class="mt-2 text-body-2 text-slate-500">
            В городе: {{ position?.cityPosition ?? '...' }}
          </div>
        </div>
      </div>

      <div class="rounded-3xl border border-slate-200 bg-slate-50/70 p-4">
        <div class="mb-3 text-subtitle-1 font-weight-medium text-slate-900">Новый рейтинг</div>

        <v-text-field
          v-model.number="score"
          label="Введите рейтинг"
          type="number"
          min="700"
          max="1200"
          :loading="loading"
          variant="outlined"
          density="comfortable"
          rounded="xl"
          hide-details
          :prepend-inner-icon="mdiStar"
          class="mb-3"
          @input="onScoreInput"
        />

        <div class="flex flex-wrap gap-2 text-body-2 text-slate-500">
          <v-chip size="small" variant="tonal" color="primary" rounded="lg">
            Диапазон: 700-1200
          </v-chip>
          <v-chip v-if="isChanged" size="small" variant="tonal" color="warning" rounded="lg">
            Есть несохраненные изменения
          </v-chip>
        </div>
      </div>

      <div class="space-y-3">
        <v-btn
          block
          color="primary"
          variant="flat"
          rounded="xl"
          size="large"
          :loading="saving"
          :disabled="score === null || !isChanged"
          @click="saveScore"
        >
          Сохранить
        </v-btn>

        <v-btn
          block
          variant="outlined"
          rounded="xl"
          size="large"
          :disabled="saving || !isChanged"
          @click="resetScore"
        >
          Сбросить
        </v-btn>
      </div>
    </v-card-text>

    <v-snackbar v-model="successSnackbar" color="success" timeout="2500">
      Рейтинг успешно обновлен
    </v-snackbar>

    <v-snackbar v-model="errorSnackbar" color="error" timeout="3000">
      Не удалось сохранить рейтинг
    </v-snackbar>
  </v-card>
</template>

<script setup lang="ts">
  import { mdiArrowDownBold, mdiArrowUpBold, mdiListBox, mdiStar } from '@mdi/js';
  import { ofetch } from 'ofetch';
  import { computed, onMounted, ref } from 'vue';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';

  const { mainListingData } = useListing();

  interface Position {
    globalPosition: number;
    cityPosition: number;
  }

  const score = ref<number | null>(mainListingData.value.score);
  const position = ref<Position | null>(null);
  const loading = ref(false);
  const saving = ref(false);
  const successSnackbar = ref(false);
  const errorSnackbar = ref(false);
  const isChanged = computed(() => score.value !== mainListingData.value.score);

  const fetchPosition = async () => {
    if (score.value == null) return;

    loading.value = true;
    try {
      const listingPositionUrl =
        `/api/listing/${mainListingData.value.id}/listing-position` as string;

      position.value = await ofetch<Position>(listingPositionUrl, {
        method: 'POST',
        body: { score: score.value },
      });
    } catch (e) {
      console.error('Ошибка при получении позиции:', e);
      position.value = null;
    } finally {
      loading.value = false;
    }
  };

  const onScoreInput = () => {
    fetchPosition();
  };

  onMounted(fetchPosition);

  const resetScore = async () => {
    score.value = mainListingData.value.score;
    await fetchPosition();
  };

  const saveScore = async () => {
    if (score.value == null) return;

    saving.value = true;
    try {
      const updateScoreUrl = `/api/listing/${mainListingData.value.id}/update-score` as string;

      await ofetch(updateScoreUrl, {
        method: 'POST',
        body: { score: score.value },
      });

      mainListingData.value.score = score.value;
      successSnackbar.value = true;
      await fetchPosition();
    } catch (e) {
      console.error('Ошибка при сохранении рейтинга:', e);
      errorSnackbar.value = true;
    } finally {
      saving.value = false;
    }
  };
</script>
