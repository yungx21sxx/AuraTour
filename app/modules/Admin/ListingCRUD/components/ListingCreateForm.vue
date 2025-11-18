<script setup lang="ts">
  import useCreateListing from '~/modules/Admin/ListingCRUD/composables/useCreateListing';
  import SetLocation from '~/modules/Admin/ListingCRUD/components/SetLocation.vue';
  import FileUploader from '~/modules/Admin/ListingCRUD/components/FileUploader.vue';
  import PeriodsCreater from '~/modules/Admin/ListingCRUD/components/PeriodsCreater.vue';
  import CreateRooms from '~/modules/Admin/ListingCRUD/components/CreateRooms.vue';
  import SetManager from '~/modules/Admin/ListingCRUD/components/SetManager.vue';
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import BtnPrimary from '~/modules/Common/UI/BtnPrimary.vue';

  const authUser = useAuthUser();

  const isAdmin = computed(() => ['ADMIN'].includes(authUser.value?.role));

  definePageMeta({
    layout: 'admin',
    middleware: ['admin-only'],
  });

  const {
    listingFormData,
    initialData,
    fetchInitialData,
    createListing,
    validationFail,
    roomsDontAdded,
    errorMassages,
    isLoading,
  } = useCreateListing();

  await fetchInitialData();

  const isHotelType = computed<boolean>(() => {
    return listingFormData.value.typeId ? [2, 6, 8].includes(listingFormData.value.typeId) : false;
  });

  watch(
    listingFormData,
    () => {
      localStorage.setItem('listingFormData', JSON.stringify(listingFormData.value));
    },
    { deep: true },
  );

  onMounted(() => {
    const listingFormDataJSON = localStorage.getItem('listingFormData');
    if (!listingFormDataJSON) return;

    const listingFormDataFromLocalStore = JSON.parse(listingFormDataJSON);

    const { rooms, pricePeriods, ...dto } = listingFormDataFromLocalStore;

    listingFormData.value = {
      ...dto,
      rooms: rooms.map((room) => {
        const { pricePeriods, ...roomData } = room;
        return { ...roomData, pricePeriods: [] };
      }),
      pricePeriods: [],
    };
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
          <v-textarea v-model="listingFormData.description" auto-grow label="Введите описание" />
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

      <SetManager v-if="isAdmin" />

      <SetLocation />
      <FileUploader v-model="listingFormData.photos" />
      <!--				<VideoUploader v-model="listingFormData.videos"/>-->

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

          <div class="form__flex">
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
            label="Описание питания (необязательно)"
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

      <div v-if="errorMassages.length > 0">
        <v-alert v-for="error of errorMassages" type="error" class="mb-4">{{ error }}</v-alert>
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
