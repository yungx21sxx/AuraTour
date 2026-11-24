export interface BookingGuest {
  name: string;
  surname: string;
  patronymic?: string | null;
}

export interface BookingFormData {
  userName: string;
  userSurname: string;
  userPatronymic?: string | null;
  userPhone: string;
  userEmail: string;
  comment: string;
  transfer: boolean;
  transferComment: string;
  guests: BookingGuest[];
}

export interface BookingDatesState {
  checkIn: Date | null;
  checkOut: Date | null;
}

export interface BookingPeopleCount {
  adults: number;
  children: number;
  childrenAges: number[];
}

export interface HotelBookingOffer {
  offerKey: string;
  totalPrice: number;
  dailyPrice: number;
  nightsCount: number;
  packetName: string;
  placingName: string;
  packetId: string;
  roomPlacingId: string;
}

export interface HotelBookingCalculationResponse {
  listingId: number;
  cid: string;
  hotelTitle: string;
  roomId: number;
  roomName: string | null;
  offers: HotelBookingOffer[];
}

export interface ManualBookingCalculationResponse {
  listingId: number;
  roomId: number | null;
  listingTitle: string;
  roomName: string | null;
  isHotelType: boolean;
  price: {
    totalPrice: number;
    dailyPrice: number;
    nightsCount: number;
    prepay: number;
    atCheckIn: number;
  };
}
