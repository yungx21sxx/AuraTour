<script setup lang="ts">
  import CatalogListingsMap from '~/modules/Search/components/CatalogListingsMap.vue';
  import { mdiClose, mdiTuneVariant } from '@mdi/js';
  import BtnPrimary from '~/modules/Common/UI/BtnPrimary.vue';
  import useFilters from '~/modules/Search/composables/useFilters';
  import useMapCatalog from '~/modules/Search/composables/useMapCatalog';
  import BtnSecondary from '~/modules/Common/UI/BtnSecondary.vue';
  import FilterForm from '~/modules/Search/components/filters/FilterForm.vue';
  import useCatalog from '~/modules/Search/composables/useCatalog';
  const { filtersModalIsOpen } = useFilters();
  const { mapModalIsOpen } = useMapCatalog();
  const { listingsList, isFiltering } = useCatalog();

  const { isMobile } = useDevice();
</script>

<template>
  <v-dialog v-model="mapModalIsOpen" fullscreen>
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
            <v-progress-linear v-if="isFiltering" indeterminate></v-progress-linear>
            <span v-else>{{
              listingsList.count > 0
                ? `${numberToVariantsString(listingsList.count)}`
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
              @click="filtersModalIsOpen = true"
              >Фильтры жилья</BtnPrimary
            >
            <v-btn
              color="tertiary"
              :elevation="4"
              :prepend-icon="mdiClose"
              @click="mapModalIsOpen = false"
              >Закрыть</v-btn
            >
          </div>
          <CatalogListingsMap :key="2" target="modal" />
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
