import { AleanService } from '#server/service/alean.service';
import { prisma } from '#server/service/prisma.service';
import type { ReservationAbodeTable, ReservationParams } from '#shared/types/server/alean.soap';
import { calculateNights } from '#shared/utils/dates.utils';
import { PriceUtils } from '#shared/utils/price.utils';
import { PREPAY_PERCENT } from '~/shared/lib/listing/constants';

interface BookingGuestsInput {
  adults: number;
  childrenAges: number[];
}

interface ManualBookingCalculationInput extends BookingGuestsInput {
  listingId: number;
  roomId?: number | null;
  checkIn: string;
  checkOut: string;
}

interface HotelBookingCalculationInput extends BookingGuestsInput {
  cid: string;
  roomId: number;
  checkIn: string;
  checkOut: string;
}

export interface CalculatedPriceSummary {
  totalPrice: number;
  dailyPrice: number;
  nightsCount: number;
  prepay: number;
  atCheckIn: number;
}

export interface ManualBookingCalculationResult {
  listingId: number;
  roomId: number | null;
  listingTitle: string;
  roomName: string | null;
  isHotelType: boolean;
  price: CalculatedPriceSummary;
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

export interface HotelBookingCalculationResult {
  listingId: number;
  cid: string;
  hotelTitle: string;
  roomId: number;
  roomName: string | null;
  offers: HotelBookingOffer[];
}

const priceUtils = new PriceUtils();

function parseAndValidateDates(checkIn: string, checkOut: string) {
  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);

  if (Number.isNaN(checkInDate.getTime()) || Number.isNaN(checkOutDate.getTime())) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректные даты бронирования',
    });
  }

  if (checkOutDate <= checkInDate) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Дата выезда должна быть позже даты заезда',
    });
  }

  return {
    checkInDate,
    checkOutDate,
  };
}

function buildPriceSummary(totalPrice: number, nightsCount: number): CalculatedPriceSummary {
  const prepay = parseInt((totalPrice * PREPAY_PERCENT).toFixed(0), 10);

  return {
    totalPrice,
    dailyPrice: Math.trunc(totalPrice / nightsCount),
    nightsCount,
    prepay,
    atCheckIn: totalPrice - prepay,
  };
}

function calculateExtraPlaceCost(
  options: {
    extraPlaceFreeAge: number | null;
    extraPlacePrice: number | null;
  },
  guests: BookingGuestsInput,
  basePlaces: number,
  extraPlaces: number | null,
) {
  let freeChildrenCount = 0;
  const extraPlaceFreeAge = options.extraPlaceFreeAge;

  if (extraPlaceFreeAge !== null) {
    const eligibleChildren = guests.childrenAges.filter((age) => age <= extraPlaceFreeAge);
    if (eligibleChildren.length > 0) {
      freeChildrenCount = 1;
    }
  }

  const totalGuests = guests.adults + guests.childrenAges.length - freeChildrenCount;
  const maxCapacity = basePlaces + (extraPlaces || 0);

  if (totalGuests > maxCapacity) {
    return null;
  }

  const overLimit = Math.max(totalGuests - basePlaces, 0);

  if (options.extraPlacePrice === null) {
    return overLimit > 0 ? null : 0;
  }

  const payingChildren = guests.childrenAges.filter((age) => {
    return extraPlaceFreeAge === null || age > extraPlaceFreeAge;
  }).length;

  const paidExtraCount = Math.max(
    overLimit - (guests.childrenAges.length - payingChildren - freeChildrenCount),
    0,
  );

  return paidExtraCount * options.extraPlacePrice;
}

async function getAleanSessionId() {
  const lastSession = await prisma.aleanSession.findFirst({
    orderBy: { createdAt: 'desc' },
  });

  const fourHours = 4 * 60 * 60 * 1000;
  const needsNewSession = !lastSession || Date.now() - lastSession.createdAt.getTime() > fourHours;

  if (!needsNewSession && lastSession?.sessionId) {
    return lastSession.sessionId;
  }

  const aleanService = new AleanService('');
  const newSessionId = await aleanService.login();

  await prisma.aleanSession.create({
    data: { sessionId: newSessionId },
  });

  return newSessionId;
}

async function fetchAleanAvailability(dto: ReservationParams) {
  const checkInDate = dto.checkInDate.split('T')[0] || dto.checkInDate;
  const checkOutDate = dto.checkOutDate.split('T')[0] || dto.checkOutDate;
  const sessionId = await getAleanSessionId();

  if (!sessionId) {
    throw createError({ statusCode: 500, statusMessage: 'Session error' });
  }

  const aleanService = new AleanService(sessionId);
  await aleanService.pingSession(sessionId);

  try {
    return await aleanService.getAvailability(
      {
        hotelCIDs: dto.hotelCIDs,
        checkInDate,
        checkOutDate,
        adults: dto.adults,
        childrenAges: dto.childrenAges ?? [],
      },
      sessionId,
    );
  } catch (error) {
    console.error('Ошибка при получении данных о доступности:', error);

    const newAleanService = new AleanService('');
    const newSessionId = await newAleanService.login();

    await prisma.aleanSession.create({
      data: { sessionId: newSessionId },
    });

    const retryAleanService = new AleanService(newSessionId);

    return await retryAleanService.getAvailability(
      {
        hotelCIDs: dto.hotelCIDs,
        checkInDate,
        checkOutDate,
        adults: dto.adults,
        childrenAges: dto.childrenAges ?? [],
      },
      newSessionId,
    );
  }
}

function mapAleanRoomOffers(
  availableRooms: ReservationAbodeTable,
  reservationParams: ReservationParams,
  roomCategoryCID: string,
  roomId: number,
) {
  const roomCategoryFromReservation =
    availableRooms.RoomCategoryList?.RoomCategory?.find((room) => room.CID === roomCategoryCID) ||
    null;

  if (!roomCategoryFromReservation) {
    return [];
  }

  const roomOffers =
    availableRooms.OfferList?.Offer?.filter(
      (offer) => offer.RoomCategoryID === roomCategoryFromReservation.RoomCategoryID,
    ) || [];

  const nightsCount = calculateNights(
    reservationParams.checkInDate,
    reservationParams.checkOutDate,
  );

  return roomOffers
    .map((roomOffer) => {
      const price = roomOffer.VisitList.Visit.find((visit) =>
        visit.Begin.startsWith(reservationParams.checkInDate),
      );

      if (!price) {
        return null;
      }

      const packetName =
        availableRooms.PacketList?.Packet?.find((packet) => packet.PacketID === roomOffer.PacketID)
          ?.Name || '';
      const placingName =
        availableRooms.RoomPlacingList?.RoomPlacing?.find(
          (placing) => placing.RoomPlacingID === roomOffer.RoomPlacingID,
        )?.RoomPlacingName || '';

      return {
        offerKey: [
          roomId,
          roomOffer.PacketID,
          roomOffer.RoomPlacingID,
          reservationParams.checkInDate,
          reservationParams.checkOutDate,
        ].join(':'),
        totalPrice: Math.trunc(parseFloat(price.Cost)),
        dailyPrice: Math.trunc(parseFloat(price.Cost) / nightsCount),
        nightsCount,
        packetName,
        placingName,
        packetId: roomOffer.PacketID,
        roomPlacingId: roomOffer.RoomPlacingID,
      } satisfies HotelBookingOffer;
    })
    .filter((offer): offer is HotelBookingOffer => offer !== null)
    .sort((a, b) => a.totalPrice - b.totalPrice);
}

export async function calculateManualBookingPrice(
  input: ManualBookingCalculationInput,
): Promise<ManualBookingCalculationResult> {
  const { checkInDate, checkOutDate } = parseAndValidateDates(input.checkIn, input.checkOut);

  const listing = await prisma.listing.findUnique({
    where: {
      id: input.listingId,
    },
    include: {
      manualListingData: {
        include: {
          pricePeriods: true,
          rooms: {
            include: {
              pricePeriods: true,
            },
          },
        },
      },
    },
  });

  if (!listing || !listing.manualListingData) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Объект не найден',
    });
  }

  const isHotelType = listing.manualListingData.rooms.length > 0;
  const extraPlaceOptions = {
    extraPlaceFreeAge: listing.manualListingData.extraPlaceFreeAge,
    extraPlacePrice: listing.manualListingData.extraPlacePrice,
  };

  if (isHotelType) {
    if (!input.roomId) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Не указан номер для бронирования',
      });
    }

    const room = listing.manualListingData.rooms.find((item) => item.id === input.roomId);

    if (!room) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Номер не найден',
      });
    }

    const extraCost = calculateExtraPlaceCost(
      extraPlaceOptions,
      input,
      room.places ?? 0,
      room.extraPlaces ?? 0,
    );

    if (extraCost === null) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Номер недоступен для выбранного количества гостей',
      });
    }

    const basePrice = priceUtils.calculateManualPrices(
      room.pricePeriods,
      room.minPrice,
      checkInDate,
      checkOutDate,
    );

    if (!basePrice) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Не удалось рассчитать стоимость бронирования',
      });
    }

    return {
      listingId: listing.id,
      roomId: room.id,
      listingTitle: listing.title,
      roomName: room.name,
      isHotelType: true,
      price: buildPriceSummary(basePrice.totalPrice + extraCost, basePrice.nightsCount),
    };
  }

  const extraCost = calculateExtraPlaceCost(
    extraPlaceOptions,
    input,
    listing.manualListingData.places ?? 0,
    listing.manualListingData.extraPlacesCount ?? 0,
  );

  if (extraCost === null) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Объект недоступен для выбранного количества гостей',
    });
  }

  const basePrice = priceUtils.calculateManualPrices(
    listing.manualListingData.pricePeriods,
    listing.minPrice,
    checkInDate,
    checkOutDate,
  );

  if (!basePrice) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не удалось рассчитать стоимость бронирования',
    });
  }

  return {
    listingId: listing.id,
    roomId: null,
    listingTitle: listing.title,
    roomName: null,
    isHotelType: false,
    price: buildPriceSummary(basePrice.totalPrice + extraCost, basePrice.nightsCount),
  };
}

export async function calculateHotelBookingOffers(
  input: HotelBookingCalculationInput,
): Promise<HotelBookingCalculationResult> {
  parseAndValidateDates(input.checkIn, input.checkOut);

  const listing = await prisma.listing.findUnique({
    where: {
      CID: input.cid,
    },
    include: {
      aleanListingData: {
        include: {
          RoomCategoryList: true,
        },
      },
    },
  });

  if (!listing || !listing.aleanListingData) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Отель не найден',
    });
  }

  const room = listing.aleanListingData.RoomCategoryList.find((item) => item.id === input.roomId);

  if (!room || !room.RoomCategoryCID) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Категория номера не найдена',
    });
  }

  const reservationParams: ReservationParams = {
    hotelCIDs: [input.cid],
    checkInDate: input.checkIn,
    checkOutDate: input.checkOut,
    adults: input.adults,
    childrenAges: input.childrenAges ?? [],
  };

  const availableRooms = await fetchAleanAvailability(reservationParams);
  const offers = mapAleanRoomOffers(
    availableRooms,
    reservationParams,
    room.RoomCategoryCID,
    room.id,
  );

  return {
    listingId: listing.id,
    cid: input.cid,
    hotelTitle: listing.title,
    roomId: room.id,
    roomName: room.RoomCategoryName || room.RoomCategoryShortName || null,
    offers,
  };
}
