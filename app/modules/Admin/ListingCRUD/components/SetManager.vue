<script setup lang="ts">
  import { storeToRefs } from 'pinia';

  import { mdiDelete } from '@mdi/js';
  import { useListingFormStore } from '~/modules/Admin/ListingCRUD/stores/useListingFormStore';
  import UserSearchDialog from '~/modules/Admin/Shared/UserSearchDialog.vue';
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import type { ListingBookingUserResponse } from '~/common/types/booking-admin';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';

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
  <v-card class="mt-4 mb-4">
    <v-card-title>Назначить менеджера</v-card-title>
    <v-card-item>
      <v-select
        v-model="formData.managerId"
        variant="outlined"
        :items="initialData.managers"
        item-title="fullName"
        item-value="id"
      />
    </v-card-item>
    <v-card-title>Аккаунт владельца</v-card-title>
    <v-card-text>Его указывать не обязательно</v-card-text>
    <v-card-item>
      <BtnPrimary @click="userSearchModal = true">{{
        ownerData ? 'Изменить владельца' : 'Поиск пользователей'
      }}</BtnPrimary>
      <UserSearchDialog v-model:is-open="userSearchModal" @on-user-select="setOwner" />
      <v-list v-if="ownerData" class="mt-4">
        <v-list-item
          :title="`${ownerData.name} ${ownerData.surname || ''}`"
          :subtitle="ownerData.email ?? undefined"
          style="max-width: 400px"
        >
          <template #prepend>
            <v-avatar color="#7059FF">{{ ownerData.name[0] }}</v-avatar>
          </template>
          <template #append>
            <v-btn variant="tonal" color="red" :icon="mdiDelete" @click="deleteOwner" />
          </template>
        </v-list-item>
      </v-list>
    </v-card-item>
  </v-card>
</template>

<style scoped lang="scss"></style>
