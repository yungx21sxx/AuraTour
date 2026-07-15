<script setup lang="ts">
  import type { NuxtError } from '#app';
  import MenuMain from '~/common/ui/menu/components/MenuMain.vue';

  const props = defineProps<{
    error: NuxtError;
  }>();

  const titleMap: Record<number, string> = {
    400: 'Неверный запрос',
    401: 'Не авторизован',
    403: 'Доступ запрещён',
    404: 'Страница не найдена',
    408: 'Тайм-аут ожидания',
    429: 'Слишком много запросов',
    500: 'Внутренняя ошибка сервера',
    502: 'Плохой шлюз',
    503: 'Сервис недоступен',
    504: 'Тайм-аут шлюза',
  };

  const messageMap: Record<number, string> = {
    400: 'Запрос был некорректным. Проверьте переданные данные.',
    401: 'Для доступа к этой странице нужно войти.',
    403: 'У вас нет прав для просмотра этой страницы.',
    404: 'Кажется, такой страницы не существует. Возможно, вы ошиблись адресом.',
    408: 'Сервер слишком долго не получал ответ. Попробуйте ещё раз.',
    429: 'Слишком много запросов за короткий период. Подождите немного.',
    500: 'Что-то пошло не так. Мы уже работаем над этим.',
    502: 'Проблема со шлюзом. Сервер не может обработать ваш запрос.',
    503: 'Сервис временно недоступен. Попробуйте позже.',
    504: 'Сервер не дождался ответа. Возможно, проблемы с сетью.',
  };

  const code = props.error.statusCode || 500;
  const title = titleMap[code] || 'Неизвестная ошибка';
  const message = messageMap[code] || props.error.message;
</script>

<template>
  <div
    class="flex flex-col items-center justify-center min-h-screen text-center bg-md3-surface text-md3-onSurface px-6"
  >
    <div
      class="bg-md3-primaryContainer text-md3-onPrimaryContainer rounded-2xl p-6 max-w-md w-full shadow-md"
    >
      <h1 class="text-6xl font-bold mb-2 text-md3-onPrimaryContainer">{{ code }}</h1>
      <h2 class="text-2xl font-semibold mb-4 text-md3-onPrimaryContainer">{{ title }}</h2>
      <p class="text-md3-onPrimaryContainer/80 mb-6">{{ message }}</p>

      <NuxtLink
        to="/"
        class="inline-block bg-md3-primary text-md3-onPrimary hover:bg-md3-primary/90 transition rounded-full px-6 py-2 text-sm font-medium"
      >
        Вернуться на главную
      </NuxtLink>

      <!-- Вывод stack-трейса, если ошибка программная -->
      <div
        v-if="props.error.stack"
        class="mt-6 bg-md3-surfaceVariant text-md3-onSurfaceVariant rounded-lg p-4 text-left overflow-auto max-h-60 text-xs"
      >
        <p class="mb-2 font-semibold">Лог ошибки:</p>
        <pre class="whitespace-pre-wrap">{{ props.error.stack }}</pre>
      </div>
    </div>
  </div>
</template>
