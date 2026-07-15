import { prisma } from '#server/service/prisma.service';
import type { BookingWithAllRelations } from '#server/types/bookingWithIncludes.type';
import type { AleanBookingUpdatePaymentStatusDTO } from '#shared/types/dto/booking.dto';
import nodemailer from 'nodemailer';

type AleanPaymentStatus =
  | 'WAITING_PREPAYMENT'
  | 'PREPAID_OR_WAITING_MAIN'
  | 'PAID_FULL'
  | 'CANCELLED';

interface AleanPaymentInfo {
  prepayDate: Date | null;
  mainPaymentDate: Date | null;
  paymentStatus: AleanPaymentStatus;
  mainPaymentAmount: number;
}

export interface AleanBookingUpdatePaymentStatusFormData {
  comment: string;
  transfer: boolean;
  transferComment: string;
  totalPrice: number;
  prepay: number;
  aleanPaymentInfo: AleanPaymentInfo;
}

export async function sendPaymentTicketEmail(booking: BookingWithAllRelations) {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    host: 'smtp.gmail.com',
    port: 465,
    auth: {
      user: 'aura.tour.abkhazia@gmail.com',
      pass: 'opyc advt eszx arql',
    },
  });

  const data = { booking };

  const logoSVG =
    '<img src="https://aura-tour-abkhazia.ru/logo.png" alt="Аура Тур Абхазия" style="max-width: 200px;" />';

  const formatDate = (dateStr: string | Date | null | undefined) => {
    if (!dateStr) {
      return '';
    }

    return new Date(dateStr).toLocaleDateString('ru-RU', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatPrice = (price: number) => {
    return price.toLocaleString('ru-RU') + ' ₽';
  };

  const getPaymentStatusInfo = () => {
    const status = data.booking.aleanPaymentInfo?.paymentStatus;
    const remainingAmount = data.booking.totalPrice - data.booking.prepay;

    switch (status) {
      case 'PREPAID_OR_WAITING_MAIN':
        return {
          title: 'Подтверждение предоплаты',
          statusText: 'Предоплата получена',
          statusColor: '#ff9800',
          statusBg: '#fff3e0',
          nextPaymentInfo:
            remainingAmount > 0
              ? `
            <div style="background-color: #e8f5e8; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #4caf50;">
              <h4 style="color: #2e7d32; margin: 0 0 10px 0;">Следующий платеж</h4>
              <p style="color: #388e3c; margin: 5px 0;"><strong>Сумма к доплате:</strong> ${formatPrice(remainingAmount)}</p>
              <p style="color: #388e3c; margin: 5px 0;"><strong>Рекомендуемая дата доплаты:</strong> до ${formatDate(data.booking.aleanPaymentInfo?.mainPaymentDate)}</p>
              <p style="color: #388e3c; margin: 5px 0; font-size: 14px;">Окончательный расчет производится при заселении или заранее по согласованию с менеджером.</p>
            </div>
          `
              : '',
        };
      case 'PAID_FULL':
        return {
          title: 'Подтверждение полной оплаты',
          statusText: 'Проживание полностью оплачено',
          statusColor: '#4caf50',
          statusBg: '#e8f5e8',
          nextPaymentInfo: `
            <div style="background-color: #e8f5e8; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #4caf50;">
              <h4 style="color: #2e7d32; margin: 0 0 10px 0;">✅ Оплата завершена</h4>
              <p style="color: #388e3c; margin: 5px 0;">Ваше проживание полностью оплачено. Дополнительных платежей не требуется.</p>
              ${
                data.booking.aleanPaymentInfo?.mainPaymentDate
                  ? `<p style="color: #388e3c; margin: 5px 0;"><strong>Дата окончательного расчета:</strong> ${formatDate(data.booking.aleanPaymentInfo.mainPaymentDate)}</p>`
                  : ''
              }
            </div>
          `,
        };
      default:
        return {
          title: 'Подтверждение оплаты',
          statusText: 'Платеж получен',
          statusColor: '#2196f3',
          statusBg: '#e3f2fd',
          nextPaymentInfo: '',
        };
    }
  };

  const paymentInfo = getPaymentStatusInfo();
  const managerName = data.booking.managedBy?.name ?? 'Ваш менеджер';
  const managerPhone = data.booking.managedBy?.phone ?? '';

  const htmlContent = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6">
      <div style="max-width: 700px; margin: 0 auto;">

        <!-- Header -->
        <div style="text-align: center; margin-top: 16px;">
          ${logoSVG}
          <h1 style="margin: 20px 0 10px 0; font-size: 28px; font-weight: 300;">${paymentInfo.title}</h1>
          <p style=" margin: 0; font-size: 16px;">Бронирование №${data.booking.id}</p>
        </div>

        <div style="padding-top: 30px;">
          <!-- Greeting -->
          <p style="font-size: 18px; color: #333; margin-bottom: 20px;">
            Здравствуйте, <strong>${data.booking.userName} ${data.booking.userSurname}</strong>!
          </p>

          <!-- Payment Status -->
          <div style="background-color: ${paymentInfo.statusBg}; padding: 20px; border-radius: 10px; margin: 25px 0; border-left: 5px solid; ${paymentInfo.statusColor};">
            <h2 style="color: ${paymentInfo.statusColor}; margin: 0 0 15px 0; font-size: 22px; display: flex; align-items: center;">
              <span style="font-size: 24px; margin-right: 8px;">💳</span>
              ${paymentInfo.statusText}
            </h2>

            <div style="margin-top: 15px;">
              ${
                data.booking.aleanPaymentInfo?.prepayDate
                  ? `
                <div style="margin-bottom: 15px;">
                  <p style="margin: 5px 0; color: #666; font-size: 14px;">Дата предоплаты:</p>
                  <p style="margin: 0 0 10px 0; font-weight: bold; font-size: 16px;">${formatDate(data.booking.aleanPaymentInfo.prepayDate)}</p>
                  <p style="margin: 5px 0; color: #666; font-size: 14px;">Сумма предоплаты:</p>
                  <p style="margin: 0; font-weight: bold; font-size: 16px; color: ${paymentInfo.statusColor};">${formatPrice(data.booking.prepay)}</p>
                </div>
              `
                  : ''
              }

              ${
                data.booking.aleanPaymentInfo?.mainPaymentDate
                  ? `
                <div>
                  <p style="margin: 5px 0; color: #666; font-size: 14px;">Дата основного платежа:</p>
                  <p style="margin: 0 0 10px 0; font-weight: bold; font-size: 16px;">${formatDate(data.booking.aleanPaymentInfo.mainPaymentDate)}</p>
                  <p style="margin: 5px 0; color: #666; font-size: 14px;">Сумма основного платежа:</p>
                  <p style="margin: 0; font-weight: bold; font-size: 16px; color: ${paymentInfo.statusColor};">${formatPrice(data.booking.aleanPaymentInfo.mainPaymentAmount)}</p>
                </div>
              `
                  : ''
              }
            </div>
          </div>

          ${paymentInfo.nextPaymentInfo}

          <!-- Booking Details -->
          <div style="background-color: #f8f9fa; padding: 25px; border-radius: 10px; margin: 25px 0;">
            <h3 style="color: #333; margin: 0 0 20px 0; font-size: 20px; ">
              <span style="font-size: 22px; margin-right: 8px;">🏠</span>
              Детали бронирования
            </h3>

            <div>
              <div style="margin-bottom: 15px;">
                <p style="margin: 8px 0 4px 0; color: #666; font-size: 14px;">Объект размещения:</p>
                <p style="margin: 0 0 10px 0; font-weight: bold;">${data.booking.listing.title}</p>
                <p style="margin: 8px 0 4px 0; color: #666; font-size: 14px;">Адрес:</p>
                <p style="margin: 0;">${data.booking.listing.address}</p>
              </div>
              <div style="margin-bottom: 15px;">
                <p style="margin: 8px 0 4px 0; color: #666; font-size: 14px;">Дата заезда:</p>
                <p style="margin: 0 0 10px 0; font-weight: bold; color: #4caf50;">${formatDate(data.booking.checkIn)}</p>
                <p style="margin: 8px 0 4px 0; color: #666; font-size: 14px;">Дата выезда:</p>
                <p style="margin: 0; font-weight: bold; color: #f44336;">${formatDate(data.booking.checkOut)}</p>
              </div>
              <div style="margin-bottom: 15px;">
                <p style="margin: 8px 0 4px 0; color: #666; font-size: 14px;">Количество ночей:</p>
                <p style="margin: 0 0 10px 0; font-weight: bold;">${data.booking.nightsCount}</p>
                <p style="margin: 8px 0 4px 0; color: #666; font-size: 14px;">Гости:</p>
                <p style="margin: 0;">${data.booking.adults} взр., ${data.booking.childrens} дет.</p>
              </div>
            </div>

            <hr style="border: none; border-top: 2px solid #e0e0e0; margin: 20px 0;" />

            <div>
              <div style="background-color: white; padding: 15px; border-radius: 8px; margin-bottom: 10px; text-align: center;">
                <p style="margin: 0 0 5px 0; color: #666; font-size: 14px;">Общая стоимость</p>
                <p style="margin: 0; font-weight: bold; font-size: 18px; color: #333;">${formatPrice(data.booking.totalPrice)}</p>
              </div>
              <div style="background-color: white; padding: 15px; border-radius: 8px; margin-bottom: 10px; text-align: center;">
                <p style="margin: 0 0 5px 0; color: #666; font-size: 14px;">Предоплата</p>
                <p style="margin: 0; font-weight: bold; font-size: 18px; color: #ff9800;">${formatPrice(data.booking.prepay)}</p>
              </div>
              <div style="background-color: white; padding: 15px; border-radius: 8px; text-align: center;">
                <p style="margin: 0 0 5px 0; color: #666; font-size: 14px;">К доплате</p>
                <p style="margin: 0; font-weight: bold; font-size: 18px; color: ${data.booking.totalPrice - data.booking.prepay > 0 ? '#f44336' : '#4caf50'};">${formatPrice(data.booking.totalPrice - data.booking.prepay)}</p>
              </div>
            </div>
          </div>

          ${
            data.booking.guests && data.booking.guests.length > 0
              ? `
          <!-- Guests List -->
          <div style="background-color: #fff3e0; padding: 20px; border-radius: 10px; margin: 25px 0;">
            <h3 style="color: #333; margin: 0 0 15px 0; font-size: 18px; display: flex; align-items: center;">
              <span style="font-size: 20px; margin-right: 8px;">👥</span>
              Список гостей
            </h3>
            <div>
              ${data.booking.guests
                .map(
                  (guest) =>
                    `<div style="background-color: white; padding: 10px; border-radius: 6px; margin-bottom: 8px;">
                  <p style="margin: 0; font-weight: 500;">👤 ${guest.name} ${guest.surname}</p>
                </div>`,
                )
                .join('')}
            </div>
          </div>
          `
              : ''
          }

          <!-- Additional Info -->
          <div style="background-color: #f5f5f5; padding: 20px; border-radius: 10px; margin: 25px 0;">
            ${
              data.booking.comment
                ? `
              <div style="margin-bottom: 15px;">
                <p style="margin: 0 0 5px 0; color: #666; font-size: 14px;">💬 Комментарий к бронированию:</p>
                <p style="margin: 0; background-color: white; padding: 10px; border-radius: 6px; border-left: 3px solid #2196f3;">${data.booking.comment}</p>
              </div>
            `
                : ''
            }

            <div>
              <div style="margin-bottom: 15px;">
                <p style="margin: 0 0 5px 0; color: #666; font-size: 14px;">🚗 Трансфер:</p>
                <p style="margin: 0; font-weight: bold; color: ${data.booking.transfer ? '#4caf50' : '#f44336'};">
                  ${data.booking.transfer ? 'Требуется' : 'Не требуется'}
                </p>
              </div>
              ${
                data.booking.transferComment
                  ? `
                <div>
                  <p style="margin: 0 0 5px 0; color: #666; font-size: 14px;">📝 Комментарий к трансферу:</p>
                  <p style="margin: 0; background-color: white; padding: 8px; border-radius: 4px; font-size: 14px;">${data.booking.transferComment}</p>
                </div>
              `
                  : ''
              }
            </div>
          </div>

          <!-- Manager Contact -->
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 10px; margin: 25px 0;">
            <h3 style="margin: 0 0 15px 0; font-size: 18px;">📞 Ваш менеджер</h3>
            <p style="margin: 5px 0; font-size: 16px;"><strong>${managerName}</strong></p>
            <a href="tel:${managerPhone}" style="color: #fff; text-decoration: none; font-size: 18px; font-weight: bold;">
              📱 ${managerPhone}
            </a>
            <p style="margin: 10px 0 0 0; font-size: 14px; opacity: 0.9;">
              По всем вопросам бронирования обращайтесь к вашему персональному менеджеру
            </p>
          </div>

          <!-- Footer -->
          <div style="text-align: center; margin-top: 30px;">
            <p style="color: #666; margin: 15px 0;">
              С уважением,<br/>
              <strong style="color: #667eea;">Команда Аура Тур Абхазия</strong>
            </p>
            <div style="border-top: 2px solid #f0f0f0; padding-top: 20px; margin-top: 20px;">
              <p style="font-size: 12px; color: #aaa; margin: 0;">
                © ${new Date().getFullYear()} Аура Тур Абхазия. Все права защищены.
              </p>
              <p style="font-size: 12px; color: #aaa; margin: 5px 0 0 0;">
                🌐 aura-tour-abkhazia.ru | 📧 aura.tour.abkhazia@gmail.com
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  const getSubjectByStatus = (status: AleanPaymentStatus) => {
    switch (status) {
      case 'PREPAID_OR_WAITING_MAIN':
        return '✅ Предоплата получена - Аура Тур Абхазия';
      case 'PAID_FULL':
        return '🎉 Проживание полностью оплачено - Аура Тур Абхазия';
      default:
        return '💳 Подтверждение оплаты - Аура Тур Абхазия';
    }
  };

  if (!data.booking.userEmail) {
    throw new Error('Отсутствует email пользователя для отправки письма');
  }

  const mailOptions = {
    from: `aura.tour.abkhazia@gmail.com`,
    to: data.booking.userEmail,
    subject: getSubjectByStatus(
      data.booking.aleanPaymentInfo?.paymentStatus || 'WAITING_PREPAYMENT',
    ),
    html: htmlContent,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log('✅ Письмо с подтверждением оплаты успешно отправлено на:', data.booking.userEmail);
    return { success: true, message: 'Письмо отправлено успешно' };
  } catch (error) {
    console.error('❌ Ошибка отправки письма:', error);
    throw new Error('Не удалось отправить письмо с подтверждением оплаты');
  }
}

export default defineEventHandler(async (event) => {
  const dto = await readBody<AleanBookingUpdatePaymentStatusDTO>(event, { strict: true });
  const prepayDate = dto.aleanPaymentInfo.prepayDate
    ? new Date(dto.aleanPaymentInfo.prepayDate)
    : null;
  const mainPaymentDate = dto.aleanPaymentInfo.mainPaymentDate
    ? new Date(dto.aleanPaymentInfo.mainPaymentDate)
    : null;

  if (!prepayDate || Number.isNaN(prepayDate.getTime())) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указана корректная дата предоплаты',
    });
  }

  if (!mainPaymentDate || Number.isNaN(mainPaymentDate.getTime())) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указана корректная дата основного платежа',
    });
  }

  try {
    await prisma.booking.update({
      where: {
        id: dto.bookingId,
      },
      data: {
        status: 'CONFIRMED',
        comment: dto.comment,
        transfer: dto.transfer,
        transferComment: dto.transferComment,
        totalPrice: dto.totalPrice,
        prepay: dto.prepay,
        aleanPaymentInfo: {
          upsert: {
            create: {
              prepayDate,
              mainPaymentDate,
              mainPaymentAmount: dto.aleanPaymentInfo.mainPaymentAmount,
              paymentStatus: dto.aleanPaymentInfo.paymentStatus,
            },
            update: {
              prepayDate,
              mainPaymentDate,
              mainPaymentAmount: dto.aleanPaymentInfo.mainPaymentAmount,
              paymentStatus: dto.aleanPaymentInfo.paymentStatus,
            },
          },
        },
      },
    });

    const booking: BookingWithAllRelations = await prisma.booking.findUniqueOrThrow({
      where: {
        id: dto.bookingId,
      },
      include: {
        managedBy: true,
        aleanBookingPacket: true,
        aleanPaymentInfo: true,
        user: true,
        room: true,
        aleanRoom: true,
        listing: {
          include: {
            manualListingData: true,
          },
        },
        guests: true,
      },
    });

    // Отправляем письмо только для статусов предоплаты и полной оплаты
    const shouldSendEmail =
      booking.aleanPaymentInfo?.paymentStatus === 'PREPAID_OR_WAITING_MAIN' ||
      booking.aleanPaymentInfo?.paymentStatus === 'PAID_FULL';

    if (shouldSendEmail && booking.userEmail && booking.userEmail.length > 1) {
      await sendPaymentTicketEmail(booking);
    }

    return booking;
  } catch (error) {
    console.log(error);
    throw error;
  }
});
