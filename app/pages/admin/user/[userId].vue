<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import type { IListingCatalogResponse } from '#shared/types/response/listing.response';
  import type { UserAnalyticsResponse } from '#shared/types/response/user-analytics.response';
  import type { BookingStatus } from '#shared/types/response/booking.response';
  import {
    USERS_TABLE_ROLES,
    type UsersTableRole,
  } from '#shared/types/response/users-table.response';
  import {
    mdiArrowLeft,
    mdiEmailOutline,
    mdiPhone,
    mdiRotateLeft,
    mdiRotateRight,
    mdiWhatsapp,
  } from '@mdi/js';
  import { computed, nextTick, ref, watch } from 'vue';
  import { apiFetch, readApiErrorMessage } from '~/common/api/client';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import { formatDate } from '~/common/lib/dateUtils';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import PhoneInput from '~/common/ui/inputs/PhoneInput.vue';
  import ListingItemCatalog from '~/common/ui/listing/ListingItemCatalog.vue';
  import FullBookingItemAdmin from '~/modules/Admin/Booking/components/FullBookingItemAdmin.vue';
  import UserDossierAnalytics from '~/modules/Admin/User/components/UserDossierAnalytics.vue';
  import type { PhotoUploadResponse } from '#shared/types/response/listing-update-data.response';
  import type { BookingItemWithListingAdminResponse } from '~/modules/Admin/Booking/types/response.types';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN, SCOPES.MANAGER],
    key: (route) => String(route.params.userId ?? ''),
  });

  interface UserProfile {
    id: number;
    role: UsersTableRole;
    name: string;
    surname: string | null;
    patronymic: string | null;
    email: string | null;
    phone: string | null;
    emailVerified: boolean;
    isTemporary: boolean;
    bonusPoints: number;
    createdAt: string;
    maxMessengerLink: string | null;
    telegram: string | null;
    avatar: string | null;
    avatarId: number | null;
  }

  interface UserEditForm {
    role: UsersTableRole;
    name: string;
    surname: string | null;
    patronymic: string | null;
    phone?: string;
    email: string | null;
    maxMessengerLink: string | null;
    telegram: string | null;
    avatarId?: number;
  }

  type BookingFilter = 'ALL' | BookingStatus;

  const authUser = useAuthUser();
  const route = useRoute();
  const userId = computed(() => String(route.params.userId ?? ''));

  const {
    data: user,
    error: userError,
    refresh: refreshUserInfo,
  } = await useAsyncData(
    () => `user-full-info-${userId.value}`,
    () => apiFetch<UserProfile>(`/api/users/${userId.value}/main-info`),
    { watch: [userId] },
  );
  const { data: listings, error: listingsError } = await useAsyncData(
    () => `user-listings-${userId.value}`,
    () => apiFetch<IListingCatalogResponse>(`/api/users/${userId.value}/listings`),
    { watch: [userId] },
  );
  const { data: bookings, refresh: refreshBookings } = await useAsyncData(
    () => `user-bookings-${userId.value}`,
    () => apiFetch<BookingItemWithListingAdminResponse[]>(`/api/users/${userId.value}/bookings`),
    { watch: [userId] },
  );
  const {
    data: analytics,
    error: analyticsError,
    refresh: refreshAnalytics,
  } = await useAsyncData(
    () => `user-analytics-${userId.value}`,
    () => apiFetch<UserAnalyticsResponse>(`/api/users/${userId.value}/analytics`),
    { watch: [userId] },
  );

  if (!user.value) {
    throw createError({
      statusCode: userError.value ? 500 : 404,
      statusMessage: userError.value
        ? readApiErrorMessage(userError.value, 'Не удалось загрузить пользователя')
        : 'Пользователь не найден',
    });
  }

  const profile = computed(() => user.value);
  const isAdmin = computed(() => authUser.value?.role === 'ADMIN');
  const isOwnAccount = computed(() => authUser.value?.id === profile.value?.id);
  const canEditProfile = computed(() => isAdmin.value || isOwnAccount.value);
  const showKpi = computed(
    () => profile.value?.role === 'ADMIN' || profile.value?.role === 'MANAGER',
  );
  const showObjects = computed(
    () =>
      Boolean(listingsError.value) ||
      (listings.value?.count ?? 0) > 0 ||
      Boolean(analytics.value?.owner),
  );

  type DossierTab = 'kpi' | 'trips' | 'objects' | 'bookings' | 'data';

  const dossierTabs = computed(() => {
    const items: { value: DossierTab; label: string }[] = [];

    if (showKpi.value) {
      items.push({ value: 'kpi', label: 'KPI' });
    }

    items.push({ value: 'trips', label: 'Поездки' });

    if (showObjects.value) {
      items.push({ value: 'objects', label: 'Объекты' });
    }

    items.push({ value: 'bookings', label: 'Брони' });

    if (canEditProfile.value) {
      items.push({ value: 'data', label: 'Данные' });
    }

    return items;
  });

  const tab = ref<DossierTab>(showKpi.value ? 'kpi' : 'trips');

  watch(dossierTabs, (items) => {
    if (!items.some((item) => item.value === tab.value)) {
      tab.value = items[0]?.value ?? 'trips';
    }
  });
  const fullName = computed(() =>
    [profile.value?.name, profile.value?.surname, profile.value?.patronymic]
      .filter(Boolean)
      .join(' '),
  );
  const initial = computed(() => profile.value?.name?.charAt(0) || 'U');
  const roleTitle = computed(
    () => USERS_TABLE_ROLES.find((role) => role.value === profile.value?.role)?.title ?? '',
  );
  const phoneHref = computed(() =>
    profile.value?.phone ? `tel:${profile.value.phone}` : undefined,
  );
  const whatsappHref = computed(() => {
    const phone = profile.value?.phone?.replace(/[^\d]/g, '');
    return phone ? `https://wa.me/${phone}` : undefined;
  });
  const mailHref = computed(() =>
    profile.value?.email ? `mailto:${profile.value.email}` : undefined,
  );
  const telegramHref = computed(() => {
    const value = profile.value?.telegram?.trim();
    if (!value) return undefined;
    if (/^https?:\/\//i.test(value)) return value;
    return `https://t.me/${value.replace(/^@/, '')}`;
  });

  const userRoles = USERS_TABLE_ROLES.map((role) => ({
    value: role.value,
    name: role.title,
  }));

  const userEditFromData = ref<UserEditForm>({
    role: 'TOURIST',
    name: '',
    surname: null,
    patronymic: null,
    phone: undefined,
    email: null,
    maxMessengerLink: null,
    telegram: null,
  });
  const editDetected = ref(false);
  const syncingForm = ref(false);
  const isSaving = ref(false);
  const isError = ref(false);
  const serverError = ref('');
  const saveMessage = ref('');
  const bookingFilter = ref<BookingFilter>('ALL');
  const avatarFile = ref<File | File[] | null>(null);
  const uploadedPhoto = ref<PhotoUploadResponse | null>(null);
  const fileLoading = ref(false);

  const userEditPhone = computed<string | undefined>({
    get: () => userEditFromData.value.phone ?? undefined,
    set: (value) => {
      userEditFromData.value.phone = value;
    },
  });

  const bookingFilters = computed(() => {
    const list = bookings.value ?? [];
    const count = (status?: BookingStatus) =>
      status ? list.filter((item) => item.status === status).length : list.length;

    return [
      { value: 'ALL' as const, label: 'Все', count: count() },
      { value: 'PENDING' as const, label: 'В ожидании', count: count('PENDING') },
      { value: 'CONFIRMED' as const, label: 'Подтверждено', count: count('CONFIRMED') },
      { value: 'COMPLETED' as const, label: 'Завершено', count: count('COMPLETED') },
      { value: 'CANCELLED' as const, label: 'Отменено', count: count('CANCELLED') },
    ];
  });

  const visibleBookings = computed(() => {
    const list = bookings.value ?? [];
    if (bookingFilter.value === 'ALL') {
      return list;
    }

    return list.filter((item) => item.status === bookingFilter.value);
  });

  const analyticsErrorMessage = computed(() =>
    analyticsError.value
      ? readApiErrorMessage(analyticsError.value, 'Не удалось загрузить аналитику')
      : '',
  );
  const listingsErrorMessage = computed(() =>
    listingsError.value
      ? readApiErrorMessage(listingsError.value, 'Не удалось загрузить объекты')
      : '',
  );

  function fillForm(source: UserProfile) {
    syncingForm.value = true;
    userEditFromData.value = {
      role: source.role,
      name: source.name,
      surname: source.surname,
      patronymic: source.patronymic,
      phone: source.phone ?? undefined,
      email: source.email,
      maxMessengerLink: source.maxMessengerLink,
      telegram: source.telegram,
      avatarId: source.avatarId ?? undefined,
    };
    editDetected.value = false;
    nextTick(() => {
      syncingForm.value = false;
    });
  }

  watch(
    user,
    (value) => {
      if (value) {
        fillForm(value);
      }
    },
    { immediate: true },
  );

  watch(
    userEditFromData,
    () => {
      if (syncingForm.value) {
        return;
      }

      editDetected.value = true;
      saveMessage.value = '';
    },
    { deep: true },
  );

  async function updateUserInfo() {
    const current = profile.value;
    if (!current || isSaving.value) {
      return;
    }

    isSaving.value = true;
    isError.value = false;
    serverError.value = '';
    saveMessage.value = '';

    try {
      const form = userEditFromData.value;
      const body: Record<string, unknown> = {
        name: form.name,
        surname: form.surname,
        patronymic: form.patronymic?.trim() || null,
        phone: form.phone,
      };
      if (isAdmin.value) {
        body.role = form.role;
      }
      if (isAdmin.value && !isOwnAccount.value && form.email) {
        body.email = form.email;
      }
      if (showKpi.value) {
        body.maxMessengerLink = form.maxMessengerLink;
        body.telegram = form.telegram?.replace(/^@/, '').trim() ?? '';
        if (form.avatarId) body.avatarId = form.avatarId;
      }
      await apiFetch(`/api/users/${current.id}`, {
        method: 'PUT',
        body,
      });
      await refreshUserInfo();
      saveMessage.value = 'Данные сохранены';
      editDetected.value = false;
    } catch (error: unknown) {
      isError.value = true;
      serverError.value = readApiErrorMessage(error, 'Ошибка обновления пользователя');
    } finally {
      isSaving.value = false;
    }
  }

  function selectedAvatarFile() {
    const value = avatarFile.value;
    if (Array.isArray(value)) return value[0] ?? null;
    return value;
  }

  async function uploadAvatar() {
    const file = selectedAvatarFile();
    const current = profile.value;
    if (!current || !file) {
      isError.value = true;
      serverError.value = 'Выберите фотографию';
      return;
    }

    const formData = new FormData();
    formData.append('photo1', file);
    fileLoading.value = true;
    isError.value = false;
    serverError.value = '';

    try {
      const photosResponse = await apiFetch<PhotoUploadResponse[]>('/api/photo/upload-photos', {
        method: 'POST',
        body: formData,
      });
      const uploaded = photosResponse[0];
      if (!uploaded) {
        throw new Error('Фотография не была загружена');
      }
      uploadedPhoto.value = uploaded;
      userEditFromData.value.avatarId = uploaded.photoId;
      if (isOwnAccount.value && authUser.value) {
        authUser.value.avatar = uploaded.urlMin ?? null;
      }
      await updateUserInfo();
    } catch (error: unknown) {
      isError.value = true;
      serverError.value = readApiErrorMessage(error, 'Не удалось загрузить аватар');
    } finally {
      fileLoading.value = false;
    }
  }

  async function rotateAvatar(target: 'left' | 'right') {
    const photoId = uploadedPhoto.value?.photoId ?? profile.value?.avatarId;
    if (!photoId) return;

    try {
      await apiFetch('/api/photo/rotate', {
        method: 'POST',
        body: { target, photoId },
      });
      const stamp = `?t=${Date.now()}`;
      if (uploadedPhoto.value) {
        uploadedPhoto.value.urlMin = `${uploadedPhoto.value.urlMin}${stamp}`;
        return;
      }
      if (profile.value?.avatar) {
        profile.value.avatar = `${profile.value.avatar.split('?')[0]}${stamp}`;
      }
    } catch (error: unknown) {
      isError.value = true;
      serverError.value = readApiErrorMessage(error, 'Не удалось повернуть фотографию');
    }
  }

  async function onBookingsUpdate() {
    await Promise.all([refreshBookings(), refreshAnalytics()]);
  }
</script>

<template>
  <div v-if="profile">
    <NuxtLink
      class="mb-[18px] inline-flex items-center gap-1.5 font-semibold text-md3-onSurface no-underline hover:text-md3-primary focus-visible:text-md3-primary"
      to="/admin/users"
    >
      <v-icon :icon="mdiArrowLeft" size="18"></v-icon>
      Пользователи
    </NuxtLink>

    <header class="dossier-head">
      <div class="dossier-head__identity">
        <v-avatar class="dossier-head__avatar" color="primary" variant="tonal" size="64">
          <v-img v-if="profile.avatar" :src="profile.avatar" cover></v-img>
          <span v-else>{{ initial }}</span>
        </v-avatar>

        <div class="dossier-head__body">
          <h1 class="dossier-head__name">{{ fullName }}</h1>
          <div class="dossier-head__tags">
            <v-chip color="primary" variant="tonal" size="small" rounded="lg">{{
              roleTitle
            }}</v-chip>
            <v-chip
              v-if="profile.isTemporary"
              color="secondary"
              variant="tonal"
              size="small"
              rounded="lg"
            >
              Временный
            </v-chip>
          </div>
          <p class="dossier-head__since">
            Зарегистрирован {{ formatDate(new Date(profile.createdAt)) }}
          </p>
        </div>
      </div>

      <div class="dossier-actions">
        <v-btn
          class="dossier-actions__btn"
          :href="phoneHref"
          :disabled="!phoneHref"
          :prepend-icon="mdiPhone"
          color="primary"
          variant="tonal"
          rounded="lg"
        >
          Позвонить
        </v-btn>
        <v-btn
          class="dossier-actions__btn"
          :href="whatsappHref"
          :disabled="!whatsappHref"
          :prepend-icon="mdiWhatsapp"
          color="success"
          variant="tonal"
          rounded="lg"
          target="_blank"
        >
          WhatsApp
        </v-btn>
        <v-btn
          class="dossier-actions__btn"
          :href="mailHref"
          :disabled="!mailHref"
          :prepend-icon="mdiEmailOutline"
          variant="tonal"
          rounded="lg"
        >
          Написать
        </v-btn>
      </div>

      <dl class="dossier-facts">
        <div>
          <dt>Почта</dt>
          <dd>
            <a v-if="mailHref" :href="mailHref">{{ profile.email }}</a>
            <span v-else class="dossier-facts__empty">Не указана</span>
            <span v-if="profile.emailVerified" class="dossier-facts__mark">Подтверждена</span>
          </dd>
        </div>
        <div>
          <dt>Телефон</dt>
          <dd>
            <a v-if="phoneHref" :href="phoneHref">{{ profile.phone }}</a>
            <span v-else class="dossier-facts__empty">Не указан</span>
          </dd>
        </div>
        <div v-if="profile.telegram">
          <dt>Telegram</dt>
          <dd>
            <a :href="telegramHref" target="_blank" rel="noopener noreferrer">{{
              profile.telegram
            }}</a>
          </dd>
        </div>
        <div v-if="profile.maxMessengerLink">
          <dt>MAX</dt>
          <dd>
            <a :href="profile.maxMessengerLink" target="_blank" rel="noopener noreferrer"
              >Профиль</a
            >
          </dd>
        </div>
        <div>
          <dt>Бонусы</dt>
          <dd>{{ profile.bonusPoints }}</dd>
        </div>
      </dl>
    </header>

    <v-tabs
      v-model="tab"
      class="dossier-tabs"
      color="primary"
      align-tabs="start"
      density="comfortable"
    >
      <v-tab v-for="item in dossierTabs" :key="item.value" :value="item.value">
        {{ item.label }}
      </v-tab>
    </v-tabs>

    <v-tabs-window v-model="tab" class="mt-5" :touch="false">
      <v-tabs-window-item v-if="showKpi" value="kpi">
        <v-alert v-if="analyticsErrorMessage" type="error" variant="tonal">
          {{ analyticsErrorMessage }}
        </v-alert>
        <UserDossierAnalytics v-else-if="analytics" :analytics="analytics" section="kpi" />
      </v-tabs-window-item>

      <v-tabs-window-item value="trips">
        <v-alert v-if="analyticsErrorMessage" type="error" variant="tonal">
          {{ analyticsErrorMessage }}
        </v-alert>
        <UserDossierAnalytics v-else-if="analytics" :analytics="analytics" section="trips" />
      </v-tabs-window-item>

      <v-tabs-window-item v-if="showObjects" value="objects">
        <v-alert v-if="listingsErrorMessage" class="mb-4" type="error" variant="tonal">
          {{ listingsErrorMessage }}
        </v-alert>
        <UserDossierAnalytics v-if="analytics?.owner" :analytics="analytics" section="owner" />
        <div
          v-if="listings && listings.count > 0"
          class="grid grid-cols-1 gap-4 md:grid-cols-2 min-[800px]:grid-cols-4"
          :class="{ 'mt-6': analytics?.owner }"
        >
          <ListingItemCatalog
            v-for="listing of listings.listings"
            :key="listing.id"
            :listing="listing"
            target="lk"
          />
        </div>
        <p v-else-if="!listingsErrorMessage && !analytics?.owner" class="m-0 text-md3-onSurface">
          Объектов нет.
        </p>
      </v-tabs-window-item>

      <v-tabs-window-item value="bookings">
        <h2 class="mb-3.5 mt-0 text-xl font-semibold text-md3-onSurface">
          Бронирования · {{ bookings?.length ?? 0 }}
        </h2>
        <div class="mb-4 flex flex-wrap gap-2">
          <button
            v-for="filter in bookingFilters"
            :key="filter.value"
            type="button"
            class="inline-flex cursor-pointer items-center gap-2 rounded-full border border-solid bg-transparent px-3 py-[7px] text-md3-onSurface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-md3-primary"
            :class="
              bookingFilter === filter.value
                ? 'border-transparent bg-md3-primaryContainer text-md3-primary'
                : 'border-md3-outlineVariant'
            "
            @click="bookingFilter = filter.value"
          >
            {{ filter.label }}
            <span class="tabular-nums">{{ filter.count }}</span>
          </button>
        </div>

        <div
          v-if="visibleBookings.length > 0"
          class="grid grid-cols-1 gap-4 min-[1100px]:grid-cols-2"
        >
          <FullBookingItemAdmin
            v-for="booking of visibleBookings"
            :key="booking.id"
            :booking="booking"
            @on-update="onBookingsUpdate"
          />
        </div>
        <p v-else class="m-0 text-md3-onSurface">
          {{ bookingFilter === 'ALL' ? 'Броней пока нет.' : 'В этом статусе броней нет.' }}
        </p>
      </v-tabs-window-item>

      <v-tabs-window-item v-if="canEditProfile" value="data">
        <div class="grid grid-cols-1 gap-5 pt-2 min-[800px]:grid-cols-2">
          <v-select
            v-if="isAdmin"
            v-model="userEditFromData.role"
            :items="userRoles"
            item-title="name"
            item-value="value"
            label="Роль"
            variant="outlined"
            flat
            hide-details
            rounded="lg"
          ></v-select>
          <v-text-field
            v-model="userEditFromData.name"
            label="Имя"
            variant="outlined"
            flat
            hide-details
            rounded="lg"
          ></v-text-field>
          <v-text-field
            v-model="userEditFromData.surname"
            label="Фамилия"
            variant="outlined"
            flat
            hide-details
            rounded="lg"
          ></v-text-field>
          <v-text-field
            v-model="userEditFromData.patronymic"
            label="Отчество"
            variant="outlined"
            flat
            hide-details
            rounded="lg"
          ></v-text-field>
          <v-text-field
            v-model="userEditFromData.email"
            label="Почта"
            type="email"
            variant="outlined"
            flat
            hide-details
            rounded="lg"
            :readonly="isOwnAccount"
          ></v-text-field>
          <PhoneInput v-model="userEditPhone" label="Телефон"></PhoneInput>
          <template v-if="showKpi">
            <v-text-field
              v-model="userEditFromData.telegram"
              label="Telegram без @"
              variant="outlined"
              flat
              hide-details
              rounded="lg"
            ></v-text-field>
            <v-text-field
              v-model="userEditFromData.maxMessengerLink"
              label="Ссылка на MAX"
              variant="outlined"
              flat
              hide-details
              rounded="lg"
            ></v-text-field>
          </template>
        </div>

        <div v-if="showKpi" class="mt-4 flex flex-wrap items-center gap-3">
          <div
            v-if="uploadedPhoto?.urlMin || profile.avatar"
            class="relative h-20 w-20 overflow-hidden rounded-2xl bg-slate-100"
          >
            <img
              :src="uploadedPhoto?.urlMin || profile.avatar || ''"
              alt=""
              class="h-full w-full object-cover"
            />
            <div
              v-if="uploadedPhoto?.photoId || profile.avatarId"
              class="absolute inset-x-0 bottom-0 flex justify-between bg-black/45"
            >
              <v-btn
                :icon="mdiRotateLeft"
                size="x-small"
                variant="text"
                color="white"
                aria-label="Повернуть влево"
                @click="rotateAvatar('left')"
              />
              <v-btn
                :icon="mdiRotateRight"
                size="x-small"
                variant="text"
                color="white"
                aria-label="Повернуть вправо"
                @click="rotateAvatar('right')"
              />
            </div>
          </div>
          <v-file-input
            v-model="avatarFile"
            class="min-w-[220px] flex-1"
            label="Аватар"
            variant="solo-filled"
            flat
            hide-details
            rounded="lg"
            :show-size="1000"
          />
          <BtnPrimary type="button" :loading="fileLoading" @click="uploadAvatar">
            Загрузить аватар
          </BtnPrimary>
        </div>

        <div class="mt-4">
          <BtnPrimary :disabled="!editDetected || isSaving" @click="updateUserInfo">
            {{ isSaving ? 'Сохраняем' : 'Сохранить изменения' }}
          </BtnPrimary>
        </div>
        <v-alert v-if="saveMessage" class="mt-4" type="success" variant="tonal">
          {{ saveMessage }}
        </v-alert>
        <v-alert v-if="isError" class="mt-4" type="error" variant="tonal">{{
          serverError
        }}</v-alert>
      </v-tabs-window-item>
    </v-tabs-window>
  </div>
</template>

<style scoped>
  .dossier-head {
    display: flex;
    min-width: 0;
    flex-direction: column;
  }

  .dossier-head__identity {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    min-width: 0;
  }

  .dossier-head__avatar {
    flex: 0 0 auto;
    font-size: 1.4rem;
    font-weight: 600;
  }

  .dossier-head__body {
    min-width: 0;
    flex: 1 1 auto;
  }

  .dossier-head__name {
    margin: 0;
    font-size: 1.65rem;
    font-weight: 600;
    letter-spacing: -0.03em;
    line-height: 1.1;
    overflow-wrap: anywhere;
  }

  .dossier-head__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 8px;
  }

  .dossier-head__since {
    margin: 8px 0 0;
    color: rgba(var(--v-theme-on-surface), 0.72);
    font-size: 0.92rem;
    line-height: 1.35;
  }

  .dossier-actions {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));

    @media (max-width: 768px) {
      grid-template-columns: repeat(1, minmax(0, 1fr));
    }

    gap: 8px;
    margin-top: 14px;
  }

  .dossier-actions__btn {
    width: 100%;
    padding-top: 8px;
    padding-bottom: 8px;
  }

  .dossier-actions :deep(.v-btn__content) {
    flex-direction: column;
    gap: 4px;
    white-space: normal;
    text-align: center;
    line-height: 1.15;
  }

  .dossier-actions :deep(.v-btn__prepend) {
    margin: 0;
  }

  .dossier-facts {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(148px, 1fr));
    gap: 14px 20px;
    margin: 16px 0 0;
    padding: 14px 0 0;
    border-top: 1px solid var(--md3-outlineVariant);
  }

  .dossier-facts div {
    min-width: 0;
  }

  .dossier-facts dt,
  .dossier-facts dd {
    margin: 0;
  }

  .dossier-facts dt {
    font-size: 13px;
    line-height: 1.3;
    color: var(--md3-onSurfaceVariant);
  }

  .dossier-facts dd {
    margin-top: 2px;
    font-size: 15px;
    font-weight: 600;
    line-height: 1.35;
    color: #1b1b21;
    overflow-wrap: anywhere;
  }

  .dossier-facts a {
    color: inherit;
    text-decoration: none;
  }

  .dossier-facts a:hover {
    color: var(--md3-primary);
  }

  .dossier-facts a:focus-visible {
    outline: 2px solid var(--md3-primary);
    outline-offset: 2px;
    color: var(--md3-primary);
  }

  .dossier-facts__mark,
  .dossier-facts__empty {
    display: block;
    margin-top: 2px;
    font-size: 13px;
    font-weight: 500;
    line-height: 1.3;
    color: var(--md3-onSurfaceVariant);
  }

  .dossier-facts__empty {
    margin-top: 0;
    font-size: 15px;
  }

  .dossier-tabs {
    margin-top: 18px;
  }

  .dossier-tabs :deep(.v-slide-group__container) {
    overflow-x: auto;
    scrollbar-width: none;
  }

  .dossier-tabs :deep(.v-slide-group__content) {
    transform: none !important;
  }

  .dossier-tabs :deep(.v-tab) {
    flex: 0 0 auto;
    min-width: 0;
    padding-inline: 12px;
    font-weight: 600;
    letter-spacing: 0;
    text-transform: none;
  }

  @media (min-width: 720px) {
    .dossier-head__identity {
      gap: 20px;
    }

    .dossier-head__name {
      font-size: 2rem;
    }

    .dossier-actions {
      display: flex;
      flex-wrap: wrap;
    }

    .dossier-actions__btn {
      width: auto;
      height: 40px !important;
      min-height: 40px;
      padding-top: 0;
      padding-bottom: 0;
    }

    .dossier-actions :deep(.v-btn__content) {
      flex-direction: row;
      white-space: nowrap;
    }

    .dossier-actions :deep(.v-btn__prepend) {
      margin-inline-end: 8px;
    }
  }
</style>
