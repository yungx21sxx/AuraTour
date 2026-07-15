<script setup lang="ts">
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import useAuthModal from '~/modules/Auth/composables/useAuthModal';
  import MenuMain from '~/common/ui/menu/components/MenuMain.vue';

  const route = useRoute();
  const { openAuthModal } = useAuthModal();
  const authUser = useAuthUser();

  const status = ref<'pending' | 'done' | 'error' | null>(null);
  const message = ref('');

  // функция, которую вызываем после входа
  const submitAuthTelegram = async () => {
    try {
      const response = await $fetch(`/api/telegram/auth-success`, {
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
  <template>
    <MenuMain />
    <div class="wrapper">
      <h2 class="title mb-4 mt-8">Авторизация</h2>

      <v-alert v-if="status === 'done'" type="success" class="mb-4">
        {{ message }}
      </v-alert>

      <v-alert v-else-if="status === 'error'" type="error" class="mb-4">
        {{ message }}
      </v-alert>

      <v-card v-else>
        <v-skeleton-loader type="article" />
      </v-card>
    </div>
  </template>
</template>

<style scoped lang="scss"></style>
