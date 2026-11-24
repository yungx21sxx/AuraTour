export interface ListingBookingItemAdminResponse {
  id: number;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
  isLandlordCreated: boolean;
  checkIn: Date;
  checkOut: Date;
  nightsCount: number;
  createdAt: Date;
  userName: string;
  userSurname: string;
  userPatronymic?: string | null;
  userPhone: string;
  userEmail?: string | null;
  adults: number;
  childrens: number;
  comment: string;
  transfer: boolean;
  transferComment: string;
  totalPrice: number;
  prepay: number;

  bonusApplied: boolean;
  bonusAppliedCount: number;
  totalPriceWithBonus: number;
  prepayWithBonus: number;
  user: ListingBookingUserResponse | null;
  aleanBookingPacket: AleanBookingPacket;
  room: {
    name: string;
    id: number;
  } | null;
  aleanPaymentInfo: AleanPaymentInfo | null;
}

export interface AleanBookingPacket {
  id: number;
  totalPrice: number;
  nightsCount: number;
  dailyPrice: number;
  placingName: string;
  packetName: string;
}

export interface ListingBookingUserResponse {
  id: number;
  name: string;
  surname: string;
  patronymic?: string | null;
  email: string | null;
  phone: string | null;
  bonusPoints: number;
  role?: string | null;
}

type AleanPaymentStatus =
  'WAITING_PREPAYMENT' | 'PREPAID_OR_WAITING_MAIN' | 'PAID_FULL' | 'CANCELLED';

interface AleanPaymentInfo {
  prepayDate: Date | null;
  mainPaymentDate: Date | null;
  paymentStatus: AleanPaymentStatus;
  mainPaymentAmount: number;
}
