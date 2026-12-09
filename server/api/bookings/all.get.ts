import type {
  BookingAdminListItemResponse,
  BookingAdminListResponse,
  BookingSortField,
  BookingSortOrder
} from '#shared/types/response/booking.response'
import { BookingSourceType, BookingStatus, Prisma } from '~~/prisma/generated/client'
import { prisma } from '#server/db/prisma'
import { aleanPhotoUrl } from '#server/modules/alean/photo-url'

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 10
const DEFAULT_SORT_FIELD: BookingSortField = 'createdAt'
const DEFAULT_SORT_ORDER: BookingSortOrder = 'desc'
const FULL_PHONE_DIGIT_LENGTH = 11
const CALENDAR_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const VALID_SORT_FIELDS = new Set<BookingSortField>([
  'createdAt',
  'checkIn',
  'checkOut',
  'totalPrice'
])
const BOOKING_STATUSES = new Set<string>(Object.values(BookingStatus))
const BOOKING_SOURCE_TYPES = new Set<string>(Object.values(BookingSourceType))
const PHONE_SEPARATORS = [' ', '+', '(', ')', '-', '.', '\u00A0'] as const

function parsePositiveInteger(value: unknown, fallback: number) {
  const parsed = Number.parseInt(String(value ?? ''), 10)

  return Number.isFinite(parsed) && parsed > 0
    ? parsed
    : fallback
}

function readQueryString(value: unknown) {
  const rawValue = Array.isArray(value)
    ? value[0]
    : value

  if (typeof rawValue === 'string') {
    return rawValue.trim()
  }

  if (typeof rawValue === 'number' && Number.isFinite(rawValue)) {
    return String(rawValue)
  }

  return ''
}

function isBookingStatus(value: string): value is BookingStatus {
  return BOOKING_STATUSES.has(value)
}

function readBookingStatuses(value: unknown) {
  const rawValues = Array.isArray(value)
    ? value
    : [value]

  return rawValues
    .flatMap(item => readQueryString(item).split(','))
    .map(item => item.trim())
    .filter(isBookingStatus)
}

function isBookingSourceType(value: string): value is BookingSourceType {
  return BOOKING_SOURCE_TYPES.has(value)
}

function isSortField(value: string): value is BookingSortField {
  return VALID_SORT_FIELDS.has(value as BookingSortField)
}

function isSortOrder(value: string): value is BookingSortOrder {
  return value === 'asc' || value === 'desc'
}

function digitsOnly(value: string) {
  return value.replace(/\D/g, '')
}

function parseCalendarDate(value: unknown, bound: 'start' | 'end') {
  const match = CALENDAR_DATE_PATTERN.exec(readQueryString(value))

  if (!match) {
    return undefined
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const start = new Date(Date.UTC(year, month - 1, day))

  if (
    start.getUTCFullYear() !== year
    || start.getUTCMonth() !== month - 1
    || start.getUTCDate() !== day
  ) {
    return undefined
  }

  if (bound === 'start') {
    return start
  }

  return new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999))
}

function sumOrZero(value: number | null | undefined) {
  return value ?? 0
}

function phoneSearchNeedles(digits: string) {
  if (!/^\d+$/.test(digits)) {
    return []
  }

  const needles = new Set<string>([digits])
  const hasTrunkPrefix = digits.startsWith('7') || digits.startsWith('8')

  if (digits.length >= FULL_PHONE_DIGIT_LENGTH && hasTrunkPrefix) {
    needles.add(`${digits.startsWith('8')
      ? '7'
      : '8'}${digits.slice(1)}`)
  }

  if (digits.length === FULL_PHONE_DIGIT_LENGTH && hasTrunkPrefix) {
    needles.add(digits.slice(1))
  }

  return [...needles]
}

// SQLite filters cannot regexp-replace, so separators are stripped before a digit LIKE.
function normalizedUserPhoneSql() {
  return PHONE_SEPARATORS.reduce(
    (expression, separator) => Prisma.sql`REPLACE(${expression}, ${separator}, '')`,
    Prisma.sql`"userPhone"`
  )
}

function readRawIds(rows: Array<{ id: number | bigint }>) {
  return rows.flatMap((row) => {
    const id = typeof row.id === 'bigint'
      ? Number(row.id)
      : row.id

    return Number.isSafeInteger(id)
      ? [id]
      : []
  })
}

async function findBookingIdsByPhoneDigits(digits: string) {
  const needles = phoneSearchNeedles(digits)

  if (needles.length === 0) {
    return []
  }

  const matches = needles.map(
    needle => Prisma.sql`${normalizedUserPhoneSql()} LIKE ${`%${needle}%`}`
  )
  const rows = await prisma.$queryRaw<Array<{ id: number | bigint }>>`
    SELECT "id"
    FROM "Booking"
    WHERE ${Prisma.join(matches, ' OR ')}
  `

  return readRawIds(rows)
}

// Stored check-in values are epoch milliseconds. Prisma Date filters bind ISO text,
// which does not match those integers, so the bounds are compared as milliseconds.
function checkInMillisSql() {
  return Prisma.sql`
    CASE
      WHEN typeof("checkIn") = 'integer' THEN "checkIn"
      ELSE CAST(strftime('%s', "checkIn") AS INTEGER) * 1000
    END
  `
}

async function findBookingIdsByCheckIn(from?: Date, to?: Date) {
  const bounds: Prisma.Sql[] = []

  if (from) {
    bounds.push(Prisma.sql`${checkInMillisSql()} >= ${from.getTime()}`)
  }

  if (to) {
    bounds.push(Prisma.sql`${checkInMillisSql()} <= ${to.getTime()}`)
  }

  if (bounds.length === 0) {
    return []
  }

  const rows = await prisma.$queryRaw<Array<{ id: number | bigint }>>`
    SELECT "id"
    FROM "Booking"
    WHERE ${Prisma.join(bounds, ' AND ')}
  `

  return readRawIds(rows)
}

async function guestSearchFilter(search: string): Promise<Prisma.BookingWhereInput[]> {
  const guestMatches: Prisma.BookingWhereInput[] = [
    {
      userName: { contains: search }
    },
    {
      userSurname: { contains: search }
    }
  ]

  if (/^\d+$/.test(search)) {
    const bookingId = Number(search)

    if (Number.isSafeInteger(bookingId) && bookingId > 0 && String(bookingId) === search) {
      guestMatches.push({ id: bookingId })
    }
  }

  const phoneIds = await findBookingIdsByPhoneDigits(digitsOnly(search))

  if (phoneIds.length > 0) {
    guestMatches.push({
      id: { in: phoneIds }
    })
  }

  return guestMatches
}

function toIsoString(value: Date | null | undefined) {
  return value
    ? value.toISOString()
    : null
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
                  urlMin: true
                }
              }
            }
          }
          aleanListingData: {
            select: {
              HotelImageList: true
            }
          }
        }
      }
    }
  }>['listing']
) {
  try {
    if (listing?.manualListingData?.photos?.length) {
      return listing.manualListingData.photos[0]?.urlMin ?? null
    }

    if (listing?.aleanListingData?.HotelImageList?.length) {
      return listing.aleanListingData.HotelImageList[0]
        ? aleanPhotoUrl(listing.aleanListingData.HotelImageList[0])
        : null
    }
  } catch (photoError) {
    console.warn('Error getting photo for listing:', listing?.id, photoError)
  }

  return null
}

function mapBookingResponse(
  booking: Prisma.BookingGetPayload<{
    include: {
      aleanPaymentInfo: true
      aleanRoom: {
        select: {
          id: true
          RoomCategoryName: true
        }
      }
      listing: {
        include: {
          city: true
          manualListingData: {
            select: {
              photos: {
                select: {
                  urlMin: true
                }
              }
            }
          }
          aleanListingData: {
            select: {
              HotelImageList: true
            }
          }
        }
      }
      user: {
        select: {
          id: true
          name: true
          surname: true
          patronymic: true
          email: true
          bonusPoints: true
          phone: true
        }
      }
      managedBy: {
        select: {
          name: true
          surname: true
          id: true
        }
      }
      room: {
        select: {
          id: true
          name: true
        }
      }
      aleanBookingPacket: {
        select: {
          packetName: true
          placingName: true
        }
      }
    }
  }>
): BookingAdminListItemResponse {
  const photo = getListingPhoto(booking.listing)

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
    userPatronymic: booking.userPatronymic ?? null,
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
      sourceType: booking.listing?.sourceType ?? 'MANUAL'
    },
    managedBy: booking.managedBy
      ? {
          id: booking.managedBy.id,
          name: booking.managedBy.name,
          surname: booking.managedBy.surname ?? ''
        }
      : null,
    user: booking.user
      ? {
          id: booking.user.id,
          name: booking.user.name,
          surname: booking.user.surname ?? '',
          patronymic: booking.user.patronymic ?? null,
          email: booking.user.email,
          bonusPoints: booking.user.bonusPoints,
          phone: booking.user.phone
        }
      : null,
    room: booking.room
      ? {
          id: booking.room.id,
          name: booking.room.name
        }
      : null,
    aleanRoom: booking.aleanRoom
      ? {
          id: booking.aleanRoom.id,
          RoomCategoryName: booking.aleanRoom.RoomCategoryName ?? ''
        }
      : null,
    aleanBookingPacket: booking.aleanBookingPacket
      ? {
          packetName: booking.aleanBookingPacket.packetName,
          placingName: booking.aleanBookingPacket.placingName
        }
      : null,
    aleanPaymentInfo: booking.aleanPaymentInfo
      ? {
          prepayDate: toIsoString(booking.aleanPaymentInfo.prepayDate),
          mainPaymentDate: toIsoString(booking.aleanPaymentInfo.mainPaymentDate),
          paymentStatus: booking.aleanPaymentInfo.paymentStatus,
          mainPaymentAmount: booking.aleanPaymentInfo.mainPaymentAmount
        }
      : null
  }
}

export default defineEventHandler(async (event): Promise<BookingAdminListResponse> => {
  try {
    const query = getQuery(event)
    const pageNumber = parsePositiveInteger(query.page, DEFAULT_PAGE)
    const pageSizeNumber = parsePositiveInteger(query.pageSize, DEFAULT_PAGE_SIZE)
    const skip = (pageNumber - 1) * pageSizeNumber
    const filters: Prisma.BookingWhereInput = {}
    const listingWhere: Prisma.ListingWhereInput = {}
    const managerId = readQueryString(query.managerId)
    const statuses = readBookingStatuses(query.status)
    const sourceType = readQueryString(query.sourceType)
    const cityId = readQueryString(query.cityId)
    const listingId = parsePositiveInteger(query.listingId, 0)
    const housingTypeId = parsePositiveInteger(query.housingTypeId, 0)
    const search = readQueryString(query.q)
    const checkInFrom = parseCalendarDate(query.checkInFrom, 'start')
    const checkInTo = parseCalendarDate(query.checkInTo, 'end')
    const requestedSortField = readQueryString(query.sortBy)
    const requestedSortOrder = readQueryString(query.sortOrder)
    const sortField = isSortField(requestedSortField)
      ? requestedSortField
      : DEFAULT_SORT_FIELD
    const sortDirection
      = (requestedSortField === '' || isSortField(requestedSortField))
        && isSortOrder(requestedSortOrder)
        ? requestedSortOrder
        : DEFAULT_SORT_ORDER

    if (managerId === 'none') {
      filters.managerId = null
    } else if (managerId) {
      const parsedManagerId = parsePositiveInteger(managerId, 0)

      if (parsedManagerId > 0) {
        filters.managerId = parsedManagerId
      }
    }

    if (statuses.length === 1) {
      filters.status = statuses[0]
    } else if (statuses.length > 1) {
      filters.status = { in: statuses }
    }

    if (isBookingSourceType(sourceType)) {
      filters.sourceType = sourceType
    }

    if (listingId > 0) {
      filters.listingId = listingId
    }

    if (cityId) {
      listingWhere.cityId = parsePositiveInteger(cityId, 0)
    }

    if (housingTypeId > 0) {
      listingWhere.typeId = housingTypeId
    }

    if (cityId || housingTypeId > 0) {
      filters.listing = listingWhere
    }

    const [guestMatches, checkInIds] = await Promise.all([
      search
        ? guestSearchFilter(search)
        : Promise.resolve(null),
      checkInFrom || checkInTo
        ? findBookingIdsByCheckIn(checkInFrom, checkInTo)
        : Promise.resolve(null)
    ])

    if (guestMatches) {
      filters.OR = guestMatches
    }

    if (checkInIds) {
      filters.id = { in: checkInIds }
    }

    const [listCount, summaryAggregate, bookings] = await Promise.all([
      prisma.booking.count({ where: filters }),
      prisma.booking.aggregate({
        where: filters,
        _sum: {
          totalPrice: true,
          prepay: true,
          nightsCount: true
        }
      }),
      prisma.booking.findMany({
        where: filters,
        skip,
        take: pageSizeNumber,
        orderBy: {
          [sortField]: sortDirection
        },
        include: {
          aleanPaymentInfo: true,
          aleanRoom: {
            select: {
              id: true,
              RoomCategoryName: true
            }
          },
          listing: {
            include: {
              city: true,
              manualListingData: {
                select: {
                  photos: {
                    select: {
                      urlMin: true
                    }
                  }
                }
              },
              aleanListingData: {
                select: {
                  HotelImageList: true
                }
              }
            }
          },
          user: {
            select: {
              id: true,
              name: true,
              surname: true,
              patronymic: true,
              email: true,
              bonusPoints: true,
              phone: true
            }
          },
          managedBy: {
            select: {
              name: true,
              surname: true,
              id: true
            }
          },
          room: {
            select: {
              id: true,
              name: true
            }
          },
          aleanBookingPacket: {
            select: {
              packetName: true,
              placingName: true
            }
          }
        }
      })
    ])
    const totalCount = listCount

    return {
      totalCount,
      page: pageNumber,
      pageSize: pageSizeNumber,
      summary: {
        bookings: totalCount,
        totalPrice: sumOrZero(summaryAggregate._sum?.totalPrice),
        prepay: sumOrZero(summaryAggregate._sum?.prepay),
        nights: sumOrZero(summaryAggregate._sum?.nightsCount)
      },
      bookings: bookings.map(mapBookingResponse)
    }
  } catch (error) {
    console.error('Bookings API Error:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Ошибка сервера при получении бронирований'
    })
  }
})
