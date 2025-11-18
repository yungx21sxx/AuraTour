<script setup lang="ts">
  import BookingsAdminList from '~/modules/Admin/Listing/components/BookingsAdminList.vue';
  import { ListingBookingApi } from '~/modules/Admin/Listing/api/listingBookingApi';
  import useListing from '~/modules/Listing/composables/useListing';
  import BookingCalendar from '~/modules/Admin/Listing/components/BookingCalendarModal.vue';
  import BtnPrimary from '~/modules/Common/UI/BtnPrimary.vue';
  import { mdiPencil, mdiDeleteForeverOutline, mdiPlus } from '@mdi/js';
  import ListingStatistic from '~/modules/Admin/Listing/components/ListingStatistic.vue';
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import UpdateScoreForm from '~/modules/Admin/Listing/components/UpdateScoreForm.vue';
  import AleanListingAdminForm from '~/modules/Admin/Listing/components/AleanListingAdminForm.vue';

  const authUser = useAuthUser();
  const { mainListingData, listingSourceType } = useListing();

  const access = computed(() => {
    const fullAccess = authUser.value && ['ADMIN', 'MANAGER'].includes(authUser.value.role);
    let isListingOwner: boolean = false;
    let isListingManager: boolean = false;

    if (mainListingData.value.owner) {
      isListingOwner = authUser.value && authUser.value.id === mainListingData.value.owner.id;
    }

    if (mainListingData.value.manager) {
      isListingManager = authUser.value && authUser.value.id === mainListingData.value.manager.id;
    }

    return {
      isListingManager,
      fullAccess,
      isListingOwner,
    };
  });

  const tabsList = [
    {
      value: 1,
      name: 'Броинрования',
      disabled: false,
    },
    {
      value: 2,
      name: 'Заметки',
      disabled: access.value.isListingOwner && !access.value.fullAccess,
    },
    {
      value: 3,
      name: 'Статистика',
      disabled: false,
    },
  ];

  const tabs = computed(() => tabsList.filter((tab) => !tab.disabled));

  const currentTab = ref(1);
  const { data, refresh, error } = await useAsyncData('listing-bookings', () =>
    ListingBookingApi.fetchBookings(mainListingData.value.id),
  );

  const { data: listingNote } = await useFetch(`/api/listing-note/${mainListingData.value.id}`);

  const noteText = ref(listingNote.value?.note || '');

  const createNote = async () => {
    await useFetch(`/api/listing-note/${mainListingData.value.id}`, {
      method: 'POST',
      body: {
        note: noteText.value,
      },
    });
  };

  async function deleteListing() {
    await $fetch(`/api/listing/admin/${mainListingData.value.id}`, {
      method: 'DELETE',
    });
    alert('Объект удален');
    await navigateTo({
      path: '/search',
    });
  }

  const listingDeleteSnackBar = ref(false);

  const managers = await $fetch('/api/users/load-managers');
  const selectedManagerId = ref(null);
  const errorMassage = ref<string | null>(null);

  const setManager = async () => {
    if (!selectedManagerId.value) {
      alert('Выберите менеджера');
      return;
    }
    try {
      await $fetch(`/api/listing/set-manager/${mainListingData.value.id}`, {
        method: 'POST',
        body: {
          managerId: selectedManagerId.value,
        },
      });
      alert('Менеджер назначен. Объект будет давален в каталог');
      errorMassage.value = null;
      window.location.reload();
    } catch (e) {
      console.log(e);
    }
  };

  const validateListingChanges = async () => {
    try {
      await $fetch(`/api/listing/confirm-changes/${mainListingData.value.id}`);
      alert('Изменения подтверждены. Объект будет давален в каталог');
      errorMassage.value = null;
      window.location.reload();
    } catch (e) {
      console.log(e);
    }
  };

  const validateListing = async () => {
    if (!mainListingData.value.manager) {
      await setManager();
    } else {
      await validateListingChanges();
    }
  };
</script>

<template>
  <div class="mb-8 mt-6">
    <div v-if="authUser?.role === 'ADMIN' && listingSourceType === 'ALEAN'" class="mb-6">
      <h3 class="mb-4">Назначить менеджера</h3>
      <v-select
        v-model="selectedManagerId"
        :items="managers"
        max-width="400px"
        item-value="id"
        item-title="fullName"
        label="Выберите менеджера"
      />
      <BtnPrimary @click="setManager">Назначить</BtnPrimary>

      <h3 class="mt-8 mb-4">Настройка отеля (Alean)</h3>
      <AleanListingAdminForm :listing-c-i-d="mainListingData.CID" />
    </div>
    <div
      v-if="
        authUser?.role === 'ADMIN' && !mainListingData.validated && listingSourceType === 'MANUAL'
      "
      class="mb-6"
    >
      <h3 class="mb-4">Модерация объекта</h3>
      <v-select
        v-if="!mainListingData.manager"
        v-model="selectedManagerId"
        :items="managers"
        max-width="400px"
        item-value="id"
        item-title="fullName"
        label="Выберите менеджера"
      />
      <v-alert
        v-else
        type="info"
        class="mb-4"
        text="Был запрос на редактирование объекта, опубликовать его?"
      ></v-alert>
      <BtnPrimary @click="validateListing">Опубликовать объект</BtnPrimary>
    </div>
    <v-alert v-else-if="!mainListingData.validated" type="warning" class="mb-4"
      >Объект был снят с публикации, ожидайте подтверждения</v-alert
    ><v-alert v-else type="success" class="mb-4">Объект опубликован</v-alert>
    <div v-if="access.fullAccess" class="mb-6 menu">
      <v-btn
        v-if="listingSourceType === 'MANUAL'"
        color="green"
        :href="`/admin/edit-listing/${mainListingData.id}`"
        :prepend-icon="mdiPencil"
        >Редактировать объект</v-btn
      >
      <v-btn
        v-if="access.fullAccess"
        color="blue"
        href="/admin/create-listing"
        :prepend-icon="mdiPlus"
        >Создать объект</v-btn
      >
      <v-btn
        v-if="authUser && authUser.role !== 'MANAGER'"
        color="red"
        :prepend-icon="mdiDeleteForeverOutline"
        @click="listingDeleteSnackBar = true"
        >Удалить объект</v-btn
      >
    </div>
    <div v-else class="mb-6 menu">
      <v-btn
        v-if="mainListingData.sourceType === 'MANUAL'"
        color="green"
        :href="`/lk/edit-listing/${mainListingData.id}`"
        :prepend-icon="mdiPencil"
        >Редактировать объект</v-btn
      >
      <v-btn
        color="red"
        :prepend-icon="mdiDeleteForeverOutline"
        @click="listingDeleteSnackBar = true"
        >Удалить объект</v-btn
      >
    </div>
    <v-tabs v-model="currentTab" align-tabs="center" color="deep-purple-accent-4">
      <v-tab v-for="tab of tabs" :value="tab.value">{{ tab.name }}</v-tab>
    </v-tabs>
    <v-tabs-window v-model="currentTab">
      <v-tabs-window-item :value="1">
        <BookingsAdminList v-if="data" :bookings="data.bookings" />
      </v-tabs-window-item>
      <v-tabs-window-item :value="2">
        <v-textarea v-model="noteText" auto-grow label="Заметка" class="mt-4" />
        <BtnPrimary @click="createNote">Сохранить</BtnPrimary>
      </v-tabs-window-item>
      <v-tabs-window-item :value="3">
        <ListingStatistic />
      </v-tabs-window-item>
    </v-tabs-window>
  </div>
  <v-snackbar v-model="listingDeleteSnackBar" multi-line>
    Точно хотите удалить?

    <template #actions>
      <v-btn color="red" variant="text" class="mr-5" @click="deleteListing"> Да </v-btn>
      <v-btn variant="text" @click="listingDeleteSnackBar = false"> Нет </v-btn>
    </template>
  </v-snackbar>
</template>

<style scoped lang="scss">
  .menu {
    display: flex;
    gap: 16px;
    justify-content: center;

    @media screen and (max-width: 600px) {
      flex-direction: column;
    }
  }
</style>
