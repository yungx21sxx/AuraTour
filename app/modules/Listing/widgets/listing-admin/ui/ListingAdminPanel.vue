<script setup lang="ts">
  import { mdiChevronDown, mdiDeleteForeverOutline, mdiPencil, mdiPlus } from '@mdi/js';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import { ListingBookingApi } from '~/modules/Listing/entities/booking/api/listingBookingApi';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import type { AleanTourBookingAdminListResponse } from '#shared/types/response/alean-tour-booking-admin.response';
  import AleanListingAdminForm from '~/modules/Listing/widgets/listing-admin/ui/AleanListingAdminForm.vue';
  import BookingsAdminList from '~/modules/Listing/widgets/listing-admin/ui/BookingsAdminList.vue';
  import ListingStatistic from '~/modules/Listing/widgets/listing-admin/ui/ListingStatistic.vue';
  import TourBookingsAdminList from '~/modules/Listing/widgets/listing-admin/ui/TourBookingsAdminList.vue';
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
  const isAleanListing = computed(() => listingSourceType.value === 'ALEAN');

  const tabs = computed(() => {
    if (statisticsOnly.value) {
      return [{ value: 3, name: 'Статистика' }];
    }

    const items = [
      { value: 1, name: 'Броинрования' },
      ...(isAleanListing.value ? [{ value: 5, name: 'Туры' }] : []),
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

  const { data: tourBookings } = await useAsyncData<AleanTourBookingAdminListResponse>(
    'listing-tour-bookings',
    async () => {
      if (!listingId.value || !isAleanListing.value) {
        return { items: [], summary: { bookings: 0, totalPrice: 0, prepay: 0, nights: 0 } };
      }

      return apiFetch(`/api/alean-tours/admin/listing/${listingId.value}`);
    },
  );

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

  const showAleanAdmin = computed(
    () => authUser.value?.role === 'ADMIN' && listingSourceType.value === 'ALEAN',
  );
  const showModeration = computed(
    () =>
      authUser.value?.role === 'ADMIN' &&
      Boolean(listingData.value) &&
      !listingData.value?.validated &&
      listingSourceType.value === 'MANUAL',
  );
  const managerEditorOpen = ref(false);
  const hotelSettingsOpen = ref(false);

  const showManagerPicker = computed(() => {
    if (!listingData.value) {
      return false;
    }

    if (showModeration.value && !listingData.value.manager) {
      return true;
    }

    if (!showAleanAdmin.value) {
      return false;
    }

    return !listingData.value.manager || managerEditorOpen.value;
  });

  const canEdit = computed(() => {
    if (!listingData.value) {
      return false;
    }

    if (access.value.fullAccess) {
      return listingSourceType.value === 'MANUAL';
    }

    return listingData.value.sourceType === 'MANUAL';
  });

  const editHref = computed(() => {
    const id = listingData.value?.id;
    if (!id) {
      return undefined;
    }

    return access.value.fullAccess ? `/admin/edit-listing/${id}` : `/lk/edit-listing/${id}`;
  });

  const canCreateListing = computed(() => access.value.fullAccess);
  const canChangeManager = computed(
    () => showAleanAdmin.value && Boolean(listingData.value?.manager),
  );
  const canDeleteListing = computed(() => {
    if (access.value.fullAccess) {
      return Boolean(authUser.value && authUser.value.role !== 'MANAGER');
    }

    return true;
  });
  const hasMoreActions = computed(
    () => canCreateListing.value || canChangeManager.value || canDeleteListing.value,
  );

  const publication = computed(() => {
    const managerName = listingData.value?.manager?.name;

    if (showModeration.value && listingData.value?.manager) {
      return {
        tone: 'pending',
        label: 'Запрос на правки',
        detail: 'Объект снят с публикации. Его можно вернуть в каталог.',
      };
    }

    if (showModeration.value) {
      return {
        tone: 'pending',
        label: 'Ждёт публикации',
        detail: 'Назначьте менеджера, затем опубликуйте объект.',
      };
    }

    if (!listingData.value?.validated) {
      return {
        tone: 'pending',
        label: 'Снят с публикации',
        detail: 'Ожидайте подтверждения.',
      };
    }

    return {
      tone: 'live',
      label: 'Опубликован',
      detail: managerName ? `Менеджер: ${managerName}` : 'Объект виден гостям.',
    };
  });

  type DeskAction = {
    label: string;
    icon?: string;
    href?: string;
    onClick?: () => void | Promise<void>;
  };

  const primaryAction = computed<DeskAction | null>(() => {
    if (showModeration.value) {
      return {
        label: 'Опубликовать',
        onClick: validateListing,
      };
    }

    if (showAleanAdmin.value && !listingData.value?.manager) {
      return {
        label: 'Назначить менеджера',
        onClick: setManager,
      };
    }

    if (canEdit.value) {
      return {
        label: 'Редактировать',
        icon: mdiPencil,
        href: editHref.value,
      };
    }

    return null;
  });

  function runPrimaryAction() {
    primaryAction.value?.onClick?.();
  }

  function openManagerEditor() {
    managerEditorOpen.value = true;
  }
</script>

<template>
  <div v-if="mainListingData" class="mb-8 mt-6">
    <section class="desk" aria-label="Управление объектом">
      <div class="desk__bar">
        <div class="desk__status">
          <span class="desk__mark" :data-tone="publication.tone" aria-hidden="true" />
          <div class="desk__copy">
            <p class="desk__label">{{ publication.label }}</p>
            <p class="desk__detail">{{ publication.detail }}</p>
          </div>
        </div>

        <div class="desk__actions">
          <v-btn
            v-if="primaryAction"
            class="desk__primary"
            color="primary"
            variant="flat"
            :href="primaryAction.href"
            :prepend-icon="primaryAction.icon"
            @click="runPrimaryAction"
          >
            {{ primaryAction.label }}
          </v-btn>

          <v-menu v-if="hasMoreActions" location="bottom end">
            <template #activator="{ props: menuProps }">
              <v-btn v-bind="menuProps" variant="text" :append-icon="mdiChevronDown">Ещё</v-btn>
            </template>
            <v-list density="compact" min-width="220">
              <v-list-item
                v-if="canCreateListing"
                href="/admin/create-listing"
                :prepend-icon="mdiPlus"
                title="Создать объект"
              />
              <v-list-item
                v-if="canChangeManager"
                :prepend-icon="mdiPencil"
                title="Сменить менеджера"
                @click="openManagerEditor"
              />
              <v-divider v-if="canDeleteListing && (canCreateListing || canChangeManager)" />
              <v-list-item
                v-if="canDeleteListing"
                base-color="error"
                :prepend-icon="mdiDeleteForeverOutline"
                title="Удалить объект"
                @click="listingDeleteSnackBar = true"
              />
            </v-list>
          </v-menu>
        </div>
      </div>

      <div v-if="showManagerPicker" class="desk__assign">
        <v-select
          v-model="selectedManagerId"
          class="desk__select"
          density="compact"
          hide-details
          :items="managers"
          item-value="id"
          item-title="fullName"
          label="Менеджер"
          variant="outlined"
        />
        <v-btn v-if="canChangeManager" color="primary" variant="text" @click="setManager">
          Сохранить
        </v-btn>
      </div>

      <div v-if="showAleanAdmin">
        <button
          class="desk__disclosure"
          type="button"
          :aria-expanded="hotelSettingsOpen"
          @click="hotelSettingsOpen = !hotelSettingsOpen"
        >
          Параметры отеля
          <v-icon
            class="desk__chevron"
            :class="{ 'is-open': hotelSettingsOpen }"
            :icon="mdiChevronDown"
            size="20"
          />
        </button>
        <div v-if="hotelSettingsOpen" class="desk__hotel">
          <AleanListingAdminForm />
        </div>
      </div>
    </section>
    <v-tabs v-model="currentTab" align-tabs="center" color="deep-purple-accent-4">
      <v-tab v-for="tab of tabs" :key="tab.value" :value="tab.value">{{ tab.name }}</v-tab>
    </v-tabs>
    <v-tabs-window v-model="currentTab">
      <v-tabs-window-item v-if="!statisticsOnly" :value="1">
        <BookingsAdminList v-if="data" :bookings="data.bookings" />
      </v-tabs-window-item>
      <v-tabs-window-item v-if="!statisticsOnly && isAleanListing" :value="5">
        <TourBookingsAdminList :tours="tourBookings?.items ?? []" />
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
    Удалить этот объект? Вернуть его будет нельзя.

    <template #actions>
      <v-btn color="error" variant="text" @click="deleteListing">Удалить</v-btn>
      <v-btn variant="text" @click="listingDeleteSnackBar = false">Отмена</v-btn>
    </template>
  </v-snackbar>
</template>

<style scoped lang="scss">
  .desk {
    margin-bottom: 28px;
    border: 1px solid var(--md3-outlineVariant);
    border-radius: 16px;
    background: var(--md3-surfaceContainerLowest);
  }

  .desk__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 14px 8px 14px 18px;
  }

  .desk__status {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    min-width: 0;
  }

  .desk__mark {
    flex: 0 0 auto;
    width: 8px;
    height: 8px;
    margin-top: 6px;
    border-radius: 50%;
    background: var(--md3-success);
  }

  .desk__mark[data-tone='pending'] {
    background: #8a5a00;
  }

  .desk__copy {
    min-width: 0;
  }

  .desk__label,
  .desk__detail {
    margin: 0;
  }

  .desk__label {
    font-size: 15px;
    font-weight: 600;
    line-height: 1.3;
    color: var(--md3-onSurface);
  }

  .desk__detail {
    margin-top: 2px;
    font-size: 13px;
    line-height: 1.4;
    color: var(--md3-onSurfaceVariant);
  }

  .desk__actions {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 4px;
  }

  .desk__assign {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 14px 16px 16px 18px;
    border-top: 1px solid var(--md3-outlineVariant);
  }

  .desk__select {
    flex: 1 1 auto;
    max-width: 420px;
  }

  .desk__disclosure {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    min-height: 48px;
    padding: 12px 16px 12px 18px;
    border: 0;
    border-top: 1px solid var(--md3-outlineVariant);
    background: transparent;
    color: var(--md3-onSurface);
    font: inherit;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.3;
    text-align: left;
    cursor: pointer;
  }

  .desk__disclosure:hover {
    background: var(--md3-surfaceContainerLow);
  }

  .desk__disclosure:focus-visible,
  .desk__primary:focus-visible {
    outline: 2px solid var(--md3-primary);
    outline-offset: 2px;
  }

  .desk__chevron {
    color: var(--md3-onSurfaceVariant);
    transition: transform 160ms ease;
  }

  .desk__chevron.is-open {
    transform: rotate(180deg);
  }

  .desk__hotel {
    padding: 4px 16px 16px;
  }

  @media screen and (max-width: 600px) {
    .desk__bar,
    .desk__assign {
      flex-direction: column;
      align-items: stretch;
    }

    .desk__bar {
      padding-right: 12px;
    }

    .desk__actions {
      justify-content: flex-end;
    }

    .desk__primary {
      flex: 1 1 auto;
    }

    .desk__select {
      max-width: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .desk__chevron {
      transition: none;
    }
  }
</style>
