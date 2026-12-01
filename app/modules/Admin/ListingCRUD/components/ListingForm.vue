<script setup lang="ts">
    import { storeToRefs } from 'pinia';
  import { useAuthUser } from '~/common/auth/useAuthUser';
    import CreateRooms from '~/modules/Admin/ListingCRUD/components/CreateRooms.vue';
  import FileUploader from '~/modules/Admin/ListingCRUD/components/FileUploader.vue';
  import PeriodsCreater from '~/modules/Admin/ListingCRUD/components/PeriodsCreater.vue';
  import SetLocation from '~/modules/Admin/ListingCRUD/components/SetLocation.vue';
  import SetManager from '~/modules/Admin/ListingCRUD/components/SetManager.vue';
  import useCreateListing from '~/modules/Admin/ListingCRUD/composables/useCreateListing';
  import useUpdateListing from '~/modules/Admin/ListingCRUD/composables/useUpdateListing';
  import { useListingFormStore } from '~/modules/Admin/ListingCRUD/stores/useListingFormStore';

  type ListingFormMode = 'create' | 'update';

  const props = withDefaults(
    defineProps<{
      mode: ListingFormMode;
      showHeading?: boolean;
    }>(),
    {
      showHeading: true,
    },
  );

  const authUser = useAuthUser();
  const route = useRoute();
  const listingFormStore = useListingFormStore();

  const isCreateMode = computed(() => props.mode === 'create');
  const isAdmin = computed(() => authUser.value?.role === 'ADMIN');
  const errorsRef = ref<HTMLDivElement | null>(null);

  const { formData, initialData, errorMessages, isLoading, isHotelListing, canChooseRooms } =
    storeToRefs(listingFormStore);
  const { initCreateListingForm, createListing, persistDraft, restoreDraft } = useCreateListing();
  const { initUpdateListingForm, updateListing } = useUpdateListing();

  if (isCreateMode.value) {
    await initCreateListingForm();
  } else {
    await initUpdateListingForm(Number(route.params.id));
  }

  watch(
    formData,
    () => {
      if (!isCreateMode.value) {
        return;
      }

      persistDraft();
    },
    { deep: true },
  );

  watch(
    errorMessages,
    (messages) => {
      if (messages.length > 0) {
        errorsRef.value?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }
    },
    { flush: 'post' },
  );

  onMounted(() => {
    if (!isCreateMode.value) {
      return;
    }

    restoreDraft();
  });

  function validate(form: typeof formData.value) {
    const errors: { name: string; message: string }[] = [];
    if (typeof form.typeId !== 'number') errors.push({ name: 'typeId', message: 'Выберите тип жилья' });
    if (!form.title?.trim()) errors.push({ name: 'title', message: 'Введите заголовок' });
    if (typeof form.cityId !== 'number') errors.push({ name: 'cityId', message: 'Выберите город' });
    if (typeof form.minDaysOrder !== 'number') {
      errors.push({ name: 'minDaysOrder', message: 'Введите минимальное количество дней проживания' });
    }
    if (typeof form.seaDistance !== 'number') {
      errors.push({ name: 'seaDistance', message: 'Введите расстояние до моря' });
    }
    if (!form.amenities.length) errors.push({ name: 'amenities', message: 'Укажите удобства' });
    if (!form.foodOptions.length) errors.push({ name: 'foodOptions', message: 'Укажите типы питания' });
    return errors;
  }

  const submitListing = async () => {
    if (!authUser.value) {
      return;
    }

    if (isCreateMode.value) {
      await createListing(authUser.value.role, authUser.value?.name);
      return;
    }

    await updateListing(authUser.value.role, authUser.value?.name);
  };
</script>

<template>
  <div>
    <UForm
      :validate="validate"
      :state="formData"
      class="space-y-8 [&_label]:text-sm [&_label]:font-medium [&_label]:text-secondary-800"
      @submit="submitListing"
    >
      <section class="space-y-5">
        <h2
          v-if="showHeading"
          class="text-2xl font-semibold tracking-tight text-secondary-900"
        >
          {{ isCreateMode ? 'Создать объект' : 'Редактировать объект' }}
        </h2>
        <UFormField name="typeId" label="Тип жилья" required class="w-full">
          <USelect
            :model-value="formData.typeId ?? undefined"
            class="w-full"
            @update:model-value="formData.typeId = $event == null ? null : Number($event)"
            :items="initialData.housingTypes.map((item) => ({ label: item.name, value: item.id }))"
            value-key="value"
            label-key="label"
          />
        </UFormField>
        <USwitch
          v-if="canChooseRooms"
          v-model="formData.hasRooms"
          color="primary"
          label="Объект с номерами"
        />
        <UFormField name="title" label="Заголовок" required class="w-full">
          <UInput
            :model-value="formData.title ?? undefined"
            class="w-full"
            @update:model-value="formData.title = $event == null ? null : String($event)"
          >
            <template v-if="formData.title" #trailing>
              <UButton
                type="button"
                color="neutral"
                variant="ghost"
                size="xs"
                square
                aria-label="Очистить"
                @click="formData.title = null"
              >
                <UIcon name="i-lucide-x" class="size-4" />
              </UButton>
            </template>
          </UInput>
        </UFormField>
        <UFormField label="Описание" class="w-full">
          <UTextarea
            :model-value="formData.description ?? undefined"
            autoresize
            class="w-full"
            @update:model-value="formData.description = $event == null ? null : String($event)"
          />
        </UFormField>
        <UFormField
          name="cityId"
          label="Город"
          help="Выберите или введите название города"
          required
          class="w-full"
          :ui="{ help: 'text-sm leading-6 text-secondary-500' }"
        >
          <USelectMenu
            :model-value="formData.cityId ?? undefined"
            class="w-full"
            @update:model-value="formData.cityId = $event == null ? null : Number($event)"
            :items="initialData.cities.map((item) => ({ label: item.name, value: item.id }))"
            value-key="value"
            label-key="label"
          />
        </UFormField>
      </section>
      <USeparator />
      <SetManager v-if="isAdmin" />
      <USeparator v-if="isAdmin" />
      <SetLocation />
      <USeparator />
      <FileUploader v-model="formData.photos" />
      <USeparator />
      <UAlert
        v-if="!formData.typeId"
        color="warning"
        variant="outline"
        description="Выберите тип жилья, для того чтобы ввести параметры объекта."
      />
      <section v-else class="space-y-5">
        <h3 class="text-lg font-semibold tracking-tight text-secondary-900">Параметры объекта</h3>
        <div class="space-y-5">
          <div v-if="!isHotelListing" class="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <UFormField label="Количество спальных мест" class="min-w-0">
              <UInput v-model.number="formData.places" type="number" class="w-full" />
            </UFormField>
            <UFormField label="Количество комнат" class="min-w-0">
              <UInput v-model.number="formData.roomCount" type="number" class="w-full" />
            </UFormField>
            <UFormField label="Площадь (в кв. метрах)" class="min-w-0">
              <UInput v-model.number="formData.area" type="number" class="w-full" />
            </UFormField>
          </div>
          <div v-if="!isHotelListing && formData.typeId === 1" class="flex flex-col gap-4">
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <UFormField label="Этаж" class="min-w-0">
                <UInput
                  v-model.number="formData.flatProperties.floor"
                  type="number"
                  class="w-full"
                />
              </UFormField>
              <UFormField label="Всего этажей" class="min-w-0">
                <UInput
                  v-model.number="formData.flatProperties.maxFloor"
                  type="number"
                  class="w-full"
                />
              </UFormField>
            </div>
            <USwitch v-model="formData.flatProperties.elevator" color="primary" label="Лифт" />
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <UFormField
              name="minDaysOrder"
              label="Минимальное количество дней проживания"
              required
              class="min-w-0"
            >
              <UInput v-model.number="formData.minDaysOrder" type="number" class="w-full" />
            </UFormField>
            <UFormField
              name="seaDistance"
              label="Расстояние до моря (в метрах)"
              required
              class="min-w-0"
            >
              <UInput v-model.number="formData.seaDistance" type="number" class="w-full" />
            </UFormField>
          </div>
          <div class="flex flex-col gap-4 pt-1">
            <h4 class="text-sm font-semibold text-secondary-800">Доп. места</h4>
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <UFormField
              v-if="!isHotelListing"
              label="Количество дополнительных мест"
              class="min-w-0"
            >
              <UInput v-model.number="formData.extraPlacesCount" type="number" class="w-full" />
            </UFormField>
            <UFormField label="Максимальный возраст бесплатного места" class="min-w-0">
              <UInput v-model.number="formData.extraPlaceFreeAge" type="number" class="w-full" />
            </UFormField>
            <UFormField label="Цена дополнительного места" class="min-w-0">
              <UInput v-model.number="formData.extraPlacePrice" type="number" class="w-full" />
            </UFormField>
            </div>
          </div>
          <UFormField
            name="amenities"
            label="Удобства"
            help="Нужно указывать для корректной фильтрации жилья в каталоге"
            required
            class="w-full"
            :ui="{ help: 'text-sm leading-6 text-secondary-500' }"
          >
            <USelect
              v-model="formData.amenities"
              multiple
              class="w-full"
              :items="initialData.amenities.map((item) => ({ label: item.name, value: item.id }))"
              value-key="value"
              label-key="label"
            />
          </UFormField>
          <UFormField name="foodOptions" label="Типы питания" required class="w-full">
            <USelect
              v-model="formData.foodOptions"
              multiple
              class="w-full"
              :items="initialData.foodOptions.map((item) => ({ label: item.name, value: item.id }))"
              value-key="value"
              label-key="label"
            />
          </UFormField>
          <UFormField
            v-if="isHotelListing"
            :label="isCreateMode ? 'Описание питания (необязательно)' : 'Описание питания'"
            class="w-full"
          >
            <UTextarea
              :model-value="formData.foodDescription ?? undefined"
              class="w-full"
              @update:model-value="formData.foodDescription = $event == null ? null : String($event)"
            />
          </UFormField>
          <UFormField label="Инфраструктура (необязательно)" class="w-full">
            <USelect
              v-model="formData.infrastructure"
              multiple
              class="w-full"
              :items="
                initialData.infrastructure.map((item) => ({ label: item.name, value: item.id }))
              "
              value-key="value"
              label-key="label"
            />
          </UFormField>
        </div>
      </section>
      <USeparator />
      <section v-if="!isHotelListing" class="flex flex-col gap-5">
        <div class="flex flex-col gap-2">
          <h3 class="text-lg font-semibold tracking-tight text-secondary-900">Цены</h3>
          <p class="max-w-prose text-sm leading-6 text-secondary-500">
            Укажите минимальную цену, после чего добавьте периоды цен.
          </p>
        </div>
        <UFormField label="Минимальная цена" class="w-full sm:max-w-xs">
          <UInput v-model.number="formData.minPrice" type="number" class="w-full" />
        </UFormField>
        <div class="flex flex-col gap-2 pt-1">
          <h4 class="text-sm font-semibold text-secondary-800">Периоды цен</h4>
          <p class="max-w-prose text-sm leading-6 text-secondary-500">
            Нужны для того, чтобы пользователь видел актуальную цену в зависимости от выбранных дат.
          </p>
        </div>
        <PeriodsCreater v-model="formData.pricePeriods" />
      </section>
      <CreateRooms v-else-if="isHotelListing" />

      <UButton v-if="isAdmin" type="submit" :loading="isLoading" class="w-full sm:w-auto">
        Сохранить объект
      </UButton>
      <UButton v-else type="submit" :loading="isLoading" class="w-full sm:w-auto">
        Отправить на модерацию
      </UButton>

      <div v-if="errorMessages.length > 0" ref="errorsRef" class="flex flex-col gap-3">
        <UAlert
          v-for="error of errorMessages"
          :key="error"
          variant="outline"
          color="error"
          :description="error"
        />
      </div>
    </UForm>
  </div>
</template>
