import type { CloseDatesDTO } from '#shared/types/dto/booking.dto';
import type { ListingSourceType } from '#shared/types/response/listing.response';

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';

export type BookingSourceType = 'MANUAL' | 'ALEAN';

export type BookingSortField = 'createdAt' | 'checkIn' | 'checkOut' | 'totalPrice';

export type BookingSortOrder = 'asc' | 'desc';

export type AleanPaymentStatus =
  'WAITING_PREPAYMENT' | 'PREPAID_OR_WAITING_MAIN' | 'PAID_FULL' | 'CANCELLED';

export interface BookingAdminUserResponse {
  id: number;
  name: string;
  surname: string;
  patronymic: string | null;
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
  userPatronymic: string | null;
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
  aleanBookingPacket: {
    packetName: string;
    placingName: string;
  } | null;
  aleanPaymentInfo: BookingAdminAleanPaymentInfoResponse | null;
}

export interface BookingAdminListSummary {
  bookings: number;
  totalPrice: number;
  prepay: number;
  nights: number;
}

export interface BookingAdminDetailGuest {
  name: string;
  surname: string;
  patronymic: string | null;
}

export interface BookingAdminDetailPacket {
  packetName: string;
  placingName: string;
  totalPrice: number;
  dailyPrice: number;
  nightsCount: number;
}

export interface BookingAdminDetailResponse {
  id: number;
  status: BookingStatus;
  sourceType: BookingSourceType;
  checkIn: string;
  checkOut: string;
  nightsCount: number;
  userName: string;
  userSurname: string;
  userPatronymic: string | null;
  userPhone: string;
  userEmail: string | null;
  adults: number;
  childrens: number;
  childrenAges: number[];
  comment: string | null;
  transfer: boolean;
  transferComment: string | null;
  totalPrice: number;
  prepay: number;
  userId: number | null;
  listingId: number;
  roomId: number | null;
  aleanRoomId: number | null;
  guests: BookingAdminDetailGuest[];
  aleanBookingPacket: BookingAdminDetailPacket | null;
  listing: {
    id: number;
    title: string;
    CID: string | null;
    sourceType: ListingSourceType;
    address: string;
    city: string;
  };
}

export interface BookingAdminListResponse {
  totalCount: number;
  page: number;
  pageSize: number;
  summary: BookingAdminListSummary;
  bookings: BookingAdminListItemResponse[];
}

export interface CloseDatesResponse extends CloseDatesDTO {
  id: number;
  roomName: string | null;
}
