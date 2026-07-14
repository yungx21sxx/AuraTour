<script setup lang="ts">
  import type {
  AleanImportEvent,
  AleanImportLogItem,
  AleanImportSnapshot,
} from '#shared/types/admin/alean-import';
import {
  mdiCheckCircleOutline,
  mdiCloudUploadOutline,
  mdiLanConnect,
  mdiLanDisconnect,
  mdiOpenInNew,
  mdiRefresh,
} from '@mdi/js';

  definePageMeta({
    layout: 'admin',
    middleware: ['admin-strict'],
  });

  const STORAGE_KEY = 'admin:alean-import:last-snapshot';

  function createEmptySnapshot(): AleanImportSnapshot {
    return {
      runId: null,
      isRunning: false,
      phase: 'idle',
      startedAt: null,
      finishedAt: null,
      total: 0,
      processed: 0,
      totalExisting: 0,
      updatedExisting: 0,
      missingInAlean: 0,
      totalNew: 0,
      created: 0,
      skipped: 0,
      failed: 0,
      error: null,
      logs: [],
      missingListings: [],
      createdListings: [],
    };
  }

  const snapshot = ref<AleanImportSnapshot>(createEmptySnapshot());
  const isStarting = ref(false);
  const isStreamConnected = ref(false);
  const streamError = ref('');
  const successMessage = ref('');
  const activeTab = ref('logs');
  const eventSource = ref<EventSource | null>(null);
  const MAX_VISIBLE_LOGS = 100;
  const visibleLogs = computed(() => snapshot.value.logs.slice(-MAX_VISIBLE_LOGS).reverse());

  const phaseLabel = computed(() => {
    if (snapshot.value.isRunning && snapshot.value.phase === 'updating-existing') {
      return 'Обновляются существующие объекты';
    }

    if (snapshot.value.isRunning && snapshot.value.phase === 'importing-new') {
      return 'Выгружаются новые объекты';
    }

    if (snapshot.value.error) {
      return 'Синхронизация завершилась с ошибкой';
    }

    return 'Последняя синхронизация завершена';
  });

  const progressPercent = computed(() => {
    if (!snapshot.value.total) {
      return 0;
    }

    return Math.min(100, Math.round((snapshot.value.processed / snapshot.value.total) * 100));
  });

  function persistSnapshot() {
    if (!import.meta.client) {
      return;
    }

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...snapshot.value,
        logs: [],
      }),
    );
  }

  function setSnapshot(nextSnapshot: AleanImportSnapshot) {
    snapshot.value = {
      ...createEmptySnapshot(),
      ...nextSnapshot,
      logs: (nextSnapshot.logs ?? []).slice(-MAX_VISIBLE_LOGS),
      missingListings: nextSnapshot.missingListings ?? [],
      createdListings: nextSnapshot.createdListings ?? [],
    };
    persistSnapshot();
  }

  function appendLog(log: AleanImportLogItem) {
    snapshot.value = {
      ...snapshot.value,
      logs: [...snapshot.value.logs, log].slice(-MAX_VISIBLE_LOGS),
    };
    persistSnapshot();
  }

  function applyEvent(event: AleanImportEvent) {
    if (event.type === 'snapshot') {
      setSnapshot(event.payload);
      return;
    }

    if (event.type === 'summary') {
      snapshot.value = {
        ...snapshot.value,
        ...event.payload,
      };
      persistSnapshot();

      if (!event.payload.isRunning && !event.payload.error && event.payload.finishedAt) {
        successMessage.value =
          `Синхронизация завершена. Обновлено: ${event.payload.updatedExisting}, новых: ${event.payload.created}, удалено в Alean: ${event.payload.missingInAlean}.`;
      }

      return;
    }

    if (event.type === 'log') {
      appendLog(event.payload);
    }
  }

  function connectToStream() {
    if (!import.meta.client) {
      return;
    }

    eventSource.value?.close();
    streamError.value = '';

    const stream = new EventSource('/api/admin/alean-import/stream');

    stream.onopen = () => {
      isStreamConnected.value = true;
      streamError.value = '';
    };

    stream.onmessage = (message) => {
      try {
        const parsed = JSON.parse(message.data) as AleanImportEvent;
        applyEvent(parsed);
      } catch (error) {
        console.error('Ошибка парсинга SSE Alean import:', error);
      }
    };

    stream.onerror = () => {
      isStreamConnected.value = false;
      streamError.value =
        'Нет соединения со стримом статусов. Браузер попытается переподключиться автоматически.';
    };

    eventSource.value = stream;
  }

  async function startImport() {
    if (snapshot.value.isRunning || isStarting.value) {
      return;
    }

    isStarting.value = true;
    streamError.value = '';
    successMessage.value = '';
    activeTab.value = 'logs';

    try {
      const response = await $fetch<{ started: boolean; snapshot: AleanImportSnapshot }>(
        '/api/admin/alean-import',
        {
          method: 'POST',
        },
      );

      setSnapshot(response.snapshot);

      if (!response.started) {
        streamError.value = 'Выгрузка уже выполняется в другом окне или запросе.';
      }
    } catch (error) {
      console.error('Ошибка запуска выгрузки Alean:', error);
      streamError.value = 'Не удалось запустить выгрузку. Проверьте соединение и попробуйте снова.';
    } finally {
      isStarting.value = false;
    }
  }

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

  function getLogColor(level: AleanImportLogItem['level']) {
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

  function loadSavedSnapshot() {
    if (!import.meta.client) {
      return;
    }

    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return;
    }

    try {
      setSnapshot(JSON.parse(saved) as AleanImportSnapshot);
    } catch (error) {
      console.error('Не удалось восстановить статусы импорта из localStorage:', error);
    }
  }

  onMounted(() => {
    loadSavedSnapshot();
    connectToStream();
  });

  onBeforeUnmount(() => {
    eventSource.value?.close();
    eventSource.value = null;
  });
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div>
        <h1 class="text-h4 font-weight-medium mb-2">Импорт новых объектов Alean</h1>
        <p class="text-medium-emphasis">
          Сначала обновляет информацию по существующим объектам, затем выгружает новые и показывает
          статусы в реальном времени через SSE.
        </p>
      </div>

      <div class="flex flex-wrap gap-3">
        <v-btn
          color="primary"
          rounded="xl"
          variant="flat"
          :prepend-icon="mdiCloudUploadOutline"
          :loading="isStarting"
          :disabled="snapshot.isRunning"
          @click="startImport"
        >
          Запустить синхронизацию
        </v-btn>

        <v-btn rounded="xl" variant="outlined" :prepend-icon="mdiRefresh" @click="connectToStream">
          Переподключить SSE
        </v-btn>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-6">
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
            {{ snapshot.processed }} / {{ snapshot.total || '0' }}
          </div>
        </v-card-text>
      </v-card>

      <v-card class="rounded-3xl border border-slate-200" elevation="0">
        <v-card-text>
          <div class="text-sm text-slate-500">Обновлено</div>
          <div class="mt-2 text-body-1 font-weight-medium text-success">
            {{ snapshot.updatedExisting }}
          </div>
        </v-card-text>
      </v-card>

      <v-card class="rounded-3xl border border-slate-200" elevation="0">
        <v-card-text>
          <div class="text-sm text-slate-500">Новые</div>
          <div class="mt-2 text-body-1 font-weight-medium text-success">{{ snapshot.created }}</div>
        </v-card-text>
      </v-card>

      <v-card class="rounded-3xl border border-slate-200" elevation="0">
        <v-card-text>
          <div class="text-sm text-slate-500">Удалены в Alean</div>
          <div class="mt-2 text-body-1 font-weight-medium text-warning">
            {{ snapshot.missingInAlean }}
          </div>
        </v-card-text>
      </v-card>

      <v-card class="rounded-3xl border border-slate-200" elevation="0">
        <v-card-text>
          <div class="text-sm text-slate-500">Ошибки / пропуски</div>
          <div class="mt-2 text-body-1 font-weight-medium">
            {{ snapshot.failed }} / {{ snapshot.skipped }}
          </div>
        </v-card-text>
      </v-card>
    </div>

    <v-card class="rounded-3xl border border-slate-200" elevation="0">
      <v-card-text class="p-5">
        <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div class="flex flex-wrap items-center gap-3">
            <v-chip
              :color="snapshot.isRunning ? 'primary' : snapshot.error ? 'error' : 'success'"
              variant="tonal"
              rounded="lg"
            >
              <template #prepend>
                <v-icon
                  :icon="snapshot.isRunning ? mdiCloudUploadOutline : mdiCheckCircleOutline"
                />
              </template>
              {{ phaseLabel }}
            </v-chip>

            <v-chip variant="outlined" rounded="lg"
              >Старт: {{ formatDate(snapshot.startedAt) }}</v-chip
            >
            <v-chip variant="outlined" rounded="lg"
              >Финиш: {{ formatDate(snapshot.finishedAt) }}</v-chip
            >
          </div>

          <div class="text-sm text-slate-500">
            Run ID: {{ snapshot.runId || 'еще не запускалось' }}
          </div>
        </div>

        <div class="mt-5">
          <v-progress-linear :model-value="progressPercent" color="primary" height="12" rounded />
          <div class="mt-2 text-sm text-slate-500">Выполнено {{ progressPercent }}%</div>
        </div>
      </v-card-text>
    </v-card>

    <v-alert v-if="streamError" type="warning" variant="tonal" rounded="xl" :text="streamError" />

    <v-alert
      v-if="successMessage"
      type="success"
      variant="tonal"
      rounded="xl"
      :text="successMessage"
    />

    <v-alert
      v-if="snapshot.error"
      type="error"
      variant="tonal"
      rounded="xl"
      :text="snapshot.error"
    />

    <v-card class="rounded-3xl border border-slate-200" elevation="0">
      <v-tabs v-model="activeTab" color="primary">
        <v-tab value="logs">Логи</v-tab>
        <v-tab value="results">Итоги</v-tab>
      </v-tabs>

      <v-card-text v-if="activeTab === 'logs'" class="p-5">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h2 class="text-h6 font-weight-medium">Логи последней синхронизации</h2>
            <p class="text-sm text-slate-500 mt-1">
              Логи сохраняются в localStorage и доступны после перезагрузки страницы.
            </p>
          </div>
          <v-chip variant="outlined" rounded="lg">{{ snapshot.logs.length }} записей</v-chip>
        </div>

        <div v-if="visibleLogs.length" class="mt-5 flex flex-col gap-3">
          <div
            v-for="log in visibleLogs"
            :key="log.id"
            class="rounded-2xl border border-slate-200 px-4 py-3"
          >
            <div class="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <v-chip
                    :color="getLogColor(log.level)"
                    variant="tonal"
                    rounded="lg"
                    size="small"
                  >
                    {{ log.level }}
                  </v-chip>
                  <span class="text-sm text-slate-500">{{ formatDate(log.timestamp) }}</span>
                </div>

                <div class="mt-2 text-body-2">{{ log.message }}</div>

                <NuxtLink
                  v-if="log.href"
                  :to="log.href"
                  class="mt-2 inline-flex items-center gap-1 text-primary no-underline hover:underline"
                >
                  <v-icon :icon="mdiOpenInNew" size="16" />
                  {{ log.linkLabel || 'Открыть объект' }}
                </NuxtLink>
              </div>
            </div>
          </div>
        </div>

        <v-empty-state
          v-else
          class="mt-6"
          headline="Логов пока нет"
          title="Синхронизация еще не запускалась"
          text="Нажмите кнопку «Запустить синхронизацию», чтобы начать обновление и выгрузку."
        />
      </v-card-text>

      <v-card-text v-else class="p-5">
        <div class="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <div class="rounded-2xl border border-slate-200 p-4">
            <div >
              <div class="space-y-4">
                       <v-chip variant="outlined" rounded="lg">
                {{ snapshot.missingListings.length }} записей
              </v-chip>
                <h2 class="text-h6 font-weight-medium">Не обновлены</h2>
                <p class="text-sm text-slate-500 mt-1">
                  Объекты, которых больше нет в Alean и поэтому информация по ним не обновилась.
                </p>
              </div>
            </div>

            <div v-if="snapshot.missingListings.length" class="mt-4 flex flex-col gap-3">
              <div
                v-for="item in snapshot.missingListings"
                :key="item.id"
                class="rounded-2xl border border-slate-200 px-4 py-3"
              >
                <div class="font-weight-medium">{{ item.title }}</div>
                <div class="text-sm text-slate-500 mt-1">{{ item.cityName }}</div>
                <NuxtLink
                  :to="item.href"
                  class="mt-2 inline-flex items-center gap-1 text-primary no-underline hover:underline"
                >
                  <v-icon :icon="mdiOpenInNew" size="16" />
                  {{ item.href }}
                </NuxtLink>
              </div>
            </div>

            <v-empty-state
              v-else
              class="mt-6"
              headline="Нет удаленных объектов"
              title="Все существующие объекты доступны в Alean"
              text="Если объект исчезнет из Alean, он появится в этом списке после запуска синхронизации."
            />
          </div>

          <div class="rounded-2xl border border-slate-200 p-4">
            <div class="flex items-center justify-between gap-3">
              <div class="space-y-4">
                     <v-chip variant="outlined" rounded="lg">
                {{ snapshot.createdListings.length }} записей
              </v-chip>
                <h2 class="text-h6 font-weight-medium">Новые выгруженные</h2>
                <p class="text-sm text-slate-500 mt-1">
                  Объекты, которые были впервые добавлены в проект во время последней синхронизации.
                </p>
              </div>
         
            </div>

            <div v-if="snapshot.createdListings.length" class="mt-4 flex flex-col gap-3">
              <div
                v-for="item in snapshot.createdListings"
                :key="item.id"
                class="rounded-2xl border border-slate-200 px-4 py-3"
              >
                <div class="font-weight-medium">{{ item.title }}</div>
                <div class="text-sm text-slate-500 mt-1">{{ item.cityName }}</div>
                <NuxtLink
                  :to="item.href"
                  class="mt-2 inline-flex items-center gap-1 text-primary no-underline hover:underline"
                >
                  <v-icon :icon="mdiOpenInNew" size="16" />
                  {{ item.href }}
                </NuxtLink>
              </div>
            </div>

            <v-empty-state
              v-else
              class="mt-6"
              headline="Новых объектов нет"
              title="Последняя синхронизация не добавила новых объектов"
              text="После появления новых объектов в Alean они будут показаны в этом списке."
            />
          </div>
        </div>
      </v-card-text>
    </v-card>
  </div>
</template>
