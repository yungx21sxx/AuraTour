<script setup lang="ts">
  import type {
    ListingLookupItem,
    ListingLookupResponse,
  } from '#shared/types/response/listing.response';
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
    <UFormField label="Название объекта" class="w-full">
      <UInput v-model="searchInput" class="w-full">
        <template #leading>
          <UIcon name="i-lucide-search" class="size-5" />
        </template>
        <template v-if="searchInput" #trailing>
          <UButton
            type="button"
            color="neutral"
            variant="ghost"
            square
            size="xs"
            aria-label="Очистить"
            @click="searchInput = ''"
          >
            <UIcon name="i-lucide-x" class="size-4" />
          </UButton>
        </template>
      </UInput>
    </UFormField>

    <div v-if="loading" class="mt-3 h-1 w-full animate-pulse rounded bg-primary-200" />

    <div
      v-else-if="results.length"
      class="mt-3 overflow-hidden rounded-xl border border-neutral-300 bg-white"
    >
      <button
        v-for="item in results"
        :key="item.id"
        type="button"
        class="flex w-full items-center justify-between gap-3 border-0 border-b border-solid border-neutral-300 bg-white px-3 py-3 text-left last:border-b-0 hover:bg-neutral-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary-700"
        @click="emit('select', item)"
      >
        <span class="min-w-0">
          <span class="block truncate font-semibold text-secondary-900">{{ item.title }}</span>
          <span class="mt-0.5 block text-sm text-secondary-500">{{ item.city }}</span>
        </span>
        <UBadge
          :color="item.sourceType === 'ALEAN' ? 'secondary' : 'primary'"
          size="sm"
          variant="soft"
        >
          {{ sourceLabels[item.sourceType] }}
        </UBadge>
      </button>
    </div>

    <p v-else-if="searched" class="mb-0 mt-3 text-sm text-secondary-900">
      Такого объекта нет. Проверьте название.
    </p>
  </div>
</template>
