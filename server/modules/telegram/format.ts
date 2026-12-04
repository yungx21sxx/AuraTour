import type { BookingWithAllRelations } from '#server/types/bookingWithIncludes.type'
import { parsePhoneNumber } from 'libphonenumber-js'
import { getWordWithProperEnding } from '#shared/utils/wordForms'

export function extraPlacesInfo(
  extraPlacesCount: number,
  extraPlacePrice: number,
  extraPlaceFreeAge: number
) {
  // Если хотя бы одно из полей отсутствует, не отображаем информацию
  if (extraPlacesCount === null || extraPlacePrice === null || extraPlaceFreeAge === null) {
    return null
  }

  let result = `${getWordWithProperEnding(extraPlacesCount, 'дополнительное место')}`

  if (extraPlacePrice > 0) {
    result += ` за ${extraPlacePrice.toLocaleString('ru-RU')} ₽`
  }

  if (extraPlaceFreeAge > 0) {
    result += `, дети до ${getWordWithProperEnding(extraPlaceFreeAge, 'год')} бесплатно`
  }

  return result
}

export function parsePhone(phone: string): string {
  try {
    const parseResult = parsePhoneNumber(phone, 'RU')
    return parseResult
      ? parseResult.formatNational()
      : phone
  } catch {
    return phone
  }
}

export function beautifyDate(date: Date) {
  // const dateOptions = {year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'Europe/Moscow'};
  return new Date(date).toLocaleDateString('ru-RU')
}

export function escapeHtml(text?: string | null): string {
  if (!text)
    return ''
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function phoneForWhatsApp(phone: string): string {
  try {
    const parseResult = parsePhoneNumber(phone, 'RU')
    if (parseResult)
      return parseResult.number.replace('+', '')
  } catch {
    return phone.replace(/\D/g, '')
  }
  return phone.replace(/\D/g, '')
}

export function phoneForTel(phone: string): string {
  try {
    const parseResult = parsePhoneNumber(phone, 'RU')
    if (parseResult)
      return parseResult.number
  } catch {
    const digits = phone.replace(/[^\d+]/g, '')
    return digits.startsWith('+')
      ? digits
      : `+${digits}`
  }
  const digits = phone.replace(/[^\d+]/g, '')
  return digits.startsWith('+')
    ? digits
    : `+${digits}`
}

export function contactButtons(phone: string) {
  const waPhone = phoneForWhatsApp(phone)
  const telPhone = phoneForTel(phone)
  const callLink = `https://t.me/share/url?url=${encodeURIComponent(`tel:${telPhone}`)}`
  return {
    inline_keyboard: [
      [
        { text: 'Написать в WhatsApp', url: `https://wa.me/${waPhone}` }
      ]
    ]
  }
}

export function formatChildAge(age: number): string {
  // Правильное склонение для возраста
  if (age % 10 === 1 && age % 100 !== 11) {
    return `${age} год`
  } else if ([2, 3, 4].includes(age % 10) && ![12, 13, 14].includes(age % 100)) {
    return `${age} года`
  } else {
    return `${age} лет`
  }
}

export async function formatBookingMessage(booking: BookingWithAllRelations): Promise<string> {
  const parsedPhone = parsePhone(booking.userPhone)
  const isAlean = booking.sourceType === 'ALEAN'
  const listingLink = isAlean
    ? `https://aura-tour-abkhazia.ru/hotel/${booking.listing.CID}`
    : `https://aura-tour-abkhazia.ru/listing/${booking.listingId}`

  const messageParts = [
    `<b>Новое бронирование!</b>`,
    `${listingLink}`, // OG-превью
    ``,
    `<b>Тип объекта:</b> ${isAlean ? 'Alean' : 'Наш'}`,
    `<b>Объект:</b> <a href="${listingLink}">Смотреть на сайте</a>`,
    `<b>Менеджер:</b> ${booking.managedBy?.name ?? '—'}`,
    `<b>Дата заезда:</b> ${beautifyDate(booking.checkIn)}`,
    `<b>Дата выезда:</b> ${beautifyDate(booking.checkOut)}`,
    booking.roomId || booking.aleanRoomId
      ? `<b>Номер:</b> ${booking.room ? booking.room.name : booking.aleanRoom?.RoomCategoryName}`
      : '',
    `<b>Взрослые:</b> ${booking.adults}`
  ]

  // Добавляем информацию о детях с возрастами
  if (booking.childrens > 0 && booking.childrenAges) {
    messageParts.push(`<b>Дети:</b> ${booking.childrens}`)

    const childrenAges = JSON.parse(booking.childrenAges as string) as number[]

    // Если есть информация о возрастах детей
    if (childrenAges.length > 0) {
      const formattedAges = childrenAges.map(age => formatChildAge(age)).join(', ')
      messageParts.push(`<b>Возраст детей:</b> ${formattedAges}`)
    }
  }

  // Добавляем информацию о контактах
  messageParts.push(
    `<b>Имя:</b> ${booking.userName}`,
    `<b>Фамилия:</b> ${booking.userSurname}`,
    booking.userPatronymic
      ? `<b>Отчество:</b> ${booking.userPatronymic}`
      : '',
    `<b>Телефон:</b> ${parsedPhone}`,
    booking.userEmail
      ? `<b>Email:</b> ${booking.userEmail}`
      : ''
  )

  // Добавляем информацию о дополнительных гостях только для Alean
  if (isAlean && booking.guests && booking.guests.length > 0) {
    messageParts.push(`<b>Дополнительные гости:</b>`)
    booking.guests.forEach((guest, index) => {
      const guestName = [guest.name, guest.surname, guest.patronymic].filter(Boolean).join(' ')
      messageParts.push(`  • ${guestName}`)
    })
  }

  // Добавляем информацию о комментарии и трансфере
  messageParts.push(
    `<b>Комментарий:</b> ${booking.comment || '—'}`,
    `<b>Трансфер:</b> ${booking.transfer ? 'Да' : 'Нет'}`,
    booking.transferComment
      ? `<b>Комментарий к трансферу:</b> ${booking.transferComment}`
      : ''
  )

  // Добавляем информацию о пакете услуг только для Alean
  if (isAlean && booking.aleanBookingPacket) {
    messageParts.push(`<b>Пакет услуг:</b>`)
    messageParts.push(`  • <b>Название:</b> ${booking.aleanBookingPacket.packetName}`)
    messageParts.push(`  • <b>Размещение:</b> ${booking.aleanBookingPacket.placingName}`)
    messageParts.push(`  • <b>Цена за ночь:</b> ${booking.aleanBookingPacket.dailyPrice}₽`)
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
    }`
  )

  return messageParts.filter(Boolean).join('\n')
}
