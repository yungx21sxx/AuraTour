<script setup lang="ts">
import type {
  AleanImportEvent,
  AleanImportLogItem,
  AleanImportSnapshot
} from '#shared/types/admin/alean-import'
import { SCOPES } from '#shared/auth/scopes'
import { apiFetch } from '~/common/api/client'

definePageMeta({
  layout: 'admin',
  requiredScopes: [SCOPES.ADMIN]
})

const STORAGE_KEY = 'admin:alean-import:last-snapshot'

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
    createdListings: []
  }
}

const snapshot = ref<AleanImportSnapshot>(createEmptySnapshot())
const isStarting = ref(false)
const isStreamConnected = ref(false)
const streamError = ref('')
const successMessage = ref('')
const activeTab = ref('logs')
const eventSource = ref<EventSource | null>(null)
const MAX_VISIBLE_LOGS = 100
const visibleLogs = computed(() => snapshot.value.logs.slice(-MAX_VISIBLE_LOGS).reverse())

const phaseLabel = computed(() => {
  if (snapshot.value.isRunning && snapshot.value.phase === 'updating-existing') {
    return 'Обновляются существующие объекты'
  }

  if (snapshot.value.isRunning && snapshot.value.phase === 'importing-new') {
    return 'Выгружаются новые объекты'
  }

  if (snapshot.value.isRunning && snapshot.value.phase === 'removing-photos') {
    return 'Удаляются неактуальные фото'
  }

  if (snapshot.value.isRunning && snapshot.value.phase === 'downloading-photos') {
    return 'Скачиваются фото'
  }

  if (snapshot.value.error) {
    return 'Синхронизация завершилась с ошибкой'
  }

  return 'Последняя синхронизация завершена'
})

const progressPercent = computed(() => {
  if (!snapshot.value.total) {
    return 0
  }

  return Math.min(100, Math.round((snapshot.value.processed / snapshot.value.total) * 100))
})

function persistSnapshot() {
  if (!import.meta.client) {
    return
  }

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      ...snapshot.value,
      logs: []
    })
  )
}

function setSnapshot(nextSnapshot: AleanImportSnapshot) {
  snapshot.value = {
    ...createEmptySnapshot(),
    ...nextSnapshot,
    logs: (nextSnapshot.logs ?? []).slice(-MAX_VISIBLE_LOGS),
    missingListings: nextSnapshot.missingListings ?? [],
    createdListings: nextSnapshot.createdListings ?? []
  }
  persistSnapshot()
}

function appendLog(log: AleanImportLogItem) {
  snapshot.value = {
    ...snapshot.value,
    logs: [...snapshot.value.logs, log].slice(-MAX_VISIBLE_LOGS)
  }
  persistSnapshot()
}

function applyEvent(event: AleanImportEvent) {
  if (event.type === 'snapshot') {
    setSnapshot(event.payload)
    return
  }

  if (event.type === 'summary') {
    snapshot.value = {
      ...snapshot.value,
      ...event.payload
    }
    persistSnapshot()

    if (!event.payload.isRunning && !event.payload.error && event.payload.finishedAt) {
      successMessage.value = `Синхронизация завершена. Обновлено: ${event.payload.updatedExisting}, новых: ${event.payload.created}, удалено в Alean: ${event.payload.missingInAlean}.`
    }

    return
  }

  if (event.type === 'log') {
    appendLog(event.payload)
  }
}

function connectToStream() {
  if (!import.meta.client) {
    return
  }

  eventSource.value?.close()
  streamError.value = ''

  const stream = new EventSource('/api/admin/alean-import/stream')

  stream.onopen = () => {
    isStreamConnected.value = true
    streamError.value = ''
  }

  stream.onmessage = (message) => {
    try {
      const parsed = JSON.parse(message.data) as AleanImportEvent
      applyEvent(parsed)
    } catch (error) {
      console.error('Ошибка парсинга SSE Alean import:', error)
    }
  }

  stream.onerror = () => {
    isStreamConnected.value = false
    streamError.value
      = 'Нет соединения со стримом статусов. Браузер попытается переподключиться автоматически.'
  }

  eventSource.value = stream
}

async function startImport() {
  if (snapshot.value.isRunning || isStarting.value) {
    return
  }

  isStarting.value = true
  streamError.value = ''
  successMessage.value = ''
  activeTab.value = 'logs'

  try {
    const response = await apiFetch<{ started: boolean, snapshot: AleanImportSnapshot }>(
      '/api/admin/alean-import',
      {
        method: 'POST'
      }
    )

    setSnapshot(response.snapshot)

    if (!response.started) {
      streamError.value = 'Выгрузка уже выполняется в другом окне или запросе.'
    }
  } catch (error) {
    console.error('Ошибка запуска выгрузки Alean:', error)
    streamError.value = 'Не удалось запустить выгрузку. Проверьте соединение и попробуйте снова.'
  } finally {
    isStarting.value = false
  }
}

function formatDate(date: string | null) {
  if (!date) {
    return 'Не запущено'
  }

  return new Date(date).toLocaleString('ru-RU', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

function getLogColor(level: AleanImportLogItem['level']) {
  if (level === 'success') {
    return 'success'
  }

  if (level === 'warning') {
    return 'warning'
  }

  if (level === 'error') {
    return 'error'
  }

  return 'info'
}

function loadSavedSnapshot() {
  if (!import.meta.client) {
    return
  }

  const saved = localStorage.getItem(STORAGE_KEY)

  if (!saved) {
    return
  }

  try {
    setSnapshot(JSON.parse(saved) as AleanImportSnapshot)
  } catch (error) {
    console.error('Не удалось восстановить статусы импорта из localStorage:', error)
  }
}

onMounted(() => {
  loadSavedSnapshot()
  connectToStream()
})

onBeforeUnmount(() => {
  eventSource.value?.close()
  eventSource.value = null
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap gap-3">
        <UButton
          color="primary"
          variant="solid"
          :loading="isStarting"
          :disabled="snapshot.isRunning"
          @click="startImport"
        >
          <template #leading>
            <UIcon name="i-lucide-cloud-upload" class="size-[18px]" />
          </template>
          Запустить синхронизацию
        </UButton>

        <UButton color="neutral" variant="outline" @click="connectToStream">
          <template #leading>
            <UIcon name="i-lucide-refresh-cw" class="size-[18px]" />
          </template>
          Переподключить SSE
        </UButton>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-6">
      <div class="rounded-3xl border border-slate-200 bg-white p-4">
        <div class="text-sm text-slate-500">
          Соединение
        </div>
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
        <div class="text-sm text-slate-500">
          Прогресс
        </div>
        <div class="mt-2 text-base font-medium">
          {{ snapshot.processed }} / {{ snapshot.total || '0' }}
        </div>
      </div>

      <div class="rounded-3xl border border-slate-200 bg-white p-4">
        <div class="text-sm text-slate-500">
          Обновлено
        </div>
        <div class="mt-2 text-base font-medium text-success">
          {{ snapshot.updatedExisting }}
        </div>
      </div>

      <div class="rounded-3xl border border-slate-200 bg-white p-4">
        <div class="text-sm text-slate-500">
          Новые
        </div>
        <div class="mt-2 text-base font-medium text-success">
          {{ snapshot.created }}
        </div>
      </div>

      <div class="rounded-3xl border border-slate-200 bg-white p-4">
        <div class="text-sm text-slate-500">
          Удалены в Alean
        </div>
        <div class="mt-2 text-base font-medium text-warning">
          {{ snapshot.missingInAlean }}
        </div>
      </div>

      <div class="rounded-3xl border border-slate-200 bg-white p-4">
        <div class="text-sm text-slate-500">
          Ошибки / пропуски
        </div>
        <div class="mt-2 text-base font-medium">
          {{ snapshot.failed }} / {{ snapshot.skipped }}
        </div>
      </div>
    </div>

    <div class="rounded-3xl border border-slate-200 bg-white p-5">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex flex-wrap items-center gap-3">
          <UBadge
            :color="snapshot.isRunning ? 'primary' : snapshot.error ? 'error' : 'success'"
            variant="soft"
            size="sm"
          >
            <template #leading>
              <UIcon
                :name="snapshot.isRunning ? 'i-lucide-cloud-upload' : 'i-lucide-circle-check'"
                class="size-4"
              />
            </template>
            {{ phaseLabel }}
          </UBadge>

          <UBadge color="neutral" variant="outline" size="sm">
            Старт: {{ formatDate(snapshot.startedAt) }}
          </UBadge>
          <UBadge color="neutral" variant="outline" size="sm">
            Финиш: {{ formatDate(snapshot.finishedAt) }}
          </UBadge>
        </div>

        <div class="text-sm text-slate-500">
          Run ID: {{ snapshot.runId || 'еще не запускалось' }}
        </div>
      </div>

      <div class="mt-5">
        <div
          class="h-3 overflow-hidden rounded-full bg-neutral-200"
          role="progressbar"
          :aria-valuenow="progressPercent"
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div class="h-full bg-primary-700" :style="{ width: `${progressPercent}%` }" />
        </div>
        <div class="mt-2 text-sm text-slate-500">
          Выполнено {{ progressPercent }}%
        </div>
      </div>
    </div>

    <UAlert v-if="streamError" color="warning" variant="subtle" :description="streamError" />

    <UAlert v-if="successMessage" color="success" variant="subtle" :description="successMessage" />

    <UAlert v-if="snapshot.error" color="error" variant="subtle" :description="snapshot.error" />

    <div class="overflow-hidden rounded-3xl border border-slate-200 bg-white">
      <UTabs
        v-model="activeTab"
        :content="false"
        color="primary"
        variant="link"
        :items="[
          { label: 'Логи', value: 'logs' },
          { label: 'Итоги', value: 'results' }
        ]"
      />

      <div v-if="activeTab === 'logs'" class="p-5">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-medium">
              Логи последней синхронизации
            </h2>
            <p class="mt-1 text-sm text-slate-500">
              Логи сохраняются в localStorage и доступны после перезагрузки страницы.
            </p>
          </div>
          <UBadge color="neutral" variant="outline" size="sm">
            {{ snapshot.logs.length }} записей
          </UBadge>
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
                  <UBadge :color="getLogColor(log.level)" variant="soft" size="sm">
                    {{ log.level }}
                  </UBadge>
                  <span class="text-sm text-slate-500">{{ formatDate(log.timestamp) }}</span>
                </div>

                <div class="mt-2 text-sm">
                  {{ log.message }}
                </div>

                <NuxtLink
                  v-if="log.href"
                  :to="log.href"
                  class="mt-2 inline-flex items-center gap-1 text-primary-700 no-underline hover:underline"
                >
                  <UIcon name="i-lucide-external-link" class="size-4" />
                  {{ log.linkLabel || 'Открыть объект' }}
                </NuxtLink>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="mt-6 text-center">
          <p class="text-sm font-semibold text-neutral-500">
            Логов пока нет
          </p>
          <p class="mt-2 text-lg font-medium text-secondary-900">
            Синхронизация еще не запускалась
          </p>
          <p class="mt-1 text-sm text-neutral-500">
            Нажмите кнопку «Запустить синхронизацию», чтобы начать обновление и выгрузку.
          </p>
        </div>
      </div>

      <div v-else class="p-5">
        <div class="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <div class="rounded-2xl border border-slate-200 p-4">
            <div>
              <div class="space-y-4">
                <UBadge color="neutral" variant="outline" size="sm">
                  {{ snapshot.missingListings.length }} записей
                </UBadge>
                <h2 class="text-lg font-medium">
                  Не обновлены
                </h2>
                <p class="mt-1 text-sm text-slate-500">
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
                <div class="font-medium">
                  {{ item.title }}
                </div>
                <div class="mt-1 text-sm text-slate-500">
                  {{ item.cityName }}
                </div>
                <NuxtLink
                  :to="item.href"
                  class="mt-2 inline-flex items-center gap-1 text-primary-700 no-underline hover:underline"
                >
                  <UIcon name="i-lucide-external-link" class="size-4" />
                  {{ item.href }}
                </NuxtLink>
              </div>
            </div>

            <div v-else class="mt-6 text-center">
              <p class="text-sm font-semibold text-neutral-500">
                Нет удаленных объектов
              </p>
              <p class="mt-2 text-lg font-medium text-secondary-900">
                Все существующие объекты доступны в Alean
              </p>
              <p class="mt-1 text-sm text-neutral-500">
                Если объект исчезнет из Alean, он появится в этом списке после запуска
                синхронизации.
              </p>
            </div>
          </div>

          <div class="rounded-2xl border border-slate-200 p-4">
            <div class="flex items-center justify-between gap-3">
              <div class="space-y-4">
                <UBadge color="neutral" variant="outline" size="sm">
                  {{ snapshot.createdListings.length }} записей
                </UBadge>
                <h2 class="text-lg font-medium">
                  Новые выгруженные
                </h2>
                <p class="mt-1 text-sm text-slate-500">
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
                <div class="font-medium">
                  {{ item.title }}
                </div>
                <div class="mt-1 text-sm text-slate-500">
                  {{ item.cityName }}
                </div>
                <NuxtLink
                  :to="item.href"
                  class="mt-2 inline-flex items-center gap-1 text-primary-700 no-underline hover:underline"
                >
                  <UIcon name="i-lucide-external-link" class="size-4" />
                  {{ item.href }}
                </NuxtLink>
              </div>
            </div>

            <div v-else class="mt-6 text-center">
              <p class="text-sm font-semibold text-neutral-500">
                Новых объектов нет
              </p>
              <p class="mt-2 text-lg font-medium text-secondary-900">
                Последняя синхронизация не добавила новых объектов
              </p>
              <p class="mt-1 text-sm text-neutral-500">
                После появления новых объектов в Alean они будут показаны в этом списке.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
