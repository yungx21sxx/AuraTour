<script setup lang="ts">
  import { storeToRefs } from 'pinia';

  import CreateRooms from '~/modules/Admin/ListingCRUD/components/CreateRooms.vue';
  import FileUploader from '~/modules/Admin/ListingCRUD/components/FileUploader.vue';
  import PeriodsCreater from '~/modules/Admin/ListingCRUD/components/PeriodsCreater.vue';
  import SetLocation from '~/modules/Admin/ListingCRUD/components/SetLocation.vue';
  import SetManager from '~/modules/Admin/ListingCRUD/components/SetManager.vue';
  import useCreateListing from '~/modules/Admin/ListingCRUD/composables/useCreateListing';
  import { useListingFormStore } from '~/modules/Admin/ListingCRUD/stores/useListingFormStore';
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';

  const authUser = useAuthUser();
  const listingFormStore = useListingFormStore();

  const isAdmin = computed(() => authUser.value?.role === 'ADMIN');

  definePageMeta({
    layout: 'admin',
    middleware: ['admin-only'],
  });

  const { formData, initialData, errorMessages, isLoading, isHotelListing } =
    storeToRefs(listingFormStore);
  const { initCreateListingForm, createListing, persistDraft, restoreDraft } = useCreateListing();

  await initCreateListingForm();

  watch(
    formData,
    () => {
      persistDraft();
    },
    { deep: true },
  );

  onMounted(() => {
    restoreDraft();
  });

  const submitCreateListing = async () => {
    if (!authUser.value) {
      return;
    }
    await createListing(authUser.value.role, authUser.value?.name);
  };
</script>

<template>
  <div class="create mt-8">
    <v-form ref="form">
      <v-card>
        <v-card-item>
          <h2 class="mb-4">Cоздать объект</h2>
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
          <v-text-field
            v-model="formData.title"
            variant="outlined"
            label="Заголовок"
            required
            clearable
          ></v-text-field>
          <v-textarea v-model="formData.description" auto-grow label="Введите описание" />
          <p class="mb-2">Выберите или введите название города</p>
          <v-autocomplete
            v-model="formData.cityId"
            variant="outlined"
            :items="initialData.cities"
            item-title="name"
            item-value="id"
            label="Город"
            required
          ></v-autocomplete>
        </v-card-item>
      </v-card>

      <SetManager v-if="isAdmin" />

      <SetLocation />
      <FileUploader v-model="formData.photos" />
      <!--				<VideoUploader v-model="listingFormData.videos"/>-->

      <v-alert
        v-if="!formData.typeId"
        type="warning"
        class="mt-4"
        text="Выберите тип жилья, для того чтобы ввести параметры объекта."
      />
      <v-card v-else class="mt-4" title="Параметры объекта">
        <v-card-item>
          <div v-if="!isHotelListing" class="form__flex mt-2">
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
          <h3 class="mb-4">Доп. места</h3>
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
          <v-label class="mb-4">Нужно указывать для корректной фильтрации жилья в каталоге</v-label>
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
            label="Описание питания (необязательно)"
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
        </v-card-item>
      </v-card>

      <v-card v-if="!isHotelListing" class="set-price-listingFormData mt-4">
        <v-card-title>Цены</v-card-title>
        <v-card-text>Укажите минимальную цену, после чего добавьте периоды цен.</v-card-text>
        <v-card-item>
          <v-text-field
            v-model.number="formData.minPrice"
            variant="outlined"
            class="mt-1"
            type="number"
            label="Минимальная цена"
          />
        </v-card-item>
        <v-card-title>Периоды цен</v-card-title>
        <v-card-text
          >Нужны для того, чтобы пользователь видел актуальную цену в зависимости от выбранных
          дат.</v-card-text
        >
        <PeriodsCreater v-model="formData.pricePeriods" />
      </v-card>
      <CreateRooms v-else-if="isHotelListing" />

      <v-btn
        v-if="isAdmin"
        :loading="isLoading"
        class="mt-8"
        width="100%"
        @click="submitCreateListing"
        >Сохранить объект</v-btn
      >
      <v-btn v-else :loading="isLoading" class="mt-8 mb-4" width="100%" @click="submitCreateListing"
        >Отправить на модерацию</v-btn
      >

      <div v-if="errorMessages.length > 0">
        <v-alert v-for="error of errorMessages" :key="error" type="error" class="mb-4">{{
          error
        }}</v-alert>
      </div>
    </v-form>
  </div>
</template>

<style scoped lang="scss">
  .form__flex {
    display: flex;
    gap: 16px;
  }

  @media screen and (max-width: 500px) {
    .form__flex {
      flex-direction: column;
      gap: 0;
    }
    //.create {
    //	margin-left: -16px;
    //	margin-right: -16px;
    //}
  }
</style>
