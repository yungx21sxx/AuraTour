import type { BookingWithAllRelations } from '#shared/types/server/bookingWithIncludes.type';
import type { Context } from 'grammy';
import { Bot } from 'grammy';
import { parsePhoneNumber } from 'libphonenumber-js';
import { getWordWithProperEnding } from '~/modules/Listing/utils/stringTransformers';

export class TelegramService {
  private bot: Bot<Context>;
  private authorizedUsers = new Set<number>();

  constructor(private token: string) {
    if (!token) throw new Error('TELEGRAM_BOT_TOKEN is required');
    this.bot = new Bot(token);

    this.registerCommands();
  }

  extraPlacesInfo(extraPlacesCount: number, extraPlacePrice: number, extraPlaceFreeAge: number) {
    // Если хотя бы одно из полей отсутствует, не отображаем информацию
    if (extraPlacesCount === null || extraPlacePrice === null || extraPlaceFreeAge === null) {
      return null;
    }

    let result = `${getWordWithProperEnding(extraPlacesCount, 'дополнительное место')}`;

    if (extraPlacePrice > 0) {
      result += ` за ${extraPlacePrice.toLocaleString('ru-RU')} ₽`;
    }

    if (extraPlaceFreeAge > 0) {
      result += `, дети до ${getWordWithProperEnding(extraPlaceFreeAge, 'год')} бесплатно`;
    }

    return result;
  }

  private parsePhone(phone: string): string {
    try {
      const parseResult = parsePhoneNumber(phone, 'RU');
      return parseResult ? parseResult.formatNational() : phone;
    } catch {
      return phone;
    }
  }

  private beautifyDate(date: Date) {
    // const dateOptions = {year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'Europe/Moscow'};
    return new Date(date).toLocaleDateString('ru-RU');
  }

  private escape(text?: string | null): string {
    if (!text) return '';
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  private phoneForWhatsApp(phone: string): string {
    try {
      const parseResult = parsePhoneNumber(phone, 'RU');
      if (parseResult) return parseResult.number.replace('+', '');
    } catch {
      return phone.replace(/\D/g, '');
    }
    return phone.replace(/\D/g, '');
  }

  private phoneForTel(phone: string): string {
    try {
      const parseResult = parsePhoneNumber(phone, 'RU');
      if (parseResult) return parseResult.number;
    } catch {
      const digits = phone.replace(/[^\d+]/g, '');
      return digits.startsWith('+') ? digits : `+${digits}`;
    }
    const digits = phone.replace(/[^\d+]/g, '');
    return digits.startsWith('+') ? digits : `+${digits}`;
  }

  private contactButtons(phone: string) {
    const waPhone = this.phoneForWhatsApp(phone);
    const telPhone = this.phoneForTel(phone);
    const callLink = `https://t.me/share/url?url=${encodeURIComponent(`tel:${telPhone}`)}`;
    return {
      inline_keyboard: [[{ text: 'Написать в WhatsApp', url: `https://wa.me/${waPhone}` }]],
    };
  }

  private formatChildAge(age: number): string {
    // Правильное склонение для возраста
    if (age % 10 === 1 && age % 100 !== 11) {
      return `${age} год`;
    } else if ([2, 3, 4].includes(age % 10) && ![12, 13, 14].includes(age % 100)) {
      return `${age} года`;
    } else {
      return `${age} лет`;
    }
  }

  public async formatBookingMessage(booking: BookingWithAllRelations): Promise<string> {
    const parsedPhone = this.parsePhone(booking.userPhone);
    const isAlean = booking.sourceType === 'ALEAN';
    const listingLink = isAlean
      ? `https://aura-tour-abkhazia.ru/hotel/${booking.listing.CID}`
      : `https://aura-tour-abkhazia.ru/listing/${booking.listingId}`;

    const messageParts = [
      `<b>Новое бронирование!</b>`,
      `${listingLink}`, // OG-превью
      ``,
      `<b>Тип объекта:</b> ${isAlean ? 'Alean' : 'Наш'}`,
      `<b>Объект:</b> <a href="${listingLink}">Смотреть на сайте</a>`,
      `<b>Менеджер:</b> ${booking.managedBy?.name ?? '—'}`,
      `<b>Дата заезда:</b> ${this.beautifyDate(booking.checkIn)}`,
      `<b>Дата выезда:</b> ${this.beautifyDate(booking.checkOut)}`,
      booking.roomId || booking.aleanRoomId
        ? `<b>Номер:</b> ${booking.room ? booking.room.name : booking.aleanRoom?.RoomCategoryName}`
        : '',
      `<b>Взрослые:</b> ${booking.adults}`,
    ];

    // Добавляем информацию о детях с возрастами
    if (booking.childrens > 0 && booking.childrenAges) {
      messageParts.push(`<b>Дети:</b> ${booking.childrens}`);

      const childrenAges = JSON.parse(booking.childrenAges as string) as number[];

      // Если есть информация о возрастах детей
      if (childrenAges.length > 0) {
        const formattedAges = childrenAges.map((age) => this.formatChildAge(age)).join(', ');
        messageParts.push(`<b>Возраст детей:</b> ${formattedAges}`);
      }
    }

    // Добавляем информацию о контактах
    messageParts.push(
      `<b>Имя:</b> ${booking.userName}`,
      `<b>Фамилия:</b> ${booking.userSurname}`,
      `<b>Телефон:</b> ${parsedPhone}`,
      booking.userEmail ? `<b>Email:</b> ${booking.userEmail}` : '',
    );

    // Добавляем информацию о дополнительных гостях только для Alean
    if (isAlean && booking.guests && booking.guests.length > 0) {
      messageParts.push(`<b>Дополнительные гости:</b>`);
      booking.guests.forEach((guest, index) => {
        messageParts.push(`  • ${guest.name} ${guest.surname}`);
      });
    }

    // Добавляем информацию о комментарии и трансфере
    messageParts.push(
      `<b>Комментарий:</b> ${booking.comment || '—'}`,
      `<b>Трансфер:</b> ${booking.transfer ? 'Да' : 'Нет'}`,
      booking.transferComment ? `<b>Комментарий к трансферу:</b> ${booking.transferComment}` : '',
    );

    // Добавляем информацию о пакете услуг только для Alean
    if (isAlean && booking.aleanBookingPacket) {
      messageParts.push(`<b>Пакет услуг:</b>`);
      messageParts.push(`  • <b>Название:</b> ${booking.aleanBookingPacket.packetName}`);
      messageParts.push(`  • <b>Размещение:</b> ${booking.aleanBookingPacket.placingName}`);
      messageParts.push(`  • <b>Цена за ночь:</b> ${booking.aleanBookingPacket.dailyPrice}₽`);
    }

    // Добавляем информацию о ценах и статусе
    messageParts.push(
      `<b>Цена:</b> ${booking.totalPrice}₽`,
      `<b>Предоплата:</b> ${booking.prepay}₽`,
      `<b>Статус:</b> ${
        booking.status === 'PENDING'
          ? '🕓 Ожидает подтверждения'
          : booking.status === 'CONFIRMED'
            ? '✅ Подтверждено'
            : booking.status === 'CANCELLED'
              ? '❌ Отменено'
              : '🏁 Завершено'
      }`,
    );

    return messageParts.filter(Boolean).join('\n');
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
    const message = await this.formatBookingMessage(booking);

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

    const formattedCheckIn = this.beautifyDate(new Date(data.checkIn));
    const formattedCheckOut = this.beautifyDate(new Date(data.checkOut));
    const comment = data.comment.trim() || '—';
    const childrenCount = data.childrenAges.length;
    const childrenAgesText = childrenCount > 0 ? data.childrenAges.join(', ') : '—';
    const formattedPhone = this.parsePhone(data.userPhone);

    const message = [
      '<b>Запрос доступности (Alean)</b>',
      `<b>Объект:</b> <a href="${link}">${this.escape(listing.title)}</a>`,
      `<b>Даты:</b> ${formattedCheckIn} - ${formattedCheckOut}`,
      `<b>Взрослые:</b> ${data.adults}`,
      `<b>Дети:</b> ${childrenCount}`,
      `<b>Возраст детей:</b> ${childrenAgesText}`,
      `<b>Имя:</b> ${this.escape(data.userName)}`,
      `<b>Телефон:</b> ${this.escape(formattedPhone)}`,
      `<b>Комментарий:</b> ${this.escape(comment)}`,
    ].join('\n');

    await this.notifyAdminsWithActions(adminsIDs, message, this.contactButtons(data.userPhone));
  }

  public async notifyCallbackSubmitAdmins(
    adminsIDs: number[],
    data: { name: string; phone: string; question: string },
  ) {
    const question = data.question.trim();
    const formattedPhone = this.parsePhone(data.phone);
    const message = [
      '<b>Новая заявка (обратный звонок)</b>',
      `<b>Имя:</b> ${this.escape(data.name)}`,
      `<b>Телефон:</b> ${this.escape(formattedPhone)}`,
      `<b>Пожелания:</b> ${question ? this.escape(question) : '—'}`,
    ].join('\n');

    await this.notifyAdminsWithActions(adminsIDs, message, this.contactButtons(data.phone));
  }
}

// Экземпляр singleton
export const telegramService = new TelegramService(
  '7033762910:AAFQ-WgMN4uRWXl_ZQwn6snraEZyI1dR9eg',
);
