<script setup lang="ts">
  import AppModal from '~/common/ui/base/AppModal.vue';
import { storeToRefs } from 'pinia';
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

  function validateRoom(form: RoomCreateFormData) {
    const errors: { name: string; message: string }[] = [];
    if (!form.name?.trim()) errors.push({ name: 'name', message: 'Введите название номера.' });
    if (!form.places) errors.push({ name: 'places', message: 'Введите количество мест.' });
    if (!form.area) errors.push({ name: 'area', message: 'Введите площадь.' });
    if (!form.roomCount) errors.push({ name: 'roomCount', message: 'Введите количество комнат.' });
    if (!form.minPrice) errors.push({ name: 'minPrice', message: 'Введите минимальную цену.' });
    if (!form.amenities.length) errors.push({ name: 'amenities', message: 'Укажите удобства' });
    if (!form.photos.length) errors.push({ name: 'photos', message: 'Фотографии не загружены' });
    return errors;
  }

  const roomFormData = ref<RoomCreateFormData>(createDefaultRoomFormData());
  const roomToEditId = ref<number | null>(null);
  const roomFormModal = ref(false);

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

  const startRoomEdit = (room: RoomCreateFormData) => {
    roomFormData.value = copyRoom(room);
    roomToEditId.value = room.id;
    roomFormModal.value = true;
  };

  async function saveRoom() {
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

  const amenityItems = roomsAmenities.map((amenity) => ({
    label: amenity,
    value: amenity,
  }));

  const deleteRoom = (id: number) => {
    formData.value.rooms = formData.value.rooms.filter((room) => room.id !== id);
    syncListingMinPrice();
  };

  const onSubmit = async () => {
    await saveRoom();
  };
</script>

<template>
  <AppModal
    v-model:open="roomFormModal"
    :title="roomToEditId !== null ? 'Редактировать номер' : 'Создать номер'"
    modal-class="max-w-[850px]"
  >
        <div>
          <UForm
            :validate="validateRoom"
            :state="roomFormData"
            class="flex flex-col gap-3"
            @submit="onSubmit"
          >
            <UFormField name="name" label="Название номера" required class="w-full">
              <UInput
                :model-value="roomFormData.name ?? undefined"
                class="w-full"
                @update:model-value="roomFormData.name = $event == null ? null : String($event)"
              />
            </UFormField>
            <div class="flex flex-col gap-2 min-[501px]:flex-row min-[501px]:gap-3">
              <UFormField
                name="places"
                label="Количество мест"
                required
                class="w-full min-w-0 min-[501px]:flex-1"
              >
                <UInputNumber v-model="roomFormData.places" class="w-full" />
              </UFormField>
              <UFormField
                name="roomCount"
                label="Количество комнат"
                required
                class="w-full min-w-0 min-[501px]:flex-1"
              >
                <UInputNumber v-model="roomFormData.roomCount" class="w-full" />
              </UFormField>
            </div>
            <UFormField label="Количество дополнительных мест" class="w-full">
              <UInputNumber
                :model-value="roomFormData.extraPlaces"
                class="w-full"
                @update:model-value="roomFormData.extraPlaces = $event ?? 0"
              />
            </UFormField>
            <UFormField label="Включено в стоимость (опционально)" class="w-full">
              <UInput
                :model-value="roomFormData.includedDescription ?? undefined"
                class="w-full"
                @update:model-value="
                  roomFormData.includedDescription = $event == null ? null : String($event)
                "
              />
            </UFormField>
            <UFormField name="area" label="Площадь (в кв. метрах)" required class="w-full">
              <UInputNumber v-model="roomFormData.area" class="w-full" />
            </UFormField>
            <UFormField name="amenities" label="Удобства" required class="w-full">
              <USelectMenu
                v-model="roomFormData.amenities"
                :items="amenityItems"
                value-key="value"
                label-key="label"
                multiple
                clear
                class="w-full"
              />
            </UFormField>
            <USeparator />
            <UFormField name="photos">
              <FileUploader v-model="roomFormData.photos" />
            </UFormField>
            <USeparator />
            <p class="m-0 text-center text-[#6a6d81]">
              В котологе будет отображаться цена за самый дешевый номер.
            </p>
            <h3>Цены</h3>
            <p>Укажите минимальную цену, после чего добавьте периоды цен.</p>
            <UFormField name="minPrice" label="Минимальная цена" required class="w-full">
              <UInput v-model.number="roomFormData.minPrice" type="number" class="w-full" />
            </UFormField>
            <h3>Периоды цен</h3>
            <p>
              Нужны для того, чтобы пользователь видел актуальную цену в зависимости от выбранных
              дат.
            </p>
            <PeriodsCreater v-model="roomFormData.pricePeriods" />
            <USeparator />
            <BtnPrimary width="100%" type="submit">Сохранить номер</BtnPrimary>
          </UForm>
        </div>
  </AppModal>

  <section class="mt-4 flex flex-col gap-3 rounded-3xl bg-[#f7f8fc] p-6">
    <div class="flex items-center gap-3">
      <span
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-800"
      >
        <UIcon name="i-lucide-bed" class="size-[21px]" />
      </span>
      <h3 class="m-0 text-[22px] font-semibold leading-tight max-[500px]:text-xl">
        Создание номеров
      </h3>
    </div>
    <p class="m-0 text-[#6a6d81]">Загрузка номеров и заполнение всех полей обязательны</p>
    <div class="space-y-3">
      <UButton @click="roomFormModal = true">Добавить номер</UButton>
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
      <UCarousel
        v-if="room.photos.length > 0"
        v-slot="{ item }"
        :items="room.photos.map((photo) => photo.urlMin)"
        arrows
        class="w-full overflow-hidden rounded-[7px]"
      >
        <img :src="item" alt="" class="h-[200px] w-full object-cover" />
      </UCarousel>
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
