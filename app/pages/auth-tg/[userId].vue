<script setup lang="ts">
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import useAuthModal from '~/common/auth/useAuthModal';
  import MenuMain from '~/common/ui/menu/components/MenuMain.vue';
  import { apiFetch } from '~/common/api/client';

  const route = useRoute();
  const { openAuthModal } = useAuthModal();
  const authUser = useAuthUser();

  const status = ref<'pending' | 'done' | 'error' | null>(null);
  const message = ref('');

  // функция, которую вызываем после входа
  const submitAuthTelegram = async () => {
    try {
      const response = await apiFetch(`/api/telegram/auth-success`, {
        method: 'POST',
        body: {
          telegramId: parseInt(route.params.userId as string),
        },
      });

      status.value = 'done';
      message.value = 'Вы успешно авторизовались';
      setTimeout(() => navigateTo('https://t.me/AuraTourBot', { external: true }), 2000);
    } catch (e) {
      status.value = 'error';
      message.value = 'Произошла ошибка при авторизации Telegram';
    }
  };

  // при загрузке страницы
  onMounted(() => {
    if (!authUser.value) {
      openAuthModal(); // открываем модалку, если не авторизован
    } else {
      submitAuthTelegram(); // если авторизован — сразу авторизуем Telegram
    }
  });

  // при авторизации пользователя (модалкой)
  watch(authUser, (val) => {
    if (val) {
      submitAuthTelegram();
    }
  });

  // SEO тайтл
  useHead({
    title: 'Авторизация Telegram',
  });
</script>
<template>
  <div class="wrapper">
    <h2 class="title mb-4 mt-8">Авторизация</h2>

    <UAlert
      v-if="status === 'done'"
      color="success"
      variant="subtle"
      class="mb-4"
      :description="message"
    />

    <UAlert
      v-else-if="status === 'error'"
      color="error"
      variant="subtle"
      class="mb-4"
      :description="message"
    />

    <UCard v-else>
      <div class="space-y-3">
        <USkeleton class="h-6 w-2/5" />
        <USkeleton class="h-4 w-full" />
        <USkeleton class="h-4 w-11/12" />
        <USkeleton class="h-4 w-4/5" />
      </div>
    </UCard>
  </div>
</template>

<style scoped lang="scss"></style>
