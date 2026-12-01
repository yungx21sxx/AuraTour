<!-- app/modules/Listing/widgets/listing-admin/ui/AleanListingAdminForm.vue -->
<script setup lang="ts">
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import { apiFetch, readApiErrorMessage } from '~/common/api/client';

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

  const data = await apiFetch('/api/listing/admin/create-initial-data');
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
      await apiFetch('/api/listing/admin/update-alean-listing', {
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
      error.value = readApiErrorMessage(caughtError, 'Ошибка сохранения');
    } finally {
      loading.value = false;
    }
  }
</script>

<template>
  <div>
    <UAlert v-if="!isAdmin" color="error" variant="subtle" description="Доступно только администраторам" />
    <div v-else-if="mainListingData && initialData">
      <div class="text-lg font-semibold pb-0">Редактирование базовых данных отеля</div>
      <div>
        <UInput
          v-model.number="form.minPrice"
          type="number"
          label="Минимальная цена"

          class="mt-2"
         />
        <UFormField label="Тип объекта" class="mt-4">
          <USelect
            v-model="form.typeId"
            :items="(initialData?.housingTypes || []).map((o) => ({ label: o.name, value: o.id }))"
            value-key="value"
            label-key="label"
          />
        </UFormField>
        <UFormField label="Удобства" class="mt-4">
          <USelect
            v-model="form.amenities"
            multiple
            :items="(initialData?.amenities || []).map((o) => ({ label: o.name, value: o.id }))"
            value-key="value"
            label-key="label"
          />
        </UFormField>
        <UFormField label="Питание" class="mt-4">
          <USelect
            v-model="form.foodOptions"
            multiple
            :items="(initialData?.foodOptions || []).map((o) => ({ label: o.name, value: o.id }))"
            value-key="value"
            label-key="label"
          />
        </UFormField>
        <UFormField label="Инфраструктура" class="mt-4">
          <USelect
            v-model="form.infrastructure"
            multiple
            :items="(initialData?.infrastructure || []).map((o) => ({ label: o.name, value: o.id }))"
            value-key="value"
            label-key="label"
          />
        </UFormField>
      </div>
      <div class="flex gap-2 p-4">
        <BtnPrimary :loading="loading" @click="save">Сохранить</BtnPrimary>
      </div>
      <UAlert v-if="success" color="success" variant="subtle" description="Сохранено" />
      <UAlert v-if="error" color="error" variant="subtle" :description="error" />
    </div>
    <UAlert
      v-else
      color="warning"
      variant="subtle"
      description="Данные объекта еще не загружены"
    />
  </div>
</template>
