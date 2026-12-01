<script setup lang="ts">
  import type { CommandPaletteGroup, NavigationMenuItem } from '@nuxt/ui';
  import type { TUserRoles } from '~/modules/Auth/types/user.types';
  import { getAdminNavigationItems } from '~/common/admin/navigation';
  import { useAuth } from '~/common/auth/useAuth';
  import MainLogo from '~/common/ui/menu/icons/MainLogo.vue';
  import MenuMain from '~/common/ui/menu/components/MenuMain.vue';

  const GROUP_TITLES = {
    overview: 'Обзор',
    work: 'Работа',
    management: 'Администрирование',
  } as const;

  const NESTED_SECTIONS: Record<string, string> = {
    '/admin/users': '/admin/user/',
    '/admin/listing-search': '/admin/edit-listing/',
  };

  const ROLE_LABELS: Record<TUserRoles, string> = {
    ADMIN: 'Администратор',
    MANAGER: 'Менеджер',
    TOURIST: 'Пользователь',
    LANDLORD: 'Арендодатель',
  };

  const route = useRoute();
  const auth = useAuth();
  const device = useDevice();
  const desktop = computed(() => !device.isMobile);
  const open = ref(!device.isMobile);
  const searchOpen = ref(false);

  const currentUser = computed(() => auth.user);
  const navigationItems = computed(() =>
    getAdminNavigationItems(auth.role, currentUser.value?.id),
  );

  const userName = computed(() => {
    const current = currentUser.value;
    if (!current) return '';
    return [current.name, current.surname].filter(Boolean).join(' ') || current.phone;
  });

  const userMeta = computed(() => {
    const current = currentUser.value;
    if (!current) return '';
    return [ROLE_LABELS[current.role], current.phone].filter(Boolean).join(' · ');
  });

  const userInitials = computed(() => {
    const current = currentUser.value;
    if (!current) return '';
    const letters = [current.name, current.surname]
      .map((part) => part?.trim().charAt(0))
      .filter(Boolean)
      .join('');
    return letters.slice(0, 2).toUpperCase() || current.phone.slice(0, 2);
  });

  const commandGroups = computed<CommandPaletteGroup[]>(() => {
    const actions = [
      { label: 'Создать бронь', icon: 'i-lucide-calendar-plus', to: '/admin/bookings/create' },
      { label: 'Создать объект', icon: 'i-lucide-circle-plus', to: '/admin/create-listing' },
    ].filter((action) => navigationItems.value.some((item) => item.to === action.to));
    const actionPaths = new Set(actions.map((action) => action.to));

    return [
      { id: 'actions', label: 'Действия', items: actions },
      {
        id: 'pages',
        label: 'Страницы',
        items: [
          ...navigationItems.value
            .filter((item) => !actionPaths.has(item.to))
            .map((item) => ({
              label: item.title,
              description: item.description,
              icon: item.icon,
              to: item.to,
            })),
          { label: 'На сайт', icon: 'i-lucide-house', to: '/' },
        ],
      },
    ];
  });

  function matchesPath(to: string) {
    if (to === '/admin') return route.path === '/admin';
    const ownProfile = currentUser.value ? `/admin/user/${currentUser.value.id}` : '';
    if (to === '/admin/users' && ownProfile && route.path === ownProfile) return false;
    if (route.path === to || route.path.startsWith(`${to}/`)) return true;
    const nestedPrefix = NESTED_SECTIONS[to];
    return nestedPrefix ? route.path.startsWith(nestedPrefix) : false;
  }

  const items = computed<NavigationMenuItem[][]>(() =>
    (['overview', 'work', 'management'] as const)
      .map((group) => {
        const groupItems = navigationItems.value.filter((item) => item.group === group);
        if (!groupItems.length) return [];
        return [
          { label: GROUP_TITLES[group], type: 'label' as const },
          ...groupItems.map((item) => ({
            label: item.title,
            icon: item.icon,
            to: item.to,
            active: matchesPath(item.to),
          })),
        ];
      })
      .filter((group) => group.length > 0),
  );

  const pageTitle = computed(
    () => navigationItems.value.find((item) => matchesPath(item.to))?.title ?? 'Панель управления',
  );

  useHead(() => ({ title: pageTitle.value }));

  const searchUi = {
    modal: 'h-[70dvh] overflow-hidden rounded-2xl! bg-white shadow-xl ring-1 ring-neutral-200 sm:h-[32rem]! sm:max-w-xl',
    root: 'divide-y-0',
    input: 'border-b border-neutral-200 px-3 [&_input]:h-14! [&_input]:rounded-none! [&_input]:bg-transparent! [&_input]:text-base [&_input]:shadow-none! [&_input]:ring-0!',
    close: 'size-8 rounded-full text-secondary-400',
    viewport: 'divide-y-0 px-2 py-2',
    group: 'p-0',
    label: 'px-3 pt-3 pb-1 text-xs font-medium text-secondary-400',
    item: 'items-center! gap-3! rounded-xl px-3! py-2.5! before:rounded-xl! data-highlighted:before:bg-primary-50!',
    itemLeadingIcon: 'text-primary-700! group-data-highlighted:text-primary-800!',
    itemLabelBase: 'text-base font-medium text-secondary-900',
    itemDescription: 'truncate text-sm text-secondary-500',
  };

  const menuUi = {
    label: 'px-3 pt-4 pb-1 text-sm font-medium text-white/60',
    link: 'min-h-11! gap-3! overflow-hidden rounded-xl px-3! py-2.5! text-base! font-medium text-white! hover:text-white! hover:before:bg-white/12! data-[active]:text-white! data-[active]:before:bg-white/20!',
    linkLeadingIcon: 'size-5 text-white! group-hover:text-white! group-data-[active]:text-white!',
    separator: 'hidden',
  };

  function closeSidebar() {
    open.value = false;
  }

  watch(
    () => route.path,
    () => {
      if (!desktop.value) closeSidebar();
    },
  );
</script>

<template>
  <div v-if="currentUser" class="flex min-h-screen flex-1" :class="desktop && 'bg-neutral-50'">
    <USlideover
      v-if="!desktop"
      v-model:open="open"
      side="left"
      :ui="{
        content: 'max-w-xs rounded-none bg-secondary-900 text-white divide-white/10',
        header: 'min-h-0 bg-primary-900 px-3 py-2 sm:px-3',
        body: 'bg-primary-900 p-3 sm:p-3',
      }"
    >
      <template #header>
        <div class="flex w-full min-w-0 items-center justify-between gap-2">
          <NuxtLink to="/admin" class="flex min-w-0 items-center" @click="closeSidebar">
            <MainLogo variant="light" class="h-6 w-auto" />
          </NuxtLink>
          <UButton
            color="neutral"
            variant="ghost"
            icon="i-lucide-x"
            square
            size="sm"
            class="rounded-full text-white"
            aria-label="Закрыть меню"
            @click="closeSidebar"
          />
        </div>
      </template>
      <template #body>
        <div class="flex h-full flex-col gap-3">
          <UUser
            :name="userName"
            :description="userMeta"
            :avatar="currentUser.avatar ? { src: currentUser.avatar, alt: userName } : { text: userInitials }"
            size="md"
            :ui="{ name: 'text-white', description: 'text-secondary-300' }"
          />
          <UNavigationMenu :items="items" orientation="vertical" :ui="menuUi" />
          <div class="mt-auto">
            <UButton
              to="/"
              color="neutral"
              variant="ghost"
              icon="i-lucide-house"
              block
              class="justify-center rounded-xl text-white hover:bg-white/10"
              @click="closeSidebar"
            >
              На сайт
            </UButton>
          </div>
        </div>
      </template>
    </USlideover>

    <USidebar
      v-else
      v-model:open="open"
      variant="inset"
      collapsible="offcanvas"
      side="left"
      breakpoint="lg"
      :ui="{
        container: 'h-full border-primary-800 bg-primary-900',
        inner: 'bg-primary-900 divide-white/10',
        header: 'min-h-14 px-4',
        body: 'p-3',
        footer: 'p-3',
      }"
    >
      <template #header>
        <NuxtLink to="/admin" class="flex min-w-0 items-center">
          <MainLogo variant="light" class="h-6 w-auto" />
        </NuxtLink>
      </template>
      <UNavigationMenu :items="items" orientation="vertical" :ui="menuUi" />
      <template #footer>
        <UButton
          to="/"
          color="neutral"
          variant="ghost"
          icon="i-lucide-house"
          block
          class="w-full justify-center rounded-xl text-white hover:bg-white/10"
        >
          На сайт
        </UButton>
      </template>
    </USidebar>

    <div class="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-white">
      <div
        class="fixed top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-neutral-200 bg-white px-4"
        :class="desktop && open ? 'right-0 left-64' : 'inset-x-0'"
      >
        <div class="flex min-w-0 items-center gap-3">
          <UButton
            icon="i-lucide-panel-left"
            color="neutral"
            :variant="desktop ? 'ghost' : 'soft'"
            class="rounded-full"
            aria-label="Открыть меню"
            @click="open = !open"
          />
          <div class="min-w-0">
            <p class="text-xs font-medium uppercase tracking-wide text-secondary-500">CRM</p>
            <h1 class="truncate text-lg font-semibold text-secondary-900">{{ pageTitle }}</h1>
          </div>
        </div>
        <div class="flex shrink-0 items-center gap-1">
          <button
            type="button"
            class="inline-flex items-center justify-center gap-2 rounded-full bg-neutral-100 text-sm text-secondary-500 transition hover:bg-neutral-200 hover:text-secondary-900 xl:w-[400px] xl:justify-start"
            :class="desktop ? 'h-9 ps-3 pe-2' : 'size-9'"
            aria-label="Команды"
            @click="searchOpen = true"
          >
            <UIcon name="i-lucide-search" class="size-4 shrink-0" />
            <span v-if="desktop">Команды</span>
            <span v-if="desktop" class="ms-1 flex items-center gap-0.5">
              <UKbd value="meta" />
              <UKbd value="K" />
            </span>
          </button>
          <UButton
            to="/"
            color="neutral"
            variant="ghost"
            trailing-icon="i-lucide-arrow-up-right"
            class="hidden rounded-full px-2.5 text-secondary-500 sm:inline-flex"
          >
            На сайт
          </UButton>
          <div
            v-if="desktop"
            class="ms-2 flex min-w-0 items-center gap-2.5 border-s border-neutral-200 ps-3"
          >
            <UAvatar
              v-if="currentUser.avatar"
              :src="currentUser.avatar"
              :alt="userName"
              size="sm"
            />
            <UAvatar v-else :text="userInitials" size="sm" />
            <div class="min-w-0 leading-tight">
              <p class="max-w-40 truncate text-sm font-medium text-secondary-900">{{ userName }}</p>
              <p class="max-w-40 truncate text-xs text-secondary-500">{{ userMeta }}</p>
            </div>
          </div>
        </div>
      </div>
      <div class="flex-1 overflow-auto px-4 pt-20 pb-4 sm:px-6 sm:pb-6">
        <slot />
      </div>
    </div>

    <UDashboardSearch
      v-model:open="searchOpen"
      :groups="commandGroups"
      :color-mode="false"
      preserve-group-order
      placeholder="Страница или действие..."
      :ui="searchUi"
    />
  </div>

  <div v-else class="wrapper">
    <MenuMain />
    <div class="mx-auto mt-12 max-w-lg px-4 text-center">
      <UIcon name="i-lucide-user-x" class="mx-auto size-12 text-primary-700" />
      <h1 class="mt-4 text-xl font-semibold text-secondary-900">Доступ закрыт</h1>
      <p class="mt-2 text-secondary-500">
        Войдите в аккаунт на сайте. Если ссылка открылась из Telegram, откройте её в браузере, где вы
        уже авторизованы.
      </p>
    </div>
  </div>
</template>
