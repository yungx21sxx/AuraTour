<script lang="ts" setup>
  import { SCOPES } from '#shared/auth/scopes';
  import { mdiArrowTopRight, mdiViewDashboardOutline } from '@mdi/js';
  import { getAdminNavigationItems } from '~/common/admin/navigation';
  import { useAuth } from '~/common/auth/useAuth';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN, SCOPES.MANAGER],
  });

  useHead({ title: 'Панель управления' });

  const auth = useAuth();
  const navigationItems = computed(() => getAdminNavigationItems(auth.role));
  const navigationGroups = computed(() =>
    [
      {
        id: 'work',
        title: 'Работа с объектами и заявками',
        items: navigationItems.value.filter((item) => item.group === 'work'),
      },
      {
        id: 'management',
        title: 'Администрирование',
        items: navigationItems.value.filter((item) => item.group === 'management'),
      },
    ].filter((group) => group.items.length > 0),
  );
</script>

<template>
  <div class="space-y-8">
    <header class="flex items-start gap-4">
      <span
        class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-md3-primaryContainer text-md3-onPrimaryContainer"
        aria-hidden="true"
      >
        <v-icon :icon="mdiViewDashboardOutline" size="25" />
      </span>
      <div class="min-w-0">
        <h1 class="m-0 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Панель управления
        </h1>
        <p class="mb-0 mt-2 text-sm leading-6 text-slate-500">
          Всё для работы с жильём и бронированиями. Выберите нужный раздел.
        </p>
      </div>
    </header>

    <section
      v-for="group in navigationGroups"
      :key="group.id"
      :aria-labelledby="`admin-navigation-${group.id}`"
    >
      <h2
        :id="`admin-navigation-${group.id}`"
        class="mb-4 mt-0 text-base font-semibold text-slate-900"
      >
        {{ group.title }}
      </h2>
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <NuxtLink
          v-for="item in group.items"
          :key="item.to"
          :to="item.to"
          class="group flex min-w-0 flex-col rounded-2xl border border-solid border-slate-200 bg-white p-5 text-slate-900 no-underline transition-[border-color,box-shadow] hover:border-violet-200 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-md3-primary"
        >
          <span class="mb-4 flex items-center justify-between">
            <span
              class="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-50 text-md3-primary transition-colors group-hover:bg-md3-primaryContainer"
              aria-hidden="true"
            >
              <v-icon :icon="item.icon" size="24" />
            </span>
            <v-icon
              :icon="mdiArrowTopRight"
              size="20"
              class="text-slate-300 transition-colors group-hover:text-md3-primary"
              aria-hidden="true"
            />
          </span>
          <h3 class="m-0 text-lg font-semibold leading-6">{{ item.title }}</h3>
          <p class="mb-0 mt-2 text-sm leading-6 text-slate-500">
            {{ item.description }}
          </p>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
