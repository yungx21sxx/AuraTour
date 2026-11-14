import type { BookingWithAllRelations } from '#server/types/bookingWithIncludes.type';
import type { Context } from 'grammy';
import { Bot } from 'grammy';

import {
  beautifyDate,
  contactButtons,
  escapeHtml,
  formatBookingMessage,
  parsePhone,
} from './format';

export class TelegramService {
  private bot: Bot<Context>;
  private authorizedUsers = new Set<number>();

  constructor(private token: string) {
    if (!token) throw new Error('TELEGRAM_BOT_TOKEN is required');
    this.bot = new Bot(token);

    this.registerCommands();
  }
  private registerCommands() {
    this.bot.command('start', async (ctx) => {
      const userId = ctx.from?.id;
      if (!userId) return;

      const authUrl = `https://aura-tour-abkhazia.ru/auth-tg/${userId}`; // Заменить на прод-домен

      await ctx.reply('👋 Привет! Нажмите кнопку ниже, чтобы авторизоваться:', {
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: '🔐 Авторизоваться',
                url: authUrl,
              },
            ],
          ],
        },
      });
    });
  }

  public async start() {
    await this.bot.start();
    await this.bot.api.setMyCommands([{ command: 'start', description: 'Запустить бота' }]);
  }

  public async notifyUserAuthSuccess(userId: number) {
    try {
      await this.bot.api.sendMessage(userId, '✅ Вы успешно авторизовались!');
      this.authorizedUsers.add(userId);
    } catch (err) {
      console.error(`Не удалось уведомить пользователя ${userId}:`, err);
    }
  }

  public async notifyBookingToManager(
    managerTelegramId: number | null,
    managerName: string,
    adminsIDs: number[],
    booking: BookingWithAllRelations,
  ) {
    const message = await formatBookingMessage(booking);

    const recipients = new Set<number>();

    if (managerTelegramId !== null) {
      recipients.add(managerTelegramId);
    }

    for (const adminId of adminsIDs) {
      recipients.add(adminId);
    }

    const listingLink =
      booking.sourceType === 'MANUAL'
        ? `https://aura-tour-abkhazia.ru/listing/${booking.listingId}`
        : `https://aura-tour-abkhazia.ru/hotel/${booking.listing.CID}`;
    for (const recipientId of recipients) {
      try {
        await this.bot.api.sendMessage(recipientId, message, {
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [
              [{ text: 'Написать whats up', url: `https://wa.me/${booking.userPhone}` }],
              [{ text: '🔍 Смотреть объект', url: listingLink }],
              booking.userId
                ? [
                    {
                      text: '👤 Профиль пользователя',
                      url: `https://aura-tour-abkhazia.ru/admin/user/${booking.userId}`,
                    },
                  ]
                : [],
            ],
          },
        });
      } catch (err) {
        console.error(`Ошибка отправки сообщения пользователю ${recipientId}:`, err);
      }
    }
  }

  public async notifyAdmins(adminsIDs: number[], message: string) {
    const recipients = new Set<number>();
    for (const adminId of adminsIDs) {
      recipients.add(adminId);
    }
    for (const recipientId of recipients) {
      try {
        await this.bot.api.sendMessage(recipientId, message, { parse_mode: 'HTML' });
      } catch (err) {
        console.error(`Ошибка отправки сообщения пользователю ${recipientId}:`, err);
      }
    }
  }

  public async notifyAdminsWithActions(
    adminsIDs: number[],
    message: string,
    replyMarkup: { inline_keyboard: { text: string; url: string }[][] },
  ) {
    const recipients = new Set<number>();
    for (const adminId of adminsIDs) {
      recipients.add(adminId);
    }
    for (const recipientId of recipients) {
      try {
        await this.bot.api.sendMessage(recipientId, message, {
          parse_mode: 'HTML',
          reply_markup: replyMarkup,
        });
      } catch (err) {
        console.error(`Ошибка отправки сообщения пользователю ${recipientId}:`, err);
      }
    }
  }

  public async notifyAvailabilitySubmitAdmins(
    adminsIDs: number[],
    data: {
      userName: string;
      userPhone: string;
      checkIn: string;
      checkOut: string;
      adults: number;
      childrenAges: number[];
      comment: string;
    },
    listing: {
      id: number;
      title: string;
      CID: string | null;
      sourceType: 'ALEAN' | 'MANUAL';
    },
  ) {
    const link =
      listing.sourceType === 'ALEAN' && listing.CID
        ? `https://aura-tour-abkhazia.ru/hotel/${listing.CID}`
        : `https://aura-tour-abkhazia.ru/listing/${listing.id}`;

    const formattedCheckIn = beautifyDate(new Date(data.checkIn));
    const formattedCheckOut = beautifyDate(new Date(data.checkOut));
    const comment = data.comment.trim() || '—';
    const childrenCount = data.childrenAges.length;
    const childrenAgesText = childrenCount > 0 ? data.childrenAges.join(', ') : '—';
    const formattedPhone = parsePhone(data.userPhone);

    const message = [
      '<b>Запрос доступности (Alean)</b>',
      `<b>Объект:</b> <a href="${link}">${escapeHtml(listing.title)}</a>`,
      `<b>Даты:</b> ${formattedCheckIn} - ${formattedCheckOut}`,
      `<b>Взрослые:</b> ${data.adults}`,
      `<b>Дети:</b> ${childrenCount}`,
      `<b>Возраст детей:</b> ${childrenAgesText}`,
      `<b>Имя:</b> ${escapeHtml(data.userName)}`,
      `<b>Телефон:</b> ${escapeHtml(formattedPhone)}`,
      `<b>Комментарий:</b> ${escapeHtml(comment)}`,
    ].join('\n');

    await this.notifyAdminsWithActions(adminsIDs, message, contactButtons(data.userPhone));
  }

  public async notifyCallbackSubmitAdmins(
    adminsIDs: number[],
    data: { name: string; phone: string; question: string },
  ) {
    const question = data.question.trim();
    const formattedPhone = parsePhone(data.phone);
    const message = [
      '<b>Новая заявка (обратный звонок)</b>',
      `<b>Имя:</b> ${escapeHtml(data.name)}`,
      `<b>Телефон:</b> ${escapeHtml(formattedPhone)}`,
      `<b>Пожелания:</b> ${question ? escapeHtml(question) : '—'}`,
    ].join('\n');

    await this.notifyAdminsWithActions(adminsIDs, message, contactButtons(data.phone));
  }
}

// Экземпляр singleton
export const telegramService = new TelegramService(
  '7033762910:AAFQ-WgMN4uRWXl_ZQwn6snraEZyI1dR9eg',
);
