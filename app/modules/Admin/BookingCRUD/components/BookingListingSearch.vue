<script setup lang="ts">
  import type {
    ListingLookupItem,
    ListingLookupResponse,
  } from '#shared/types/response/listing.response';
  import { mdiMagnify } from '@mdi/js';
  import { onScopeDispose, ref, watch } from 'vue';
  import { apiFetch } from '~/common/api/client';

  const emit = defineEmits<{
    select: [listing: ListingLookupItem];
  }>();

  const searchInput = ref('');
  const results = ref<ListingLookupItem[]>([]);
  const loading = ref(false);
  const searched = ref(false);
  let searchTimer: ReturnType<typeof setTimeout> | undefined;

  const sourceLabels: Record<ListingLookupItem['sourceType'], string> = {
    MANUAL: 'Наш объект',
    ALEAN: 'Алеан',
  };

  onScopeDispose(() => {
    if (searchTimer) clearTimeout(searchTimer);
  });

  watch(searchInput, (value) => {
    if (searchTimer) clearTimeout(searchTimer);
    const query = value.trim();
    if (query.length < 2) {
      results.value = [];
      searched.value = false;
      loading.value = false;
      return;
    }

    loading.value = true;
    searchTimer = setTimeout(() => {
      void lookup(query);
    }, 300);
  });

  async function lookup(query: string) {
    try {
      const response = await apiFetch<ListingLookupResponse>('/api/listings/lookup', {
        params: { q: query },
      });
      if (searchInput.value.trim() !== query) return;
      results.value = response.listings;
      searched.value = true;
    } catch {
      if (searchInput.value.trim() !== query) return;
      results.value = [];
      searched.value = true;
    } finally {
      if (searchInput.value.trim() === query) loading.value = false;
    }
  }
</script>

<template>
  <div>
    <v-text-field
      v-model="searchInput"
      density="comfortable"
      :prepend-inner-icon="mdiMagnify"
      label="Название объекта"
      hide-details
      clearable
      variant="outlined"
    />

    <v-progress-linear v-if="loading" class="mt-3" color="primary" indeterminate rounded />

    <div
      v-else-if="results.length"
      class="mt-3 overflow-hidden rounded-xl border border-md3-outlineVariant bg-white"
    >
      <button
        v-for="item in results"
        :key="item.id"
        type="button"
        class="flex w-full items-center justify-between gap-3 border-0 border-b border-solid border-md3-outlineVariant bg-white px-3 py-3 text-left last:border-b-0 hover:bg-md3-surfaceContainerLow focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-md3-primary"
        @click="emit('select', item)"
      >
        <span class="min-w-0">
          <span class="block truncate font-semibold text-md3-onSurface">{{ item.title }}</span>
          <span class="mt-0.5 block text-sm text-md3-onSurfaceVariant">{{ item.city }}</span>
        </span>
        <v-chip
          :color="item.sourceType === 'ALEAN' ? 'secondary' : 'primary'"
          size="small"
          variant="tonal"
        >
          {{ sourceLabels[item.sourceType] }}
        </v-chip>
      </button>
    </div>

    <p v-else-if="searched" class="mb-0 mt-3 text-sm text-md3-onSurface">
      Такого объекта нет. Проверьте название.
    </p>
  </div>
</template>
