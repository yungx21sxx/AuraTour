<script setup lang="ts">
  import type { ApiError } from '~/common/api/client';
  import CatalogListingsMap from '~/modules/Search/components/CatalogListingsMap.vue';
  import { mdiClose, mdiTuneVariant } from '@mdi/js';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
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
  <v-dialog v-model="open" fullscreen>
    <v-card>
      <div
        :class="[
          {
            'modal-mobile': isMobile,
            'modal-desktop': !isMobile,
          },
        ]"
      >
        <div v-if="!isMobile" class="map-filters relative">
          <FilterForm v-model="filters" :options="options" />
          <div
            class="sticky bottom-0 py-2 h-[40px] px-4 text-white bg-md3-primary rounded-xl text-center w-full flex items-center justify-center transition-all"
          >
            <v-progress-linear v-if="filtering" indeterminate></v-progress-linear>
            <span v-else>{{
              count > 0 ? `${numberToVariantsString(count)}` : 'Жилье не найдено'
            }}</span>
          </div>
        </div>
        <div class="map-container">
          <div class="header">
            <BtnPrimary
              v-if="isMobile"
              class="btn-filter"
              :prepend-icon="mdiTuneVariant"
              @click="emit('open-filters')"
              >Фильтры жилья</BtnPrimary
            >
            <v-btn color="tertiary" :elevation="4" :prepend-icon="mdiClose" @click="open = false"
              >Закрыть</v-btn
            >
          </div>
          <CatalogListingsMap target="modal" :active="open" @error="emit('error', $event)" />
        </div>
      </div>
    </v-card>
  </v-dialog>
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
