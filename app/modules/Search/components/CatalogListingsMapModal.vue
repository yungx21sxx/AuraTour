<script setup lang="ts">
  import CatalogListingsMap from '~/modules/Search/components/CatalogListingsMap.vue';
  import { mdiClose, mdiTuneVariant } from '@mdi/js';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import FilterForm from '~/modules/Search/components/filters/FilterForm.vue';
  import { useSearchStore } from '~/modules/Search/stores/useSearchStore';
  import { numberToVariantsString } from '#shared/utils/wordForms';

  const search = useSearchStore();

  const { isMobile } = useDevice();
</script>

<template>
  <v-dialog v-model="search.mapOpen" fullscreen>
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
          <FilterForm />
          <div
            class="sticky bottom-0 py-2 h-[40px] px-4 text-white bg-md3-primary rounded-xl text-center w-full flex items-center justify-center transition-all"
          >
            <v-progress-linear v-if="search.filtering" indeterminate></v-progress-linear>
            <span v-else>{{
              search.listingsCount > 0
                ? `${numberToVariantsString(search.listingsCount)}`
                : 'Жилье не найдено'
            }}</span>
          </div>
        </div>
        <div class="map-container">
          <div class="header">
            <BtnPrimary
              v-if="isMobile"
              class="btn-filter"
              :prepend-icon="mdiTuneVariant"
              @click="search.filtersModalOpen = true"
              >Фильтры жилья</BtnPrimary
            >
            <v-btn
              color="tertiary"
              :elevation="4"
              :prepend-icon="mdiClose"
              @click="search.mapOpen = false"
              >Закрыть</v-btn
            >
          </div>
          <CatalogListingsMap target="modal" />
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
