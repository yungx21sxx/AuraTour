<script setup lang="ts">
  import { storeToRefs } from 'pinia';

  import { mdiClose } from '@mdi/js';
  import FileUploader from '~/modules/Admin/ListingCRUD/components/FileUploader.vue';
  import PeriodsCreater from '~/modules/Admin/ListingCRUD/components/PeriodsCreater.vue';
  import { useListingFormStore } from '~/modules/Admin/ListingCRUD/stores/useListingFormStore';
  import type { RoomCreateFormData } from '~/modules/Admin/ListingCRUD/types/form-data.types';
  import { createDefaultRoomFormData } from '~/modules/Admin/ListingCRUD/utils/listingForm';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import BedIcon from '~/common/ui/icons/listing/BedIcon.vue';
  import FitIcon from '~/common/ui/icons/listing/FitIcon.vue';
  import RoomsIcon from '~/common/ui/icons/listing/RoomsIcon.vue';
  import { getWordWithProperEnding } from '~/common/lib/listing/utils';
  import { getRoomString } from '~/common/lib/listing/stringTransformers';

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
    roomFormData.value = structuredClone(room);
    roomToEditId.value = room.id;
    errors.value = [];
    roomFormModal.value = true;
  };

  async function saveRoom() {
    const isValid = await validateRoomForm();
    if (!isValid) {
      return;
    }

    const roomPayload = structuredClone(roomFormData.value);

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
  <v-dialog v-model="roomFormModal" :fullscreen="isMobile" max-width="650px">
    <v-card>
      <v-toolbar :title="roomToEditId !== null ? 'Редактировать номер' : 'Создать номер'">
        <v-btn :icon="mdiClose" @click="roomFormModal = false" />
      </v-toolbar>

      <v-form ref="formRef" class="room-create-form" @submit.prevent="onSubmit">
        <v-text-field
          v-model="roomFormData.name"
          :rules="formRules.name"
          variant="outlined"
          class="mt-4"
          label="Название номера"
        />
        <div class="form__flex">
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
        <FileUploader v-model="roomFormData.photos" class="mb-4" />
        <v-divider />
        <p class="hint mt-4">В котологе будет отображаться цена за самый дешевый номер.</p>
        <h3>Цены</h3>
        <p>Укажите минимальную цену, после чего добавьте периоды цен.</p>
        <v-text-field
          v-model.number="roomFormData.minPrice"
          :rules="formRules.minPrice"
          variant="outlined"
          class="mt-4"
          type="number"
          label="Минимальная цена"
        />
        <h3>Периоды цен</h3>
        <p>
          Нужны для того, чтобы пользователь видел актуальную цену в зависимости от выбранных дат.
        </p>
        <PeriodsCreater v-model="roomFormData.pricePeriods" />
        <v-divider class="mt-4" />
        <BtnPrimary width="100%" class="mt-4" type="submit">Сохранить номер</BtnPrimary>
        <ul>
          <li
            v-for="error of errors"
            :key="error"
            style="color: red; margin-top: 16px; margin-left: 16px"
          >
            {{ error }}
          </li>
        </ul>
      </v-form>
    </v-card>
  </v-dialog>

  <v-card
    title="Создание номеров"
    text="Загрузка номеров и заполнение всех полей обязательны"
    class="mt-4"
  >
    <v-card-item>
      <BtnPrimary @click="roomFormModal = true">Добавить номер</BtnPrimary>
    </v-card-item>
  </v-card>

  <v-card
    v-for="room of formData.rooms"
    :key="room.id"
    elevation="0"
    style="margin-left: 16px; margin-right: 16px"
    :class="[
      'room mt-8 ml-4',
      {
        'no-photos': room.photos.length === 0,
      },
    ]"
    max-width="900px"
  >
    <div class="room__main">
      <v-carousel
        v-if="room.photos.length > 0"
        class="room__carousel"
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
      <div class="room__info">
        <h3 class="room__title">{{ room.name }}</h3>
        <div class="room__amenities">
          <span
            v-for="(amenity, index) of room.amenities"
            :key="`${room.id}-${amenity}`"
            :class="[
              'room__amenity',
              {
                room__amenity_last: index === room.amenities.length - 1,
              },
            ]"
            >{{ amenity }}</span
          >
        </div>
        <div class="listing-chips">
          <div class="chip">
            <BedIcon />
            <span>
              {{ getWordWithProperEnding(room.places ?? 0, 'место') }}
              {{ room.extraPlaces > 0 ? `, ${room.extraPlaces} доп.` : '' }}
            </span>
          </div>
          <div class="chip">
            <FitIcon />
            <span> {{ room.area }} м<sup>2</sup> </span>
          </div>
          <div class="chip">
            <RoomsIcon />
            <span>
              {{ getRoomString(room.roomCount ?? 0) }}
            </span>
          </div>
        </div>
        <div class="room__order order">
          <div class="order__info">
            <div class="order__price">
              <div class="price">от {{ (room.minPrice ?? 0).toLocaleString('ru-RU') }} ₽</div>
              <span class="order__price_info">Цена за 1 ночь</span>
            </div>
          </div>
        </div>
        <p class="mt-2">{{ room.includedDescription }}</p>
        <div class="btns mt-4">
          <BtnPrimary @click="startRoomEdit(room)"> Редактировать </BtnPrimary>
          <BtnPrimary color="red" @click="deleteRoom(room.id)"> Удалить </BtnPrimary>
        </div>
      </div>
    </div>
  </v-card>
</template>

<style scoped lang="scss">
  .hint {
    text-align: center;
    color: #6a6d81;
  }

  .form__flex {
    display: flex;
    gap: 16px;
    @media screen and (max-width: 500px) {
      flex-direction: column;
    }
  }

  .room-create-form {
    padding: 16px;
  }

  @media screen and (max-width: 640px) {
    .room {
      &__main {
        grid-template-columns: 1fr !important;
      }
    }
  }

  .chip {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    border-radius: 999px;
    color: #626262;
    background: #f1f3f9;
    padding: 3px 12px;
  }

  .rooms__title {
    margin-bottom: 16px;
  }

  .room {
    &.no-photos &__main {
      display: block !important;
    }

    &__main {
      display: grid;
      grid-template-columns: 250px 1fr;
      gap: 16px;
    }
    &__title {
      margin-bottom: 8px;
    }

    &__carousel {
      height: 200px;
      border-radius: 7px;
    }
    &__amenities {
      display: flex;
      flex-wrap: wrap;
      margin-bottom: 16px;
    }
    &__amenity {
      color: #6a6d81;
      //margin-right: 8px;
      display: flex;
      align-items: center;
      font-size: 14px;
      &:not(&_last)::after {
        align-items: center;
        content: '·';
        display: flex;
        height: 14px;
        font-size: 20px;
        justify-content: center;
        left: -14px;
        width: 14px;
      }
    }
  }

  .order {
    display: flex;
    margin-top: 16px;
    justify-content: space-between;
    align-items: center;
    .price {
      font-weight: bold;
      font-size: 20px;
    }
  }
</style>
