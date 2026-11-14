<script setup lang="ts">
  import { storeToRefs } from 'pinia';

  import { mdiBedOutline, mdiClose } from '@mdi/js';
  import { getPlacesString, getRoomString } from '#shared/utils/wordForms';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import BedIcon from '~/common/ui/icons/listing/BedIcon.vue';
  import FitIcon from '~/common/ui/icons/listing/FitIcon.vue';
  import RoomsIcon from '~/common/ui/icons/listing/RoomsIcon.vue';
  import FileUploader from '~/modules/Admin/ListingCRUD/components/FileUploader.vue';
  import PeriodsCreater from '~/modules/Admin/ListingCRUD/components/PeriodsCreater.vue';
  import { useListingFormStore } from '~/modules/Admin/ListingCRUD/stores/useListingFormStore';
  import type { RoomCreateFormData } from '~/modules/Admin/ListingCRUD/types/form-data.types';
  import { createDefaultRoomFormData } from '~/modules/Admin/ListingCRUD/utils/listingForm';

  const listingFormStore = useListingFormStore();
  const { formData } = storeToRefs(listingFormStore);

  const { isMobile } = useDevice();

  const formRules = {
    name: [(value: string | null) => Boolean(value) || 'Введите название номера.'],
    places: [(value: number | null) => Boolean(value) || 'Введите количество мест.'],
    area: [(value: number | null) => Boolean(value) || 'Введите площадь.'],
    roomCount: [(value: number | null) => Boolean(value) || 'Введите количество комнат.'],
    minPrice: [(value: number | null) => Boolean(value) || 'Введите минимальную цену.'],
    amenities: [(value: string[]) => value.length > 0 || 'Укажите удобства'],
  };

  const roomFormData = ref<RoomCreateFormData>(createDefaultRoomFormData());
  const errors = ref<string[]>([]);
  const roomToEditId = ref<number | null>(null);
  const roomFormModal = ref(false);
  const formRef = ref<{ validate: () => Promise<{ valid: boolean }> } | null>(null);

  function copyRoom(room: RoomCreateFormData): RoomCreateFormData {
    return {
      ...room,
      amenities: [...room.amenities],
      photos: room.photos.map((photo) => ({ ...photo })),
      pricePeriods: room.pricePeriods.map((period) => ({ ...period })),
    };
  }

  function resetRoomForm() {
    roomFormData.value = createDefaultRoomFormData();
    roomToEditId.value = null;
    errors.value = [];
  }

  function syncListingMinPrice() {
    if (formData.value.rooms.length === 0) {
      formData.value.minPrice = null;
      return;
    }

    const minRoomPrice = formData.value.rooms.reduce<number | null>((currentMin, room) => {
      if (room.minPrice === null) {
        return currentMin;
      }

      if (currentMin === null || room.minPrice < currentMin) {
        return room.minPrice;
      }

      return currentMin;
    }, null);

    formData.value.minPrice = minRoomPrice;
  }

  async function validateRoomForm() {
    const validationResult = formRef.value ? await formRef.value.validate() : { valid: false };
    if (!validationResult.valid) {
      return false;
    }

    if (roomFormData.value.photos.length === 0) {
      errors.value = ['Фотографии не загружены'];
      return false;
    }

    if (roomFormData.value.amenities.length === 0) {
      errors.value = ['Удобства не указаны'];
      return false;
    }

    errors.value = [];
    return true;
  }

  const startRoomEdit = (room: RoomCreateFormData) => {
    roomFormData.value = copyRoom(room);
    roomToEditId.value = room.id;
    errors.value = [];
    roomFormModal.value = true;
  };

  async function saveRoom() {
    const isValid = await validateRoomForm();
    if (!isValid) {
      return;
    }

    const roomPayload = copyRoom(roomFormData.value);

    if (roomToEditId.value === null) {
      formData.value.rooms.push(roomPayload);
    } else {
      formData.value.rooms = formData.value.rooms.map((room) =>
        room.id === roomToEditId.value ? roomPayload : room,
      );
    }

    syncListingMinPrice();
    resetRoomForm();
    roomFormModal.value = false;
  }

  const roomsAmenities = [
    'Кондиционер',
    'Телевизор',
    'Wi-Fi',
    'Душ и туалет в номере',
    'Душ и туалет на этаже',
    'Фен',
    'Письменный стол',
    'Стенной шкаф или гардероб',
    'Холодильник',
    'Вид на море',
    'Вид на горы',
    'Вид на город',
    'Балкон / Терраса',
  ];

  const deleteRoom = (id: number) => {
    formData.value.rooms = formData.value.rooms.filter((room) => room.id !== id);
    syncListingMinPrice();
  };

  const onSubmit = async () => {
    await saveRoom();
  };
</script>

<template>
  <v-dialog v-model="roomFormModal" :fullscreen="isMobile" max-width="850px">
    <v-card
      :class="[
        'flex flex-col overflow-hidden bg-white',
        isMobile ? 'h-full max-h-screen rounded-none' : 'max-h-[90vh] rounded-3xl',
      ]"
    >
      <v-toolbar :title="roomToEditId !== null ? 'Редактировать номер' : 'Создать номер'">
        <v-btn :icon="mdiClose" @click="roomFormModal = false" />
      </v-toolbar>

      <v-card-text class="min-h-0 flex-1 overflow-y-auto !p-0">
        <v-form
          ref="formRef"
          class="flex flex-col gap-3 p-5 [&_.v-input__details]:min-h-3 [&_.v-input__details]:pt-0.5"
          @submit.prevent="onSubmit"
        >
          <v-text-field
            v-model="roomFormData.name"
            :rules="formRules.name"
            variant="outlined"
            label="Название номера"
          />
          <div class="flex flex-col gap-2 min-[501px]:flex-row min-[501px]:gap-3">
            <v-number-input
              v-model.number="roomFormData.places"
              label="Количество мест"
              type="number"
              variant="outlined"
              :rules="formRules.places"
            />
            <v-number-input
              v-model.number="roomFormData.roomCount"
              label="Количество комнат"
              type="number"
              variant="outlined"
              :rules="formRules.roomCount"
            />
          </div>
          <v-number-input
            v-model.number="roomFormData.extraPlaces"
            label="Количество дополнительных мест"
            type="number"
            variant="outlined"
          />
          <v-text-field
            v-model="roomFormData.includedDescription"
            variant="outlined"
            label="Включено в стоимость (опционально)"
          ></v-text-field>
          <v-number-input
            v-model.number="roomFormData.area"
            label="Площадь (в кв. метрах)"
            type="number"
            variant="outlined"
            :rules="formRules.area"
          />
          <v-autocomplete
            v-model="roomFormData.amenities"
            variant="outlined"
            :items="roomsAmenities"
            label="Удобства"
            chips
            multiple
            clearable
            :rules="formRules.amenities"
          ></v-autocomplete>
          <v-divider />
          <FileUploader v-model="roomFormData.photos" />
          <v-divider />
          <p class="m-0 text-center text-[#6a6d81]">
            В котологе будет отображаться цена за самый дешевый номер.
          </p>
          <h3>Цены</h3>
          <p>Укажите минимальную цену, после чего добавьте периоды цен.</p>
          <v-text-field
            v-model.number="roomFormData.minPrice"
            :rules="formRules.minPrice"
            variant="outlined"
            type="number"
            label="Минимальная цена"
          />
          <h3>Периоды цен</h3>
          <p>
            Нужны для того, чтобы пользователь видел актуальную цену в зависимости от выбранных дат.
          </p>
          <PeriodsCreater v-model="roomFormData.pricePeriods" />
          <v-divider />
          <BtnPrimary width="100%" type="submit">Сохранить номер</BtnPrimary>
          <ul>
            <li v-for="error of errors" :key="error" class="ml-4 mt-4 text-red-600">
              {{ error }}
            </li>
          </ul>
        </v-form>
      </v-card-text>
    </v-card>
  </v-dialog>

  <section class="mt-4 flex flex-col gap-3 rounded-3xl bg-[#f7f8fc] p-6">
    <div class="flex items-center gap-3">
      <span
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-md3-primaryContainer text-md3-onPrimaryContainer"
      >
        <v-icon :icon="mdiBedOutline" size="21" />
      </span>
      <h3 class="m-0 text-[22px] font-semibold leading-tight max-[500px]:text-xl">
        Создание номеров
      </h3>
    </div>
    <p class="m-0 text-[#6a6d81]">Загрузка номеров и заполнение всех полей обязательны</p>
    <div class="flex flex-col gap-3">
      <BtnPrimary @click="roomFormModal = true">Добавить номер</BtnPrimary>
    </div>
  </section>

  <div
    v-for="room of formData.rooms"
    :key="room.id"
    :class="[
      'mt-8 rounded-3xl bg-[#f7f8fc] p-5 mx-4',
      {
        block: room.photos.length === 0,
      },
    ]"
  >
    <div
      :class="[
        'grid gap-4',
        room.photos.length === 0 ? 'block' : 'grid-cols-[250px_1fr] max-[640px]:grid-cols-1',
      ]"
    >
      <v-carousel
        v-if="room.photos.length > 0"
        class="overflow-hidden rounded-[7px]"
        height="200px"
        hide-delimiters
        show-arrows="hover"
      >
        <v-carousel-item
          v-for="photo of room.photos"
          :key="photo.photoId"
          :src="photo.urlMin"
          cover
        ></v-carousel-item>
      </v-carousel>
      <div>
        <h3 class="mb-2">{{ room.name }}</h3>
        <div class="mb-4 flex flex-wrap">
          <span
            v-for="(amenity, index) of room.amenities"
            :key="`${room.id}-${amenity}`"
            :class="
              index !== room.amenities.length - 1
                ? `flex items-center text-sm text-[#6a6d81] after:mx-[2px] after:flex after:h-[14px] after:w-[14px] after:items-center after:justify-center after:text-[20px] after:content-['·']`
                : 'flex items-center text-sm text-[#6a6d81]'
            "
          >
            {{ amenity }}
          </span>
        </div>
        <div class="flex flex-wrap gap-2">
          <div
            class="flex items-center gap-2 rounded-full bg-[#f1f3f9] px-3 py-[3px] text-sm text-[#626262]"
          >
            <BedIcon />
            <span>
              {{ getPlacesString(room.places ?? 0) }}
              {{ room.extraPlaces > 0 ? `, ${room.extraPlaces} доп.` : '' }}
            </span>
          </div>
          <div
            class="flex items-center gap-2 rounded-full bg-[#f1f3f9] px-3 py-[3px] text-sm text-[#626262]"
          >
            <FitIcon />
            <span> {{ room.area }} м<sup>2</sup> </span>
          </div>
          <div
            class="flex items-center gap-2 rounded-full bg-[#f1f3f9] px-3 py-[3px] text-sm text-[#626262]"
          >
            <RoomsIcon />
            <span>
              {{ getRoomString(room.roomCount ?? 0) }}
            </span>
          </div>
        </div>
        <div class="mt-4 flex items-center justify-between">
          <div>
            <div class="text-[20px] font-bold">
              от {{ (room.minPrice ?? 0).toLocaleString('ru-RU') }} ₽
            </div>
            <span>Цена за 1 ночь</span>
          </div>
        </div>
        <p class="mt-2">{{ room.includedDescription }}</p>
        <div class="mt-4 flex flex-wrap gap-3">
          <BtnPrimary @click="startRoomEdit(room)"> Редактировать </BtnPrimary>
          <BtnPrimary color="red" @click="deleteRoom(room.id)"> Удалить </BtnPrimary>
        </div>
      </div>
    </div>
  </div>
</template>
