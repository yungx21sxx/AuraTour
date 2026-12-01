<script setup lang="ts">
import { storeToRefs } from 'pinia';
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
  <section class="mt-6 flex flex-col gap-3">
    <div class="mb-2 flex items-center gap-3">
      <span
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-800"
      >
        <UIcon name="i-lucide-briefcase" class="size-[21px]" />
      </span>
      <h3 class="m-0 text-[22px] font-semibold leading-tight max-[500px]:text-xl">
        Назначить менеджера
      </h3>
    </div>
    <div class="flex flex-col gap-3">
      <UFormField class="w-full">
        <USelect
          :model-value="formData.managerId ?? undefined"
          class="w-full"
          @update:model-value="formData.managerId = $event == null ? null : Number($event)"
          :items="initialData.managers.map((manager) => ({ label: manager.fullName, value: manager.id }))"
          value-key="value"
          label-key="label"
        />
      </UFormField>
    </div>
    <h4 class="mb-0 mt-3 flex items-center gap-2 text-lg font-semibold leading-tight">
      <UIcon name="i-lucide-user" class="size-5 text-primary-700" />
      Аккаунт владельца
    </h4>
    <p class="mb-0 text-sm leading-relaxed text-[#6a6d81]">Его указывать не обязательно</p>
    <div class="space-y-3">
      <UButton @click="userSearchModal = true">{{
        ownerData ? 'Изменить владельца' : 'Поиск пользователей'
      }}</UButton>
      <UserSearchDialog v-model:is-open="userSearchModal" @on-user-select="setOwner" />
      <div
        v-if="ownerData"
        class="flex w-full max-w-[400px] items-center gap-3 rounded-lg px-3 py-2 text-left"
      >
        <UAvatar class="bg-primary-700 text-white" :text="ownerData.name[0]" />
        <div class="min-w-0 flex-1">
          <div>{{ `${ownerData.name} ${ownerData.surname || ''}` }}</div>
          <div v-if="ownerData.email" class="text-sm text-neutral-500">{{ ownerData.email }}</div>
        </div>
        <UButton
          type="button"
          color="error"
          variant="soft"
          square
          aria-label="Удалить владельца"
          @click="deleteOwner"
        >
          <UIcon name="i-lucide-trash" class="size-5" />
        </UButton>
      </div>
    </div>
  </section>
</template>
