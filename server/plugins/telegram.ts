import { telegramService } from '#server/modules/telegram';

export default defineNitroPlugin(() => {
  telegramService.start().catch((err) => {
    console.error('Ошибка запуска Telegram-бота:', err);
  });
});
