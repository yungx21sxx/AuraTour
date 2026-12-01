<script setup lang="ts">
  import AppModal from '~/common/ui/base/AppModal.vue';
  import type { ApiError } from '~/common/api/client';
  import CatalogListingsMap from '~/modules/Search/components/CatalogListingsMap.vue';
      import FilterForm from '~/modules/Search/components/filters/FilterForm.vue';
  import { numberToVariantsString } from '#shared/utils/wordForms';
  import type { IFiltersInput } from '~/modules/Search/types/dto.types';
  import type { IFiltersResponse } from '~/modules/Search/types/response.types';

  const open = defineModel<boolean>({ required: true });
  const filters = defineModel<IFiltersInput>('filters', { required: true });

  defineProps<{
    count: number;
    filtering: boolean;
    options: IFiltersResponse | null;
  }>();

  const emit = defineEmits<{
    'open-filters': [];
    error: [error: ApiError];
  }>();

  const { isMobile } = useDevice();
</script>

<template>
  <AppModal v-model:open="open" bare fullscreen mode="modal">
      <div
        class="h-[100svh] bg-neutral-50"
        :class="{
          'modal-mobile': isMobile,
          'modal-desktop': !isMobile,
        }"
      >
        <div v-if="!isMobile" class="map-filters relative">
          <FilterForm v-model="filters" :options="options" />
          <div
            class="sticky bottom-0 flex h-10 w-full items-center justify-center rounded-xl bg-primary-700 px-4 py-2 text-center text-white transition-all"
          >
            <UProgress v-if="filtering" class="w-full" color="primary" />
            <span v-else>{{
              count > 0 ? `${numberToVariantsString(count)}` : 'Жилье не найдено'
            }}</span>
          </div>
        </div>
        <div class="map-container">
          <div class="header">
            <UButton
              v-if="isMobile"
              color="primary"
              block
              class="btn-filter btn-primary"
              @click="emit('open-filters')"
            >
              <template #leading>
                <UIcon name="i-lucide-sliders-horizontal" class="size-6" />
              </template>
              Фильтры жилья
            </UButton>
            <UButton color="tertiary" variant="solid" class="shadow-md" @click="open = false">
              <template #leading>
                <UIcon name="i-lucide-x" class="size-6" />
              </template>
              Закрыть
            </UButton>
          </div>
          <CatalogListingsMap target="modal" :active="open" @error="emit('error', $event)" />
        </div>
      </div>
  </AppModal>
</template>

<style scoped lang="scss">
  .modal-desktop {
    display: grid;
    grid-template-columns: 340px auto;
    max-height: 100svh;

    .map-filters {
      overflow-y: auto;
      padding: 24px;
    }
  }

  .header {
    position: absolute;
    z-index: 1000;
    padding: 10px;
    display: flex;
    width: 100%;
    gap: 16px;
    .btn-filter {
      flex: 1;
    }
  }
</style>