<script setup lang="ts">
  import type { RoomCreateDTO } from '~/types/dto.types';
  import useBooking from '~/modules/Booking/composables/useBooking';
  import useCreateListing from '~/modules/Admin/ListingCRUD/composables/useCreateListing';
  import SetLocation from '~/modules/Admin/ListingCRUD/components/SetLocation.vue';
  import FileUploader from '~/modules/Admin/ListingCRUD/components/FileUploader.vue';
  import PeriodsCreater from '~/modules/Admin/ListingCRUD/components/PeriodsCreater.vue';
  import CreateRooms from '~/modules/Admin/ListingCRUD/components/CreateRooms.vue';
  import SetManager from '~/modules/Admin/ListingCRUD/components/SetManager.vue';
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import BtnPrimary from '~/modules/Common/UI/BtnPrimary.vue';
  const authUser = useAuthUser();

  const isAdminOrManager = computed(() => ['ADMIN'].includes(authUser.value?.role));

  const route = useRoute();
  const {
    listingFormData,
    fetchListingUpdateData,
    initialData,
    fetchInitialData,
    setPhoneRaw,
    updateListing,
    rooms,
    createListing,
    createOrUpdateError,
    errorMassages,
    isLoading,
  } = useCreateListing();
  const { beautifyDate } = useBooking();

  await fetchInitialData();
  await fetchListingUpdateData(parseInt(route.params.id as string));

  const isHotelType = computed<boolean>(() => {
    return listingFormData.value.typeId ? [2, 6, 8].includes(listingFormData.value.typeId) : false;
  });

  const submitUpdateListing = async () => {
    if (!authUser.value) return;

    await updateListing(authUser.value.role, authUser.value?.name);
  };
</script>

<template>
  <div class="create mt-8">
    <v-form ref="form">
      <v-card>
        <v-card-item>
          <h2 class="mb-4">Редактировать объект</h2>
          <v-select
            v-model="listingFormData.typeId"
            variant="outlined"
            density="default"
            :items="initialData.housingTypes"
            item-title="name"
            item-value="id"
            label="Тип жилья"
            required
          ></v-select>
          <v-text-field
            v-model="listingFormData.title"
            variant="outlined"
            label="Заголовок"
            required
            clearable
          ></v-text-field>
          <v-textarea
            v-model="listingFormData.description"
            auto-grow
            variant="outlined"
            label="Введите описание"
          />
          <p class="mb-2">Выберите или введите название города</p>
          <v-autocomplete
            v-model="listingFormData.cityId"
            variant="outlined"
            :items="initialData.cities"
            item-title="name"
            item-value="id"
            label="Город"
            required
          ></v-autocomplete>
        </v-card-item>
      </v-card>

      <SetManager v-if="isAdminOrManager" />

      <SetLocation />
      <FileUploader v-model="listingFormData.photos" />
      <!--			<VideoUploader v-model="listingFormData.videos"/>-->
      <v-alert
        v-if="!listingFormData.typeId"
        type="warning"
        class="mt-4"
        text="Выберите тип жилья, для того чтобы ввести параметры объекта."
      />
      <v-card v-else class="mt-4" title="Параметры объекта">
        <v-card-item>
          <div v-if="!isHotelType" class="form__flex mt-2">
            <v-text-field
              v-model.number="listingFormData.places"
              label="Количество спальных мест"
              type="number"
              variant="outlined"
            />
            <v-text-field
              v-model.number="listingFormData.roomCount"
              label="Количество комнат"
              type="number"
              variant="outlined"
            />
            <v-text-field
              v-model.number="listingFormData.area"
              label="Площадь (в кв. метрах)"
              type="number"
              variant="outlined"
            />
          </div>
          <div v-if="!isHotelType && listingFormData.typeId === 1" class="form__flex">
            <v-text-field
              v-model.number="listingFormData.flatProperties.floor"
              label="Этаж"
              type="number"
              variant="outlined"
            />
            <v-text-field
              v-model.number="listingFormData.flatProperties.maxFloor"
              label="Всего этажей"
              type="number"
              variant="outlined"
            />
            <v-switch
              v-model.number="listingFormData.flatProperties.elevator"
              color="blue"
              label="Лифт"
            />
          </div>

          <div class="form__flex mt-4">
            <v-text-field
              v-model.number="listingFormData.minDaysOrder"
              label="Минимальное количество дней проживания"
              type="number"
              required
              variant="outlined"
            />
            <v-text-field
              v-model.number="listingFormData.seaDistance"
              label="Расстояние до моря (в метрах)"
              type="number"
              required
              variant="outlined"
            />
          </div>
          <h3 class="mb-4">Доп. места</h3>
          <div class="form__flex">
            <v-text-field
              v-if="!isHotelType"
              v-model.number="listingFormData.extraPlacesCount"
              label="Количество дополнительных мест"
              type="number"
              variant="outlined"
            />
            <v-text-field
              v-model.number="listingFormData.extraPlaceFreeAge"
              label="Максимальный возраст бесплатного места"
              type="number"
              variant="outlined"
            />
            <v-text-field
              v-model.number="listingFormData.extraPlacePrice"
              label="Цена дополнительного места"
              type="number"
              variant="outlined"
            />
          </div>
          <v-select
            v-model="listingFormData.amenities"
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
            v-model="listingFormData.foodOptions"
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
            v-if="isHotelType"
            v-model="listingFormData.foodDescription"
            variant="outlined"
            label="Описание питания"
          ></v-textarea>
          <v-select
            v-model="listingFormData.infrastructure"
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

      <v-card v-if="!isHotelType" class="set-price-listingFormData mt-4">
        <v-card-title>Цены</v-card-title>
        <v-card-text>Укажите минимальную цену, после чего добавьте периоды цен.</v-card-text>
        <v-card-item>
          <v-text-field
            v-model.number="listingFormData.minPrice"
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
        <PeriodsCreater v-model="listingFormData.pricePeriods" />
      </v-card>
      <CreateRooms v-else-if="isHotelType" />

      <v-btn
        v-if="isAdminOrManager"
        :loading="isLoading"
        class="mt-8"
        width="100%"
        @click="submitUpdateListing"
        >Сохранить объект</v-btn
      >
      <v-btn v-else :loading="isLoading" class="mt-8" width="100%" @click="submitUpdateListing"
        >Отправить на модерацию</v-btn
      >

      <div v-if="errorMassages.length > 0">
        <h4 class="mb-2 mt-4">Не заполенны следующие поля:</h4>
        <ul class="mb-8">
          <li v-for="error of errorMassages">{{ error }}</li>
        </ul>
      </div>
    </v-form>
  </div>
</template>

<style scoped lang="scss">
  .form__flex {
    display: flex;
    gap: 16px;
    @media screen and (max-width: 500px) {
      flex-direction: column;
    }
  }

  @media screen and (max-width: 500px) {
    .form__flex {
      flex-direction: column;
      gap: 0;
    }
  }
</style>
