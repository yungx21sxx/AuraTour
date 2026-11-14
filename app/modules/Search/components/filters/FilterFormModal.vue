<script setup lang="ts">
  import FilterForm from '~/modules/Search/components/filters/FilterForm.vue';
  import { useSearchStore } from '~/modules/Search/stores/useSearchStore';
  import { mdiClose } from '@mdi/js';
  import { numberToVariantsString } from '#shared/utils/wordForms';

  const search = useSearchStore();
  const { isMobile } = useDevice();

  const onFiltersSave = async () => {
    search.filtersModalOpen = false;
  };
</script>

<template>
  <v-dialog
    v-model="search.filtersModalOpen"
    transition="dialog-bottom-transition"
    max-width="600"
    :fullscreen="isMobile"
  >
    <v-card>
      <v-toolbar>
        <v-btn :icon="mdiClose" @click="search.filtersModalOpen = false"></v-btn>

        <v-toolbar-title>Фильтры</v-toolbar-title>

        <v-spacer></v-spacer>

        <v-toolbar-items>
          <v-btn text="Сбросить" variant="text" @click="search.resetFilters"></v-btn>
        </v-toolbar-items>
      </v-toolbar>
      <v-card-item class="filters-modal">
        <FilterForm class="mb-12" />
      </v-card-item>
      <div class="fixed-btn">
        <v-btn width="100%" :loading="search.filtering" @click="onFiltersSave">
          {{
            search.listingsCount > 0
              ? `Показать ${numberToVariantsString(search.listingsCount)}`
              : 'Жилье не найдено'
          }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<style scoped lang="scss">
  .fixed-btn {
    position: fixed;
    bottom: 0;
    width: 100%;
    padding: 16px;
  }
</style>
