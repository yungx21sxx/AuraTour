export type AleanTourBookingAdminStatus =
  | 'NOT_CONFIRMED'
  | 'PREPAID'
  | 'PAID'
  | 'CANCELLED';

export interface AleanTourBookingAdminListItem {
  id: number;
  status: AleanTourBookingAdminStatus;
  hotelName: string;
  hotelCid: string;
  roomName: string;
  departCityName: string;
  packetName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  adults: number;
  childrenAges: number[];
  totalPrice: number;
  profit: number;
  contactEmail: string;
  contactPhone: string;
  guestName: string;
  createdAt: string;
  photo: string | null;
  city: string | null;
}

export interface AleanTourBookingAdminListSummary {
  bookings: number;
  totalPrice: number;
  prepay: number;
  nights: number;
}

export interface AleanTourBookingAdminListResponse {
  items: AleanTourBookingAdminListItem[];
  summary: AleanTourBookingAdminListSummary;
}

export interface AleanTourBookingAdminUser {
  id: number;
  name: string;
  surname: string | null;
  email: string | null;
  phone: string | null;
}

export interface AleanTourBookingAdminTourist {
  id: number;
  kind: 'ADULT' | 'CHILD';
  childAge: number | null;
  lastName: string;
  firstName: string;
  middleName: string | null;
  lastNameLat: string;
  firstNameLat: string;
  middleNameLat: string | null;
  birthday: string;
  gender: 'MALE' | 'FEMALE';
  documentType: 'PASSPORT' | 'FOREIGN_PASSPORT' | 'BIRTH_CERTIFICATE';
  documentNumber: string;
  documentIssuedAt: string;
  documentCountry: string;
  phone: string;
}

export interface AleanTourBookingAdminFlightLeg {
  direction: 'OUTBOUND' | 'INBOUND';
  date: string;
  carrier: string;
  flightNumber: string;
  departureAirport: string;
  arrivalAirport: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
}

export interface AleanTourBookingAdminDetail {
  id: number;
  uuid: string;
  status: AleanTourBookingAdminStatus;
  createdAt: string;
  hotelName: string;
  hotelCid: string;
  roomName: string;
  roomCategoryCid: string;
  city: string | null;
  photo: string | null;
  departCityName: string;
  tourName: string | null;
  packetName: string;
  placing: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  adults: number;
  childrenAges: number[];
  stayPrice: number;
  flightPrice: number;
  transferPrice: number;
  totalPrice: number;
  profit: number;
  confirmRequired: boolean;
  contactEmail: string;
  contactPhone: string;
  user: AleanTourBookingAdminUser | null;
  tourists: AleanTourBookingAdminTourist[];
  flight: {
    placeClass: string | null;
    withBaggage: boolean;
    refundable: boolean;
    backWithBaggage: boolean;
    backRefundable: boolean;
    baggagePlaces: number | null;
    legs: AleanTourBookingAdminFlightLeg[];
    services: string[];
  } | null;
  transfer: {
    name: string;
    price: number;
    required: boolean;
    forConnect: string;
    nameBoard: string;
    wishes: string;
  } | null;
  meals: string[];
  services: string[];
  searchToken: string | null;
  abodeLine: string | null;
  transportationLine: string | null;
  transferLine: string | null;
  orderBookNumber: string | null;
  syncedWithAlean: boolean;
  aleanAutoAvoidDate: string | null;
  aleanInvoiceTotal: string | null;
  aleanCurrency: string | null;
  aleanPayDate: string | null;
  aleanInvoiceNumber: string | null;
  aleanInvoiceDate: string | null;
  aleanInvoiceStatus: string | null;
  aleanFullPayment: string | null;
  aleanPenalty: string | null;
  aleanCanAvoid: boolean | null;
  aleanAvoidSum: string | null;
}

export interface AleanTourBookingAdminUpdate {
  status: AleanTourBookingAdminStatus;
  userId: number | null;
  contactEmail: string;
  contactPhone: string;
  tourists: Array<{
    id: number;
    lastName: string;
    firstName: string;
    middleName: string | null;
    lastNameLat: string;
    firstNameLat: string;
    middleNameLat: string | null;
    birthday: string;
    gender: 'MALE' | 'FEMALE';
    documentType: 'PASSPORT' | 'FOREIGN_PASSPORT' | 'BIRTH_CERTIFICATE';
    documentNumber: string;
    documentIssuedAt: string;
    documentCountry: string;
    phone: string;
  }>;
}
