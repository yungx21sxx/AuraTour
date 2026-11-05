<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import { mdiAccountCircle, mdiPhone, mdiWhatsapp } from '@mdi/js';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import { formatDate } from '~/common/lib/listing/dates';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import PhoneInput from '~/common/ui/inputs/PhoneInput.vue';
  import ListingItemCatalog from '~/common/ui/listing/ListingItemCatalog.vue';
  import FullBookingItemAdmin from '~/modules/Admin/Booking/components/FullBookingItemAdmin.vue';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN],
  });

  const authUser = useAuthUser();

  const editDetected = ref(false);

  const route = useRoute();
  const {
    data: user,
    error,
    refresh: refreshUserInfo,
  } = await useAsyncData('user-full-info', () =>
    $fetch(`/api/users/${route.params.userId}/main-info`),
  );
  const { data: listings, error: errorListings } = await useAsyncData('user-listings', () =>
    $fetch(`/api/users/${route.params.userId}/listings`),
  );
  const { data: bookings, refresh: refreshBookings } = await useAsyncData('user-bookings', () =>
    $fetch(`/api/users/${route.params.userId}/bookings`),
  );

  if (!user.value) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Пользователь не найден',
    });
  }

  const currentUser = user.value;

  const userEditFromData = ref({
    role: currentUser.role,
    name: currentUser.name,
    surname: currentUser.surname,
    phone: currentUser.phone ?? undefined,
    email: currentUser.email,
    maxMessengerLink: currentUser.maxMessengerLink,
  });

  const userEditPhone = computed<string | undefined>({
    get: () => userEditFromData.value.phone ?? undefined,
    set: (value) => {
      userEditFromData.value.phone = value;
    },
  });

  const userRoles = [
    {
      value: 'TOURIST',
      name: 'Турист',
    },
    {
      value: 'LANDLORD',
      name: 'Отельер',
    },
    {
      value: 'MANAGER',
      name: 'Менеджер',
    },
    {
      value: 'ADMIN',
      name: 'Админ',
    },
  ];

  const fileLoading = ref(false);
  const avatar = ref(null);
  const serverError = ref();
  const isError = ref(false);

  async function updateUserInfo() {
    isError.value = false;
    try {
      const { email, ...mainData } = userEditFromData.value;
      const dto: Record<string, any> = {
        ...mainData,
      };
      await $fetch(`/api/users/${route.params.userId}`, {
        method: 'PUT',
        body: dto,
      });
      await refreshUserInfo();
      alert('Информация обновленна');
    } catch (e: unknown) {
      const apiError = e as { data?: { message?: string } };
      isError.value = true;
      serverError.value = apiError.data?.message ?? 'Ошибка обновления пользователя';
      console.log(e);
    }
  }

  const currentOperation = ref('add');
  const bonusOperations = [
    {
      value: 'add',
      title: 'Начислить',
    },
    {
      value: 'deduct',
      title: 'Списать',
    },
  ];
  const bonusAmount = ref<null | number>(null);

  const createBonusTransaction = async () => {
    if (!bonusAmount.value || bonusAmount.value === 0) {
      alert('укажите количество бонусов');
      return;
    }
    try {
      await $fetch(`/api/users/${currentUser.id}/bonus/${currentOperation.value}`, {
        method: 'POST',
        body: {
          amount: bonusAmount.value,
        },
      });
      await refreshUserInfo();
      alert('Операция выполнена');
    } catch (e: unknown) {
      const apiError = e as { data?: { message?: string } };
      alert(apiError.data?.message ?? 'Ошибка при выполнении операции');
    }
  };

  watch(
    userEditFromData,
    () => {
      editDetected.value = true;
    },
    { deep: true },
  );
</script>

<template>
  <div style="padding: 16px">
    <p class="mb-6">
      Дата регистрации: <strong>{{ formatDate(new Date(currentUser.createdAt)) }}</strong>
    </p>

    <div v-if="authUser && authUser.role === 'ADMIN'">
      <v-select
        v-model="userEditFromData.role"
        :items="userRoles"
        item-title="name"
        item-value="value"
        label="Роль пользователя"
      />
      <v-text-field v-model="userEditFromData.name" label="Имя"></v-text-field>
      <v-text-field v-model="userEditFromData.surname" label="Фамилия"></v-text-field>
      <v-text-field v-model="userEditFromData.email" type="email" label="Почта"></v-text-field>
      <PhoneInput v-model="userEditPhone" label="Телефон"></PhoneInput>
      <v-text-field v-model="userEditFromData.maxMessengerLink" label="Ссылка на профиль в MAX" />

      <BtnPrimary :disabled="!editDetected" @click="updateUserInfo">Сохранить изменения</BtnPrimary>
      <v-alert v-if="isError" type="error">{{ serverError }}</v-alert>
    </div>

    <div v-else>
      <v-card class="max-w-md my-8 p-6 shadow-lg rounded-xl border border-gray-200 bg-white">
        <div class="flex items-center space-x-4 mb-4">
          <v-avatar size="56">
            <v-icon color="primary" size="36" :icon="mdiAccountCircle"></v-icon>
          </v-avatar>
          <div>
            <div class="text-xl font-semibold text-gray-900">
              {{ currentUser.name }} {{ currentUser.surname }}
            </div>
            <div class="text-sm text-gray-500">
              {{ userRoles.find((i) => i.value === currentUser.role)?.name }}
            </div>
          </div>
        </div>
        <div class="mb-2">
          <span class="font-medium text-gray-700">Email:</span>
          <span class="text-gray-800">{{ currentUser.email }}</span>
          <v-chip v-if="currentUser.emailVerified" color="success" small class="ml-2"
            >Подтвержден</v-chip
          >
        </div>
        <div class="mb-2">
          <span class="font-medium text-gray-700">Телефон:</span>
          <span class="text-gray-800">{{ currentUser.phone }}</span>
        </div>
        <div class="mb-2">
          <span class="font-medium text-gray-700">Бонусные баллы:</span>
          <span class="text-gray-800">{{ currentUser.bonusPoints }}</span>
        </div>
        <div class="mb-2">
          <span class="font-medium text-gray-700">Создан:</span>
          <span class="text-gray-800">{{ new Date(currentUser.createdAt).toLocaleString() }}</span>
        </div>

        <v-btn
          :prepend-icon="mdiPhone"
          color="primary"
          :href="currentUser.phone ? `tel:${currentUser.phone}` : undefined"
          target="_blank"
          class="w-full mb-4"
          elevation="2"
          :disabled="!currentUser.phone"
        >
          Позвонить
        </v-btn>
        <v-btn
          :prepend-icon="mdiWhatsapp"
          color="success"
          :href="
            currentUser.phone ? `https://wa.me/${currentUser.phone.replace('+', '')}` : undefined
          "
          target="_blank"
          class="w-full"
          elevation="2"
          :disabled="!currentUser.phone"
        >
          WhatsApp
        </v-btn>
      </v-card>
    </div>

    <div v-if="listings && listings.count > 0 && authUser && authUser.role === 'ADMIN'">
      <h2 class="title mt-6 mb-4">Объекты</h2>
      <div class="grid grid cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <ListingItemCatalog
          v-for="listing of listings.listings"
          :key="listing.id"
          :listing="listing"
          target="lk"
        />
      </div>
    </div>
    <div v-if="bookings && bookings.length > 0">
      <h2 class="title mt-6 mb-4">Бронирования</h2>
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <FullBookingItemAdmin
          v-for="booking of bookings"
          :key="booking.id"
          :booking="booking as any"
          @on-update="refreshBookings"
        />
      </div>
    </div>

    <!--		-->
    <!--		<h2 class="title mt-6">Бонусы</h2>-->
    <!--		<p class="mb-6">Бонусов накопленно: <strong>{{user.bonusPoints}}</strong></p>-->
    <!--		-->
    <!--		<v-select-->
    <!--			v-model="currentOperation"-->
    <!--			:items="bonusOperations"-->
    <!--			item-value="value"-->
    <!--			item-title="title"-->
    <!--			label="Тип операции"-->
    <!--		></v-select>-->
    <!--		<v-number-input v-model="bonusAmount"/>-->
    <!--		<BtnPrimary @click="createBonusTransaction">Сохдать транзакцию</BtnPrimary>-->
    <!--		-->
    <!--		<h2 class="title mt-6">Транзакции</h2>-->
    <!--		<v-list lines="two">-->
    <!--			<v-list-item-->
    <!--				v-for="transaction of user.BonusTransaction"-->
    <!--				:title="transaction.description"-->
    <!--				:prepend-icon="mdiCashCheck"-->
    <!--				:subtitle="`На сумму: ${Math.abs(transaction.amount).toLocaleString()}`"-->
    <!--			/>-->
    <!--		</v-list>-->
  </div>
</template>

<style scoped lang="scss"></style>
