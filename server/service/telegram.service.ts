import { Bot, Context } from "grammy"
import {BookingCreateDTO} from "~~/types/dto.types";
import {parsePhoneNumber} from "libphonenumber-js";


export class TelegramService {
    private bot: Bot<Context>
    private authorizedUsers = new Set<number>()

    constructor(private token: string) {
        if (!token) throw new Error("TELEGRAM_BOT_TOKEN is required")
        this.bot = new Bot(token)

        this.registerCommands()
    }

    private parsePhone(phone: string): string {
        try {
            const parseResult = parsePhoneNumber(phone, "RU");
            return parseResult ? parseResult.formatNational() : phone;
        } catch (e) {
            return phone
        }
    }

    private beautifyDate(date: Date) {
        const dateOptions = {year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'Europe/Moscow'};
        return new Date(date).toLocaleDateString('ru-RU', dateOptions);
    }

    private escape(text?: string | null): string {
        if (!text) return ""
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
    }

    public async formatBookingMessage(booking: BookingCreateDTO, managerName: string): Promise<string> {
        const parsedPhone = this.parsePhone(booking.userPhone)

        const listingUrl = `https://aura-tour-abkhazia.ru/listing/${booking.listingId}` // подставь свою ссылку

        const messageParts = [
            `<b>Новое бронирование!</b>`,
            `${listingUrl}`, // OG-превью
            ``,
            `<b>Объект:</b> <a href="${listingUrl}">Смотреть на сайте</a>`,
            `<b>Менеджер:</b> ${managerName}`,
            `<b>Дата заезда:</b> ${this.beautifyDate(booking.checkIn)}`,
            `<b>Дата выезда:</b> ${this.beautifyDate(booking.checkOut)}`,
            `<b>Взрослые:</b> ${booking.adults}`,
            `<b>Дети:</b> ${booking.childrens}`,
            `<b>Имя:</b> ${booking.userName}`,
            `<b>Фамилия:</b> ${booking.userSurname}`,
            `<b>Телефон:</b> ${parsedPhone}`,
            booking.userEmail ? `<b>Email:</b> ${booking.userEmail}` : '',
            `<b>Комментарий:</b> ${booking.comment || '—'}`,
            `<b>Трансфер:</b> ${booking.transfer ? 'Да' : 'Нет'}`,
            booking.transferComment ? `<b>Комментарий к трансферу:</b> ${booking.transferComment}` : '',
            `<b>Цена:</b> ${booking.totalPrice}₽`,
            `<b>Предоплата:</b> ${booking.prepay}₽`,
            `<b>Статус:</b> ${booking.status === 'PENDING' ? '🕓 Ожидает подтверждения' :
                booking.status === 'CONFIRMED' ? '✅ Подтверждено' :
                    booking.status === 'CANCELLED' ? '❌ Отменено' :
                        '🏁 Завершено'}`
        ]

        return messageParts.filter(Boolean).join('\n')
    }

    private registerCommands() {

        this.bot.command("start", async (ctx) => {
            const userId = ctx.from?.id
            if (!userId) return

            const authUrl = `https://aura-tour-abkhazia.ru/auth-tg/${userId}` // Заменить на прод-домен

            await ctx.reply("👋 Привет! Нажмите кнопку ниже, чтобы авторизоваться:", {
                reply_markup: {
                    inline_keyboard: [
                        [
                            {
                                text: "🔐 Авторизоваться",
                                url: authUrl
                            }
                        ]
                    ]
                }
            })
        })
    }

    public async start() {
        await this.bot.start();
        await this.bot.api.setMyCommands([
            { command: "start", description: "Запустить бота" },
        ]);
    }

    public async notifyUserAuthSuccess(userId: number) {
        try {
            await this.bot.api.sendMessage(userId, "✅ Вы успешно авторизовались!")
            this.authorizedUsers.add(userId)
        } catch (err) {
            console.error(`Не удалось уведомить пользователя ${userId}:`, err)
        }
    }

    public async notifyBookingToManager(managerTelegramId: number | null, managerName: string, adminsIDs: number[], booking: BookingCreateDTO) {
        const message = await this.formatBookingMessage(booking, managerName)

        const recipients = new Set<number>()

        if (managerTelegramId !== null && this.authorizedUsers.has(managerTelegramId)) {
            recipients.add(managerTelegramId)
        }

        for (const adminId of adminsIDs) {
            recipients.add(adminId)
        }

        for (const recipientId of recipients) {
            try {
                await this.bot.api.sendMessage(recipientId, message, {
                    parse_mode: "HTML",
                    reply_markup: {
                        inline_keyboard: [
                            [
                                { text: "🔍 Смотреть объект", url: `https://aura-tour-abkhazia.ru/listing/${booking.listingId}` }
                            ],
                            booking.userId ? [
                                { text: "👤 Профиль пользователя", url: `https://aura-tour-abkhazia.ru/admin/user/${booking.userId}` }
                            ] : []
                        ]
                    }
                })
            } catch (err) {
                console.error(`Ошибка отправки сообщения пользователю ${recipientId}:`, err)
            }
        }
    }
}

// Экземпляр singleton
export const telegramService = new TelegramService('7033762910:AAFQ-WgMN4uRWXl_ZQwn6snraEZyI1dR9eg')