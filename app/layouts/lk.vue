<script setup lang="ts">
  import {
    mdiAccount,
    mdiAccountRemoveOutline,
    mdiCalendarClockOutline,
    mdiHomeCityOutline,
    mdiHomeOutline,
    mdiHomePlusOutline,
    mdiLogout,
    mdiMenu,
  } from '@mdi/js';
  import { computed, watch } from 'vue';
  import { useDisplay } from 'vuetify';
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import MenuMain from '~/common/ui/menu/components/MenuMain.vue';

  const authUser = useAuthUser();
  const { mdAndUp } = useDisplay();
  const route = useRoute();
  const drawer = ref(false);

  const navigationItems = computed(() => [
    {
      title: 'Мой профиль',
      to: '/lk/profile',
      icon: mdiAccount,
    },
    {
      title: 'Бронирования',
      to: '/lk/bookings',
      icon: mdiCalendarClockOutline,
    },
    {
      title: 'Мои объекты',
      to: '/lk/listings',
      icon: mdiHomeCityOutline,
    },
    {
      title: 'Загрузить объект',
      to: '/lk/create-listing',
      icon: mdiHomePlusOutline,
    },
  ]);

  watch(
    mdAndUp,
    (isDesktop) => {
      drawer.value = isDesktop;
    },
    { immediate: true },
  );

  watch(
    () => route.path,
    () => {
      if (!mdAndUp.value) {
        drawer.value = false;
      }
    },
  );

  async function logout() {
    await useFetch('/api/auth/logout');
    await navigateTo('/');
  }
</script>

<template>
  <v-layout v-if="authUser" class="lk-layout">
    <v-app-bar border color="surface" flat>
      <v-app-bar-nav-icon
        v-if="!mdAndUp"
        :icon="mdiMenu"
        @click.stop="drawer = !drawer"
      ></v-app-bar-nav-icon>

      <v-toolbar-title class="font-weight-medium">Личный кабинет</v-toolbar-title>
    </v-app-bar>

    <v-navigation-drawer
      v-model="drawer"
      :permanent="mdAndUp"
      :temporary="!mdAndUp"
      :width="280"
      border
      color="surface"
      elevation="0"
    >
      <v-sheet color="surface" class="pa-4 d-flex flex-column fill-height">
        <v-list class="pa-0 mb-4" bg-color="transparent">
          <v-list-item
            :title="`${authUser.name} ${authUser.surname || ''}`"
            :subtitle="authUser.email"
            rounded="xl"
          >
            <template #prepend>
              <v-avatar v-if="authUser.avatar" size="40">
                <v-img :src="authUser.avatar" />
              </v-avatar>
              <v-avatar v-else color="primary" size="40">
                {{ authUser.name?.charAt(0) || 'A' }}
              </v-avatar>
            </template>
          </v-list-item>
        </v-list>

        <v-list nav density="comfortable" class="pa-0" bg-color="transparent">
          <v-list-item
            v-for="item in navigationItems"
            :key="item.to"
            :active="route.path === item.to"
            :prepend-icon="item.icon"
            :to="item.to"
            :title="item.title"
            color="primary"
            rounded="xl"
            class="mb-1"
          ></v-list-item>
        </v-list>

        <v-spacer></v-spacer>

        <v-btn :prepend-icon="mdiHomeOutline" href="/" variant="outlined" rounded="lg" block>
          Назад на главную
        </v-btn>
      </v-sheet>
    </v-navigation-drawer>

    <v-main>
      <v-container class="py-6 px-4 px-md-6" fluid>
        <div class="lk-content mx-auto">
          <div class="pa-4 pa-md-6">
            <slot />
          </div>
        </div>
      </v-container>
    </v-main>
  </v-layout>

  <v-layout v-else>
    <div class="wrapper">
      <MenuMain />
      <v-empty-state
        class="mx-auto"
        :icon="mdiAccountRemoveOutline"
        title="Доступ отказан"
        text="Пожалуйста, войдите в аккаунт, чтобы открыть личный кабинет."
      ></v-empty-state>
    </div>
  </v-layout>
</template>

<style scoped lang="scss">
  .lk-layout {
    min-height: 100vh;
  }

  .lk-content {
    max-width: 1280px;
    min-height: calc(100vh - 96px);
  }

  @media (max-width: 960px) {
    .lk-content {
      min-height: calc(100vh - 88px);
    }
  }
</style>
