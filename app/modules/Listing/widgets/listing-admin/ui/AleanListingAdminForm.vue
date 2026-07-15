<!-- app/modules/Listing/widgets/listing-admin/ui/AleanListingAdminForm.vue -->
<script setup lang="ts">
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';

  const authUser = useAuthUser();
  const { mainListingData } = useListing();

  type Option = { id: number; name: string; value: string };

  const isAdmin = computed(() => authUser.value?.role === 'ADMIN');

  const initialData = ref<{
    amenities: Option[];
    foodOptions: Option[];
    housingTypes: Option[];
    infrastructure: Option[];
  } | null>(null);

  const form = ref({
    minPrice: 0,
    typeId: 0,
    amenities: [] as number[],
    foodOptions: [] as number[],
    infrastructure: [] as number[],
  });

  const loading = ref(false);
  const success = ref(false);
  const error = ref<string | null>(null);
  const listingData = computed(() => mainListingData.value);

  function mapNamesToIds(names: string[], options: Option[]): number[] {
    const namesSet = new Set(names);
    return options.filter((o) => namesSet.has(o.name)).map((o) => o.id);
  }

  const data = await $fetch('/api/listing/admin/create-initial-data');
  initialData.value = {
    amenities: data.amenities,
    foodOptions: data.foodOptions,
    housingTypes: data.housingTypes,
    infrastructure: data.infrastructure,
  };

  watchEffect(() => {
    if (!listingData.value || !initialData.value) {
      return;
    }

    form.value.minPrice = listingData.value.minPrice || 0;
    form.value.typeId = listingData.value.type.id;
    form.value.amenities = mapNamesToIds(
      listingData.value.amenities || [],
      initialData.value.amenities,
    );
    form.value.foodOptions = mapNamesToIds(
      listingData.value.food || [],
      initialData.value.foodOptions,
    );
    form.value.infrastructure = mapNamesToIds(
      listingData.value.infrastructure || [],
      initialData.value.infrastructure,
    );
  });

  async function save() {
    if (!isAdmin.value || !listingData.value?.CID) return;

    loading.value = true;
    error.value = null;
    success.value = false;

    try {
      await $fetch('/api/listing/admin/update-alean-listing', {
        method: 'PUT',
        body: {
          listingCID: listingData.value.CID,
          minPrice: form.value.minPrice,
          typeId: form.value.typeId,
          amenities: form.value.amenities,
          foodOptions: form.value.foodOptions,
          infrastructure: form.value.infrastructure,
        },
      });
      success.value = true;
    } catch (caughtError: unknown) {
      const errorMessage =
        typeof caughtError === 'object' &&
        caughtError !== null &&
        'data' in caughtError &&
        typeof caughtError.data === 'object' &&
        caughtError.data !== null &&
        'message' in caughtError.data &&
        typeof caughtError.data.message === 'string'
          ? caughtError.data.message
          : 'Ошибка сохранения';

      error.value = errorMessage;
    } finally {
      loading.value = false;
    }
  }
</script>

<template>
  <div>
    <v-alert v-if="!isAdmin" type="error" text="Доступно только администраторам" class="mb-4" />
    <v-card v-else-if="mainListingData && initialData">
      <v-card-title>Редактирование базовых данных отеля</v-card-title>
      <v-card-item>
        <v-text-field
          v-model.number="form.minPrice"
          type="number"
          label="Минимальная цена"
          variant="outlined"
          class="mt-2"
        />
        <v-select
          v-model="form.typeId"
          :items="initialData?.housingTypes || []"
          item-title="name"
          item-value="id"
          label="Тип объекта"
          variant="outlined"
          class="mt-4"
        />
        <v-select
          v-model="form.amenities"
          :items="initialData?.amenities || []"
          item-title="name"
          item-value="id"
          label="Удобства"
          variant="outlined"
          multiple
          chips
          class="mt-4"
        />
        <v-select
          v-model="form.foodOptions"
          :items="initialData?.foodOptions || []"
          item-title="name"
          item-value="id"
          label="Питание"
          variant="outlined"
          multiple
          chips
          class="mt-4"
        />
        <v-select
          v-model="form.infrastructure"
          :items="initialData?.infrastructure || []"
          item-title="name"
          item-value="id"
          label="Инфраструктура"
          variant="outlined"
          multiple
          chips
          class="mt-4"
        />
      </v-card-item>
      <v-card-actions>
        <BtnPrimary :loading="loading" @click="save">Сохранить</BtnPrimary>
      </v-card-actions>
      <v-alert v-if="success" type="success" text="Сохранено" class="mt-4" />
      <v-alert v-if="error" type="error" :text="error" class="mt-4" />
    </v-card>
    <v-alert v-else type="warning" text="Данные объекта еще не загружены" class="mb-4" />
  </div>
</template>
