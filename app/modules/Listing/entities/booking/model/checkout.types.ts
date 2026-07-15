export interface BookingGuest {
  name: string;
  surname: string;
}

export interface BookingFormData {
  userName: string;
  userSurname: string;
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

export interface RequestErrorPayload {
  message?: string;
}

export interface RequestErrorLike {
  data?: RequestErrorPayload;
  statusMessage?: string;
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
