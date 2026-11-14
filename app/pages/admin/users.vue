<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import { mdiAccountOutline, mdiEmailOutline, mdiMagnify, mdiPhoneOutline } from '@mdi/js';
  import { computed, ref, watch } from 'vue';
  import type { ListingBookingUserResponse } from '~/common/types/booking-admin';
  import { apiFetch } from '~/common/api/client';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN],
  });

  type SearchKey = 'search' | 'phone' | 'email';

  interface SearchTypeOption {
    title: string;
    value: SearchKey;
    icon: string;
    placeholder: string;
  }

  const searchTypeOptions: SearchTypeOption[] = [
    {
      title: 'Имя и фамилия',
      value: 'search',
      icon: mdiAccountOutline,
      placeholder: 'Введите имя или фамилию',
    },
    {
      title: 'Телефон',
      value: 'phone',
      icon: mdiPhoneOutline,
      placeholder: 'Введите номер телефона',
    },
    {
      title: 'Email',
      value: 'email',
      icon: mdiEmailOutline,
      placeholder: 'Введите email',
    },
  ];

  const selectedSearchType = ref<SearchKey>('search');
  const searchQuery = ref('');
  const searchResults = ref<ListingBookingUserResponse[]>([]);
  const isLoading = ref(false);

  const selectedOption = computed(() =>
    searchTypeOptions.find((option) => option.value === selectedSearchType.value)!,
  );

  let searchTimeout: ReturnType<typeof setTimeout> | undefined;

  async function performSearch() {
    if (!searchQuery.value.trim()) {
      searchResults.value = [];
      return;
    }

    isLoading.value = true;

    try {
      const query = {
        [selectedSearchType.value]: searchQuery.value.trim(),
      };

      searchResults.value = await apiFetch<ListingBookingUserResponse[]>('/api/users/search', {
        query,
      });
    } catch (error) {
      console.error('Ошибка при поиске пользователей:', error);
      searchResults.value = [];
    } finally {
      isLoading.value = false;
    }
  }

  function scheduleSearch() {
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }

    searchTimeout = setTimeout(() => {
      performSearch();
    }, 400);
  }

  async function openUserPage(userId: number) {
    await navigateTo(`/admin/user/${userId}`);
  }

  watch([selectedSearchType, searchQuery], () => {
    scheduleSearch();
  });
</script>

<template>
  <div class="users-page">
    <div class="users-page__header flex flex-column flex-md-row align-start gap-4">
      <div>
        <h1 class="text-h4 font-weight-medium mb-2">Пользователи</h1>
        <p class="text-medium-emphasis">Поиск и быстрый переход в карточку пользователя</p>
      </div>
    </div>

    <v-row class="mt-2" align="center">
      <v-col cols="12" md="4" lg="3">
        <v-select
          v-model="selectedSearchType"
          :items="searchTypeOptions"
          item-title="title"
          item-value="value"
          label="Тип поиска"
          variant="solo-filled"
          flat
          hide-details
          rounded="lg"
        >
          <template #selection>
            <div class="flex align-center gap-2">
              <v-icon size="18" :icon="selectedOption.icon"></v-icon>
              <span>{{ selectedOption.title }}</span>
            </div>
          </template>
        </v-select>
      </v-col>

      <v-col cols="12" md="8" lg="9">
        <v-text-field
          v-model="searchQuery"
          :prepend-inner-icon="mdiMagnify"
          :label="selectedOption.placeholder"
          variant="solo-filled"
          flat
          hide-details
          clearable
          rounded="lg"
        ></v-text-field>
      </v-col>
    </v-row>

    <v-divider class="my-6"></v-divider>

    <div v-if="isLoading" class="d-flex justify-center py-12">
      <v-progress-circular indeterminate color="primary"></v-progress-circular>
    </div>

    <v-list
      v-else-if="searchResults.length > 0"
      lines="three"
      class="users-list py-0 bg-transparent"
    >
      <v-list-item
        v-for="user in searchResults"
        :key="user.id"
        class="users-list__item px-0 py-4"
        @click="openUserPage(user.id)"
      >
        <template #prepend>
          <v-avatar color="primary" variant="tonal" size="44">
            {{ user.name?.charAt(0) || 'U' }}
          </v-avatar>
        </template>

        <v-list-item-title class="font-weight-medium">
          {{ user.name }} {{ user.surname }}
        </v-list-item-title>
        <v-list-item-subtitle class="mt-1">
          Телефон: {{ user.phone || 'не указан' }}
        </v-list-item-subtitle>
        <v-list-item-subtitle>
          Email: {{ user.email || 'не указан' }} | Бонусы: {{ user.bonusPoints }}
        </v-list-item-subtitle>

        <template #append>
          <v-btn color="primary" variant="text" rounded="lg" @click.stop="openUserPage(user.id)">
            Открыть
          </v-btn>
        </template>
      </v-list-item>
    </v-list>

    <v-empty-state
      v-else-if="searchQuery.trim()"
      class="mt-8"
      headline="Ничего не найдено"
      title="Пользователи отсутствуют"
      text="Попробуйте изменить тип поиска или уточнить запрос."
    ></v-empty-state>

    <v-empty-state
      v-else
      class="mt-8"
      headline="Начните поиск"
      title="Введите запрос"
      text="Можно искать по имени, телефону или email."
    ></v-empty-state>
  </div>
</template>

<style scoped>
  .users-page {
    min-height: 100%;
  }

  .users-page__header {
    justify-content: space-between;
  }

  .users-page__meta {
    flex-shrink: 0;
  }

  .users-list__item {
    border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.08);
    transition: background-color 0.2s ease;
    cursor: pointer;
  }

  .users-list__item:hover {
    background: rgba(var(--v-theme-primary), 0.03);
  }

  @media (max-width: 960px) {
    .users-page__meta {
      align-self: flex-start;
    }
  }
</style>
