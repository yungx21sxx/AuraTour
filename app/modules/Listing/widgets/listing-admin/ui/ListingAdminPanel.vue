<script setup lang="ts">
  import { mdiDeleteForeverOutline, mdiPencil, mdiPlus } from '@mdi/js';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import { ListingBookingApi } from '~/modules/Listing/entities/booking/api/listingBookingApi';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import AleanListingAdminForm from '~/modules/Listing/widgets/listing-admin/ui/AleanListingAdminForm.vue';
  import BookingsAdminList from '~/modules/Listing/widgets/listing-admin/ui/BookingsAdminList.vue';
  import ListingStatistic from '~/modules/Listing/widgets/listing-admin/ui/ListingStatistic.vue';
  import UpdateScoreForm from './UpdateScoreForm.vue';
  import { apiFetch } from '~/common/api/client';

  const authUser = useAuthUser();
  const { mainListingData, listingSourceType } = useListing();
  const listingData = computed(() => mainListingData.value);
  const listingId = computed(() => listingData.value?.id ?? null);

  type ListingBookingsResponse = Awaited<ReturnType<typeof ListingBookingApi.fetchBookings>>;
  type ListingNoteResponse = {
    note: string | null;
  };
  type ManagerOption = {
    id: number;
    fullName: string;
  };

  const access = computed(() => {
    const fullAccess = Boolean(
      authUser.value && ['ADMIN', 'MANAGER'].includes(authUser.value.role),
    );
    const isListingOwner = Boolean(
      authUser.value &&
      listingData.value?.owner &&
      authUser.value.id === listingData.value.owner.id,
    );
    const isListingManager = Boolean(
      authUser.value &&
      listingData.value?.manager &&
      authUser.value.id === listingData.value.manager.id,
    );
    const isAdmin = Boolean(authUser.value && authUser.value.role === 'ADMIN');

    return {
      isListingManager,
      fullAccess,
      isListingOwner,
      isAdmin,
    };
  });

  const statisticsOnly = computed(() => access.value.isListingOwner && !access.value.fullAccess);

  const tabs = computed(() => {
    if (statisticsOnly.value) {
      return [{ value: 3, name: 'Статистика' }];
    }

    const items = [
      { value: 1, name: 'Броинрования' },
      { value: 2, name: 'Заметки' },
      { value: 3, name: 'Статистика' },
    ];

    if (access.value.isAdmin) {
      items.push({ value: 4, name: 'Рейтинг' });
    }

    return items;
  });

  const currentTab = ref(statisticsOnly.value ? 3 : 1);

  watch(statisticsOnly, (onlyStatistics) => {
    if (onlyStatistics) {
      currentTab.value = 3;
    }
  });
  const { data } = await useAsyncData<ListingBookingsResponse>('listing-bookings', async () => {
    if (!listingId.value) {
      return { bookings: [] };
    }

    return ListingBookingApi.fetchBookings(listingId.value);
  });

  const { data: listingNote } = await useAsyncData<ListingNoteResponse>(
    'listing-note',
    async () => {
      if (!listingId.value) {
        return { note: null };
      }

      return apiFetch(`/api/listing-note/${listingId.value}`);
    },
  );

  const noteText = ref(listingNote.value?.note || '');

  const createNote = async () => {
    if (!listingId.value) {
      return;
    }

    await useFetch(`/api/listing-note/${listingId.value}`, {
      method: 'POST',
      body: {
        note: noteText.value,
      },
    });
  };

  async function deleteListing() {
    if (!listingId.value) {
      return;
    }

    await apiFetch(`/api/listing/admin/${listingId.value}`, {
      method: 'DELETE',
    });
    alert('Объект удален');
    await navigateTo({
      path: '/search',
    });
  }

  const listingDeleteSnackBar = ref(false);

  const managers = await apiFetch<ManagerOption[]>('/api/users/load-managers');
  const selectedManagerId = ref<number | null>(listingData.value?.manager?.id ?? null);
  const errorMassage = ref<string | null>(null);

  watch(
    () => listingData.value?.manager?.id,
    (managerId) => {
      selectedManagerId.value = managerId ?? null;
    },
  );

  const setManager = async () => {
    if (!selectedManagerId.value || !listingId.value) {
      alert('Выберите менеджера');
      return;
    }
    try {
      await apiFetch(`/api/listing/set-manager/${listingId.value}`, {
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
    if (!listingId.value) {
      return;
    }

    try {
      await apiFetch(`/api/listing/confirm-changes/${listingId.value}`);
      alert('Изменения подтверждены. Объект будет давален в каталог');
      errorMassage.value = null;
      window.location.reload();
    } catch (e) {
      console.log(e);
    }
  };

  const validateListing = async () => {
    if (!listingData.value?.manager) {
      await setManager();
    } else {
      await validateListingChanges();
    }
  };
</script>

<template>
  <div v-if="mainListingData" class="mb-8 mt-6">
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
      <BtnPrimary @click="setManager">
        {{ mainListingData.manager ? 'Сменить менеджера' : 'Назначить менеджера' }}
      </BtnPrimary>

      <h3 class="mt-8 mb-4">Настройка отеля (Alean)</h3>
      <AleanListingAdminForm />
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
      <v-tab v-for="tab of tabs" :key="tab.value" :value="tab.value">{{ tab.name }}</v-tab>
    </v-tabs>
    <v-tabs-window v-model="currentTab">
      <v-tabs-window-item v-if="!statisticsOnly" :value="1">
        <BookingsAdminList v-if="data" :bookings="data.bookings" />
      </v-tabs-window-item>
      <v-tabs-window-item v-if="!statisticsOnly" :value="2">
        <v-textarea v-model="noteText" auto-grow label="Заметка" class="mt-4" />
        <BtnPrimary @click="createNote">Сохранить</BtnPrimary>
      </v-tabs-window-item>
      <v-tabs-window-item :value="3">
        <ListingStatistic />
      </v-tabs-window-item>
      <v-tabs-window-item v-if="access.isAdmin" :value="4">
        <UpdateScoreForm />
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
