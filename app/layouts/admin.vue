<template>
  <v-layout v-if="authUser">
    <v-app-bar color="primary">
      <v-icon class="ml-4" :icon="mdiMenu" @click.stop="drawer = !drawer"></v-icon>

      <v-toolbar-title>Админка</v-toolbar-title>
      <v-spacer></v-spacer>
      <v-btn :prepend-icon="mdiMagnify" color="surface" @click="userSearchDialogIsOpen = true"
        >Пользователи</v-btn
      >
    </v-app-bar>

    <v-navigation-drawer v-model="drawer" temporary>
      <v-list>
        <v-list-item
          :title="`${authUser.name} ${authUser.surname || ''}`"
          :subtitle="authUser.email"
        >
          <template #prepend>
            <v-avatar v-if="authUser.avatar">
              <v-img :src="authUser.avatar" />
            </v-avatar>
            <v-avatar v-else color="#7059FF">{{ authUser.name[0] }}</v-avatar>
          </template>
        </v-list-item>
      </v-list>
      <v-divider></v-divider>
      <v-list density="compact" nav>
        <v-list-item title="Бронирования" value="myfiles" href="/admin/bookings"></v-list-item>
        <v-list-item title="Статистика" value="shared" href="/admin/statistics"></v-list-item>
        <v-list-item
          title="Объекты на модерации"
          value="starred"
          href="/admin/moderation"
        ></v-list-item>
        <v-list-item
          title="Создать объект"
          value="starred"
          href="/admin/create-listing"
        ></v-list-item>
        <v-list-item
          title="Найти объект"
          value="starred"
          href="/admin/listing-search"
        ></v-list-item>
      </v-list>
      <BtnSecondary block href="/">Назад на главную</BtnSecondary>
    </v-navigation-drawer>

    <v-main>
      <div class="admin-wrapper">
        <slot />
      </div>
    </v-main>
  </v-layout>
  <v-layout v-else>
    <div class="wrapper">
      <MenuMain />
      <v-empty-state
        class="mx-auto"
        :icon="mdiAccountRemoveOutline"
        title="Доступ отказан"
        text="Если вы вошли через Telegram, пожалуйста, откройте эту ссылку в браузере, будучи авторизованными на сайте. Если в браузере видете тоже самое то зайдите в свой аккаунт."
      ></v-empty-state>
    </div>
  </v-layout>
  <UserSearchDialog v-model:is-open="userSearchDialogIsOpen" @on-user-select="onUserSelect" />
</template>

<script setup lang="ts">
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import { mdiAccountRemoveOutline, mdiMagnify, mdiMenu } from '@mdi/js';
  import BtnSecondary from '~/modules/Common/UI/BtnSecondary.vue';
  import UserSearchDialog from '~/modules/Admin/Listing/components/UserSearchDialog.vue';
  import type { ListingBookingUserResponse } from '~/modules/Admin/Listing/types/response.types';
  import MenuMain from '~/modules/Menu/components/MenuMain.vue';

  const authUser = useAuthUser();
  const drawer = ref(false);
  const route = useRoute();
  const linkParts = route.fullPath.split('/');
  const currentPage = ref<string>(linkParts[linkParts.length - 1]);
  async function logout() {
    await useFetch('/api/auth/logout');
    navigateTo('/');
  }

  const userSearchDialogIsOpen = ref(false);

  const onUserSelect = async (user: ListingBookingUserResponse) => {
    await navigateTo({
      path: `/admin/user/${user.id}`,
    });
  };
</script>

<style scoped>
  .admin-wrapper {
    max-width: 1150px;
    margin: 32px auto;
  }
</style>
