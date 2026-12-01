<script setup lang="ts">
import { SCOPES } from '#shared/auth/scopes';
import type {
AleanPricesEvent,
AleanPricesLogItem,
AleanPricesSnapshot,
} from '#shared/types/admin/alean-prices';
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
      <UAlert
        color="error"
        variant="subtle"
        description="Запускать редко! Желательно раз в месяц, чтобы отображались актуальные цены в каталоге. Процесс очень долгий!"
      />

      <div class="flex flex-wrap items-center gap-3">
        <UButton
          color="primary"
          variant="solid"
          :loading="isPricesStarting"
          :disabled="!pricesForm.endDate || pricesSnapshot.isRunning"
          @click="startPricesImport"
        >
          Выгрузить цены
        </UButton>

        <UButton
          color="error"
          variant="outline"
          :loading="isPricesStopping"
          :disabled="!pricesSnapshot.isRunning"
          @click="stopPricesImport"
        >
          <template #leading>
            <UIcon name="i-lucide-circle-stop" class="size-[18px]" />
          </template>
          Остановить
        </UButton>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-4 xl:grid-cols-4">
      <div class="rounded-3xl border border-slate-200 bg-white p-4">
        <div class="text-sm text-slate-500">Соединение</div>
        <div class="mt-2 flex items-center gap-2 text-base font-medium">
          <UIcon
            :name="isStreamConnected ? 'i-lucide-plug' : 'i-lucide-unplug'"
            class="size-6"
            :class="isStreamConnected ? 'text-success' : 'text-error'"
          />
          {{ isStreamConnected ? 'Подключено' : 'Нет соединения' }}
        </div>
      </div>

      <div class="rounded-3xl border border-slate-200 bg-white p-4">
        <div class="text-sm text-slate-500">Прогресс</div>
        <div class="mt-2 text-base font-medium">
          {{ pricesSnapshot.processedListings }} / {{ pricesSnapshot.totalListings || '0' }}
        </div>
      </div>

      <div class="rounded-3xl border border-slate-200 bg-white p-4">
        <div class="text-sm text-slate-500">Обновлено</div>
        <div class="mt-2 text-base font-medium text-success">
          {{ pricesSnapshot.updatedListings }}
        </div>
      </div>

      <div class="rounded-3xl border border-slate-200 bg-white p-4">
        <div class="text-sm text-slate-500">Ошибки / пропуски</div>
        <div class="mt-2 text-base font-medium">
          {{ pricesSnapshot.failedListings }} / {{ pricesSnapshot.skippedListings }}
        </div>
      </div>
    </div>

    <div class="rounded-3xl border border-slate-200 bg-white p-5">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <UFormField label="Дата начала" hint="Сервер принудительно использует завтрашнюю дату">
          <UInput v-model="pricesForm.startDate" type="date" readonly class="w-full" />
        </UFormField>

        <UFormField label="Дата окончания">
          <UInput v-model="pricesForm.endDate" type="date" class="w-full" />
        </UFormField>
      </div>

      <div class="mt-5">
        <div
          class="h-3 overflow-hidden rounded-full bg-neutral-200"
          role="progressbar"
          :aria-valuenow="progressPercent"
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div class="h-full bg-primary-700" :style="{ width: `${progressPercent}%` }"></div>
        </div>
        <div class="mt-2 text-sm text-slate-500">Выполнено {{ progressPercent }}%</div>
      </div>

      <div class="mt-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex flex-wrap items-center gap-3">
          <UBadge
            :color="
              pricesSnapshot.isRunning ? 'primary' : pricesSnapshot.error ? 'error' : 'success'
            "
            variant="soft"
            size="sm"
          >
            <template #leading>
              <UIcon name="i-lucide-circle-check" class="size-4" />
            </template>
            {{ pricesSnapshot.isRunning ? 'Выгрузка выполняется' : 'Последняя выгрузка завершена' }}
          </UBadge>

          <UBadge color="neutral" variant="outline" size="sm">
            Старт: {{ formatDate(pricesSnapshot.startedAt) }}
          </UBadge>
          <UBadge color="neutral" variant="outline" size="sm">
            Финиш: {{ formatDate(pricesSnapshot.finishedAt) }}
          </UBadge>
        </div>

        <UButton color="neutral" variant="outline" @click="connectToStream">
          <template #leading>
            <UIcon name="i-lucide-refresh-cw" class="size-[18px]" />
          </template>
          Переподключить SSE
        </UButton>
      </div>

        <UAlert
          v-if="streamError"
          class="mt-4"
          color="warning"
          variant="subtle"
          :description="streamError"
        />

        <UAlert
          v-if="pricesSuccess"
          class="mt-4"
          color="success"
          variant="subtle"
          :description="pricesSuccess"
        />

        <UAlert
          v-if="pricesError"
          class="mt-4"
          color="error"
          variant="subtle"
          :description="pricesError"
        />

        <UAlert
          v-if="pricesSnapshot.error"
          class="mt-4"
          color="error"
          variant="subtle"
          :description="pricesSnapshot.error"
        />

        <div v-if="pricesSnapshot.runId" class="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div class="rounded-2xl border border-slate-200 p-4">
            <div class="text-sm text-slate-500">Диапазон</div>
            <div class="mt-2 text-sm">
              {{ pricesSnapshot.startDate }} - {{ pricesSnapshot.endDate }}
            </div>
          </div>

          <div class="rounded-2xl border border-slate-200 p-4">
            <div class="text-sm text-slate-500">Объекты</div>
            <div class="mt-2 text-sm">
              {{ pricesSnapshot.updatedListings }} обновлено / {{ pricesSnapshot.totalListings }}
            </div>
          </div>

          <div class="rounded-2xl border border-slate-200 p-4">
            <div class="text-sm text-slate-500">Периоды</div>
            <div class="mt-2 text-sm">
              {{ pricesSnapshot.createdPeriods }} создано,
              {{ pricesSnapshot.failedListings }} ошибок,
              {{ pricesSnapshot.skippedListings }} пропусков
            </div>
          </div>
        </div>
    </div>

    <div class="rounded-3xl border border-slate-200 bg-white p-5">
      <div class="flex items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-medium">Логи выгрузки цен</h2>
          <p class="mt-1 text-sm text-slate-500">События приходят в реальном времени через SSE.</p>
        </div>
        <UBadge color="neutral" variant="outline" size="sm">
          {{ pricesSnapshot.logs.length }} записей
        </UBadge>
      </div>

      <div v-if="visibleLogs.length" class="mt-5 flex flex-col gap-3">
        <div
          v-for="log in visibleLogs"
          :key="log.id"
          class="rounded-2xl border border-slate-200 px-4 py-3"
        >
          <div class="flex flex-wrap items-center gap-2">
            <UBadge :color="getLogColor(log.level)" variant="soft" size="sm">
              {{ log.level }}
            </UBadge>
            <span class="text-sm text-slate-500">{{ formatDate(log.timestamp) }}</span>
          </div>
          <div class="mt-2 text-sm">{{ log.message }}</div>
        </div>
      </div>

      <div v-else class="mt-6 text-center">
        <p class="text-sm font-semibold text-neutral-500">Логов пока нет</p>
        <p class="mt-2 text-lg font-medium text-secondary-900">Выгрузка еще не запускалась</p>
        <p class="mt-1 text-sm text-neutral-500">
          Нажмите кнопку «Выгрузить цены», чтобы начать процесс и увидеть статусы.
        </p>
      </div>
    </div>
  </div>
</template>
