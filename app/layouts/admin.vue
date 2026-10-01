<template>
  <v-layout v-if="authUser" class="admin-layout">
    <v-app-bar border color="surface" flat>
      <v-app-bar-nav-icon
        v-if="!mdAndUp"
        :icon="mdiMenu"
        @click.stop="drawer = !drawer"
      ></v-app-bar-nav-icon>

      <v-toolbar-title class="font-weight-medium">Админка</v-toolbar-title>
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

        <v-btn :prepend-icon="mdiHomeOutline" href="/" variant="text" rounded="lg" block>
          На главную
        </v-btn>
      </v-sheet>
    </v-navigation-drawer>

    <v-main class="admin-main">
      <v-container class="min-h-full py-6 px-4 px-md-6" fluid>
        <div class="admin-content mx-auto">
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
        text="Если вы вошли через Telegram, пожалуйста, откройте эту ссылку в браузере, будучи авторизованными на сайте. Если в браузере видете тоже самое то зайдите в свой аккаунт."
      ></v-empty-state>
    </div>
  </v-layout>
</template>

<script setup lang="ts">
  import {
    mdiAccountRemoveOutline,
    mdiAccountSearchOutline,
    mdiChartBoxOutline,
    mdiClipboardTextClockOutline,
    mdiCloudUploadOutline,
    mdiCurrencyUsd,
    mdiFileDocumentOutline,
    mdiHomeOutline,
    mdiMapSearchOutline,
    mdiMenu,
    mdiPlusCircleOutline,
    mdiShieldStarOutline,
  } from '@mdi/js';
  import { computed, watch } from 'vue';
  import { useDisplay } from 'vuetify';
  import { useAuth } from '~/common/auth/useAuth';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import MenuMain from '~/common/ui/menu/components/MenuMain.vue';

  const auth = useAuth();
  const authUser = useAuthUser();
  const { mdAndUp } = useDisplay();
  const route = useRoute();
  const drawer = ref(false);

  const navigationItems = computed(() => {
    const items = [];

    if (auth.isAdmin) {
      items.push(
        {
          title: 'Пользователи',
          to: '/admin/users',
          icon: mdiAccountSearchOutline,
        },
        {
          title: 'Статистика',
          to: '/admin/statistics',
          icon: mdiChartBoxOutline,
        },
        {
          title: 'SEO-страницы',
          to: '/admin/seo-pages',
          icon: mdiFileDocumentOutline,
        },
        {
          title: 'Импорт объектов Alean',
          to: '/admin/alean-import',
          icon: mdiCloudUploadOutline,
        },
        {
          title: 'Цены Alean',
          to: '/admin/alean-prices',
          icon: mdiCurrencyUsd,
        },
        {
          title: 'Объекты на модерации',
          to: '/admin/moderation',
          icon: mdiShieldStarOutline,
        },
      );
    }

    items.push(
      {
        title: 'Бронирования',
        to: '/admin/bookings',
        icon: mdiClipboardTextClockOutline,
      },
      {
        title: 'Создать объект',
        to: '/admin/create-listing',
        icon: mdiPlusCircleOutline,
      },
      {
        title: 'Найти объект',
        to: '/admin/listing-search',
        icon: mdiMapSearchOutline,
      },
    );

    return items;
  });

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
</script>

<style scoped>
  .admin-layout {
    height: 100dvh;
    overflow: hidden;
  }

  .admin-main {
    height: 100%;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .admin-content {
    max-width: 1280px;
    min-height: calc(100dvh - 96px);
  }

  @media (max-width: 960px) {
    .admin-content {
      min-height: calc(100dvh - 88px);
    }
  }
</style>
