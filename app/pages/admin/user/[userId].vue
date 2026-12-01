<script setup lang="ts">
import { SCOPES } from '#shared/auth/scopes';
import type { IListingCatalogResponse } from '#shared/types/response/listing.response';
import type { UserAnalyticsResponse } from '#shared/types/response/user-analytics.response';
import type { BookingStatus } from '#shared/types/response/booking.response';
import {
USERS_TABLE_ROLES,
type UsersTableRole,
} from '#shared/types/response/users-table.response';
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
  const avatarFile = ref<File | null>(null);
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
      class="mb-[18px] inline-flex items-center gap-1.5 font-semibold text-secondary-900 no-underline hover:text-primary-700 focus-visible:text-primary-700"
      to="/admin/users"
    >
      <UIcon name="i-lucide-arrow-left" class="size-[18px]" />
      Пользователи
    </NuxtLink>

    <header class="dossier-head">
      <div class="dossier-head__identity">
        <UAvatar
          class="dossier-head__avatar size-16 bg-primary-100 text-2xl font-semibold text-primary-700"
          :src="profile.avatar || undefined"
          :alt="fullName"
          :text="profile.avatar ? undefined : initial"
        />

        <div class="dossier-head__body">
          <h1 class="dossier-head__name">{{ fullName }}</h1>
          <div class="dossier-head__tags">
            <UBadge color="primary" variant="soft" size="sm">{{ roleTitle }}</UBadge>
            <UBadge v-if="profile.isTemporary" color="secondary" variant="soft" size="sm">
              Временный
            </UBadge>
          </div>
          <p class="dossier-head__since">
            Зарегистрирован {{ formatDate(new Date(profile.createdAt)) }}
          </p>
        </div>
      </div>

      <div class="mt-3.5 grid grid-cols-1 gap-2 min-[720px]:flex min-[720px]:flex-wrap">
        <UButton
          class="w-full flex-col gap-1 py-2 min-[720px]:h-10 min-[720px]:w-auto min-[720px]:flex-row min-[720px]:py-0"
          :href="phoneHref"
          :disabled="!phoneHref"
          color="primary"
          variant="soft"
        >
          <template #leading>
            <UIcon name="i-lucide-phone" class="size-[18px]" />
          </template>
          Позвонить
        </UButton>
        <UButton
          class="w-full flex-col gap-1 py-2 min-[720px]:h-10 min-[720px]:w-auto min-[720px]:flex-row min-[720px]:py-0"
          :href="whatsappHref"
          :disabled="!whatsappHref"
          color="success"
          variant="soft"
          target="_blank"
        >
          <template #leading>
            <UIcon name="i-lucide-message-circle" class="size-[18px]" />
          </template>
          WhatsApp
        </UButton>
        <UButton
          class="w-full flex-col gap-1 py-2 min-[720px]:h-10 min-[720px]:w-auto min-[720px]:flex-row min-[720px]:py-0"
          :href="mailHref"
          :disabled="!mailHref"
          color="neutral"
          variant="soft"
        >
          <template #leading>
            <UIcon name="i-lucide-mail" class="size-[18px]" />
          </template>
          Написать
        </UButton>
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

    <UTabs
      v-model="tab"
      class="mt-[18px]"
      color="primary"
      variant="link"
      :content="false"
      :items="dossierTabs"
      :ui="{ list: 'overflow-x-auto', trigger: 'px-3 font-semibold' }"
    />

    <div class="mt-5">
      <div v-if="showKpi" v-show="tab === 'kpi'">
        <UAlert
          v-if="analyticsErrorMessage"
          color="error"
          variant="subtle"
          :description="analyticsErrorMessage"
        />
        <UserDossierAnalytics v-else-if="analytics" :analytics="analytics" section="kpi" />
      </div>

      <div v-show="tab === 'trips'">
        <UAlert
          v-if="analyticsErrorMessage"
          color="error"
          variant="subtle"
          :description="analyticsErrorMessage"
        />
        <UserDossierAnalytics v-else-if="analytics" :analytics="analytics" section="trips" />
      </div>

      <div v-if="showObjects" v-show="tab === 'objects'">
        <UAlert
          v-if="listingsErrorMessage"
          class="mb-4"
          color="error"
          variant="subtle"
          :description="listingsErrorMessage"
        />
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
        <p v-else-if="!listingsErrorMessage && !analytics?.owner" class="m-0 text-secondary-900">
          Объектов нет.
        </p>
      </div>

      <div v-show="tab === 'bookings'">
        <h2 class="mb-3.5 mt-0 text-xl font-semibold text-secondary-900">
          Бронирования · {{ bookings?.length ?? 0 }}
        </h2>
        <div class="mb-4 flex flex-wrap gap-2">
          <button
            v-for="filter in bookingFilters"
            :key="filter.value"
            type="button"
            class="inline-flex cursor-pointer items-center gap-2 rounded-full border border-solid bg-transparent px-3 py-[7px] text-secondary-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
            :class="
              bookingFilter === filter.value
                ? 'border-transparent bg-primary-100 text-primary-700'
                : 'border-neutral-300'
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
        <p v-else class="m-0 text-secondary-900">
          {{ bookingFilter === 'ALL' ? 'Броней пока нет.' : 'В этом статусе броней нет.' }}
        </p>
      </div>

      <div v-if="canEditProfile" v-show="tab === 'data'">
        <div class="grid grid-cols-1 gap-5 pt-2 min-[800px]:grid-cols-2">
          <UFormField v-if="isAdmin" label="Роль">
            <USelect
              v-model="userEditFromData.role"
              :items="userRoles.map((role) => ({ label: role.name, value: role.value }))"
              value-key="value"
              label-key="label"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Имя">
            <UInput v-model="userEditFromData.name" class="w-full" />
          </UFormField>
          <UFormField label="Фамилия">
            <UInput
              :model-value="userEditFromData.surname ?? undefined"
              class="w-full"
              @update:model-value="userEditFromData.surname = $event == null ? null : String($event)"
            />
          </UFormField>
          <UFormField label="Отчество">
            <UInput
              :model-value="userEditFromData.patronymic ?? undefined"
              class="w-full"
              @update:model-value="
                userEditFromData.patronymic = $event == null ? null : String($event)
              "
            />
          </UFormField>
          <UFormField label="Почта">
            <UInput
              :model-value="userEditFromData.email ?? undefined"
              type="email"
              class="w-full"
              :readonly="isOwnAccount"
              @update:model-value="userEditFromData.email = $event == null ? null : String($event)"
            />
          </UFormField>
          <PhoneInput v-model="userEditPhone" label="Телефон"></PhoneInput>
          <template v-if="showKpi">
            <UFormField label="Telegram без @">
              <UInput
                :model-value="userEditFromData.telegram ?? undefined"
                class="w-full"
                @update:model-value="
                  userEditFromData.telegram = $event == null ? null : String($event)
                "
              />
            </UFormField>
            <UFormField label="Ссылка на MAX">
              <UInput
                :model-value="userEditFromData.maxMessengerLink ?? undefined"
                class="w-full"
                @update:model-value="
                  userEditFromData.maxMessengerLink = $event == null ? null : String($event)
                "
              />
            </UFormField>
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
              <UButton
                color="neutral"
                variant="ghost"
                size="xs"
                square
                class="text-white"
                aria-label="Повернуть влево"
                @click="rotateAvatar('left')"
              >
                <UIcon name="i-lucide-rotate-ccw" class="size-4" />
              </UButton>
              <UButton
                color="neutral"
                variant="ghost"
                size="xs"
                square
                class="text-white"
                aria-label="Повернуть вправо"
                @click="rotateAvatar('right')"
              >
                <UIcon name="i-lucide-rotate-cw" class="size-4" />
              </UButton>
            </div>
          </div>
          <UFormField label="Аватар" class="min-w-[220px] flex-1">
            <UFileUpload v-model="avatarFile" variant="button" class="w-full" />
          </UFormField>
          <BtnPrimary type="button" :loading="fileLoading" @click="uploadAvatar">
            Загрузить аватар
          </BtnPrimary>
        </div>

        <div class="mt-4">
          <BtnPrimary :disabled="!editDetected || isSaving" @click="updateUserInfo">
            {{ isSaving ? 'Сохраняем' : 'Сохранить изменения' }}
          </BtnPrimary>
        </div>
        <UAlert
          v-if="saveMessage"
          class="mt-4"
          color="success"
          variant="subtle"
          :description="saveMessage"
        />
        <UAlert
          v-if="isError"
          class="mt-4"
          color="error"
          variant="subtle"
          :description="serverError"
        />
      </div>
    </div>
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
    color: color-mix(in srgb, var(--color-secondary-900) 72%, transparent);
    font-size: 0.92rem;
    line-height: 1.35;
  }

  .dossier-facts {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(148px, 1fr));
    gap: 14px 20px;
    margin: 16px 0 0;
    padding: 14px 0 0;
    border-top: 1px solid var(--neutral-300);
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
    color: var(--secondary-500);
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
    color: var(--primary-700);
  }

  .dossier-facts a:focus-visible {
    outline: 2px solid var(--primary-700);
    outline-offset: 2px;
    color: var(--primary-700);
  }

  .dossier-facts__mark,
  .dossier-facts__empty {
    display: block;
    margin-top: 2px;
    font-size: 13px;
    font-weight: 500;
    line-height: 1.3;
    color: var(--secondary-500);
  }

  .dossier-facts__empty {
    margin-top: 0;
    font-size: 15px;
  }

  @media (min-width: 720px) {
    .dossier-head__identity {
      gap: 20px;
    }

    .dossier-head__name {
      font-size: 2rem;
    }
  }
</style>
