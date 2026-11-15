<template>
  <v-layout v-if="authUser" class="admin-layout">
    <v-app-bar v-if="!mdAndUp" color="primary">
      <v-icon
        :aria-label="drawer ? 'Закрыть меню' : 'Открыть меню'"
        :icon="mdiMenu"
        class="ml-4"
        role="button"
        tabindex="0"
        @click.stop="drawer = !drawer"
      />
      <v-toolbar-title class="ml-4"> CRM </v-toolbar-title>
    </v-app-bar>

    <v-navigation-drawer
      v-model="drawer"
      class="admin-rail"
      :permanent="mdAndUp"
      :temporary="!mdAndUp"
      :width="272"
      color="white"
      elevation="0"
    >
      <div class="admin-rail__body">
        <NuxtLink class="admin-brand" to="/admin">
          <span class="admin-brand__name">AuraTour</span>
          <span class="admin-brand__note">Для сотрудников</span>
        </NuxtLink>

        <nav class="admin-nav" aria-label="Разделы панели">
          <NuxtLink
            v-for="item in overviewItems"
            :key="item.to"
            :aria-current="isItemActive(item.to) ? 'page' : undefined"
            :class="{ 'is-active': isItemActive(item.to) }"
            :to="item.to"
            class="admin-link"
          >
            <v-icon :icon="item.icon" class="admin-link__icon" size="20" />
            <span class="admin-link__label">{{ item.title }}</span>
          </NuxtLink>

          <div
            v-for="group in navigationGroups"
            :key="group.id"
            :aria-labelledby="`admin-group-${group.id}`"
            class="admin-group"
            role="group"
          >
            <p :id="`admin-group-${group.id}`" class="admin-group__title">{{ group.title }}</p>
            <NuxtLink
              v-for="item in group.items"
              :key="item.to"
              :aria-current="isItemActive(item.to) ? 'page' : undefined"
              :class="{ 'is-active': isItemActive(item.to) }"
              :to="item.to"
              class="admin-link"
            >
              <v-icon :icon="item.icon" class="admin-link__icon" size="20" />
              <span class="admin-link__label">{{ item.title }}</span>
            </NuxtLink>
          </div>
        </nav>

        <div class="admin-rail__foot">
          <div class="admin-operator" :title="authUser.email || undefined">
            <v-avatar v-if="authUser.avatar" class="admin-operator__avatar" size="36">
              <v-img :alt="operatorName" :src="authUser.avatar" />
            </v-avatar>
            <v-avatar v-else class="admin-operator__avatar" size="36">
              {{ operatorInitial }}
            </v-avatar>
            <div class="admin-operator__text">
              <p class="admin-operator__name">{{ operatorName }}</p>
              <p class="admin-operator__role">{{ roleLabel }}</p>
            </div>
          </div>

          <NuxtLink class="admin-exit" to="/">
            <v-icon :icon="mdiHomeOutline" size="18" />
            Открыть сайт
          </NuxtLink>
        </div>
      </div>
    </v-navigation-drawer>

    <v-main class="admin-main">
      <div class="admin-canvas">
        <slot />
      </div>
    </v-main>
  </v-layout>

  <v-layout v-else>
    <div class="wrapper">
      <MenuMain />
      <v-empty-state
        class="admin-denied"
        :icon="mdiAccountRemoveOutline"
        title="Доступ закрыт"
        text="Войдите в аккаунт на сайте. Если ссылка открылась из Telegram, откройте её в браузере, где вы уже авторизованы."
      />
    </div>
  </v-layout>
</template>

<script setup lang="ts">
  import { mdiAccountRemoveOutline, mdiHomeOutline, mdiMenu } from '@mdi/js';
  import { computed, watch } from 'vue';
  import { useDisplay } from 'vuetify';
  import { getAdminNavigationItems } from '~/common/admin/navigation';
  import { useAuth } from '~/common/auth/useAuth';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import MenuMain from '~/common/ui/menu/components/MenuMain.vue';

  const GROUP_TITLES = {
    work: 'Работа с объектами и заявками',
    management: 'Администрирование',
  } as const;

  const NESTED_SECTIONS: Record<string, string> = {
    '/admin/users': '/admin/user/',
    '/admin/listing-search': '/admin/edit-listing/',
  };

  const ROLE_LABELS: Record<string, string> = {
    ADMIN: 'Администратор',
    MANAGER: 'Менеджер',
  };

  const auth = useAuth();
  const authUser = useAuthUser();
  const { mdAndUp } = useDisplay();
  const route = useRoute();
  const drawer = ref(false);

  const navigationItems = computed(() => getAdminNavigationItems(auth.role, authUser.value?.id));

  const overviewItems = computed(() =>
    navigationItems.value.filter((item) => item.group === 'overview'),
  );

  const ownProfilePath = computed(() =>
    authUser.value?.id ? `/admin/user/${authUser.value.id}` : '',
  );

  const navigationGroups = computed(() =>
    (['work', 'management'] as const)
      .map((id) => ({
        id,
        title: GROUP_TITLES[id],
        items: navigationItems.value.filter((item) => item.group === id),
      }))
      .filter((group) => group.items.length > 0),
  );

  const operatorName = computed(
    () => [authUser.value?.name, authUser.value?.surname].filter(Boolean).join(' ') || 'Сотрудник',
  );

  const operatorInitial = computed(() => authUser.value?.name?.charAt(0)?.toUpperCase() || 'A');

  const roleLabel = computed(() => ROLE_LABELS[auth.role ?? ''] ?? 'Сотрудник');

  function isItemActive(to: string) {
    if (to === '/admin') {
      return route.path === '/admin';
    }

    if (to === '/admin/users' && ownProfilePath.value && route.path === ownProfilePath.value) {
      return false;
    }

    if (route.path === to || route.path.startsWith(`${to}/`)) {
      return true;
    }

    const nestedPrefix = NESTED_SECTIONS[to];

    return nestedPrefix ? route.path.startsWith(nestedPrefix) : false;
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
</script>

<style scoped lang="scss">
  .admin-layout {
    height: 100dvh;
    overflow: hidden;
    background: #ffffff;
    color: #1b1b21;
  }

  .admin-rail {
    background: #ffffff !important;
    color: #1b1b21;
    border-right: 1px solid #e4e1e9 !important;
  }

  .admin-rail :deep(.v-navigation-drawer__content) {
    overflow: hidden;
  }

  .admin-rail__body {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .admin-brand {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 22px 22px 14px;
    color: #1b1b21;
    text-decoration: none;
  }

  .admin-brand:focus-visible {
    outline: 2px solid var(--md3-primary);
    outline-offset: -2px;
  }

  .admin-brand__name {
    font-size: 18px;
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: -0.03em;
    color: var(--md3-primary);
  }

  .admin-brand__note {
    font-size: 13px;
    line-height: 1.35;
    color: #1b1b21;
  }

  .admin-nav {
    flex: 1;
    min-height: 0;
    padding: 4px 12px 16px 0;
    overflow-y: auto;
  }

  .admin-group {
    margin-top: 18px;
  }

  .admin-group__title {
    margin: 0 0 6px;
    padding: 0 12px 0 22px;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.35;
    color: var(--md3-primary);
  }

  .admin-link {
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

  .admin-link:hover {
    background: var(--md3-primaryContainer);
    color: #1b1b21;
  }

  .admin-link:focus-visible {
    outline: 2px solid var(--md3-primary);
    outline-offset: -2px;
  }

  .admin-link.is-active {
    background: var(--md3-primaryContainer);
    color: var(--md3-primary);
    box-shadow: inset 3px 0 0 var(--md3-primary);
  }

  .admin-link__icon {
    flex: 0 0 auto;
    color: currentColor;
  }

  .admin-link__label {
    min-width: 0;
  }

  .admin-rail__foot {
    padding: 14px 16px 16px;
    border-top: 1px solid #e4e1e9;
  }

  .admin-operator {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .admin-operator__avatar {
    flex: 0 0 auto;
    background: var(--md3-primary);
    color: #ffffff;
    font-size: 14px;
    font-weight: 600;
  }

  .admin-operator__text {
    min-width: 0;
  }

  .admin-operator__name,
  .admin-operator__role {
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .admin-operator__name {
    font-size: 14px;
    font-weight: 600;
    line-height: 1.3;
    color: #1b1b21;
  }

  .admin-operator__role {
    margin-top: 1px;
    font-size: 12px;
    line-height: 1.35;
    color: #1b1b21;
  }

  .admin-exit {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 36px;
    margin-top: 12px;
    padding: 6px 8px;
    border-radius: 10px;
    color: var(--md3-primary);
    font-size: 14px;
    font-weight: 500;
    text-decoration: none;
  }

  .admin-exit:hover {
    background: var(--md3-primaryContainer);
    color: var(--md3-primary);
  }

  .admin-exit:focus-visible {
    outline: 2px solid var(--md3-primary);
    outline-offset: 2px;
  }

  .admin-main {
    height: 100%;
    overflow-y: auto;
    overscroll-behavior: contain;
    background: #ffffff;
    color: #1b1b21;
  }

  .admin-canvas {
    min-height: 100%;
    margin: 0 auto;
    padding: 28px 32px 56px;
  }

  .admin-denied {
    margin-top: 48px;
  }

  @media (max-width: 960px) {
    .admin-canvas {
      padding: 32px 16px 40px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .admin-link {
      transition: none;
    }
  }
</style>
