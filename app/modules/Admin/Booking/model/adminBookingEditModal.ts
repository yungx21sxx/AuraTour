import type { BookingCreateDTO } from '#shared/types/dto/booking.dto';
import type { BookingItemWithListingAdminResponse } from '~/modules/Admin/Booking/types/response.types';
import type { ListingBookingUserResponse } from '~/shared/types/booking-admin';

export type AdminBookingStatus = BookingItemWithListingAdminResponse['status'];

export type AdminBookingFormData = {
  userName: string;
  userSurname: string;
  userPhone: string;
  status: AdminBookingStatus;
  adults: number;
  childrens: number;
  comment: string;
  transfer: boolean;
  transferComment: string;
};

export type AdminBookingDateRange = {
  start: Date | null;
  end: Date | null;
};

type ValidationRule<T = unknown> = (value: T) => boolean | string;

export const ADMIN_BOOKING_STATUS_OPTIONS = [
  { value: 'PENDING', text: 'В ожидании' },
  { value: 'CONFIRMED', text: 'Подтверждено' },
  { value: 'CANCELLED', text: 'Отменено' },
  { value: 'COMPLETED', text: 'Завершено' },
] as const;

export const adminBookingFormRules = {
  required: (value: unknown) => Boolean(value) || 'Обязательное поле',
  minLength:
    (length: number): ValidationRule<string> =>
    (value) =>
      (Boolean(value) && value.length >= length) || `Минимум ${length} символа`,
  minValue:
    (min: number): ValidationRule<number> =>
    (value) =>
      value >= min || `Минимальное значение ${min}`,
  nonNegative: (value: number) => value >= 0 || 'Значение не может быть отрицательным',
  phone: (value: string) => {
    const phoneRegex = /^\+?\d{10,15}$/;
    return phoneRegex.test(value) || 'Некорректный формат телефона';
  },
};

export function createAdminBookingFormData(
  booking: BookingItemWithListingAdminResponse,
  status: AdminBookingStatus,
): AdminBookingFormData {
  return {
    userName: booking.userName || '',
    userSurname: booking.userSurname || '',
    userPhone: booking.userPhone || '',
    status,
    adults: booking.adults || 1,
    childrens: booking.childrens || 0,
    comment: booking.comment || '',
    transfer: booking.transfer || false,
    transferComment: booking.transferComment || '',
  };
}

export function createAdminBookingDateRange(
  booking: BookingItemWithListingAdminResponse,
): AdminBookingDateRange {
  return {
    start: new Date(booking.checkIn),
    end: new Date(booking.checkOut),
  };
}

export function applySelectedUserToAdminBookingFormData(
  formData: AdminBookingFormData,
  user: ListingBookingUserResponse,
): AdminBookingFormData {
  return {
    ...formData,
    userName: user.name,
    userSurname: user.surname,
    userPhone: user.phone || '',
  };
}

export function buildAdminBookingDto(params: {
  formData: AdminBookingFormData;
  dateRange: {
    start: Date;
    end: Date;
  };
  chosenUserId: number | null;
  chosenUser: ListingBookingUserResponse | null;
  chosenRoomId: number | null;
  bonusApplied: boolean;
  listingId: number;
  calculatedPrices: {
    totalPrice: number;
    prepay: number;
    totalPriceWithBonus: number;
    prepayWithBonus: number;
    nightsCount: number;
  };
}): BookingCreateDTO {
  return {
    ...params.formData,
    checkIn: formatDateToYMD(params.dateRange.start) as unknown as Date,
    checkOut: formatDateToYMD(params.dateRange.end) as unknown as Date,
    userId: params.chosenUserId,
    roomId: params.chosenRoomId,
    listingId: params.listingId,
    isUserCreated: false,
    childrenAges: [],
    bonusApplied: params.bonusApplied,
    bonusAppliedCount: params.bonusApplied && params.chosenUser ? params.chosenUser.bonusPoints : 0,
    nightsCount: params.calculatedPrices.nightsCount,
    prepay: params.calculatedPrices.prepay,
    prepayWithBonus: params.calculatedPrices.prepayWithBonus,
    totalPrice: params.calculatedPrices.totalPrice,
    totalPriceWithBonus: params.calculatedPrices.totalPriceWithBonus,
    aleanRoomId: null,
    aleanBookingPacket: null,
    guests: [],
  };
}

export function extractAdminBookingErrorMessages(error: unknown): string[] {
  if (
    typeof error === 'object' &&
    error !== null &&
    'data' in error &&
    Array.isArray(error.data) &&
    error.data.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        'message' in item &&
        typeof item.message === 'string',
    )
  ) {
    return error.data.map((item) => item.message);
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'data' in error &&
    typeof error.data === 'object' &&
    error.data !== null &&
    'message' in error.data &&
    typeof error.data.message === 'string'
  ) {
    return [error.data.message];
  }

  return ['Не удалось сохранить бронирование'];
}

function formatDateToYMD(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}
