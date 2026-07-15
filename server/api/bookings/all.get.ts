import { prisma } from '#server/service/prisma.service';
import type {
  BookingAdminListItemResponse,
  BookingAdminListResponse,
  BookingSortField,
} from '#shared/types/response/booking.response';
import type { BookingStatus as PrismaBookingStatus } from '@prisma/client';
import { Prisma } from '@prisma/client';

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;
const DEFAULT_SORT_FIELD: BookingSortField = 'createdAt';
const VALID_SORT_FIELDS = new Set<BookingSortField>(['createdAt', 'checkIn']);

function parsePositiveInteger(value: unknown, fallback: number) {
  const parsed = Number.parseInt(String(value ?? ''), 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function toIsoString(value: Date | null | undefined) {
  return value ? value.toISOString() : null;
}

function getListingPhoto(
  listing: Prisma.BookingGetPayload<{
    include: {
      listing: {
        include: {
          manualListingData: {
            select: {
              photos: {
                select: {
                  urlMin: true;
                };
              };
            };
          };
          aleanListingData: {
            select: {
              HotelImageList: true;
            };
          };
        };
      };
    };
  }>['listing'],
) {
  try {
    if (listing?.manualListingData?.photos?.length) {
      return listing.manualListingData.photos[0]?.urlMin ?? null;
    }

    if (listing?.aleanListingData?.HotelImageList?.length) {
      return listing.aleanListingData.HotelImageList[0]?.Url ?? null;
    }
  } catch (photoError) {
    console.warn('Error getting photo for listing:', listing?.id, photoError);
  }

  return null;
}

function mapBookingResponse(
  booking: Prisma.BookingGetPayload<{
    include: {
      aleanPaymentInfo: true;
      aleanRoom: {
        select: {
          id: true;
          RoomCategoryName: true;
        };
      };
      listing: {
        include: {
          city: true;
          manualListingData: {
            select: {
              photos: {
                select: {
                  urlMin: true;
                };
              };
            };
          };
          aleanListingData: {
            select: {
              HotelImageList: true;
            };
          };
        };
      };
      user: {
        select: {
          id: true;
          name: true;
          surname: true;
          email: true;
          bonusPoints: true;
          phone: true;
        };
      };
      managedBy: {
        select: {
          name: true;
          surname: true;
          id: true;
        };
      };
      room: {
        select: {
          id: true;
          name: true;
        };
      };
    };
  }>,
): BookingAdminListItemResponse {
  const photo = getListingPhoto(booking.listing);

  return {
    id: booking.id,
    status: booking.status,
    sourceType: booking.sourceType,
    isLandlordCreated: booking.isLandlordCreated,
    createdAt: booking.createdAt.toISOString(),
    checkIn: booking.checkIn.toISOString(),
    checkOut: booking.checkOut.toISOString(),
    nightsCount: booking.nightsCount,
    userName: booking.userName,
    userSurname: booking.userSurname,
    userPhone: booking.userPhone,
    userEmail: booking.userEmail ?? null,
    adults: booking.adults,
    childrens: booking.childrens,
    comment: booking.comment ?? null,
    transfer: booking.transfer,
    transferComment: booking.transferComment ?? null,
    totalPrice: booking.totalPrice,
    prepay: booking.prepay,
    bonusApplied: booking.bonusApplied ?? false,
    bonusAppliedCount: booking.bonusAppliedCount ?? 0,
    totalPriceWithBonus: booking.totalPriceWithBonus ?? booking.totalPrice,
    prepayWithBonus: booking.prepayWithBonus ?? booking.prepay,
    listing: {
      CID: booking.listing?.CID ?? null,
      id: booking.listing?.id ?? 0,
      photo,
      city: booking.listing?.city?.name ?? 'Неизвестно',
      address: booking.listing?.address ?? '',
      title: booking.listing?.title ?? '',
      sourceType: booking.listing?.sourceType ?? 'MANUAL',
    },
    managedBy: booking.managedBy
      ? {
          id: booking.managedBy.id,
          name: booking.managedBy.name,
          surname: booking.managedBy.surname ?? '',
        }
      : null,
    user: booking.user
      ? {
          id: booking.user.id,
          name: booking.user.name,
          surname: booking.user.surname ?? '',
          email: booking.user.email,
          bonusPoints: booking.user.bonusPoints,
          phone: booking.user.phone,
        }
      : null,
    room: booking.room
      ? {
          id: booking.room.id,
          name: booking.room.name,
        }
      : null,
    aleanRoom: booking.aleanRoom
      ? {
          id: booking.aleanRoom.id,
          RoomCategoryName: booking.aleanRoom.RoomCategoryName ?? '',
        }
      : null,
    aleanPaymentInfo: booking.aleanPaymentInfo
      ? {
          prepayDate: toIsoString(booking.aleanPaymentInfo.prepayDate),
          mainPaymentDate: toIsoString(booking.aleanPaymentInfo.mainPaymentDate),
          paymentStatus: booking.aleanPaymentInfo.paymentStatus,
          mainPaymentAmount: booking.aleanPaymentInfo.mainPaymentAmount,
        }
      : null,
  };
}

export default defineEventHandler(async (event): Promise<BookingAdminListResponse> => {
  try {
    const { page, pageSize, cityId, managerId, status, sortBy } = getQuery(event);
    const pageNumber = parsePositiveInteger(page, DEFAULT_PAGE);
    const pageSizeNumber = parsePositiveInteger(pageSize, DEFAULT_PAGE_SIZE);
    const skip = (pageNumber - 1) * pageSizeNumber;
    const filters: Prisma.BookingWhereInput = {};

    if (managerId) {
      filters.managerId = parsePositiveInteger(managerId, 0) || undefined;
    }

    if (status) {
      filters.status = status as PrismaBookingStatus;
    }

    if (cityId) {
      filters.listing = {
        cityId: parsePositiveInteger(cityId, 0),
      };
    }

    const requestedSortField = String(sortBy ?? DEFAULT_SORT_FIELD) as BookingSortField;
    const sortField = VALID_SORT_FIELDS.has(requestedSortField)
      ? requestedSortField
      : DEFAULT_SORT_FIELD;

    const totalCount = await prisma.booking.count({
      where: filters,
    });

    const bookings = await prisma.booking.findMany({
      where: filters,
      skip,
      take: pageSizeNumber,
      orderBy: {
        [sortField]: 'desc',
      },
      include: {
        aleanPaymentInfo: true,
        aleanRoom: {
          select: {
            id: true,
            RoomCategoryName: true,
          },
        },
        listing: {
          include: {
            city: true,
            manualListingData: {
              select: {
                photos: {
                  select: {
                    urlMin: true,
                  },
                },
              },
            },
            aleanListingData: {
              select: {
                HotelImageList: true,
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            surname: true,
            email: true,
            bonusPoints: true,
            phone: true,
          },
        },
        managedBy: {
          select: {
            name: true,
            surname: true,
            id: true,
          },
        },
        room: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return {
      totalCount,
      page: pageNumber,
      pageSize: pageSizeNumber,
      bookings: bookings.map(mapBookingResponse),
    };
  } catch (error) {
    console.error('Bookings API Error:', error);
    throw createError({
      statusCode: 500,
      statusMessage: 'Ошибка сервера при получении бронирований',
    });
  }
});
