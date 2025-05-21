import nodemailer from 'nodemailer';
import {prisma} from "#server/service/prisma.service";
import type {ListingBookingMainArgs} from "~/types/booking.types";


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
export async function sendBookingVoucherEmail(email: string, booking: ListingBookingMainArgs) {
    const transporter = nodemailer.createTransport({
        service: "gmail",
        host: "smtp.gmail.com",
        port: 465,
        auth: {
            user: 'aura.tour.abkhazia@gmail.com',
            pass: 'opyc advt eszx arql',
        },
    });

    // Используем явное форматирование даты с указанием локали и опций для предотвращения смещения даты
    const dateOptions = { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'Europe/Moscow' };
    const formattedCheckIn = new Date(booking.checkIn).toLocaleDateString('ru-RU', dateOptions);
    const formattedCheckOut = new Date(booking.checkOut).toLocaleDateString('ru-RU', dateOptions);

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
        <ul style="color: #555555; line-height: 1.6; margin-left: -16px;">
          <li><strong>Объект размещения:</strong> ${booking.listingName}</li>
          ${booking.roomName ? `<li><strong>Номер:</strong> ${booking.roomName}</li>` : ''}
          <li><strong>Даты:</strong> с ${formattedCheckIn} по ${formattedCheckOut} (${booking.nightsCount} ночей)</li>
          <li><strong>Взрослые:</strong> ${booking.adults}</li>
          <li><strong>Контактный телефон:</strong> ${booking.userPhone}</li>
          <li><strong>Дети:</strong> ${booking.childrens}</li>
          <li><strong>Комментарий к брони:</strong> ${booking.comment || '—'}</li>
          <li><strong>Трансфер:</strong> ${booking.transfer ? 'Да' : 'Нет'}${booking.transferComment ? ` — ${booking.transferComment}` : ''}</li>
          <li><strong>Статус:</strong> ${translateStatus(booking.status)}</li>
          <li><strong>Итоговая сумма:</strong> ${booking.totalPrice} ₽</li>
          <li><strong>Предоплата:</strong> ${booking.prepay} ₽</li>
        </ul>
        <p style="color: #555555;">
          По вопросам бронирования вы можете связаться с менеджером: <strong>${booking.managerName}</strong>, ${booking.managerPhone}
        </p>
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

    const mailOptions = {
        from: 'aura.tour.abkhazia@gmail.com',
        to: email,
        subject: 'Ваш ваучер бронирования',
        html: htmlContent,
    };

    try {
        await transporter.sendMail(mailOptions);
    } catch (error) {
        throw new Error('Не удалось отправить ваучер бронирования');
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
    const transporter = nodemailer.createTransport({
        service: "gmail",
        host: "smtp.gmail.com",
        port: 465,
        auth: {
            user: 'aura.tour.abkhazia@gmail.com',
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
        from: `aura.tour.abkhazia@gmail.com`,
        to: email,
        subject: 'Код подтверждения электронной почты',
        html: htmlContent,
    };

    // Отправка письма
    try {
        await transporter.sendMail(mailOptions);
    } catch (error) {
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

