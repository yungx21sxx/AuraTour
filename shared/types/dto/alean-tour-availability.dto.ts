export interface AleanTourAvailabilityRequest {
  hotelCID: string;
  departCityCid: string;
  checkInDate: string;
  checkOutDate: string;
  adults: number;
  childrenAges: number[];
}

export interface AleanTourFlightLeg {
  date: string;
  carrier: string;
  flightNumber: string;
  departureAirport: string;
  arrivalAirport: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
}

export interface AleanTourFlight {
  id: string;
  price: number;
  placeClass: string | null;
  withBaggage: boolean;
  refundable: boolean;
  backWithBaggage: boolean;
  backRefundable: boolean;
  baggagePlaces?: number;
  services: string[];
  fareKnown?: boolean;
  outbound: AleanTourFlightLeg;
  inbound: AleanTourFlightLeg;
}

export interface AleanRoomFlightsRequest extends AleanTourAvailabilityRequest {
  roomCategoryCid: string;
  tourCid?: string;
}

export interface AleanRoomFlightOption extends AleanTourRoomPackage {
  flight: AleanTourFlight | null;
  priceKnown?: boolean;
  /** Токен и Line из SOAP — для будущей заявки в ЛК */
  searchToken: string | null;
  abodeLine: string | null;
  transportationLine: string | null;
}

export interface AleanRoomFlightsResponse {
  hotelCid: string;
  hotelName: string;
  currency: string;
  departCityCid: string;
  departCityName: string;
  roomCategoryCid: string;
  roomName: string;
  tourCid: string | null;
  tourName: string | null;
  searchToken: string | null;
  abodeLine: string | null;
  flights: AleanRoomFlightOption[];
}

export interface AleanTourTransfer {
  id: string;
  name: string;
  price: number;
  required: boolean;
  /** Line TransferOffer — нужен для MakeTourPackageReservation */
  line: string;
}

export interface AleanTourPackageService {
  id: string;
  name: string;
  typeCid: string;
  typeName: string;
  method: string;
}

export interface AleanTourRoomPackage {
  tourCid: string | null;
  tourName: string;
  packetName: string;
  placing: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  available: number;
  stayPrice: number;
  flightId: string;
  flightPrice: number;
  transferName: string | null;
  transferPrice: number;
  transferRequired: boolean;
  transfers?: AleanTourTransfer[];
  totalPrice: number;
  confirmRequired: boolean;
  hotelOptionSpecial: string | null;
  services: AleanTourPackageService[];
  mealServices: AleanTourPackageService[];
}

export interface AleanTourRoomOffer {
  roomId: number | null;
  roomCategoryCid: string;
  name: string;
  shortName: string | null;
  typeName: string | null;
  packages: AleanTourRoomPackage[];
}

export interface AleanTourCard {
  hotelCid: string;
  hotelName: string;
  currency: string;
  flights: AleanTourFlight[];
  rooms: AleanTourRoomOffer[];
}

export interface AleanTourAvailabilityResponse extends AleanTourCard {
  departCityCid: string;
  departCityName: string;
}
