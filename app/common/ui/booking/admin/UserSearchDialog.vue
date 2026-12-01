<template>
  <AppModal v-model:open="isOpen" title="Поиск пользователя" modal-class="max-w-[600px]">
        <div class="space-y-4">
          <UFormField label="Тип поиска">
            <USelect v-model="searchType" :items="searchTypes" />
          </UFormField>
          <UFormField :label="`Поиск по: ${searchType.toLowerCase()}`">
            <UInput v-model="searchQuery" @input="onSearchInput" />
          </UFormField>

          <button
            v-for="user in searchResults"
            :key="user.id"
            type="button"
            class="flex w-full cursor-pointer items-center gap-3 rounded-lg border border-neutral-300 p-3 text-left hover:bg-primary-50"
            @click="selectUser(user)"
          >
            <UAvatar class="bg-primary-700 text-white" :text="user.name.charAt(0)" />
            <div class="min-w-0">
              <div class="font-medium">
                {{ [user.name, user.surname, user.patronymic].filter(Boolean).join(' ') }}
              </div>
              <div class="text-sm text-secondary-500">
                Телефон: {{ user.phone || 'не указан' }}
              </div>
              <div class="text-sm text-secondary-500">Email: {{ user.email || 'не указан' }}</div>
              <div class="text-sm text-secondary-500">роль: {{ user.role }}</div>
            </div>
          </button>

          <p v-if="searchResults.length === 0 && searchQuery.trim() !== ''" class="m-0 text-secondary-500">
            Пользователи не найдены
          </p>
        </div>
  </AppModal>
</template>

<script setup lang="ts">
  import AppModal from '~/common/ui/base/AppModal.vue';
import { useFetch } from '#app';
    import { ref, watch } from 'vue';
  import type { ListingBookingUserResponse } from '~/common/types/booking-admin';
  
  const props = defineProps<{
    isOpen: boolean;
  }>();

  const emit = defineEmits(['update:isOpen', 'onUserSelect']);

  const isOpen = ref(props.isOpen);
  const searchType = ref('Имя и Фамилия');
  const searchQuery = ref('');
  const searchResults = ref<ListingBookingUserResponse[]>([]);
  const isLoading = ref(false);

  const searchTypes = ['Имя и Фамилия', 'Телефон', 'Email'];

  watch(
    () => props.isOpen,
    (newVal) => {
      isOpen.value = newVal;
      if (newVal) {
        resetSearch();
      }
    },
  );

  watch(isOpen, (newVal) => {
    emit('update:isOpen', newVal);
  });

  let searchTimeout: ReturnType<typeof setTimeout>;
  function onSearchInput() {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      performSearch();
    }, 500);
  }

  async function performSearch() {
    if (searchQuery.value.trim() === '') {
      searchResults.value = [];
      return;
    }

    isLoading.value = true;

    const params: Record<string, string> = {};
    if (searchType.value === 'Имя и Фамилия') {
      params.search = searchQuery.value;
    } else if (searchType.value === 'Телефон') {
      params.phone = searchQuery.value;
    } else if (searchType.value === 'Email') {
      params.email = searchQuery.value;
    }
    try {
      const { data, error } = await useFetch<ListingBookingUserResponse[]>('/api/users/search', {
        query: {
          ...params,
        },
      });

      if (error.value) {
        console.error('Ошибка при поиске пользователей:', error.value);
        isLoading.value = false;
        return;
      }

      if (data.value) {
        searchResults.value = data.value;
      }
    } catch (err) {
      console.error('Ошибка запроса:', err);
    } finally {
      isLoading.value = false;
    }
  }

  function selectUser(user: ListingBookingUserResponse) {
    emit('onUserSelect', user);
    closeDialog();
  }

  function closeDialog() {
    isOpen.value = false;
  }

  function resetSearch() {
    searchQuery.value = '';
    searchResults.value = [];
    isLoading.value = false;
  }
</script>