<script setup lang="ts">
    
  const selectedListingId = defineModel<number | null>('listingId', { required: true });

  defineProps<{
    listingItems: { id: number; label: string }[];
    listingLookupLoading: boolean;
    guest: string | null;
  }>();

  const emit = defineEmits<{
    searchListing: [value: string];
    guestInput: [value: string | null];
  }>();

  function onGuest(value: string | number | null) {
    if (value == null || value === '') {
      emit('guestInput', null);
      return;
    }
    emit('guestInput', String(value));
  }
</script>

<template>
  <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
    <UFormField label="Объект" class="w-full">
      <USelectMenu
        v-model="selectedListingId"
        :items="listingItems.map((item) => ({ label: item.label, value: item.id }))"
        :loading="listingLookupLoading"
        value-key="value"
        label-key="label"
        ignore-filter
        clear
        class="w-full"
        @update:search-term="emit('searchListing', $event)"
      >
        <template #leading>
          <UIcon name="i-lucide-building" class="size-5" />
        </template>
      </USelectMenu>
    </UFormField>
    <UFormField label="Номер, телефон или имя" class="w-full">
      <UInput :model-value="guest ?? ''" class="w-full" @update:model-value="onGuest">
        <template #leading>
          <UIcon name="i-lucide-user-search" class="size-5" />
        </template>
        <template v-if="guest" #trailing>
          <UButton
            type="button"
            color="neutral"
            variant="ghost"
            square
            size="xs"
            aria-label="Очистить"
            @click="emit('guestInput', null)"
          >
            <UIcon name="i-lucide-x" class="size-4" />
          </UButton>
        </template>
      </UInput>
    </UFormField>
  </div>
</template>
