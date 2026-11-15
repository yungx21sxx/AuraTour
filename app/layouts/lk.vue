<script setup lang="ts">
  import { mdiAccountRemoveOutline, mdiHomeOutline, mdiLogout, mdiMenu } from '@mdi/js';
  import { computed, watch } from 'vue';
  import { useDisplay } from 'vuetify';
  import { useAuth } from '~/common/auth/useAuth';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import { LK_NAVIGATION_ITEMS } from '~/common/lk/navigation';
  import MenuMain from '~/common/ui/menu/components/MenuMain.vue';

  const GROUP_TITLES = {
    trips: 'Поездки',
    housing: 'Жильё',
  } as const;

  const ROLE_LABELS: Record<string, string> = {
    ADMIN: 'Администратор',
    MANAGER: 'Менеджер',
    LANDLORD: 'Владелец',
    TOURIST: 'Гость',
  };

  const auth = useAuth();
  const authUser = useAuthUser();
  const { mdAndUp } = useDisplay();
  const route = useRoute();
  const drawer = ref(false);

  const accountItem = computed(() => LK_NAVIGATION_ITEMS.find((item) => item.group === 'account'));

  const navigationGroups = computed(() =>
    (['trips', 'housing'] as const)
      .map((id) => ({
        id,
        title: GROUP_TITLES[id],
        items: LK_NAVIGATION_ITEMS.filter((item) => item.group === id),
      }))
      .filter((group) => group.items.length > 0),
  );

  const accountName = computed(
    () => [authUser.value?.name, authUser.value?.surname].filter(Boolean).join(' ') || 'Аккаунт',
  );

  const accountInitial = computed(() => authUser.value?.name?.charAt(0)?.toUpperCase() || 'A');

  const roleLabel = computed(() => ROLE_LABELS[auth.role ?? ''] ?? 'Аккаунт');

  function isItemActive(to: string) {
    if (route.path === to) return true;
    if (to === '/lk/listings' && route.path.startsWith('/lk/edit-listing/')) return true;
    return false;
  }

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
    <v-app-bar v-if="!mdAndUp" color="primary">
      <v-icon
        :aria-label="drawer ? 'Закрыть меню' : 'Открыть меню'"
        :icon="mdiMenu"
        class="ml-4"
        role="button"
        tabindex="0"
        @click.stop="drawer = !drawer"
      />
      <v-toolbar-title class="ml-4">Кабинет</v-toolbar-title>
    </v-app-bar>

    <v-navigation-drawer
      v-model="drawer"
      class="lk-rail"
      :permanent="mdAndUp"
      :temporary="!mdAndUp"
      :width="272"
      color="white"
      elevation="0"
    >
      <div class="lk-rail__body">
        <NuxtLink class="lk-brand" to="/lk/profile">
          <span class="lk-brand__name">AuraTour</span>
          <span class="lk-brand__note">Личный кабинет</span>
        </NuxtLink>

        <nav class="lk-nav" aria-label="Разделы кабинета">
          <NuxtLink
            v-if="accountItem"
            :aria-current="isItemActive(accountItem.to) ? 'page' : undefined"
            :class="{ 'is-active': isItemActive(accountItem.to) }"
            :to="accountItem.to"
            class="lk-link"
          >
            <v-icon :icon="accountItem.icon" class="lk-link__icon" size="20" />
            <span class="lk-link__label">{{ accountItem.title }}</span>
          </NuxtLink>

          <div
            v-for="group in navigationGroups"
            :key="group.id"
            :aria-labelledby="`lk-group-${group.id}`"
            class="lk-group"
            role="group"
          >
            <p :id="`lk-group-${group.id}`" class="lk-group__title">{{ group.title }}</p>
            <NuxtLink
              v-for="item in group.items"
              :key="item.to"
              :aria-current="isItemActive(item.to) ? 'page' : undefined"
              :class="{ 'is-active': isItemActive(item.to) }"
              :to="item.to"
              class="lk-link"
            >
              <v-icon :icon="item.icon" class="lk-link__icon" size="20" />
              <span class="lk-link__label">{{ item.title }}</span>
            </NuxtLink>
          </div>
        </nav>

        <div class="lk-rail__foot">
          <div class="lk-account" :title="authUser.email || undefined">
            <v-avatar v-if="authUser.avatar" class="lk-account__avatar" size="36">
              <v-img :alt="accountName" :src="authUser.avatar" />
            </v-avatar>
            <v-avatar v-else class="lk-account__avatar" size="36">
              {{ accountInitial }}
            </v-avatar>
            <div class="lk-account__text">
              <p class="lk-account__name">{{ accountName }}</p>
              <p class="lk-account__role">{{ roleLabel }}</p>
            </div>
          </div>

          <NuxtLink class="lk-exit" to="/">
            <v-icon :icon="mdiHomeOutline" size="18" />
            Вернуться на сайт
          </NuxtLink>
        </div>
      </div>
    </v-navigation-drawer>

    <v-main class="lk-main">
      <div class="lk-canvas">
        <slot />
      </div>
    </v-main>
  </v-layout>

  <v-layout v-else>
    <div class="wrapper">
      <MenuMain />
      <v-empty-state
        class="lk-denied"
        :icon="mdiAccountRemoveOutline"
        title="Доступ закрыт"
        text="Войдите в аккаунт, чтобы открыть личный кабинет."
      />
    </div>
  </v-layout>
</template>

<style scoped lang="scss">
  .lk-layout {
    height: 100dvh;
    overflow: hidden;
    background: #ffffff;
    color: #1b1b21;
  }

  .lk-rail {
    background: #ffffff !important;
    color: #1b1b21;
    border-right: 1px solid #e4e1e9 !important;
  }

  .lk-rail :deep(.v-navigation-drawer__content) {
    overflow: hidden;
  }

  .lk-rail__body {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .lk-brand {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 22px 22px 14px;
    color: #1b1b21;
    text-decoration: none;
  }

  .lk-brand:focus-visible {
    outline: 2px solid var(--md3-primary);
    outline-offset: -2px;
  }

  .lk-brand__name {
    font-size: 18px;
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: -0.03em;
    color: var(--md3-primary);
  }

  .lk-brand__note {
    font-size: 13px;
    line-height: 1.35;
    color: #1b1b21;
  }

  .lk-nav {
    flex: 1;
    min-height: 0;
    padding: 4px 12px 16px 0;
    overflow-y: auto;
  }

  .lk-group {
    margin-top: 18px;
  }

  .lk-group__title {
    margin: 0 0 6px;
    padding: 0 12px 0 22px;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.35;
    color: var(--md3-primary);
  }

  .lk-link {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 40px;
    margin: 2px 0;
    padding: 8px 12px 8px 22px;
    border-radius: 0 12px 12px 0;
    color: #1b1b21;
    font-size: 14px;
    font-weight: 500;
    line-height: 1.35;
    text-decoration: none;
    transition: background-color 120ms ease;
  }

  .lk-link:hover {
    background: var(--md3-primaryContainer);
    color: #1b1b21;
  }

  .lk-link:focus-visible {
    outline: 2px solid var(--md3-primary);
    outline-offset: -2px;
  }

  .lk-link.is-active {
    background: var(--md3-primaryContainer);
    color: var(--md3-primary);
    box-shadow: inset 3px 0 0 var(--md3-primary);
  }

  .lk-link__icon {
    flex: 0 0 auto;
    color: currentColor;
  }

  .lk-link__label {
    min-width: 0;
  }

  .lk-rail__foot {
    padding: 14px 16px 16px;
    border-top: 1px solid #e4e1e9;
  }

  .lk-account {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .lk-account__avatar {
    flex: 0 0 auto;
    background: var(--md3-primary);
    color: #ffffff;
    font-size: 14px;
    font-weight: 600;
  }

  .lk-account__text {
    min-width: 0;
  }

  .lk-account__name,
  .lk-account__role {
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .lk-account__name {
    font-size: 14px;
    font-weight: 600;
    line-height: 1.3;
    color: #1b1b21;
  }

  .lk-account__role {
    margin-top: 1px;
    font-size: 12px;
    line-height: 1.35;
    color: #1b1b21;
  }

  .lk-exit {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 36px;
    margin-top: 8px;
    padding: 6px 8px;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: var(--md3-primary);
    font: inherit;
    font-size: 14px;
    font-weight: 500;
    text-align: left;
    text-decoration: none;
    cursor: pointer;
  }

  .lk-exit:first-of-type {
    margin-top: 12px;
  }

  .lk-exit:hover {
    background: var(--md3-primaryContainer);
    color: var(--md3-primary);
  }

  .lk-exit:focus-visible {
    outline: 2px solid var(--md3-primary);
    outline-offset: 2px;
  }

  .lk-main {
    height: 100%;
    overflow-y: auto;
    overscroll-behavior: contain;
    background: #ffffff;
    color: #1b1b21;
  }

  .lk-canvas {
    min-height: 100%;
    margin: 0 auto;
    padding: 28px 32px 56px;
  }

  .lk-denied {
    margin-top: 48px;
  }

  @media (max-width: 960px) {
    .lk-canvas {
      padding: 20px 16px 40px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .lk-link {
      transition: none;
    }
  }
</style>
