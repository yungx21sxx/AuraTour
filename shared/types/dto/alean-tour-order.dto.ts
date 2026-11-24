// Контракт заявки тура: клиент → POST /api/alean-tours/booking/create → наша БД (+ TG).
// В ЛК Alean заявку пока не создаём. Поля заточены под MakeTourPackageReservation.

export type AleanTouristGender = 'MALE' | 'FEMALE';
export type AleanTouristDocumentType = 'PASSPORT' | 'FOREIGN_PASSPORT' | 'BIRTH_CERTIFICATE';
export type AleanTouristKind = 'adult' | 'child';

export interface AleanTourOrderDocument {
  type: AleanTouristDocumentType;
  number: string;
  issuedAt: string;
  country: string;
}

export interface AleanTourOrderTourist {
  touristId: string;
  kind: AleanTouristKind;
  childAge: number | null;
  lastName: string;
  firstName: string;
  middleName: string | null;
  lastNameLat: string;
  firstNameLat: string;
  middleNameLat: string | null;
  birthday: string;
  gender: AleanTouristGender | null;
  document: AleanTourOrderDocument;
  phone: string;
}

export interface AleanTourOrderContact {
  email: string;
  phone: string;
}

export interface AleanTourOrderFlightLeg {
  date: string;
  carrier: string;
  flightNumber: string;
  departureAirport: string;
  arrivalAirport: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
}

export interface AleanTourOrderFlight {
  id: string;
  price: number;
  placeClass: string | null;
  withBaggage: boolean;
  refundable: boolean;
  backWithBaggage: boolean;
  backRefundable: boolean;
  baggagePlaces: number | null;
  services: string[];
  outbound: AleanTourOrderFlightLeg;
  inbound: AleanTourOrderFlightLeg;
}

export interface AleanTourOrderPackageService {
  id: string;
  name: string;
  typeCid: string;
  typeName: string;
  method: string;
}

/** Выбранный трансфер + встреча + комментарий (Wishes → WishesList в SOAP). */
export interface AleanTourOrderTransfer {
  id: string;
  name: string;
  price: number;
  required: boolean;
  line: string;
  forConnect: string;
  nameBoard: string;
  /** Текст для Transfer/@WishesID → WishesList/TextWishes. Пусто — wishes не передаём. */
  wishes: string;
}

export interface AleanTourOrderPackageRef {
  searchToken: string | null;
  abodeLine: string | null;
  transportationLine: string | null;
  packageKey: string;
  hotelCid: string;
  hotelName: string;
  /** CID номера Alean (`RoomCategory.RoomCategoryCID`) — на create резолвится в `aleanRoomId` */
  roomCategoryCid: string;
  roomName: string;
  departCityCid: string;
  departCityName: string;
  tourCid: string | null;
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
  confirmRequired: boolean;
  flight: AleanTourOrderFlight | null;
  transfer: AleanTourOrderTransfer | null;
  services: AleanTourOrderPackageService[];
  mealServices: AleanTourOrderPackageService[];
}

export interface AleanTourOrderRequest {
  package: AleanTourOrderPackageRef;
  tourists: AleanTourOrderTourist[];
  contact: AleanTourOrderContact;
}

export interface AleanTourOrderCreateResponse {
  id: number;
  uuid: string;
}
