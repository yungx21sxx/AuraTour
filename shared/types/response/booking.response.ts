import type { CloseDatesDTO } from '#shared/types/dto/booking.dto';
import type { ListingSourceType } from '#shared/types/response/listing.response';

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';

export type BookingSourceType = 'MANUAL' | 'ALEAN';

export type BookingSortField = 'createdAt' | 'checkIn';

export type AleanPaymentStatus =
  | 'WAITING_PREPAYMENT'
  | 'PREPAID_OR_WAITING_MAIN'
  | 'PAID_FULL'
  | 'CANCELLED';

export interface BookingAdminUserResponse {
  id: number;
  name: string;
  surname: string;
  email: string | null;
  bonusPoints: number;
  phone: string | null;
}

export interface BookingAdminAleanPaymentInfoResponse {
  prepayDate: string | null;
  mainPaymentDate: string | null;
  paymentStatus: AleanPaymentStatus;
  mainPaymentAmount: number;
}

export interface BookingAdminListItemResponse {
  id: number;
  status: BookingStatus;
  sourceType: BookingSourceType;
  isLandlordCreated: boolean;
  createdAt: string;
  checkIn: string;
  checkOut: string;
  nightsCount: number;
  userName: string;
  userSurname: string;
  userPhone: string;
  userEmail: string | null;
  adults: number;
  childrens: number;
  comment: string | null;
  transfer: boolean;
  transferComment: string | null;
  totalPrice: number;
  prepay: number;
  bonusApplied: boolean;
  bonusAppliedCount: number;
  totalPriceWithBonus: number;
  prepayWithBonus: number;
  listing: {
    CID: string | null;
    id: number;
    photo: string | null;
    city: string;
    address: string;
    title: string;
    sourceType: ListingSourceType;
  };
  managedBy: {
    name: string;
    surname: string;
    id: number;
  } | null;
  user: BookingAdminUserResponse | null;
  room: {
    id: number;
    name: string;
  } | null;
  aleanRoom: {
    id: number;
    RoomCategoryName: string;
  } | null;
  aleanPaymentInfo: BookingAdminAleanPaymentInfoResponse | null;
}

export interface BookingAdminListResponse {
  totalCount: number;
  page: number;
  pageSize: number;
  bookings: BookingAdminListItemResponse[];
}

export interface CloseDatesResponse extends CloseDatesDTO {
  id: number;
  roomName: string | null;
}
