<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import type {
    AleanPricesEvent,
    AleanPricesLogItem,
    AleanPricesSnapshot,
  } from '#shared/types/admin/alean-prices';
  import {
    mdiCheckCircleOutline,
    mdiLanConnect,
    mdiLanDisconnect,
    mdiRefresh,
    mdiStopCircleOutline,
  } from '@mdi/js';
  import { apiFetch } from '~/common/api/client';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN],
  });

  function createEmptySnapshot(): AleanPricesSnapshot {
    return {
      runId: null,
      isRunning: false,
      startedAt: null,
      finishedAt: null,
      startDate: null,
      endDate: null,
      tomorrowDate: null,
      totalListings: 0,
      processedListings: 0,
      updatedListings: 0,
      skippedListings: 0,
      failedListings: 0,
      createdPeriods: 0,
      error: null,
      logs: [],
    };
  }

  const isPricesStarting = ref(false);
  const isPricesStopping = ref(false);
  const isStreamConnected = ref(false);
  const streamError = ref('');
  const pricesError = ref('');
  const pricesSuccess = ref('');
  const pricesSnapshot = ref<AleanPricesSnapshot>(createEmptySnapshot());
  const eventSource = ref<EventSource | null>(null);
  const pricesForm = ref({
    startDate: '',
    endDate: '',
  });
  const MAX_VISIBLE_LOGS = 100;

  const progressPercent = computed(() => {
    if (!pricesSnapshot.value.totalListings) {
      return 0;
    }

    return Math.min(
      100,
      Math.round(
        (pricesSnapshot.value.processedListings / pricesSnapshot.value.totalListings) * 100,
      ),
    );
  });

  const visibleLogs = computed(() => pricesSnapshot.value.logs.slice(-MAX_VISIBLE_LOGS).reverse());

  function getTomorrowDateString() {
    const tomorrow = new Date();
    tomorrow.setHours(0, 0, 0, 0);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return tomorrow.toISOString().slice(0, 10);
  }

  function applyEvent(event: AleanPricesEvent) {
    if (event.type === 'snapshot') {
      pricesSnapshot.value = event.payload;
      return;
    }

    if (event.type === 'summary') {
      pricesSnapshot.value = {
        ...pricesSnapshot.value,
        ...event.payload,
      };

      if (!event.payload.isRunning && !event.payload.error && event.payload.finishedAt) {
        pricesSuccess.value = `Выгрузка цен завершена. Обновлено объектов: ${event.payload.updatedListings}, создано периодов: ${event.payload.createdPeriods}.`;
      }

      return;
    }

    if (event.type === 'log') {
      pricesSnapshot.value = {
        ...pricesSnapshot.value,
        logs: [...pricesSnapshot.value.logs, event.payload],
      };
    }
  }

  function connectToStream() {
    if (!import.meta.client) {
      return;
    }

    eventSource.value?.close();
    streamError.value = '';

    const stream = new EventSource('/api/admin/alean-prices/stream');

    stream.onopen = () => {
      isStreamConnected.value = true;
      streamError.value = '';
    };

    stream.onmessage = (message) => {
      try {
        const parsed = JSON.parse(message.data) as AleanPricesEvent;
        applyEvent(parsed);
      } catch (error) {
        console.error('Ошибка парсинга SSE Alean prices:', error);
      }
    };

    stream.onerror = () => {
      isStreamConnected.value = false;
      streamError.value =
        'Нет соединения со стримом статусов. Браузер попытается переподключиться автоматически.';
    };

    eventSource.value = stream;
  }

  async function startPricesImport() {
    if (!pricesForm.value.endDate || isPricesStarting.value || pricesSnapshot.value.isRunning) {
      return;
    }

    isPricesStarting.value = true;
    pricesError.value = '';
    pricesSuccess.value = '';

    try {
      const response = await apiFetch<{ started: boolean; snapshot: AleanPricesSnapshot }>(
        '/api/admin/alean-prices',
        {
          method: 'POST',
          body: {
            startDate: pricesForm.value.startDate,
            endDate: pricesForm.value.endDate,
          },
        },
      );

      pricesSnapshot.value = response.snapshot;
      pricesForm.value.startDate = response.snapshot.startDate || getTomorrowDateString();

      if (!response.started) {
        pricesError.value = 'Выгрузка цен уже выполняется в другом окне или запросе.';
      }
    } catch (error) {
      console.error('Ошибка запуска выгрузки цен Alean:', error);
      pricesError.value = 'Не удалось запустить выгрузку цен. Проверьте даты и попробуйте снова.';
    } finally {
      isPricesStarting.value = false;
    }
  }

  async function stopPricesImport() {
    if (!pricesSnapshot.value.isRunning || isPricesStopping.value) {
      return;
    }

    isPricesStopping.value = true;
    pricesError.value = '';

    try {
      const response = await apiFetch<{ stopped: boolean; snapshot: AleanPricesSnapshot }>(
        '/api/admin/alean-prices/stop',
        {
          method: 'POST',
        },
      );

      pricesSnapshot.value = response.snapshot;

      if (!response.stopped) {
        pricesError.value = 'Сейчас нет активной выгрузки цен.';
      }
    } catch (error) {
      console.error('Ошибка остановки выгрузки цен Alean:', error);
      pricesError.value = 'Не удалось остановить выгрузку цен.';
    } finally {
      isPricesStopping.value = false;
    }
  }

  onMounted(() => {
    pricesForm.value.startDate = getTomorrowDateString();
    pricesForm.value.endDate = getTomorrowDateString();
    connectToStream();
  });

  onBeforeUnmount(() => {
    eventSource.value?.close();
    eventSource.value = null;
  });

  function formatDate(date: string | null) {
    if (!date) {
      return 'Не запущено';
    }

    return new Date(date).toLocaleString('ru-RU', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  function getLogColor(level: AleanPricesLogItem['level']) {
    if (level === 'success') {
      return 'success';
    }

    if (level === 'warning') {
      return 'warning';
    }

    if (level === 'error') {
      return 'error';
    }

    return 'info';
  }
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-col gap-4">
      <div>
        <h1 class="text-h4 font-weight-medium mb-2">Выгрузка цен Alean</h1>
        <v-alert type="error" class="mb-4"
          >Запускать редко! Желательно раз в месяц, чтобы отображались актуальные цены в каталоге.
          Процесс очень долгий!</v-alert
        >
        <p class="text-medium-emphasis">
          Обновляет ценовые периоды по объектам Alean в выбранном диапазоне дат.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <v-btn
          color="primary"
          rounded="xl"
          variant="flat"
          :loading="isPricesStarting"
          :disabled="!pricesForm.endDate || pricesSnapshot.isRunning"
          @click="startPricesImport"
        >
          Выгрузить цены
        </v-btn>

        <v-btn
          color="error"
          rounded="xl"
          variant="outlined"
          :prepend-icon="mdiStopCircleOutline"
          :loading="isPricesStopping"
          :disabled="!pricesSnapshot.isRunning"
          @click="stopPricesImport"
        >
          Остановить
        </v-btn>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-4 xl:grid-cols-4">
      <v-card class="rounded-3xl border border-slate-200" elevation="0">
        <v-card-text>
          <div class="text-sm text-slate-500">Соединение</div>
          <div class="mt-2 flex items-center gap-2 text-body-1 font-weight-medium">
            <v-icon
              :icon="isStreamConnected ? mdiLanConnect : mdiLanDisconnect"
              :color="isStreamConnected ? 'success' : 'error'"
            />
            {{ isStreamConnected ? 'Подключено' : 'Нет соединения' }}
          </div>
        </v-card-text>
      </v-card>

      <v-card class="rounded-3xl border border-slate-200" elevation="0">
        <v-card-text>
          <div class="text-sm text-slate-500">Прогресс</div>
          <div class="mt-2 text-body-1 font-weight-medium">
            {{ pricesSnapshot.processedListings }} / {{ pricesSnapshot.totalListings || '0' }}
          </div>
        </v-card-text>
      </v-card>

      <v-card class="rounded-3xl border border-slate-200" elevation="0">
        <v-card-text>
          <div class="text-sm text-slate-500">Обновлено</div>
          <div class="mt-2 text-body-1 font-weight-medium text-success">
            {{ pricesSnapshot.updatedListings }}
          </div>
        </v-card-text>
      </v-card>

      <v-card class="rounded-3xl border border-slate-200" elevation="0">
        <v-card-text>
          <div class="text-sm text-slate-500">Ошибки / пропуски</div>
          <div class="mt-2 text-body-1 font-weight-medium">
            {{ pricesSnapshot.failedListings }} / {{ pricesSnapshot.skippedListings }}
          </div>
        </v-card-text>
      </v-card>
    </div>

    <v-card class="rounded-3xl border border-slate-200" elevation="0">
      <v-card-text class="p-5">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <v-text-field
            v-model="pricesForm.startDate"
            label="Дата начала"
            type="date"
            variant="outlined"
            rounded="xl"
            readonly
            hint="Сервер принудительно использует завтрашнюю дату"
            persistent-hint
          />

          <v-text-field
            v-model="pricesForm.endDate"
            label="Дата окончания"
            type="date"
            variant="outlined"
            rounded="xl"
          />
        </div>

        <div class="mt-5">
          <v-progress-linear :model-value="progressPercent" color="primary" height="12" rounded />
          <div class="mt-2 text-sm text-slate-500">Выполнено {{ progressPercent }}%</div>
        </div>

        <div class="mt-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div class="flex flex-wrap items-center gap-3">
            <v-chip
              :color="
                pricesSnapshot.isRunning ? 'primary' : pricesSnapshot.error ? 'error' : 'success'
              "
              variant="tonal"
              rounded="lg"
            >
              <template #prepend>
                <v-icon :icon="mdiCheckCircleOutline" />
              </template>
              {{
                pricesSnapshot.isRunning ? 'Выгрузка выполняется' : 'Последняя выгрузка завершена'
              }}
            </v-chip>

            <v-chip variant="outlined" rounded="lg"
              >Старт: {{ formatDate(pricesSnapshot.startedAt) }}</v-chip
            >
            <v-chip variant="outlined" rounded="lg"
              >Финиш: {{ formatDate(pricesSnapshot.finishedAt) }}</v-chip
            >
          </div>

          <v-btn
            rounded="xl"
            variant="outlined"
            :prepend-icon="mdiRefresh"
            @click="connectToStream"
          >
            Переподключить SSE
          </v-btn>
        </div>

        <v-alert
          v-if="streamError"
          class="mt-4"
          type="warning"
          variant="tonal"
          rounded="xl"
          :text="streamError"
        />

        <v-alert
          v-if="pricesSuccess"
          class="mt-4"
          type="success"
          variant="tonal"
          rounded="xl"
          :text="pricesSuccess"
        />

        <v-alert
          v-if="pricesError"
          class="mt-4"
          type="error"
          variant="tonal"
          rounded="xl"
          :text="pricesError"
        />

        <v-alert
          v-if="pricesSnapshot.error"
          class="mt-4"
          type="error"
          variant="tonal"
          rounded="xl"
          :text="pricesSnapshot.error"
        />

        <div v-if="pricesSnapshot.runId" class="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <v-card class="rounded-2xl border border-slate-200" elevation="0">
            <v-card-text>
              <div class="text-sm text-slate-500">Диапазон</div>
              <div class="mt-2 text-body-2">
                {{ pricesSnapshot.startDate }} - {{ pricesSnapshot.endDate }}
              </div>
            </v-card-text>
          </v-card>

          <v-card class="rounded-2xl border border-slate-200" elevation="0">
            <v-card-text>
              <div class="text-sm text-slate-500">Объекты</div>
              <div class="mt-2 text-body-2">
                {{ pricesSnapshot.updatedListings }} обновлено / {{ pricesSnapshot.totalListings }}
              </div>
            </v-card-text>
          </v-card>

          <v-card class="rounded-2xl border border-slate-200" elevation="0">
            <v-card-text>
              <div class="text-sm text-slate-500">Периоды</div>
              <div class="mt-2 text-body-2">
                {{ pricesSnapshot.createdPeriods }} создано,
                {{ pricesSnapshot.failedListings }} ошибок,
                {{ pricesSnapshot.skippedListings }} пропусков
              </div>
            </v-card-text>
          </v-card>
        </div>
      </v-card-text>
    </v-card>

    <v-card class="rounded-3xl border border-slate-200" elevation="0">
      <v-card-text class="p-5">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h2 class="text-h6 font-weight-medium">Логи выгрузки цен</h2>
            <p class="text-sm text-slate-500 mt-1">
              События приходят в реальном времени через SSE.
            </p>
          </div>
          <v-chip variant="outlined" rounded="lg">{{ pricesSnapshot.logs.length }} записей</v-chip>
        </div>

        <div v-if="visibleLogs.length" class="mt-5 flex flex-col gap-3">
          <div
            v-for="log in visibleLogs"
            :key="log.id"
            class="rounded-2xl border border-slate-200 px-4 py-3"
          >
            <div class="flex flex-wrap items-center gap-2">
              <v-chip :color="getLogColor(log.level)" variant="tonal" rounded="lg" size="small">
                {{ log.level }}
              </v-chip>
              <span class="text-sm text-slate-500">{{ formatDate(log.timestamp) }}</span>
            </div>
            <div class="mt-2 text-body-2">{{ log.message }}</div>
          </div>
        </div>

        <v-empty-state
          v-else
          class="mt-6"
          headline="Логов пока нет"
          title="Выгрузка еще не запускалась"
          text="Нажмите кнопку «Выгрузить цены», чтобы начать процесс и увидеть статусы."
        />
      </v-card-text>
    </v-card>
  </div>
</template>
