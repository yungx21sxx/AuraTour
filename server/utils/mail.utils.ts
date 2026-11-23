import nodemailer from 'nodemailer';
import { prisma } from '#server/db/prisma';
import type { Booking, Listing } from '~~/prisma/generated/client';
import type { BookingWithAllRelations } from '#server/types/bookingWithIncludes.type';

const logoSVG = '<img src="https://aura-tour-abkhazia.ru/logo.png" alt="Аура Тур Абхазия" />';
function beautifyDate(dateInput: Date): string {
  const date = new Date(dateInput);
  const now = new Date();
  const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
    month: 'short',
    day: 'numeric',
    year: now.getFullYear() === date.getFullYear() ? undefined : 'numeric',
  });
  return dateFormatter.format(date).replace('.', '');
}

function formatChildAge(age: number): string {
  // Правильное склонение для возраста
  if (age % 10 === 1 && age % 100 !== 11) {
    return `${age} год`;
  } else if ([2, 3, 4].includes(age % 10) && ![12, 13, 14].includes(age % 100)) {
    return `${age} года`;
  } else {
    return `${age} лет`;
  }
}

export async function sendBookingVoucherEmail(booking: BookingWithAllRelations) {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    host: 'smtp.gmail.com',
    port: 465,
    auth: {
      user: 'aura.tour.abkhazia@gmail.com',
      pass: 'opyc advt eszx arql',
    },
  });

  // Используем явное форматирование даты с указанием локали и опций для предотвращения смещения даты
  const dateOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    timeZone: 'Europe/Moscow',
  };
  const formattedCheckIn = new Date(booking.checkIn).toLocaleDateString('ru-RU', dateOptions);
  const formattedCheckOut = new Date(booking.checkOut).toLocaleDateString('ru-RU', dateOptions);

  const isAlean = booking.sourceType === 'ALEAN';
  const listingLink = isAlean
    ? `https://aura-tour-abkhazia.ru/hotel/${booking.listing.CID}`
    : `https://aura-tour-abkhazia.ru/listing/${booking.listingId}`;

  // Создаем массив деталей бронирования
  const bookingDetails = [
    `<p style="color: #555555; margin: 5px 0;"><strong>Ссылка:</strong> <a href="${listingLink}">Смотреть на сайте</a></p>`,
    `<p style="color: #555555; margin: 5px 0;"><strong>Объект:</strong> ${booking.listing.title}</p>`,
    `<p style="color: #555555; margin: 5px 0;"><strong>Дата заезда:</strong> ${formattedCheckIn}</p>`,
    `<p style="color: #555555; margin: 5px 0;"><strong>Дата выезда:</strong> ${formattedCheckOut}</p>`,
    booking.roomId || booking.aleanRoomId
      ? `<p style="color: #555555; margin: 5px 0;"><strong>Номер:</strong> ${booking.room ? booking.room.name : booking.aleanRoom?.RoomCategoryName}</p>`
      : '',
    `<p style="color: #555555; margin: 5px 0;"><strong>Взрослые:</strong> ${booking.adults}</p>`,
  ];

  // Добавляем информацию о детях с возрастами
  if (booking.childrens > 0 && booking.childrenAges) {
    bookingDetails.push(
      `<p style="color: #555555; margin: 5px 0;"><strong>Дети:</strong> ${booking.childrens}</p>`,
    );

    const childrenAges = JSON.parse(booking.childrenAges as string) as number[];

    // Если есть информация о возрастах детей
    if (childrenAges.length > 0) {
      const formattedAges = childrenAges.map((age) => formatChildAge(age)).join(', ');
      bookingDetails.push(
        `<p style="color: #555555; margin: 5px 0;"><strong>Возраст детей:</strong> ${formattedAges}</p>`,
      );
    }
  }

  // Добавляем информацию о контактах
  bookingDetails.push(
    `<p style="color: #555555; margin: 5px 0;"><strong>Имя:</strong> ${booking.userName}</p>`,
    `<p style="color: #555555; margin: 5px 0;"><strong>Фамилия:</strong> ${booking.userSurname}</p>`,
    booking.userPatronymic
      ? `<p style="color: #555555; margin: 5px 0;"><strong>Отчество:</strong> ${booking.userPatronymic}</p>`
      : '',
    `<p style="color: #555555; margin: 5px 0;"><strong>Телефон:</strong> ${booking.userPhone}</p>`,
    booking.userEmail
      ? `<p style="color: #555555; margin: 5px 0;"><strong>Email:</strong> ${booking.userEmail}</p>`
      : '',
  );

  // Добавляем информацию о дополнительных гостях только для Alean
  if (isAlean && booking.guests && booking.guests.length > 0) {
    bookingDetails.push(
      `<p style="color: #555555; margin: 5px 0;"><strong>Дополнительные гости:</strong></p>`,
    );
    booking.guests.forEach((guest) => {
      const guestName = [guest.name, guest.surname, guest.patronymic].filter(Boolean).join(' ');
      bookingDetails.push(
        `<p style="color: #555555; margin: 5px 0; padding-left: 15px;">• ${guestName}</p>`,
      );
    });
  }

  // Добавляем информацию о комментарии и трансфере
  bookingDetails.push(
    `<p style="color: #555555; margin: 5px 0;"><strong>Комментарий:</strong> ${booking.comment || '—'}</p>`,
    `<p style="color: #555555; margin: 5px 0;"><strong>Трансфер:</strong> ${booking.transfer ? 'Да' : 'Нет'}</p>`,
    booking.transferComment
      ? `<p style="color: #555555; margin: 5px 0;"><strong>Комментарий к трансферу:</strong> ${booking.transferComment}</p>`
      : '',
  );

  // Добавляем информацию о пакете услуг только для Alean
  if (isAlean && booking.aleanBookingPacket) {
    bookingDetails.push(
      `<p style="color: #555555; margin: 5px 0;"><strong>Пакет услуг:</strong></p>`,
    );
    bookingDetails.push(
      `<p style="color: #555555; margin: 5px 0; padding-left: 15px;">• <strong>Название:</strong> ${booking.aleanBookingPacket.packetName}</p>`,
    );
    bookingDetails.push(
      `<p style="color: #555555; margin: 5px 0; padding-left: 15px;">• <strong>Размещение:</strong> ${booking.aleanBookingPacket.placingName}</p>`,
    );
    bookingDetails.push(
      `<p style="color: #555555; margin: 5px 0; padding-left: 15px;">• <strong>Цена за ночь:</strong> ${booking.aleanBookingPacket.dailyPrice}₽</p>`,
    );
    bookingDetails.push(
      `<p style="color: #555555; margin: 5px 0; padding-left: 15px;">• <strong>Количество ночей:</strong> ${booking.aleanBookingPacket.nightsCount}</p>`,
    );
    bookingDetails.push(
      `<p style="color: #555555; margin: 5px 0; padding-left: 15px;">• <strong>Общая стоимость:</strong> ${booking.aleanBookingPacket.totalPrice}₽</p>`,
    );
  }

  // Добавляем информацию о ценах и статусе
  bookingDetails.push(
    `<p style="color: #555555; margin: 5px 0;"><strong>Цена:</strong> ${booking.totalPrice}₽</p>`,
    `<p style="color: #555555; margin: 5px 0;"><strong>Предоплата:</strong> ${booking.prepay}₽</p>`,
    `<p style="color: #555555; margin: 5px 0;"><strong>Статус:</strong> ${
      booking.status === 'PENDING'
        ? '🕓 Ожидает подтверждения'
        : booking.status === 'CONFIRMED'
          ? '✅ Подтверждено'
          : booking.status === 'CANCELLED'
            ? '❌ Отменено'
            : '🏁 Завершено'
    }</p>`,
  );

  const htmlContent = `
    <div style="font-family: Arial, sans-serif;">
      <div style="max-width: 600px; margin: auto; background-color: #ffffff; padding: 20px; border-radius: 8px;">
       <div>
              ${logoSVG}
        </div>
        <h2 style="color: #333333;">Ваш ваучер бронирования</h2>
        <p style="color: #555555;">
          Здравствуйте, ${booking.userName} ${booking.userSurname}!
        </p>
        <p style="color: #555555;">
          Благодарим за бронирование! Вот детали вашей поездки:
        </p>
        <div style="color: #555555; line-height: 1.6;">
          ${bookingDetails.filter(Boolean).join('')}
        </div>
        <p style="color: #555555;">
          По вопросам бронирования вы можете связаться с менеджером: <strong>${booking.managedBy?.name}</strong>
        </p>
        <a style="" href="tel:${booking.managedBy?.phone}">${booking.managedBy?.phone}</a>

        <p style="color: #555555;">
          Вы можете отслеживать статус бронирования в личном кабинете.
        </p>
        <p style="color: #555555;">
          С уважением,<br/>Команда Аура Тур
        </p>
        <hr style="border: none; border-top: 1px solid #eeeeee; margin: 20px 0;" />
        <p style="font-size: 12px; color: #aaaaaa; text-align: center;">
          © ${new Date().getFullYear()} Аура Тур. Все права защищены.
        </p>
      </div>
    </div>
  `;

  if (!booking.userEmail) {
    throw new Error('У пользователя отсутствует email для отправки ваучера');
  }

  const mailOptions = {
    from: 'aura.tour.abkhazia@gmail.com',
    to: booking.userEmail,
    subject: 'Ваш ваучер бронирования',
    html: htmlContent,
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (error) {
    throw new Error('Не удалось отправить ваучер бронирования', { cause: error });
  }
}

function translateStatus(status: string): string {
  switch (status) {
    case 'PENDING':
      return 'Ожидает подтверждения';
    case 'CONFIRMED':
      return 'Подтверждено';
    case 'CANCELLED':
      return 'Отменено';
    case 'COMPLETED':
      return 'Завершено';
    default:
      return status;
  }
}

export async function sendEmailVerificationCode(email: string, code: string) {
  const smtpUser = 'aura.tour.abkhazia@gmail.com';
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    secure: true,
    port: 465,
    auth: {
      user: smtpUser,
      pass: 'opyc advt eszx arql',
    },
  });
  const htmlContent = `
        <div style="font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 20px;">
          <div style="max-width: 600px; margin: auto; background-color: #ffffff; padding: 20px; border-radius: 8px;">
            <div>
              ${logoSVG}
            </div>
            <h2 style="color: #333333;">Подтверждение электронной почты</h2>
            <p style="color: #555555;">
              Здравствуйте!
            </p>
            <p style="color: #555555;">
              Вы недавно запросили подтверждение электронной почты для вашего аккаунта. Пожалуйста, введите следующий код подтверждения на сайте:
            </p>
            <div style="margin: 20px 0;">
              <span style="font-size: 24px; color: #4CAF50; font-weight: bold;">${code}</span>
            </div>
            <p style="color: #555555;">
              Этот код действителен в течение 10 минут. Если вы не запрашивали этот код, пожалуйста, проигнорируйте это письмо.
            </p>
            <p style="color: #555555;">
              С уважением,<br/>Команда Вашего Сайта
            </p>
            <hr style="border: none; border-top: 1px solid #eeeeee; margin: 20px 0;" />
            <p style="font-size: 12px; color: #aaaaaa; text-align: center;">
              © ${new Date().getFullYear()} Аура Тур. Все права защищены.
            </p>
          </div>
        </div>
  `;
  const mailOptions = {
    from: `"Аура тур" <${smtpUser}>`,
    to: email,
    subject: 'Код подтверждения электронной почты',
    text: `Ваш код подтверждения: ${code}`,
    html: htmlContent,
  };

  // Отправка письма
  try {
    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.log(error);
    throw new Error('Не удалось отправить письмо с кодом подтверждения');
  }
}

export async function generateVerificationCode(userId: number): Promise<string> {
  // Генерируем код
  const code = Math.floor(100000 + Math.random() * 900000).toString();

  // Устанавливаем время истечения кода
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  // Сохраняем код в базе данных
  await prisma.emailVerificationCode.create({
    data: {
      code,
      userId,
      expiresAt,
      used: false,
      attempts: 0,
      lastAttempt: new Date(0),
    },
  });

  return code;
}
