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

  const props = defineProps<{
    mode: ListingFormMode;
  }>();

  const authUser = useAuthUser();
  const route = useRoute();
  const listingFormStore = useListingFormStore();

  const isCreateMode = computed(() => props.mode === 'create');
  const isAdmin = computed(() => authUser.value?.role === 'ADMIN');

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
  <div class="create mt-8">
    <v-form ref="form">
      <section class="listing-form__section">
        <h2 class="listing-form__title mb-6">
          {{ isCreateMode ? 'Cоздать объект' : 'Редактировать объект' }}
        </h2>
        <v-select
          v-model="formData.typeId"
          variant="outlined"
          density="default"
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
          :variant="isCreateMode ? undefined : 'outlined'"
          label="Введите описание"
        />
        <p class="listing-form__hint">Выберите или введите название города</p>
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

      <SetManager v-if="isAdmin" />

      <SetLocation />
      <FileUploader v-model="formData.photos" />

      <v-alert
        v-if="!formData.typeId"
        type="warning"
        class="mt-4"
        text="Выберите тип жилья, для того чтобы ввести параметры объекта."
      />
      <section v-else class="listing-form__section mt-4">
        <h3 class="listing-form__subtitle">Параметры объекта</h3>
        <div class="listing-form__content">
          <div v-if="!isHotelListing" class="form__flex">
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
          <div v-if="!isHotelListing && formData.typeId === 1" class="form__flex">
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

          <div class="form__flex">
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
          <h3 class="listing-form__subtitle listing-form__subtitle_small">Доп. места</h3>
          <div class="form__flex">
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
          <v-label class="listing-form__label">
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

      <section v-if="!isHotelListing" class="listing-form__section set-price-listingFormData mt-4">
        <h3 class="listing-form__subtitle">Цены</h3>
        <p class="listing-form__description">
          Укажите минимальную цену, после чего добавьте периоды цен.
        </p>
        <div class="listing-form__content">
          <v-text-field
            v-model.number="formData.minPrice"
            variant="outlined"
            type="number"
            label="Минимальная цена"
          />
        </div>
        <h3 class="listing-form__subtitle listing-form__subtitle_spaced">Периоды цен</h3>
        <p class="listing-form__description">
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

      <div v-if="errorMessages.length > 0">
        <template v-if="isCreateMode">
          <v-alert v-for="error of errorMessages" :key="error" type="error" class="mb-4">{{
            error
          }}</v-alert>
        </template>
        <template v-else>
          <h4 class="mb-2 mt-4">Не заполенны следующие поля:</h4>
          <ul class="mb-8">
            <li v-for="error of errorMessages" :key="error">{{ error }}</li>
          </ul>
        </template>
      </div>
    </v-form>
  </div>
</template>

<style scoped lang="scss">
  .listing-form {
    &__section {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 24px;
      background: #f7f8fc;
      border-radius: 24px;
    }

    &__title,
    &__subtitle {
      font-weight: 700;
      line-height: 1.2;
    }

    &__title {
      font-size: 32px;
    }

    &__subtitle {
      font-size: 24px;
      margin-bottom: 0;
    }

    &__subtitle_small {
      font-size: 18px;
    }

    &__subtitle_spaced {
      margin-top: 8px;
    }

    &__description {
      color: #6a6d81;
      margin-bottom: 0;
    }

    &__content {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    &__hint,
    &__label {
      color: #6a6d81;
      margin: 0;
    }

    &__section :deep(.v-input__details) {
      min-height: 12px;
      padding-top: 2px;
    }
  }

  .form__flex {
    display: flex;
    gap: 12px;
  }

  @media screen and (max-width: 500px) {
    .form__flex {
      flex-direction: column;
      gap: 8px;
    }
  }

  @media screen and (max-width: 500px) {
    .listing-form {
      &__title {
        font-size: 26px;
      }

      &__subtitle {
        font-size: 20px;
      }

      &__section {
        padding: 18px;
      }
    }
  }
</style>
