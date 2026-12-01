<script setup lang="ts">
import { SCOPES } from '#shared/auth/scopes';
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

  const toast = useToast();

  watch(successMessage, (message) => {
    if (!message) {
      return;
    }

    toast.add({ title: message, color: 'success', duration: 2500 });
    successMessage.value = '';
  });
</script>

<template>
  <div class="seo-pages">
    <div
      class="seo-pages__header mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"
    >
      <div class="flex flex-col gap-3 sm:flex-row sm:items-end">
        <UFormField label="Поиск по пути, заголовку или описанию" class="min-w-[320px]">
          <UInput v-model="searchQuery" class="w-full">
            <template #leading>
              <UIcon name="i-lucide-search" class="size-4" />
            </template>
            <template v-if="searchQuery" #trailing>
              <UButton
                color="neutral"
                variant="ghost"
                size="xs"
                square
                aria-label="Очистить"
                @click="searchQuery = ''"
              >
                <UIcon name="i-lucide-x" class="size-3.5" />
              </UButton>
            </template>
          </UInput>
        </UFormField>

        <UButton
          color="neutral"
          variant="outline"
          :loading="status === 'pending'"
          @click="refresh()"
        >
          <template #leading>
            <UIcon name="i-lucide-refresh-cw" class="size-[18px]" />
          </template>
          Обновить
        </UButton>
      </div>
    </div>

    <UAlert
      v-if="errorMessage"
      color="error"
      variant="subtle"
      class="mb-4"
      :description="errorMessage"
    />

    <div v-if="status === 'pending'" class="grid grid-cols-1 gap-4">
      <USkeleton
        v-for="index in 4"
        :key="index"
        class="h-48 rounded-3xl border border-slate-200"
      />
    </div>

    <UAlert
      v-else-if="error"
      color="error"
      variant="subtle"
      description="Не удалось загрузить SEO-страницы. Попробуйте обновить страницу или повторить запрос."
    />

    <div v-else-if="filteredSeoPages.length" class="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <div
        v-for="page in filteredSeoPages"
        :key="page.id"
        class="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div class="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <UBadge color="primary" variant="soft" size="sm">
                <template #leading>
                  <UIcon name="i-lucide-file-text" class="size-4" />
                </template>
                {{ page.path }}
              </UBadge>

              <UBadge v-if="page.city" color="neutral" variant="outline" size="sm">
                <template #leading>
                  <UIcon name="i-lucide-map-pin" class="size-4" />
                </template>
                {{ page.city.name }}
              </UBadge>

              <UBadge v-if="page.ListingType" color="neutral" variant="outline" size="sm">
                <template #leading>
                  <UIcon name="i-lucide-shapes" class="size-4" />
                </template>
                {{ page.ListingType.name }}
              </UBadge>
            </div>

            <div v-if="page.smallTitle" class="mt-3 text-sm text-slate-500">
              Короткий заголовок: {{ page.smallTitle }}
            </div>
            <div class="mt-2 text-sm text-slate-500">
              Последнее изменение: {{ formatDate(page.lastModified) }}
            </div>
          </div>

          <UBadge v-if="isDirty(page)" color="warning" variant="soft" size="sm">
            Есть несохраненные изменения
          </UBadge>
        </div>

        <div class="mt-6 space-y-4">
          <UFormField label="Заголовок">
            <UInput v-model="page.title" class="w-full" />
          </UFormField>
          <UFormField label="Описание">
            <UTextarea v-model="page.description" :rows="4" autoresize class="w-full" />
          </UFormField>
        </div>

        <div class="mt-4 flex flex-wrap gap-3">
          <UButton
            color="primary"
            variant="solid"
            :loading="page.saving"
            :disabled="!isDirty(page)"
            @click="savePage(page)"
          >
            <template #leading>
              <UIcon name="i-lucide-save" class="size-[18px]" />
            </template>
            Сохранить
          </UButton>

          <UButton
            color="neutral"
            variant="outline"
            :disabled="page.saving || !isDirty(page)"
            @click="resetPage(page)"
          >
            Сбросить
          </UButton>
        </div>
      </div>
    </div>

    <div v-else class="mt-8 text-center">
      <p class="text-sm font-semibold text-neutral-500">SEO-страницы не найдены</p>
      <p class="mt-2 text-lg font-medium text-secondary-900">Нет данных для отображения</p>
      <p class="mt-1 text-sm text-neutral-500">
        Попробуйте очистить поиск или проверьте наличие SEO-страниц в базе.
      </p>
    </div>
  </div>
</template>
