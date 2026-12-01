<script setup lang="ts">
  import { numberToVariantsString } from '#shared/utils/wordForms';
  import AppModal from '~/common/ui/base/AppModal.vue';
  import FilterForm from '~/modules/Search/components/filters/FilterForm.vue';
  import type { IFiltersInput } from '~/modules/Search/types/dto.types';
  import type { IFiltersResponse } from '~/modules/Search/types/response.types';

  const open = defineModel<boolean>({ required: true });
  const filters = defineModel<IFiltersInput>('filters', { required: true });

  defineProps<{
    count: number;
    loading: boolean;
    options: IFiltersResponse | null;
  }>();

  const emit = defineEmits<{
    reset: [];
  }>();
</script>

<template>
  <AppModal v-model:open="open" title="Фильтры" modal-class="max-w-[600px]">
    <template #header>
      <div class="mb-5 flex shrink-0 items-center justify-between gap-3">
        <h2 class="m-0 text-xl font-semibold text-secondary-900">Фильтры</h2>
        <UButton color="neutral" variant="ghost" @click="emit('reset')">Сбросить</UButton>
      </div>
    </template>
    <div class="sm:max-h-[70vh] sm:overflow-y-auto">
      <FilterForm v-model="filters" :options="options" />
    </div>
    <template #footer>
      <UButton block :loading="loading" @click="open = false">
        {{ count > 0 ? `Показать ${numberToVariantsString(count)}` : 'Жилье не найдено' }}
      </UButton>
    </template>
  </AppModal>
</template>
