<script setup lang="ts">
  import { storeToRefs } from 'pinia';

  import { mdiAccountOutline, mdiAccountTieOutline, mdiDelete } from '@mdi/js';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import type { ListingBookingUserResponse } from '~/common/types/booking-admin';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import { useListingFormStore } from '~/modules/Admin/ListingCRUD/stores/useListingFormStore';
  import UserSearchDialog from '~/modules/Admin/Shared/UserSearchDialog.vue';

  const authUser = useAuthUser();
  const listingFormStore = useListingFormStore();
  const { formData, initialData, ownerData } = storeToRefs(listingFormStore);

  if (authUser.value && authUser.value.role === 'MANAGER') {
    listingFormStore.setManagerId(authUser.value.id);
  }

  const userSearchModal = ref(false);

  const setOwner = (owner: ListingBookingUserResponse) => {
    listingFormStore.setOwner({
      id: owner.id,
      name: owner.name,
      surname: owner.surname,
      email: owner.email,
    });
    userSearchModal.value = false;
  };

  const deleteOwner = () => {
    listingFormStore.setOwner(null);
  };
</script>

<template>
  <section
    class="mt-6 flex flex-col gap-3 [&_.v-input__details]:min-h-3 [&_.v-input__details]:pt-0.5"
  >
    <div class="mb-2 flex items-center gap-3">
      <span
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-md3-primaryContainer text-md3-onPrimaryContainer"
      >
        <v-icon :icon="mdiAccountTieOutline" size="21" />
      </span>
      <h3 class="m-0 text-[22px] font-semibold leading-tight max-[500px]:text-xl">
        Назначить менеджера
      </h3>
    </div>
    <div class="flex flex-col gap-3">
      <v-select
        v-model="formData.managerId"
        variant="outlined"
        :items="initialData.managers"
        item-title="fullName"
        item-value="id"
      />
    </div>
    <h4 class="mb-0 mt-3 flex items-center gap-2 text-lg font-semibold leading-tight">
      <v-icon :icon="mdiAccountOutline" size="20" class="text-md3-primary" />
      Аккаунт владельца
    </h4>
    <p class="mb-0 text-sm leading-relaxed text-[#6a6d81]">Его указывать не обязательно</p>
    <div class="flex flex-col gap-3">
      <BtnPrimary @click="userSearchModal = true">{{
        ownerData ? 'Изменить владельца' : 'Поиск пользователей'
      }}</BtnPrimary>
      <UserSearchDialog v-model:is-open="userSearchModal" @on-user-select="setOwner" />
      <v-list v-if="ownerData">
        <v-list-item
          :title="`${ownerData.name} ${ownerData.surname || ''}`"
          :subtitle="ownerData.email ?? undefined"
          class="max-w-[400px]"
        >
          <template #prepend>
            <v-avatar color="#7059FF">{{ ownerData.name[0] }}</v-avatar>
          </template>
          <template #append>
            <v-btn variant="tonal" color="red" :icon="mdiDelete" @click="deleteOwner" />
          </template>
        </v-list-item>
      </v-list>
    </div>
  </section>
</template>
