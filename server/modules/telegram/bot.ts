import type { Context } from 'grammy'
import type { BookingWithAllRelations } from '#server/types/bookingWithIncludes.type'
import { Bot } from 'grammy'

import {
  beautifyDate,
  contactButtons,
  escapeHtml,
  formatBookingMessage,
  formatChildAge,
  parsePhone
} from './format'

interface TourBookingFlightLeg {
  date: string
  flightNumber: string
  departureAirport: string
  arrivalAirport: string
  departureTime: string
  arrivalTime: string
}

function formatFlightDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)

  return match
    ? `${match[3]}.${match[2]}.${match[1]}`
    : value
}

function formatTourFlight(leg: TourBookingFlightLeg) {
  const route = [
    leg.flightNumber,
    formatFlightDate(leg.date),
    `${leg.departureAirport} ${leg.departureTime} → ${leg.arrivalAirport} ${leg.arrivalTime}`
  ]
    .filter(Boolean)
    .join(' · ')

  return escapeHtml(route)
}

export class TelegramService {
  private bot: Bot<Context>
  private authorizedUsers = new Set<number>()

  constructor(private token: string) {
    if (!token)
      throw new Error('TELEGRAM_BOT_TOKEN is required')
    this.bot = new Bot(token)

    this.registerCommands()
  }

  private registerCommands() {
    this.bot.command('start', async (ctx) => {
      const userId = ctx.from?.id
      if (!userId)
        return

      const authUrl = `https://aura-tour-abkhazia.ru/auth-tg/${userId}` // Заменить на прод-домен

      await ctx.reply('👋 Привет! Нажмите кнопку ниже, чтобы авторизоваться:', {
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: '🔐 Авторизоваться',
                url: authUrl
              }
            ]
          ]
        }
      })
    })
  }

  public async start() {
    await this.bot.start()
    await this.bot.api.setMyCommands([
      { command: 'start', description: 'Запустить бота' }
    ])
  }

  public async notifyUserAuthSuccess(userId: number) {
    try {
      await this.bot.api.sendMessage(userId, '✅ Вы успешно авторизовались!')
      this.authorizedUsers.add(userId)
    } catch (err) {
      console.error(`Не удалось уведомить пользователя ${userId}:`, err)
    }
  }

  public async notifyBookingToManager(
    managerTelegramId: number | null,
    managerName: string,
    adminsIDs: number[],
    booking: BookingWithAllRelations
  ) {
    const message = await formatBookingMessage(booking)

    const recipients = new Set<number>()

    if (managerTelegramId !== null) {
      recipients.add(managerTelegramId)
    }

    for (const adminId of adminsIDs) {
      recipients.add(adminId)
    }

    const listingLink
      = booking.sourceType === 'MANUAL'
        ? `https://aura-tour-abkhazia.ru/listing/${booking.listingId}`
        : `https://aura-tour-abkhazia.ru/hotel/${booking.listing.CID}`
    for (const recipientId of recipients) {
      try {
        await this.bot.api.sendMessage(recipientId, message, {
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [
              [
                { text: 'Написать whats up', url: `https://wa.me/${booking.userPhone}` }
              ],
              [
                { text: '🔍 Смотреть объект', url: listingLink }
              ],
              booking.userId
                ? [
                    {
                      text: '👤 Профиль пользователя',
                      url: `https://aura-tour-abkhazia.ru/admin/user/${booking.userId}`
                    }
                  ]
                : []
            ]
          }
        })
      } catch (err) {
        console.error(`Ошибка отправки сообщения пользователю ${recipientId}:`, err)
      }
    }
  }

  public async notifyAdmins(adminsIDs: number[], message: string) {
    const recipients = new Set<number>()
    for (const adminId of adminsIDs) {
      recipients.add(adminId)
    }
    for (const recipientId of recipients) {
      try {
        await this.bot.api.sendMessage(recipientId, message, { parse_mode: 'HTML' })
      } catch (err) {
        console.error(`Ошибка отправки сообщения пользователю ${recipientId}:`, err)
      }
    }
  }

  public async notifyAdminsWithActions(
    adminsIDs: number[],
    message: string,
    replyMarkup: { inline_keyboard: { text: string, url: string }[][] }
  ) {
    const recipients = new Set<number>()
    for (const adminId of adminsIDs) {
      recipients.add(adminId)
    }
    for (const recipientId of recipients) {
      try {
        await this.bot.api.sendMessage(recipientId, message, {
          parse_mode: 'HTML',
          reply_markup: replyMarkup
        })
      } catch (err) {
        console.error(`Ошибка отправки сообщения пользователю ${recipientId}:`, err)
      }
    }
  }

  public async notifyAvailabilitySubmitAdmins(
    adminsIDs: number[],
    data: {
      userName: string
      userPhone: string
      checkIn: string
      checkOut: string
      adults: number
      childrenAges: number[]
      comment: string
    },
    listing: {
      id: number
      title: string
      CID: string | null
      sourceType: 'ALEAN' | 'MANUAL'
    }
  ) {
    const link
      = listing.sourceType === 'ALEAN' && listing.CID
        ? `https://aura-tour-abkhazia.ru/hotel/${listing.CID}`
        : `https://aura-tour-abkhazia.ru/listing/${listing.id}`

    const formattedCheckIn = beautifyDate(new Date(data.checkIn))
    const formattedCheckOut = beautifyDate(new Date(data.checkOut))
    const comment = data.comment.trim() || '—'
    const childrenCount = data.childrenAges.length
    const childrenAgesText = childrenCount > 0
      ? data.childrenAges.join(', ')
      : '—'
    const formattedPhone = parsePhone(data.userPhone)

    const message = [
      '<b>Запрос доступности (Alean)</b>',
      `<b>Объект:</b> <a href="${link}">${escapeHtml(listing.title)}</a>`,
      `<b>Даты:</b> ${formattedCheckIn} - ${formattedCheckOut}`,
      `<b>Взрослые:</b> ${data.adults}`,
      `<b>Дети:</b> ${childrenCount}`,
      `<b>Возраст детей:</b> ${childrenAgesText}`,
      `<b>Имя:</b> ${escapeHtml(data.userName)}`,
      `<b>Телефон:</b> ${escapeHtml(formattedPhone)}`,
      `<b>Комментарий:</b> ${escapeHtml(comment)}`
    ].join('\n')

    await this.notifyAdminsWithActions(adminsIDs, message, contactButtons(data.userPhone))
  }

  public async notifyCallbackSubmitAdmins(
    adminsIDs: number[],
    data: { name: string, phone: string, question: string }
  ) {
    const question = data.question.trim()
    const formattedPhone = parsePhone(data.phone)
    const message = [
      '<b>Новая заявка (обратный звонок)</b>',
      `<b>Имя:</b> ${escapeHtml(data.name)}`,
      `<b>Телефон:</b> ${escapeHtml(formattedPhone)}`,
      `<b>Пожелания:</b> ${question
        ? escapeHtml(question)
        : '—'}`
    ].join('\n')

    await this.notifyAdminsWithActions(adminsIDs, message, contactButtons(data.phone))
  }

  public async notifyAleanTourBookingAdmins(
    adminsIDs: number[],
    data: {
      hotelTitle: string
      hotelCid: string
      roomName: string
      departCityName: string
      checkIn: string
      checkOut: string
      adults: number
      childrenAges: number[]
      totalPrice: number
      contactEmail: string
      contactPhone: string
      flightOutbound: TourBookingFlightLeg | null
      flightInbound: TourBookingFlightLeg | null
      tourists: Array<{
        kind: string
        lastName: string
        firstName: string
        middleName: string | null
      }>
      transfer: { forConnect: string, nameBoard: string, name: string, wishes: string } | null
    }
  ) {
    const link = `https://aura-tour-abkhazia.ru/hotel/${data.hotelCid}`
    const formattedPhone = parsePhone(data.contactPhone)
    const childrenAgesText
      = data.childrenAges.length > 0
        ? data.childrenAges.map(formatChildAge).join(', ')
        : null
    const touristLines = data.tourists.map((tourist, index) => {
      const kind = tourist.kind === 'child'
        ? 'ребёнок'
        : 'взрослый'
      const name = [tourist.lastName, tourist.firstName, tourist.middleName]
        .filter(Boolean)
        .join(' ')

      return `  ${index + 1}. ${escapeHtml(name)} (${kind})`
    })

    const message = [
      '<b>Новая заявка на тур</b>',
      `<b>Объект:</b> <a href="${link}">${escapeHtml(data.hotelTitle)}</a>`,
      `<b>Номер:</b> ${escapeHtml(data.roomName)}`,
      `<b>Даты:</b> ${beautifyDate(new Date(data.checkIn))} — ${beautifyDate(new Date(data.checkOut))}`,
      `<b>Гости:</b> ${data.adults} взр.${childrenAgesText
        ? `, дети ${childrenAgesText}`
        : ''}`,
      `<b>Вылет из:</b> ${escapeHtml(data.departCityName)}`,
      `<b>Стоимость:</b> ${data.totalPrice.toLocaleString('ru-RU')} ₽`,
      data.flightOutbound
        ? `<b>Туда:</b> ${formatTourFlight(data.flightOutbound)}`
        : '',
      data.flightInbound
        ? `<b>Обратно:</b> ${formatTourFlight(data.flightInbound)}`
        : '',
      `<b>Email:</b> ${escapeHtml(data.contactEmail)}`,
      `<b>Телефон:</b> ${escapeHtml(formattedPhone)}`,
      '<b>Туристы:</b>',
      ...touristLines,
      data.transfer
        ? `<b>Трансфер:</b> ${escapeHtml(data.transfer.name)} · ${escapeHtml(parsePhone(data.transfer.forConnect))} / ${escapeHtml(data.transfer.nameBoard)}`
        : '',
      data.transfer?.wishes
        ? `<b>Комментарий к трансферу:</b> ${escapeHtml(data.transfer.wishes)}`
        : ''
    ]
      .filter(Boolean)
      .join('\n')

    await this.notifyAdminsWithActions(adminsIDs, message, contactButtons(data.contactPhone))
  }
}

// Экземпляр singleton
export const telegramService = new TelegramService(
  '7033762910:AAFQ-WgMN4uRWXl_ZQwn6snraEZyI1dR9eg'
)
