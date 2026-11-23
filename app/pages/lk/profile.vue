<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import { mdiCashCheck, mdiRotateLeft, mdiRotateRight } from '@mdi/js';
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

  const snackbar = ref(false);

  const adminEditData = ref({
    telegram: user.value.telegram as undefined | string,
    avatarId: user.value.avatarId as undefined | number,
    maxMessengerLink: user.value.maxMessengerLink as undefined | string,
  });

  const fileLoading = ref(false);
  const avatar = ref(null);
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
      snackbar.value = true;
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
  <v-text-field v-model="userEditFromData.name" label="Имя"></v-text-field>
  <v-text-field v-model="userEditFromData.surname" label="Фамилия"></v-text-field>
  <v-text-field v-model="userEditFromData.patronymic" label="Отчество"></v-text-field>
  <v-text-field v-model="userEditFromData.email" type="email" label="Почта"></v-text-field>
  <PhoneInput v-model="userEditPhone" label="Телефон"></PhoneInput>

  <div v-if="isAdmin">
    <v-file-input v-model="avatar" label="Загрузить аватар" :show-size="1000" />
    <BtnPrimary class="mb-4" :loading="fileLoading" @click="uploadAvatar">Загрузить</BtnPrimary>
    <v-img
      v-if="uploadedPhoto"
      class="pa-2"
      aspect-ratio="1"
      cover
      height="200px"
      width="200px"
      :src="uploadedPhoto.urlMin"
    >
      <div class="image-control">
        <div class="rotate-btns">
          <v-btn
            class="delete-btn"
            :icon="mdiRotateLeft"
            density="compact"
            color="#fff"
            @click="rotate({ target: 'left', photoId: uploadedPhoto.photoId })"
          ></v-btn>
          <v-btn
            class="delete-btn"
            :icon="mdiRotateRight"
            density="compact"
            color="#fff"
            @click="rotate({ target: 'right', photoId: uploadedPhoto.photoId })"
          ></v-btn>
        </div>
      </div>
    </v-img>
    <div class="mb-4">Имя пользователя без знака @</div>
    <v-text-field v-model="adminEditData.telegram" label="Ник в телеграмм"></v-text-field>
    <v-text-field v-model="adminEditData.maxMessengerLink" label="Ссылка на MAX"></v-text-field>
  </div>
  <BtnPrimary :disabled="!editDetected" @click="updateUserInfo">Сохранить изменения</BtnPrimary>
  <v-alert v-if="isError" type="error">Ошибка при сохранении данных</v-alert>
  <h2 class="m-0 mt-8 text-lg font-semibold leading-tight text-[#1b1b21]">Бонусы</h2>
  <p class="mb-6">
    Бонусов накопленно: <strong>{{ authUser?.bonusPoints ?? 0 }}</strong>
  </p>

  <v-list lines="two">
    <v-list-item
      v-for="transaction of currentUser.BonusTransaction"
      :title="transaction.description"
      :prepend-icon="mdiCashCheck"
      :subtitle="`На сумму: ${Math.abs(transaction.amount).toLocaleString()}`"
    />
  </v-list>
  <v-snackbar v-model="snackbar" :timeout="2000">
    Изменения сохранены
    <template #actions>
      <v-btn color="pink" variant="text" @click="snackbar = false"> Закрыть </v-btn>
    </template>
  </v-snackbar>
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
