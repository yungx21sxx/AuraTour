<script setup lang="ts">
    import { useAuth } from '~/common/auth/useAuth';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import { useMdAndUp } from '~/common/lib/useMdAndUp';
  import { LK_NAVIGATION_ITEMS } from '~/common/lk/navigation';
  import LkRailContent from '~/common/lk/LkRailContent.vue';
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
  const mdAndUp = useMdAndUp();
  const route = useRoute();
  const drawer = ref(false);

  const mobileOpen = computed({
    get: () => drawer.value && !mdAndUp.value,
    set: (v: boolean) => {
      drawer.value = v;
    },
  });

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
    () => route.path,
    () => {
      if (!mdAndUp.value) {
        drawer.value = false;
      }
    },
  );
</script>

<template>
  <div v-if="authUser" class="lk-layout">
    <header
      v-if="!mdAndUp"
      class="flex h-14 items-center gap-3 bg-primary-700 px-4 text-white md:hidden"
    >
      <button
        type="button"
        class="inline-flex items-center justify-center text-white"
        :aria-label="drawer ? 'Закрыть меню' : 'Открыть меню'"
        @click="drawer = !drawer"
      >
        <UIcon name="i-lucide-menu" class="size-6" />
      </button>
      <span class="text-base font-semibold">Кабинет</span>
    </header>

    <USlideover
      v-model:open="mobileOpen"
      side="left"
      :ui="{ content: 'w-72 max-w-[85vw] p-0' }"
      class="md:hidden"
    >
      <template #content>
        <LkRailContent
          :account-item="accountItem"
          :navigation-groups="navigationGroups"
          :auth-user="authUser"
          :account-name="accountName"
          :account-initial="accountInitial"
          :role-label="roleLabel"
          :is-item-active="isItemActive"
        />
      </template>
    </USlideover>

    <aside v-if="mdAndUp" class="lk-rail">
      <LkRailContent
        :account-item="accountItem"
        :navigation-groups="navigationGroups"
        :auth-user="authUser"
        :account-name="accountName"
        :account-initial="accountInitial"
        :role-label="roleLabel"
        :is-item-active="isItemActive"
      />
    </aside>

    <main class="lk-main">
      <div class="lk-canvas">
        <slot />
      </div>
    </main>
  </div>

  <div v-else class="wrapper">
    <MenuMain />
    <div class="lk-denied mx-auto mt-12 max-w-lg px-4 text-center">
      <UIcon name="i-lucide-user-x" class="size-12 mx-auto text-primary-700" />
      <h1 class="mt-4 text-xl font-semibold text-secondary-900">Доступ закрыт</h1>
      <p class="mt-2 text-secondary-500">Войдите в аккаунт, чтобы открыть личный кабинет.</p>
    </div>
  </div>
</template>

<style scoped lang="scss">
  .lk-layout {
    display: flex;
    height: 100dvh;
    overflow: hidden;
    background: #ffffff;
    color: #1b1b21;
  }

  .lk-rail {
    flex: 0 0 272px;
    height: 100%;
    background: #ffffff;
    border-right: 1px solid #e4e1e9;
  }

  .lk-main {
    flex: 1;
    min-width: 0;
    height: 100%;
    overflow-y: auto;
    overscroll-behavior: contain;
    background: #ffffff;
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
    .lk-layout {
      flex-direction: column;
    }

    .lk-canvas {
      padding: 20px 16px 40px;
    }
  }
</style>
