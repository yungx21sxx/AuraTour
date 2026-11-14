import type { Prisma } from '~~/prisma/generated/client';

import { prisma } from '#server/db/prisma';
import { getAleanAvailabilityWithRetry } from '../availability';
import type { ReservationParams } from '#server/types/alean.soap';
import type { AleanPricesLogLevel } from '#shared/types/admin/alean-prices';

import { getErrorMessage, isAbortError, throwIfAborted } from './errors';
import { extractRoomOffers } from './offers';
import type { MonthlyRange } from './ranges';

export type AleanPriceListing = Prisma.ListingGetPayload<{
  include: {
    aleanListingData: {
      include: {
        RoomCategoryList: true;
      };
    };
  };
}>;

export type ListingPriceImportResult =
  | { status: 'skipped' }
  | { status: 'no-prices'; hotelCID: string }
  | { status: 'error'; message: string }
  | {
      status: 'updated';
      hotelCID: string;
      createdPeriods: number;
      failedRangesCount: number;
    };

async function fetchAvailabilityWithRetry(params: ReservationParams, signal?: AbortSignal) {
  throwIfAborted(signal);
  return await getAleanAvailabilityWithRetry(params, signal);
}

export async function importListingPrices(
  listing: AleanPriceListing,
  monthlyRanges: MonthlyRange[],
  signal: AbortSignal,
  onLog: (level: AleanPricesLogLevel, message: string) => void,
): Promise<ListingPriceImportResult> {
  try {
    throwIfAborted(signal);

    const hotelCID = listing.CID ?? listing.aleanListingData?.CID ?? null;
    const roomCategories = listing.aleanListingData?.RoomCategoryList ?? [];

    if (!hotelCID || roomCategories.length === 0) {
      return { status: 'skipped' };
    }

    const roomCategoryCIDs = roomCategories
      .map((room) => room.RoomCategoryCID)
      .filter((cid): cid is string => Boolean(cid));

    if (roomCategoryCIDs.length === 0) {
      return { status: 'skipped' };
    }

    onLog('info', `Обрабатываю цены для ${hotelCID}`);

    const periodsToCreate: Array<{
      roomCategoryCID: string;
      startDate: Date;
      endDate: Date;
      price: number;
    }> = [];
    const roomMinByCategory = new Map<string, number>();
    let failedRangesCount = 0;

    for (const range of monthlyRanges) {
      throwIfAborted(signal);

      try {
        const params: ReservationParams = {
          hotelCIDs: [hotelCID],
          checkInDate: range.checkInDate,
          checkOutDate: range.checkOutDate,
          adults: 2,
          childrenAges: [],
        };
        const availableRooms = await fetchAvailabilityWithRetry(params, signal);

        if (!availableRooms?.RoomCategoryList) {
          throw new Error('Alean не вернул ReservationAbodeTable');
        }

        const roomCIDsWithPrices = extractRoomOffers(availableRooms, roomCategories, params);

        for (const room of roomCIDsWithPrices) {
          const minDailyPrice = Math.min(...room.roomOffers.map((offer) => offer.dailyPrice));

          if (!Number.isFinite(minDailyPrice)) {
            continue;
          }

          periodsToCreate.push({
            roomCategoryCID: room.roomCategoryCID,
            price: minDailyPrice,
            startDate: range.periodStartDate,
            endDate: range.periodEndDate,
          });

          const currentMinPrice = roomMinByCategory.get(room.roomCategoryCID);
          if (currentMinPrice === undefined || minDailyPrice < currentMinPrice) {
            roomMinByCategory.set(room.roomCategoryCID, minDailyPrice);
          }
        }
      } catch (error) {
        if (isAbortError(error)) {
          throw error;
        }

        failedRangesCount += 1;
        onLog(
          'warning',
          `Не удалось получить период ${range.checkInDate} - ${range.checkOutDate} для ${hotelCID}: ${getErrorMessage(error)}`,
        );
        continue;
      }
    }

    if (periodsToCreate.length === 0) {
      return { status: 'no-prices', hotelCID };
    }

    const listingMinPrice = Math.min(...Array.from(roomMinByCategory.values()));
    throwIfAborted(signal);

    await prisma.$transaction(async (tx) => {
      await tx.aleanPricePeriod.createMany({
        data: periodsToCreate,
      });

      for (const [roomCategoryCID, minPrice] of roomMinByCategory.entries()) {
        await tx.roomCategory.update({
          where: {
            RoomCategoryCID: roomCategoryCID,
          },
          data: {
            minPrice,
          },
        });
      }

      if (Number.isFinite(listingMinPrice)) {
        await tx.listing.update({
          where: {
            id: listing.id,
          },
          data: {
            minPrice: listingMinPrice,
          },
        });
      }
    });

    return {
      status: 'updated',
      hotelCID,
      createdPeriods: periodsToCreate.length,
      failedRangesCount,
    };
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }

    return { status: 'error', message: getErrorMessage(error) };
  }
}
