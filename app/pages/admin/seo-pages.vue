<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import {
    mdiContentSaveOutline,
    mdiFileDocumentOutline,
    mdiMagnify,
    mdiMapMarkerOutline,
    mdiRefresh,
    mdiShapeOutline,
  } from '@mdi/js';
  import { computed, ref, watch } from 'vue';
  import { apiFetch } from '~/common/api/client';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN],
  });

  interface SeoPageAdminItem {
    id: number;
    path: string;
    smallTitle: string | null;
    title: string;
    description: string;
    lastModified: string;
    city: {
      id: number;
      name: string;
      slug: string;
    } | null;
    ListingType: {
      id: number;
      name: string;
      value: string;
    } | null;
  }

  interface SeoPagesResponse {
    items: SeoPageAdminItem[];
  }

  interface EditableSeoPage extends SeoPageAdminItem {
    saving: boolean;
  }

  const searchQuery = ref('');
  const successMessage = ref('');
  const errorMessage = ref('');
  const originalValues = ref<Record<number, { title: string; description: string }>>({});
  const seoPages = ref<EditableSeoPage[]>([]);

  const { data, error, status, refresh } = await useAsyncData('admin-seo-pages', () =>
    apiFetch<SeoPagesResponse>('/api/admin/seo-pages'),
  );

  watch(
    data,
    (value) => {
      const items = value?.items || [];

      seoPages.value = items.map((item) => ({
        ...item,
        saving: false,
      }));

      originalValues.value = Object.fromEntries(
        items.map((item) => [
          item.id,
          {
            title: item.title,
            description: item.description,
          },
        ]),
      );
    },
    { immediate: true },
  );

  const filteredSeoPages = computed(() => {
    const query = searchQuery.value.trim().toLowerCase();

    if (!query) {
      return seoPages.value;
    }

    return seoPages.value.filter((page) =>
      [
        page.path,
        page.smallTitle || '',
        page.title,
        page.description,
        page.city?.name || '',
        page.ListingType?.name || '',
      ].some((value) => value.toLowerCase().includes(query)),
    );
  });

  function isDirty(page: EditableSeoPage) {
    const originalValue = originalValues.value[page.id];

    if (!originalValue) {
      return false;
    }

    return page.title !== originalValue.title || page.description !== originalValue.description;
  }

  function resetPage(page: EditableSeoPage) {
    const originalValue = originalValues.value[page.id];

    if (!originalValue) {
      return;
    }

    page.title = originalValue.title;
    page.description = originalValue.description;
  }

  async function savePage(page: EditableSeoPage) {
    if (!isDirty(page)) {
      return;
    }

    page.saving = true;
    errorMessage.value = '';

    try {
      const response = await apiFetch<{ item: SeoPageAdminItem }>(
        `/api/admin/seo-pages/${page.id}`,
        {
          method: 'PUT',
          body: {
            title: page.title,
            description: page.description,
          },
        },
      );

      page.title = response.item.title;
      page.description = response.item.description;
      page.lastModified = response.item.lastModified;
      originalValues.value[page.id] = {
        title: response.item.title,
        description: response.item.description,
      };
      successMessage.value = `SEO-страница "${page.path}" обновлена`;
    } catch (error) {
      console.error('Ошибка при обновлении SEO-страницы:', error);
      errorMessage.value = `Не удалось сохранить изменения для "${page.path}"`;
    } finally {
      page.saving = false;
    }
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString('ru-RU', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function handleSuccessSnackbarUpdate(value: boolean) {
    if (!value) {
      successMessage.value = '';
    }
  }
</script>

<template>
  <div class="seo-pages">
    <div
      class="seo-pages__header mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"
    >
      <div>
        <h1 class="text-h4 font-weight-medium mb-2">SEO-страницы</h1>
        <p class="text-medium-emphasis">
          Отдельное редактирование только заголовка и описания SEO-страниц каталога
        </p>
      </div>

      <div class="flex flex-col gap-3 sm:flex-row">
        <v-text-field
          v-model="searchQuery"
          :prepend-inner-icon="mdiMagnify"
          label="Поиск по пути, заголовку или описанию"
          variant="solo-filled"
          flat
          hide-details
          clearable
          rounded="lg"
          class="min-w-[320px]"
        />

        <v-btn
          :prepend-icon="mdiRefresh"
          variant="outlined"
          rounded="lg"
          :loading="status === 'pending'"
          @click="refresh()"
        >
          Обновить
        </v-btn>
      </div>
    </div>

    <v-alert
      v-if="errorMessage"
      type="error"
      variant="tonal"
      rounded="xl"
      class="mb-4"
      :text="errorMessage"
    />

    <div v-if="status === 'pending'" class="grid grid-cols-1 gap-4">
      <v-skeleton-loader
        v-for="index in 4"
        :key="index"
        class="rounded-3xl border border-slate-200"
        type="article"
      />
    </div>

    <v-alert
      v-else-if="error"
      type="error"
      variant="tonal"
      rounded="xl"
      text="Не удалось загрузить SEO-страницы. Попробуйте обновить страницу или повторить запрос."
    />

    <div v-else-if="filteredSeoPages.length" class="grid grid-cols-1 gap-4">
      <v-card
        v-for="page in filteredSeoPages"
        :key="page.id"
        class="rounded-3xl border border-slate-200 bg-white shadow-sm"
        elevation="0"
      >
        <v-card-text class="p-5">
          <div class="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <v-chip color="primary" variant="tonal" rounded="lg" size="small">
                  <template #prepend>
                    <v-icon :icon="mdiFileDocumentOutline" size="16" />
                  </template>
                  {{ page.path }}
                </v-chip>

                <v-chip v-if="page.city" variant="outlined" rounded="lg" size="small">
                  <template #prepend>
                    <v-icon :icon="mdiMapMarkerOutline" size="16" />
                  </template>
                  {{ page.city.name }}
                </v-chip>

                <v-chip v-if="page.ListingType" variant="outlined" rounded="lg" size="small">
                  <template #prepend>
                    <v-icon :icon="mdiShapeOutline" size="16" />
                  </template>
                  {{ page.ListingType.name }}
                </v-chip>
              </div>

              <div v-if="page.smallTitle" class="mt-3 text-sm text-slate-500">
                Короткий заголовок: {{ page.smallTitle }}
              </div>
              <div class="mt-2 text-sm text-slate-500">
                Последнее изменение: {{ formatDate(page.lastModified) }}
              </div>
            </div>

            <v-chip v-if="isDirty(page)" color="warning" variant="tonal" rounded="lg" size="small">
              Есть несохраненные изменения
            </v-chip>
          </div>

          <div class="space-y-4 mt-6">
            <v-text-field
              v-model="page.title"
              label="Заголовок"
              variant="outlined"
              density="comfortable"
              rounded="xl"
              hide-details
            />
            <v-textarea
              v-model="page.description"
              label="Описание"
              variant="outlined"
              density="comfortable"
              rounded="xl"
              rows="4"
              auto-grow
              hide-details
            />
          </div>

          <div class="mt-4 flex flex-wrap gap-3">
            <v-btn
              color="primary"
              variant="flat"
              rounded="xl"
              :prepend-icon="mdiContentSaveOutline"
              :loading="page.saving"
              :disabled="!isDirty(page)"
              @click="savePage(page)"
            >
              Сохранить
            </v-btn>

            <v-btn
              variant="outlined"
              rounded="xl"
              :disabled="page.saving || !isDirty(page)"
              @click="resetPage(page)"
            >
              Сбросить
            </v-btn>
          </div>
        </v-card-text>
      </v-card>
    </div>

    <v-empty-state
      v-else
      class="mt-8"
      headline="SEO-страницы не найдены"
      title="Нет данных для отображения"
      text="Попробуйте очистить поиск или проверьте наличие SEO-страниц в базе."
    />

    <v-snackbar
      :model-value="Boolean(successMessage)"
      color="success"
      timeout="2500"
      @update:model-value="handleSuccessSnackbarUpdate"
    >
      {{ successMessage }}
    </v-snackbar>
  </div>
</template>
