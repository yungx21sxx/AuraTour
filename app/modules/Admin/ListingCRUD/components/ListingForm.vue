<script setup lang="ts">
  import {
    mdiBedOutline,
    mdiCalendarMonthOutline,
    mdiCurrencyRub,
    mdiHomeOutline,
    mdiTuneVariant,
  } from '@mdi/js';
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
    <v-form ref="form">
      <section
        class="flex flex-col rounded-3xl [&_.v-input__details]:min-h-3 [&_.v-input__details]:pt-0.5"
      >
        <div v-if="showHeading" class="mb-8 flex items-center gap-3">
          <span
            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-md3-primaryContainer text-md3-onPrimaryContainer"
          >
            <v-icon :icon="mdiHomeOutline" size="23" />
          </span>
          <h2 class="m-0 text-[30px] font-bold leading-tight max-[500px]:text-[24px]">
            {{ isCreateMode ? 'Cоздать объект' : 'Редактировать объект' }}
          </h2>
        </div>
        <v-select
          v-model="formData.typeId"
          variant="outlined"
          :items="initialData.housingTypes"
          item-title="name"
          item-value="id"
          label="Тип жилья"
          required
        ></v-select>
        <v-switch
          v-if="canChooseRooms"
          v-model="formData.hasRooms"
          color="primary"
          label="Объект с номерами"
          hide-details
        />
        <v-text-field
          v-model="formData.title"
          variant="outlined"
          label="Заголовок"
          required
          clearable
        ></v-text-field>
        <v-textarea
          v-model="formData.description"
          auto-grow
          variant="outlined"
          label="Введите описание"
        />
        <p class="mb-4 text-[#6a6d81]">Выберите или введите название города</p>
        <v-autocomplete
          v-model="formData.cityId"
          variant="outlined"
          :items="initialData.cities"
          item-title="name"
          item-value="id"
          label="Город"
          required
        ></v-autocomplete>
      </section>
      <v-divider class="mt-6" />
      <SetManager v-if="isAdmin" />
      <v-divider v-if="isAdmin" class="mt-6" />
      <SetLocation />
      <v-divider class="mt-6" />
      <FileUploader v-model="formData.photos" />
      <v-divider class="my-6" />
      <v-alert
        v-if="!formData.typeId"
        type="warning"
        variant="outlined"
        text="Выберите тип жилья, для того чтобы ввести параметры объекта."
      />
      <section
        v-else
        class="flex flex-col [&_.v-input__details]:min-h-3 [&_.v-input__details]:pt-0.5"
      >
        <div class="mb-6 flex items-center gap-3">
          <span
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-md3-primaryContainer text-md3-onPrimaryContainer"
          >
            <v-icon :icon="mdiTuneVariant" size="21" />
          </span>
          <h3 class="m-0 text-[22px] font-semibold leading-tight max-[500px]:text-xl">
            Параметры объекта
          </h3>
        </div>
        <div class="flex flex-col gap-3">
          <div v-if="!isHotelListing" class="flex gap-3 max-[500px]:flex-col">
            <v-text-field
              v-model.number="formData.places"
              label="Количество спальных мест"
              type="number"
              variant="outlined"
            />
            <v-text-field
              v-model.number="formData.roomCount"
              label="Количество комнат"
              type="number"
              variant="outlined"
            />
            <v-text-field
              v-model.number="formData.area"
              label="Площадь (в кв. метрах)"
              type="number"
              variant="outlined"
            />
          </div>
          <div
            v-if="!isHotelListing && formData.typeId === 1"
            class="flex gap-3 max-[500px]:flex-col max-[500px]:gap-2"
          >
            <v-text-field
              v-model.number="formData.flatProperties.floor"
              label="Этаж"
              type="number"
              variant="outlined"
            />
            <v-text-field
              v-model.number="formData.flatProperties.maxFloor"
              label="Всего этажей"
              type="number"
              variant="outlined"
            />
            <v-switch v-model="formData.flatProperties.elevator" color="blue" label="Лифт" />
          </div>

          <div class="flex gap-3 max-[500px]:flex-col max-[500px]:gap-2">
            <v-text-field
              v-model.number="formData.minDaysOrder"
              label="Минимальное количество дней проживания"
              type="number"
              required
              variant="outlined"
            />
            <v-text-field
              v-model.number="formData.seaDistance"
              label="Расстояние до моря (в метрах)"
              type="number"
              required
              variant="outlined"
            />
          </div>
          <h4 class="mb-0 mt-2 flex items-center gap-2 text-lg font-semibold leading-tight">
            <v-icon :icon="mdiBedOutline" size="20" class="text-md3-primary" />
            Доп. места
          </h4>
          <div class="flex gap-3 max-[500px]:flex-col max-[500px]:gap-2">
            <v-text-field
              v-if="!isHotelListing"
              v-model.number="formData.extraPlacesCount"
              label="Количество дополнительных мест"
              type="number"
              variant="outlined"
            />
            <v-text-field
              v-model.number="formData.extraPlaceFreeAge"
              label="Максимальный возраст бесплатного места"
              type="number"
              variant="outlined"
            />
            <v-text-field
              v-model.number="formData.extraPlacePrice"
              label="Цена дополнительного места"
              type="number"
              variant="outlined"
            />
          </div>
          <v-select
            v-model="formData.amenities"
            chips
            :items="initialData.amenities"
            item-title="name"
            item-value="id"
            label="Удобства"
            multiple
            required
            variant="outlined"
          ></v-select>
          <v-label class="m-0 text-[#6a6d81]">
            Нужно указывать для корректной фильтрации жилья в каталоге
          </v-label>
          <v-select
            v-model="formData.foodOptions"
            chips
            :items="initialData.foodOptions"
            item-title="name"
            item-value="id"
            label="Типы питания"
            multiple
            required
            variant="outlined"
          ></v-select>
          <v-textarea
            v-if="isHotelListing"
            v-model="formData.foodDescription"
            variant="outlined"
            :label="isCreateMode ? 'Описание питания (необязательно)' : 'Описание питания'"
          ></v-textarea>
          <v-select
            v-model="formData.infrastructure"
            chips
            :items="initialData.infrastructure"
            item-title="name"
            item-value="id"
            label="Инфраструктура (необязательно)"
            multiple
            variant="outlined"
          ></v-select>
        </div>
      </section>
      <v-divider class="my-6" />
      <section
        v-if="!isHotelListing"
        class="flex flex-col gap-3 rounded-3xl max-[500px]:p-[18px] [&_.v-input__details]:min-h-3 [&_.v-input__details]:pt-0.5"
      >
        <div class="mb-2 flex items-center gap-3">
          <span
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-md3-primaryContainer text-md3-onPrimaryContainer"
          >
            <v-icon :icon="mdiCurrencyRub" size="21" />
          </span>
          <h3 class="m-0 text-[22px] font-semibold leading-tight max-[500px]:text-xl">Цены</h3>
        </div>
        <p class="mb-0 text-[#6a6d81]">
          Укажите минимальную цену, после чего добавьте периоды цен.
        </p>
        <div class="flex flex-col gap-3">
          <v-text-field
            v-model.number="formData.minPrice"
            variant="outlined"
            type="number"
            label="Минимальная цена"
          />
        </div>
        <h4 class="mb-0 mt-2 flex items-center gap-2 text-lg font-semibold leading-tight">
          <v-icon :icon="mdiCalendarMonthOutline" size="20" class="text-md3-primary" />
          Периоды цен
        </h4>
        <p class="mb-0 text-[#6a6d81]">
          Нужны для того, чтобы пользователь видел актуальную цену в зависимости от выбранных дат.
        </p>
        <PeriodsCreater v-model="formData.pricePeriods" />
      </section>
      <CreateRooms v-else-if="isHotelListing" />

      <v-btn v-if="isAdmin" :loading="isLoading" class="mt-8" width="100%" @click="submitListing"
        >Сохранить объект</v-btn
      >
      <v-btn
        v-else
        :loading="isLoading"
        :class="isCreateMode ? 'mt-8 mb-4' : 'mt-8'"
        width="100%"
        @click="submitListing"
        >Отправить на модерацию</v-btn
      >

      <div v-if="errorMessages.length > 0" ref="errorsRef" class="mt-6">
        <v-alert
          v-for="error of errorMessages"
          :key="error"
          variant="outlined"
          type="error"
          class="mb-4"
        >
          {{ error }}
        </v-alert>
      </div>
    </v-form>
  </div>
</template>
