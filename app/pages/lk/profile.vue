<script setup lang="ts">
import { SCOPES } from '#shared/auth/scopes';
    import { useAuth } from '~/common/auth/useAuth';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import { formatDate } from '~/common/lib/listing/dates';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
    import PhoneInput from '~/common/ui/inputs/PhoneInput.vue';
  import type { PhotoUploadResponse } from '#shared/types/response/listing-update-data.response';
  import { apiFetch } from '~/common/api/client';
  import LkPageHeader from '~/common/lk/LkPageHeader.vue';

  definePageMeta({
    layout: 'lk',
    requiredScopes: [SCOPES.AUTH],
  });

  const authUser = useAuthUser();
  const { refreshAuthUser } = useAuth();
  const editDetected = ref(false);

  const { data: user, refresh } = await useAsyncData('user-full-info', () =>
    apiFetch(`/api/users/${authUser.value?.id}/main-info`),
  );

  if (!user.value) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Пользователь не найден',
    });
  }

  const currentUser = user.value;

  const userEditFromData = ref({
    name: user.value.name,
    surname: user.value.surname,
    patronymic: user.value.patronymic ?? '',
    phone: user.value.phone ?? undefined,
    email: user.value.email,
  });

  const userEditPhone = computed<string | undefined>({
    get: () => userEditFromData.value.phone ?? undefined,
    set: (value) => {
      userEditFromData.value.phone = value;
    },
  });

  const toast = useToast();

  const adminEditData = ref({
    telegram: user.value.telegram as undefined | string,
    avatarId: user.value.avatarId as undefined | number,
    maxMessengerLink: user.value.maxMessengerLink as undefined | string,
  });

  const fileLoading = ref(false);
  const avatar = ref<File | null>(null);
  const isError = ref(false);

  async function updateUserInfo() {
    isError.value = false;
    try {
      const { email, ...mainData } = userEditFromData.value;
      const dto: Record<string, unknown> = {
        ...mainData,
        patronymic: mainData.patronymic?.trim() || null,
      };
      if (adminEditData.value.avatarId) {
        dto.avatarId = adminEditData.value.avatarId;
      }

      if (adminEditData.value.telegram) {
        dto.telegram = adminEditData.value.telegram.replace(/^@/, '');
      }

      if (adminEditData.value.maxMessengerLink) {
        dto.maxMessengerLink = adminEditData.value.maxMessengerLink;
      }
      await apiFetch(`/api/users/${authUser.value?.id}`, {
        method: 'PUT',
        body: dto,
      });
      await refreshAuthUser();
      await refresh();
      toast.add({
        title: 'Изменения сохранены',
        color: 'success',
        duration: 2000,
        close: true,
      });
    } catch (e) {
      isError.value = true;
      console.log(e);
    }
  }

  const uploadedPhoto = ref<PhotoUploadResponse | null>(null);

  async function uploadAvatar() {
    if (!authUser.value) {
      alert('Необходимо авторизоваться');
      return;
    }
    const formData = new FormData();
    if (!avatar.value) {
      alert('Необходимо загрузить фотографию');
      return;
    }
    formData.append('photo1', avatar.value);
    try {
      fileLoading.value = true;
      const photosResponse = await apiFetch<PhotoUploadResponse[]>(`/api/photo/upload-photos`, {
        method: 'POST',
        body: formData,
      });
      const uploaded = photosResponse[0];
      if (!uploaded) {
        throw new Error('Фотография не была загружена');
      }

      uploadedPhoto.value = uploaded;
      authUser.value.avatar = uploaded.urlMin ?? null;
      adminEditData.value.avatarId = uploaded.photoId;
      await updateUserInfo();
      alert('Фотография загружена');
    } catch (e) {
      console.log(e);
    } finally {
      fileLoading.value = false;
    }
  }

  watch(
    [userEditFromData, adminEditData],
    () => {
      editDetected.value = true;
    },
    { deep: true },
  );

  const isAdmin = computed(() =>
    authUser.value?.role ? ['ADMIN', 'MANAGER'].includes(authUser.value?.role) : false,
  );

  interface rotateDTO {
    target: 'left' | 'right';
    photoId: number;
  }

  const rotate = async (dto: rotateDTO) => {
    try {
      await apiFetch('/api/photo/rotate', {
        method: 'POST',
        body: {
          target: dto.target,
          photoId: dto.photoId,
        },
      });

      if (!uploadedPhoto.value) {
        return;
      }

      uploadedPhoto.value.urlMin = `${uploadedPhoto.value.urlMin}?t=${Date.now()}`;
    } catch (e: unknown) {
      console.log(e);
    }
  };
</script>

<template>
  <LkPageHeader />
  <p class="mb-6 mt-6">
    Дата регистрации: <strong>{{ formatDate(new Date(currentUser.createdAt)) }}</strong>
  </p>
  <div class="flex flex-col gap-4">
    <UFormField label="Имя">
      <UInput v-model="userEditFromData.name" class="w-full" />
    </UFormField>
    <UFormField label="Фамилия">
      <UInput v-model="userEditFromData.surname" class="w-full" />
    </UFormField>
    <UFormField label="Отчество">
      <UInput v-model="userEditFromData.patronymic" class="w-full" />
    </UFormField>
    <UFormField label="Почта">
      <UInput v-model="userEditFromData.email" type="email" class="w-full" />
    </UFormField>
    <PhoneInput v-model="userEditPhone" label="Телефон"></PhoneInput>
  </div>

  <div v-if="isAdmin" class="mt-4 flex flex-col gap-4">
    <UFileUpload v-model="avatar" label="Загрузить аватар" />
    <BtnPrimary class="mb-4 w-fit" :loading="fileLoading" @click="uploadAvatar">Загрузить</BtnPrimary>
    <div v-if="uploadedPhoto" class="relative h-[200px] w-[200px]">
      <img :src="uploadedPhoto.urlMin" alt="" class="h-full w-full object-cover" />
      <div class="image-control absolute inset-0">
        <div class="rotate-btns">
          <UButton
            square
            size="sm"
            color="neutral"
            variant="solid"
            class="delete-btn bg-white text-secondary-900"
            aria-label="Повернуть влево"
            @click="rotate({ target: 'left', photoId: uploadedPhoto.photoId })"
          >
            <UIcon name="i-lucide-rotate-ccw" class="size-5" />
          </UButton>
          <UButton
            square
            size="sm"
            color="neutral"
            variant="solid"
            class="delete-btn bg-white text-secondary-900"
            aria-label="Повернуть вправо"
            @click="rotate({ target: 'right', photoId: uploadedPhoto.photoId })"
          >
            <UIcon name="i-lucide-rotate-cw" class="size-5" />
          </UButton>
        </div>
      </div>
    </div>
    <div class="mb-4">Имя пользователя без знака @</div>
    <UFormField label="Ник в телеграмм">
      <UInput v-model="adminEditData.telegram" class="w-full" />
    </UFormField>
    <UFormField label="Ссылка на MAX">
      <UInput v-model="adminEditData.maxMessengerLink" class="w-full" />
    </UFormField>
  </div>
  <BtnPrimary class="mt-4" :disabled="!editDetected" @click="updateUserInfo">
    Сохранить изменения
  </BtnPrimary>
  <UAlert
    v-if="isError"
    class="mt-4"
    color="error"
    variant="subtle"
    description="Ошибка при сохранении данных"
  />
  <h2 class="m-0 mt-8 text-lg font-semibold leading-tight text-[#1b1b21]">Бонусы</h2>
  <p class="mb-6">
    Бонусов накопленно: <strong>{{ authUser?.bonusPoints ?? 0 }}</strong>
  </p>

  <ul class="divide-y divide-neutral-200">
    <li
      v-for="(transaction, index) in currentUser.BonusTransaction"
      :key="index"
      class="flex items-center gap-3 py-3"
    >
      <UIcon name="i-lucide-banknote" class="size-6 shrink-0 text-primary-700" />
      <div class="min-w-0">
        <p class="m-0 font-medium leading-6">{{ transaction.description }}</p>
        <p class="m-0 text-sm leading-5 text-secondary-500">
          На сумму: {{ Math.abs(transaction.amount).toLocaleString() }}
        </p>
      </div>
    </li>
  </ul>
</template>
<style scoped lang="scss">
  .image-control {
    display: flex;
    flex-direction: column;
    height: 100%;
    width: 100%;
    justify-content: space-between;

    .rotate-btns {
      display: flex;
      justify-content: space-between;
    }
  }
</style>
