import { formatLocalDate } from '#shared/booking/stayQuery';
import type { BookingCreateDTO } from '#shared/types/dto/booking.dto';
import type { PricePeriodResponse } from '#shared/types/response/listing.response';
import { PriceUtils } from '#shared/utils/price.utils';
import { readApiErrorMessages } from '~/common/api/client';
import { PREPAY_PERCENT } from '~/common/lib/listing/constants';
import type { ListingSourceType } from '~/modules/Listing/entities/listing/model/listing.store.types';
import type {
  ListingBookingItemAdminResponse,
  ListingBookingUserResponse,
} from '~/common/types/booking-admin';

export type EditableListingBooking = ListingBookingItemAdminResponse & {
  roomCategory?: { id: number } | null;
};

export type BookingFormData = {
  userName: string;
  userSurname: string;
  userPatronymic: string;
  userPhone: string;
  status: ListingBookingItemAdminResponse['status'];
  adults: number;
  childrens: number;
  comment: string;
  transfer: boolean;
  transferComment: string;
};

export type BookingDateRange = {
  start: Date | null;
  end: Date | null;
};

export type BookingFormState = {
  formData: BookingFormData;
  userEmail: string | null;
  bonusApplied: boolean;
  dateRange: BookingDateRange;
  chosenRoomId: number | null;
  chosenUserId: number | null;
  chosenUser: ListingBookingUserResponse | null;
};

export type BookingCalculatedPrices = {
  totalPrice: number;
  prepay: number;
  bonusApplied: boolean;
  bonusAppliedCount: number;
  totalPriceWithBonus: number;
  prepayWithBonus: number;
  nightsCount: number;
  dailyPrice?: number;
};

type ManualBookingPriceSource = {
  sourceType: 'MANUAL';
  pricePeriods: PricePeriodResponse[];
  minPrice: number | null;
};

type AleanBookingPriceSource = {
  sourceType: 'ALEAN';
  minPrice: number | null;
};

export type BookingPriceSource = ManualBookingPriceSource | AleanBookingPriceSource;

type ValidationRule<T = unknown> = (value: T) => boolean | string;

export const BOOKING_STATUS_OPTIONS = [
  { value: 'PENDING', text: 'В ожидании' },
  { value: 'CONFIRMED', text: 'Подтверждено' },
  { value: 'CANCELLED', text: 'Отменено' },
  { value: 'COMPLETED', text: 'Завершено' },
] as const;

export const bookingFormRules = {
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

export function createEmptyBookingFormData(): BookingFormData {
  return {
    userName: '',
    userSurname: '',
    userPatronymic: '',
    userPhone: '',
    status: 'PENDING',
    adults: 1,
    childrens: 0,
    comment: '',
    transfer: false,
    transferComment: '',
  };
}

export function createBookingFormState(
  booking: EditableListingBooking | null,
  listingSourceType: ListingSourceType,
): BookingFormState {
  if (!booking) {
    return {
      formData: createEmptyBookingFormData(),
      userEmail: null,
      bonusApplied: false,
      dateRange: {
        start: null,
        end: null,
      },
      chosenRoomId: null,
      chosenUserId: null,
      chosenUser: null,
    };
  }

  return {
    formData: {
      userName: booking.userName || '',
      userSurname: booking.userSurname || '',
      userPatronymic: booking.userPatronymic || '',
      userPhone: booking.userPhone || '',
      status: booking.status || 'PENDING',
      adults: booking.adults || 1,
      childrens: booking.childrens || 0,
      comment: booking.comment || '',
      transfer: booking.transfer || false,
      transferComment: booking.transferComment || '',
    },
    userEmail: booking.userEmail || null,
    bonusApplied: booking.bonusApplied,
    dateRange: {
      start: new Date(booking.checkIn),
      end: new Date(booking.checkOut),
    },
    chosenRoomId:
      listingSourceType === 'MANUAL' ? booking.room?.id || null : booking.roomCategory?.id || null,
    chosenUserId: booking.user?.id || null,
    chosenUser: booking.user,
  };
}

// Редактирование показывает суммы, которые уже лежат в брони.
// Новые даты в форме их не пересчитывают.
function storedBookingPrices(bookingToUpdate: EditableListingBooking): BookingCalculatedPrices {
  return {
    totalPrice: bookingToUpdate.totalPrice,
    prepay: bookingToUpdate.prepay,
    bonusApplied: bookingToUpdate.bonusApplied,
    bonusAppliedCount: bookingToUpdate.bonusAppliedCount,
    totalPriceWithBonus: bookingToUpdate.totalPriceWithBonus,
    prepayWithBonus: bookingToUpdate.prepayWithBonus,
    nightsCount: bookingToUpdate.nightsCount,
  };
}

// Создание считает периоды заново. Доп. место сюда не входит:
// админская форма исторически считает только ночной тариф.
function calculatePeriodBookingPrices(params: {
  dateRange: { start: Date; end: Date };
  priceSource: BookingPriceSource;
  bonusApplied: boolean;
  chosenUser: ListingBookingUserResponse | null;
}): BookingCalculatedPrices | null {
  const { dateRange, priceSource, bonusApplied, chosenUser } = params;
  const priceUtils = new PriceUtils();
  const calculationResult =
    priceSource.sourceType === 'MANUAL'
      ? priceUtils.calculateManualPrices(
          priceSource.pricePeriods,
          priceSource.minPrice,
          dateRange.start,
          dateRange.end,
        )
      : priceUtils.calculateAleanPrices([], priceSource.minPrice, dateRange.start, dateRange.end);

  if (!calculationResult) {
    return null;
  }

  const withBonus = bonusApplied && Boolean(chosenUser && chosenUser.bonusPoints > 0);
  const userBonusPoints = chosenUser?.bonusPoints || 0;
  const bonusAppliedCount = withBonus ? Math.min(userBonusPoints, calculationResult.totalPrice) : 0;
  const totalPriceWithBonus = calculationResult.totalPrice - bonusAppliedCount;
  const prepay = parseInt((calculationResult.totalPrice * PREPAY_PERCENT).toFixed(0), 10);
  const prepayWithBonus = parseInt((totalPriceWithBonus * PREPAY_PERCENT).toFixed(0), 10);

  return {
    totalPrice: calculationResult.totalPrice,
    prepay,
    bonusApplied: withBonus,
    bonusAppliedCount,
    totalPriceWithBonus,
    prepayWithBonus,
    nightsCount: calculationResult.nightsCount,
    dailyPrice: calculationResult.dailyPrice,
  };
}

export function calculateBookingPrices(params: {
  bookingToUpdate: EditableListingBooking | null;
  dateRange: BookingDateRange;
  priceSource: BookingPriceSource | null;
  bonusApplied: boolean;
  chosenUser: ListingBookingUserResponse | null;
}): BookingCalculatedPrices | null {
  const { bookingToUpdate, dateRange, priceSource, bonusApplied, chosenUser } = params;

  if (!dateRange.start || !dateRange.end || !priceSource) {
    return null;
  }

  if (bookingToUpdate) {
    return storedBookingPrices(bookingToUpdate);
  }

  return calculatePeriodBookingPrices({
    dateRange: {
      start: dateRange.start,
      end: dateRange.end,
    },
    priceSource,
    bonusApplied,
    chosenUser,
  });
}

export function buildBookingCreateDto(params: {
  formData: BookingFormData;
  dateRange: {
    start: Date;
    end: Date;
  };
  chosenUserId: number | null;
  chosenUser: ListingBookingUserResponse | null;
  bonusApplied: boolean;
  calculatedPrices: BookingCalculatedPrices;
  listingId: number;
  roomId: number | null;
  userEmail: string | null;
}): BookingCreateDTO {
  const dto: BookingCreateDTO = {
    ...params.formData,
    checkIn: formatLocalDate(params.dateRange.start) as unknown as Date,
    checkOut: formatLocalDate(params.dateRange.end) as unknown as Date,
    userId: params.chosenUserId,
    isUserCreated: false,
    childrenAges: [],
    bonusApplied: params.bonusApplied,
    bonusAppliedCount: params.calculatedPrices.bonusAppliedCount,
    nightsCount: params.calculatedPrices.nightsCount,
    prepay: params.calculatedPrices.prepay,
    prepayWithBonus: params.calculatedPrices.prepayWithBonus,
    totalPrice: params.calculatedPrices.totalPrice,
    totalPriceWithBonus: params.calculatedPrices.totalPriceWithBonus,
    listingId: params.listingId,
    roomId: params.roomId,
    status: params.formData.status,
    aleanRoomId: null,
    aleanBookingPacket: null,
    guests: [],
  };

  if (params.userEmail && params.userEmail.trim() !== '') {
    dto.userEmail = params.userEmail;
  }

  return dto;
}

export function applySelectedUserToFormData(
  formData: BookingFormData,
  user: ListingBookingUserResponse,
): BookingFormData {
  return {
    ...formData,
    userName: user.name,
    userSurname: user.surname,
    userPatronymic: user.patronymic || '',
    userPhone: user.phone || '',
  };
}

export function extractBookingErrorMessages(error: unknown): string[] {
  return readApiErrorMessages(error, 'Не удалось сохранить бронирование');
}
