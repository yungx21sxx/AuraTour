<script setup lang="ts">
  import FilterForm from '~/modules/Search/components/filters/FilterForm.vue';
  import { mdiClose } from '@mdi/js';
  import { numberToVariantsString } from '#shared/utils/wordForms';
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

  const { isMobile } = useDevice();
</script>

<template>
  <v-dialog
    v-model="open"
    transition="dialog-bottom-transition"
    max-width="600"
    :fullscreen="isMobile"
  >
    <v-card>
      <v-toolbar>
        <v-btn :icon="mdiClose" @click="open = false"></v-btn>

        <v-toolbar-title>Фильтры</v-toolbar-title>

        <v-spacer></v-spacer>

        <v-toolbar-items>
          <v-btn text="Сбросить" variant="text" @click="emit('reset')"></v-btn>
        </v-toolbar-items>
      </v-toolbar>
      <v-card-item class="filters-modal">
        <FilterForm v-model="filters" class="mb-12" :options="options" />
      </v-card-item>
      <div class="fixed-btn">
        <v-btn width="100%" :loading="loading" @click="open = false">
          {{ count > 0 ? `Показать ${numberToVariantsString(count)}` : 'Жилье не найдено' }}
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
