export type LoginParams = {
    UserAlias: string
    Password: string
    Language?: 'RU'
    Timeout?: number
  }
  
  // Параметры для запроса доступности и цен
  export type ReservationParams = {
    hotelCIDs: string[]
    checkInDate: string
    checkOutDate: string
    adults: number
    childrenAges?: number[]
  }
  
  // Результат поиска доступности
  export type AvailabilityResult = {
    tourId: string | null
    roomCategory: string | null
    price: string | null
    quantity: string | null
  }
  

  
  
  export type ReservationAbodeTable = {
    OfferList: {
      Offer: Array<{
        VisitList: {
          Visit: Array<{
            Line: string
            Amount: string
            Begin: string
            End: string
            Confirm: string
            Request: string
            Cost: string
            ActionsID: string
          }>
        }
        TourID: string
        RoomCategoryID: string
        RoomPlacingID: string
        PacketID: string
        HotelOptionID: string
      }>
    }
    TourList: {
      Tour: Array<{
        TourID: string
        CID: string
        Name: string
      }>
    }
    HotelList: {
      Hotel: Array<{
        HotelID: string
        CID: string
        Name: string
      }>
    }
    HotelOptionList: {
      HotelOption: Array<{
        HotelOptionID: string
        InitialAge: string
        NoPlaceTo: string
        Special: string
      }>
    }
    RoomCategoryList: {
      RoomCategory: Array<{
        RoomCategoryID: string
        HotelID: string
        RoomCategory: Array<string>
        RoomTypeCID: string
        RoomTypeName: string
        CID: string
        Name: string
      }>
    }
    RoomPlacingList: {
      RoomPlacing: Array<{
        RoomTouristPlacing: {
          TouristTypeID: string
          PlaceKind: string
          Quantity: string
        }
        RoomPlacingID: string
        RoomPlacingName: string
        RoomPlacing: Array<string>
      }>
    }
    PacketList: {
      Packet: Array<{
        PacketID: string
        Packet: Array<string>
        Name: string
      }>
    }
    TouristTypeList: {
      TouristType: Array<{
        TouristTypeID: string
        TouristType: Array<string>
        TouristTypeName: string
      }>
    }
    ServiceList?: {
      Service: Array<{
        ServiceID: string
        ServiceTypeCID: string
        ServiceTypeName: string
        CID: string
        Name: string
        ServiceMethod: string
      }>
    }
    ActionsList: {
      Actions: Array<{
        ActionTypeList: {
          ActionType: Array<{
            CID: string
            Name: string
          }>
        }
        ActionsID: string
      }>
    }
    xmlns: string
    CurrencyISOCode: string
    SearchToken: string
  }
  
  
  /**
   * TypeScript интерфейсы для структуры данных из output.json
   * Представляет информацию о ценах на номера в отеле
   */
  
  // Интерфейс для периода дат
  export interface DatePeriod {
    BeginDate: string;
    EndDate: string;
  }
  
  // Интерфейс для цены с указанием периода
  export interface Price {
    BeginDate: string;
    EndDate: string;
    AbsoluteValue?: number; // Опционально, так как может быть ErrorCode вместо цены
    SPONumber?: string;     // Опционально, присутствует не во всех ценах
    ErrorCode?: string;     // Опционально, присутствует только при ошибке
  }
  
  // Интерфейс для размещения туристов
  export interface TouristPlacing {
    TouristTypeID: string;
    PlaceKind: string; // "BASE" | "EXT" | "ROOM"
    Quantity: number;
  }
  
  // Интерфейс для строки прайс-листа
  
  
  // Интерфейс для доступного размещения в категории номера
  export interface RoomCategoryPlace {
    AvailPeriod: DatePeriod;
    RoomCategoryID: string;
    RoomPlacingID: string;
  }
  
  // Интерфейс для категории номера
  export interface RoomCategory {
    RoomCategoryID: string;
    RoomTypeCID: string;
    RoomTypeName: string;
    RoomCategoryCID: string;
    RoomCategoryName: string;
    RoomCategory: number;
  }
  
  // Интерфейс для размещения в номере
  export interface RoomPlacing {
    RoomTouristPlacing: TouristPlacing | TouristPlacing[];
    RoomPlacingID: string;
    RoomPlacingName: string;
    RoomPlacing: number;
  }
  
  // Интерфейс для типа туриста
  export interface TouristType {
    TouristTypeID: string;
    TouristTypeName: string;
    AgeTo?: number;  // Опционально, присутствует только для детей
  }
  
  // Интерфейс для пакета проживания
  export interface AbodePacket {
    AbodePacketID: string;
    AbodePacketName: string;
    AbodePacket: number;
  }
  