import type { AleanCalculatedPrice } from '#shared/types/response/alean.response';

export interface BookingCreateDTO {
  checkIn: Date;
  checkOut: Date;
  adults: number;
  childrens: number;
  childrenAges: number[];
  isUserCreated: boolean;
  userName: string;
  userSurname: string;
  userPatronymic?: string | null;
  userPhone: string;
  userEmail?: string;
  comment: string;
  transfer: boolean;
  transferComment: string;
  listingId: number;
  roomId: number | null;
  aleanRoomId?: number | null;
  userId: number | null;
  totalPrice: number;
  prepay: number;
  nightsCount: number;
  bonusApplied?: boolean;
  bonusAppliedCount?: number;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
  totalPriceWithBonus?: number;
  prepayWithBonus?: number;
  aleanBookingPacket?: AleanCalculatedPrice | null;
  guests?: Array<{
    name: string;
    surname: string;
    patronymic?: string | null;
  }>;
}

type AleanPaymentStatus =
  'WAITING_PREPAYMENT' | 'PREPAID_OR_WAITING_MAIN' | 'PAID_FULL' | 'CANCELLED';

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

export interface AleanBookingUpdatePaymentStatusDTO extends AleanBookingUpdatePaymentStatusFormData {
  bookingId: number;
}

export interface CloseDatesDTO {
  checkIn: Date;
  checkOut: Date;
  listingId: number;
  closedBy: 'ADMIN' | 'LANDLORD';
  comment?: string;
  roomId?: number;
}

export interface CloseDatesResponse extends CloseDatesDTO {
  id: number;
  roomName: string | null;
}
