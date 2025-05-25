import { Bot, Context } from "grammy"
import {BookingCreateDTO} from "~~/types/dto.types";
import {parsePhoneNumber} from "libphonenumber-js";
import {Booking, Listing, ManualListingData} from "@prisma/client";
import {BookingWithAllRelations} from "#shared/types/server/bookingWithIncludes.type";
import {getWordWithProperEnding} from "~/modules/Listing/utils/stringTransformers";


export class TelegramService {
    private bot: Bot<Context>
    private authorizedUsers = new Set<number>()

    constructor(private token: string) {
        if (!token) throw new Error("TELEGRAM_BOT_TOKEN is required")
        this.bot = new Bot(token)

        this.registerCommands()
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
            const parseResult = parsePhoneNumber(phone, "RU");
            return parseResult ? parseResult.formatNational() : phone;
        } catch (e) {
            return phone
        }
    }

    private beautifyDate(date: Date) {
        // const dateOptions = {year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'Europe/Moscow'};
        return new Date(date).toLocaleDateString('ru-RU');
    }

    private escape(text?: string | null): string {
        if (!text) return ""
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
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
        const parsedPhone = this.parsePhone(booking.userPhone)
        const isAlean = booking.sourceType === 'ALEAN';
        const listingLink = isAlean ? `https://aura-tour-abkhazia.ru/hotel/${booking.listing.CID}` : `https://aura-tour-abkhazia.ru/listing/${booking.listingId}`

        const messageParts = [
            `<b>Новое бронирование!</b>`,
            `${listingLink}`, // OG-превью
            ``,
            `<b>Тип объекта:</b> ${isAlean ? 'Alean' : 'Наш'}`,
            `<b>Объект:</b> <a href="${listingLink}">Смотреть на сайте</a>`,
            `<b>Менеджер:</b> ${booking?.managedBy.name}`,
            `<b>Дата заезда:</b> ${this.beautifyDate(booking.checkIn)}`,
            `<b>Дата выезда:</b> ${this.beautifyDate(booking.checkOut)}`,
            (booking.roomId || booking.aleanRoomId) ? `<b>Номер:</b> ${booking.room ? booking.room.name : booking.aleanRoom?.RoomCategoryName}` : '',
            `<b>Взрослые:</b> ${booking.adults}`,
        ]
        
        // Добавляем информацию о детях с возрастами
        if (booking.childrens > 0 && booking.childrenAges) {
            messageParts.push(`<b>Дети:</b> ${booking.childrens}`);

            const childrenAges = JSON.parse(booking.childrenAges as string) as number[];
        
            // Если есть информация о возрастах детей
            if (childrenAges.length > 0) {
                const formattedAges = childrenAges
                    .map(age => this.formatChildAge(age))
                    .join(', ');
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
            booking.transferComment ? `<b>Комментарий к трансферу:</b> ${booking.transferComment}` : ''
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
            `<b>Статус:</b> ${booking.status === 'PENDING' ? '🕓 Ожидает подтверждения' :
                booking.status === 'CONFIRMED' ? '✅ Подтверждено' :
                    booking.status === 'CANCELLED' ? '❌ Отменено' :
                        '🏁 Завершено'}`
        );
        
        return messageParts.filter(Boolean).join('\n');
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

    public async notifyBookingToManager(managerTelegramId: number | null, managerName: string, adminsIDs: number[], booking: BookingWithAllRelations) {
        const message = await this.formatBookingMessage(booking)

        const recipients = new Set<number>()

        if (managerTelegramId !== null) {
            recipients.add(managerTelegramId)
        }

        for (const adminId of adminsIDs) {
            recipients.add(adminId)
        }

        const listingLink = booking.sourceType === 'MANUAL' ? `https://aura-tour-abkhazia.ru/listing/${booking.listingId}` : `https://aura-tour-abkhazia.ru/hotel/${booking.listing.CID}`
        for (const recipientId of recipients) {
            try {
                await this.bot.api.sendMessage(recipientId, message, {
                    parse_mode: "HTML",
                    reply_markup: {
                        inline_keyboard: [
                            [
                                {text: "Написать whats up", url: `https://wa.me/${booking.userPhone}`}
                            ],
                            [
                                { text: "🔍 Смотреть объект", url: listingLink }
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