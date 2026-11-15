<script setup lang="ts">
  import { mdiAccountSearchOutline, mdiHomeCityOutline } from '@mdi/js';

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
</script>

<template>
  <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
    <v-autocomplete
      v-model="selectedListingId"
      :items="listingItems"
      :loading="listingLookupLoading"
      :prepend-inner-icon="mdiHomeCityOutline"
      item-title="label"
      item-value="id"
      label="Объект"
      hide-details
      clearable
      no-filter
      @update:search="emit('searchListing', $event)"
    />
    <v-text-field
      :model-value="guest"
      :prepend-inner-icon="mdiAccountSearchOutline"
      label="Номер, телефон или имя"
      hide-details
      clearable
      @update:model-value="emit('guestInput', $event)"
    />
  </div>
</template>
