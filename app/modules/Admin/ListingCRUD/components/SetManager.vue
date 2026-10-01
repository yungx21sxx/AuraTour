<script setup lang="ts">
  import { storeToRefs } from 'pinia';

  import { mdiDelete } from '@mdi/js';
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
  <section class="manager-section mt-4 mb-4">
    <h3 class="manager-section__title">Назначить менеджера</h3>
    <div class="manager-section__content">
      <v-select
        v-model="formData.managerId"
        variant="outlined"
        :items="initialData.managers"
        item-title="fullName"
        item-value="id"
      />
    </div>
    <h3 class="manager-section__title">Аккаунт владельца</h3>
    <p class="manager-section__description">Его указывать не обязательно</p>
    <div class="manager-section__content">
      <BtnPrimary @click="userSearchModal = true">{{
        ownerData ? 'Изменить владельца' : 'Поиск пользователей'
      }}</BtnPrimary>
      <UserSearchDialog v-model:is-open="userSearchModal" @on-user-select="setOwner" />
      <v-list v-if="ownerData">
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
    </div>
  </section>
</template>

<style scoped lang="scss">
  .manager-section {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 24px;
    background: #f7f8fc;
    border-radius: 24px;

    &__title {
      font-size: 24px;
      font-weight: 700;
      line-height: 1.2;
      margin: 0;
    }

    &__description {
      color: #6a6d81;
      margin: -8px 0 0;
    }

    &__content {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    :deep(.v-input__details) {
      min-height: 12px;
      padding-top: 2px;
    }
  }
</style>
