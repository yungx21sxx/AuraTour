export type AleanHotelTourPackageRaw = {
  hotel: {
    cid: string;
    title: string;
    searchOffer: string;
  };
  request: {
    departureTownCid: string;
    beginDateFrom: string;
    beginDateTill: string;
    durationFrom: number;
    durationTill: number;
    adults: number;
    transport: string;
  };
  currency: string;
  searchToken: string;
  counts: {
    offers: number;
    rooms: number;
    trips: number;
    transportationLists: number;
  };
  cost: {
    min: number;
    max: number;
  };
  table: AleanTourPackageTable;
};

export type AleanTourPackageTable = {
  OfferList: {
    Offer: Array<{
      VisitList: {
        Visit: Array<{
          TransportationOfferID: string;
          TransferOfferID: string;
          Line: string;
          Amount: string;
          Begin: string;
          End: string;
          Quantity: string;
          Promo: string;
          Cost: string;
        }>;
      };
      TourID: string;
      RoomCategoryID: string;
      RoomPlacingID: string;
      PacketID: string;
      HotelOptionID: string;
    }>;
  };
  TransportationOfferList: {
    TransportationOffer: Array<{
      Line: string;
      TransportationOfferID: string;
      TripID: string;
      BackTripID: string;
      TripDate: string;
      BackTripDate: string;
      TripAmount: string;
      TimelimitPeriod: string;
      BackTimelimitPeriod: string;
      Remoting: string;
      BackRemoting: string;
      PlaceClassID: string;
      Inaccurate: string;
      Promo: string;
      Cost: string;
      SaleCost: string;
      CommissionSum: string;
      Refundable: string;
      WithBaggage: string;
      BackRefundable: string;
      BackWithBaggage: string;
    }>;
  };
  TransferOfferList: {
    TransferOffer: Array<{
      TransferOfferID: string;
      TransferID: string;
      Line: string;
      Amount: string;
      OrderRequired: string;
      Promo: string;
      Cost: string;
    }>;
  };
  TourList: {
    Tour: Array<{
      TourID: string;
      CID: string;
      Name: string;
    }>;
  };
  HotelOptionList: {
    HotelOption: {
      HotelOptionID: string;
      AgeCalc: string;
      InitialAge: string;
      NoPlaceTo?: string;
      Special: string;
    };
  };
  HotelList: {
    Hotel: Array<{
      HotelID: string;
      CID: string;
      Name: string;
    }>;
  };
  RoomCategoryList: {
    RoomCategory: Array<{
      RoomCategoryID: string;
      HotelID: string;
      RoomCategory: Array<string>;
      RoomTypeCID: string;
      RoomTypeName: string;
      CID: string;
      Name: string;
    }>;
  };
  RoomPlacingList: {
    RoomPlacing: Array<{
      RoomTouristPlacing: {
        TouristTypeID: string;
        PlaceKind: string;
        Quantity: string;
      };
      RoomPlacingID: string;
      RoomPlacing: Array<string>;
      RoomPlacingName: string;
    }>;
  };
  PacketList: {
    Packet: Array<{
      PacketID: string;
      Packet: Array<string>;
      Name: string;
    }>;
  };
  TouristTypeList: {
    TouristType: {
      TouristTypeID: string;
      TouristType: string | string[];
      TouristTypeName: string;
      AgeFrom?: string;
      AgeTo?: string;
    };
  };
  TripList: {
    Trip: Array<{
      TouristTypeList: {
        TouristType: {
          TouristTypeID: string;
          Quantity: string;
        };
      };
      RouteList: {
        RoutePoint: Array<{
          PortID: string;
          DepartureDeltaDay?: string;
          DepartureTime?: string;
          ArrivalDeltaDay?: string;
          ArrivalTime?: string;
        }>;
      };
      TripID: string;
      TransportTypeID: string;
      DepartureTime: string;
      ArrivalTime: string;
      TripDayAmount: string;
      TripTimeAmount: string;
      ArrivalPortID: string;
      DeparturePortID: string;
      TripNumber: string;
      Description?: string;
      CarrierName: string;
      Special: string;
      ServiceList: string;
      AgeCalc: string;
      InitialAge: string;
      NoPlaceTo: string;
    }>;
  };
  TransportTypeList: {
    TransportType: {
      PlaceClassList: {
        PlaceClass: {
          PlaceClassID: string;
          PlaceClass: string;
          CID: string;
          Name: string;
        };
      };
      TransportTypeID: string;
      CID: string;
      Name: string;
    };
  };
  PortList: {
    Port: Array<{
      PortID: string;
      TransportTypeID: string;
      CID: string;
      Name: string;
      TownCID: string;
      TownName: string;
    }>;
  };
  TransferList: {
    Transfer: Array<{
      TouristTypeList: {
        TouristType: {
          TouristTypeID: string;
          Quantity: string;
        };
      };
      TransferID: string;
      TransferClassName: string;
      Name: string;
      Individual: string;
      MeetingConditionsID: string;
      AgeCalc: string;
      InitialAge: string;
    }>;
  };
  MeetingConditionsList: {
    MeetingConditions: {
      MeetingConditionsID: string;
      MeetingConditions: string;
    };
  };
  ServiceList: {
    Service: Array<{
      ServiceID: string;
      ServiceTypeCID: string;
      ServiceTypeName: string;
      CID: string;
      Name: string;
      Individual: string;
      ServiceMethod: string;
    }>;
  };
  TouristProfileClassList: string;
  xmlns: string;
  CurrencyISOCode: string;
  SearchToken: string;
};
