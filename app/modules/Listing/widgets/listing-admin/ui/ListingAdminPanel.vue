<script setup lang="ts">
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';

  const authUser = useAuthUser();
  const { mainListingData, listingSourceType } = useListing();
  const listingData = computed(() => mainListingData.value);

  const fullAccess = computed(() =>
    Boolean(authUser.value && ['ADMIN', 'MANAGER'].includes(authUser.value.role)),
  );
  const canManage = computed(() => fullAccess.value);

  const canEdit = computed(() => {
    if (!listingData.value) return false;
    if (fullAccess.value) return listingSourceType.value === 'MANUAL';
    return listingData.value.sourceType === 'MANUAL';
  });

  const editHref = computed(() => {
    const id = listingData.value?.id;
    if (!id) return undefined;
    return fullAccess.value ? `/admin/edit-listing/${id}` : `/lk/edit-listing/${id}`;
  });

  const showActions = computed(() =>
    Boolean(listingData.value && (canEdit.value || canManage.value)),
  );
</script>

<template>
  <div v-if="showActions" class="mb-6 mt-6 flex flex-wrap gap-2">
    <UButton v-if="canEdit" color="primary" :to="editHref" icon="i-lucide-pencil">
      Редактировать
    </UButton>
    <UButton
      v-if="fullAccess"
      color="neutral"
      variant="outline"
      to="/admin/create-listing"
      icon="i-lucide-plus"
    >
      Создать объект
    </UButton>
    <UButton
      v-if="canManage && listingData"
      color="neutral"
      variant="soft"
      :to="`/admin/listing/${listingData.id}`"
      icon="i-lucide-layout-dashboard"
    >
      Управление
    </UButton>
  </div>
</template>
