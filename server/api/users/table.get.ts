import type { Prisma } from '~~/prisma/generated/client'
import type { UsersTableItem, UsersTablePageSize, UsersTableResponse, UsersTableRole, UsersTableSortField } from '#shared/types/response/users-table.response'
import { BookingStatus } from '~~/prisma/generated/client'
import { prisma } from '#server/db/prisma'
import {
  USERS_TABLE_ACCOUNT_FILTERS,
  USERS_TABLE_BOOKINGS_FILTERS,
  USERS_TABLE_DEFAULT_PAGE_SIZE,
  USERS_TABLE_DEFAULT_SORT_FIELD,
  USERS_TABLE_DEFAULT_SORT_ORDER,
  USERS_TABLE_EMAIL_FILTERS,
  USERS_TABLE_PAGE_SIZES,
  USERS_TABLE_ROLES,
  USERS_TABLE_SORT_FIELDS

} from '#shared/types/response/users-table.response'

const CONFIRMED_BOOKING_STATUSES = [BookingStatus.CONFIRMED, BookingStatus.COMPLETED] as const
const SEARCH_MAX_LENGTH = 100

const roleTitleByValue = new Map<UsersTableRole, string>(
  USERS_TABLE_ROLES.map(role => [role.value, role.title])
)

interface UsersTableRow {
  id: number
  fullName: string
  role: UsersTableRole
  email: string | null
  phone: string | null
  emailVerified: boolean
  isTemporary: boolean
  createdAt: Date
  bookingsCount: number
  confirmedBookingsCount: number
  confirmedBookingsSum: number
  listingsCount: number
}

function readQueryValue(value: unknown) {
  const rawValue = Array.isArray(value)
    ? value[0]
    : value

  return typeof rawValue === 'string'
    ? rawValue.trim()
    : ''
}

function parsePositiveInteger(value: unknown, fallback: number) {
  const parsed = Number.parseInt(readQueryValue(value), 10)

  return Number.isFinite(parsed) && parsed > 0
    ? parsed
    : fallback
}

function isOneOf<T extends string | number>(values: readonly T[], value: string | number): value is T {
  return (values as readonly (string | number)[]).includes(value)
}

function parseEnum<T extends string>(values: readonly T[], value: string, message: string) {
  if (!isOneOf(values, value)) {
    throw createError({
      statusCode: 400,
      statusMessage: message
    })
  }

  return value
}

function parseOptionalEnum<T extends string>(values: readonly T[], value: string, message: string) {
  if (!value) {
    return undefined
  }

  return parseEnum(values, value, message)
}

function parsePageSize(value: unknown): UsersTablePageSize {
  const parsed = Number.parseInt(
    readQueryValue(value) || String(USERS_TABLE_DEFAULT_PAGE_SIZE),
    10
  )

  if (!isOneOf(USERS_TABLE_PAGE_SIZES, parsed)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректный размер страницы'
    })
  }

  return parsed
}

function buildFullName(name: string, surname: string | null, patronymic?: string | null) {
  return [name, surname, patronymic].filter(Boolean).join(' ')
}

function digitsOnly(value: string) {
  return value.replace(/\D/g, '')
}

function matchesSearch(row: UsersTableRow, search: string) {
  const query = search.toLocaleLowerCase('ru-RU')
  const fullName = row.fullName.toLocaleLowerCase('ru-RU')
  const email = (row.email ?? '').toLocaleLowerCase('ru-RU')
  const phone = (row.phone ?? '').toLocaleLowerCase('ru-RU')

  if (fullName.includes(query) || email.includes(query) || phone.includes(query)) {
    return true
  }

  const queryDigits = digitsOnly(query)
  if (queryDigits.length < 3) {
    return false
  }

  return digitsOnly(row.phone ?? '').includes(queryDigits)
}

function compareText(left: string, right: string) {
  return left.localeCompare(right, 'ru', { sensitivity: 'base' })
}

function compareRows(left: UsersTableRow, right: UsersTableRow, sortBy: UsersTableSortField) {
  switch (sortBy) {
    case 'fullName':
      return compareText(left.fullName, right.fullName)
    case 'role':
      return compareText(
        roleTitleByValue.get(left.role) ?? left.role,
        roleTitleByValue.get(right.role) ?? right.role
      )
    case 'bookingsCount':
      return left.bookingsCount - right.bookingsCount
    case 'confirmedBookingsCount':
      return left.confirmedBookingsCount - right.confirmedBookingsCount
    case 'confirmedBookingsSum':
      return left.confirmedBookingsSum - right.confirmedBookingsSum
    case 'listingsCount':
      return left.listingsCount - right.listingsCount
    case 'createdAt':
      return left.createdAt.getTime() - right.createdAt.getTime()
    default:
      return 0
  }
}

function toResponseItem(row: UsersTableRow): UsersTableItem {
  return {
    id: row.id,
    fullName: row.fullName,
    role: row.role,
    email: row.email,
    phone: row.phone,
    emailVerified: row.emailVerified,
    isTemporary: row.isTemporary,
    createdAt: row.createdAt.toISOString(),
    bookingsCount: row.bookingsCount,
    confirmedBookingsCount: row.confirmedBookingsCount,
    confirmedBookingsSum: row.confirmedBookingsSum,
    listingsCount: row.listingsCount
  }
}

export default defineEventHandler(async (event): Promise<UsersTableResponse> => {
  const actor = event.context.user

  if (!actor) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Нужна авторизация'
    })
  }

  if (actor.role !== 'ADMIN') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Недостаточно прав'
    })
  }

  const query = getQuery(event)
  const page = parsePositiveInteger(query.page, 1)
  const pageSize = parsePageSize(query.pageSize)
  const sortBy = parseEnum(
    USERS_TABLE_SORT_FIELDS,
    readQueryValue(query.sortBy) || USERS_TABLE_DEFAULT_SORT_FIELD,
    'Некорректное поле сортировки'
  )
  const sortOrder = parseEnum(
    ['asc', 'desc'] as const,
    readQueryValue(query.sortOrder) || USERS_TABLE_DEFAULT_SORT_ORDER,
    'Некорректный порядок сортировки'
  )
  const role = parseOptionalEnum(
    USERS_TABLE_ROLES.map(item => item.value),
    readQueryValue(query.role),
    'Некорректная роль'
  )
  const emailVerified = parseOptionalEnum(
    USERS_TABLE_EMAIL_FILTERS,
    readQueryValue(query.emailVerified),
    'Некорректный фильтр почты'
  )
  const account = parseOptionalEnum(
    USERS_TABLE_ACCOUNT_FILTERS,
    readQueryValue(query.isTemporary),
    'Некорректный фильтр аккаунта'
  )
  const hasBookings = parseOptionalEnum(
    USERS_TABLE_BOOKINGS_FILTERS,
    readQueryValue(query.hasBookings),
    'Некорректный фильтр броней'
  )
  const search = readQueryValue(query.search).slice(0, SEARCH_MAX_LENGTH)

  const where: Prisma.UserWhereInput = {}

  if (role) {
    where.role = role
  }

  if (emailVerified) {
    where.emailVerified = emailVerified === 'verified'
  }

  if (account) {
    where.isTemporary = account === 'temporary'
  }

  if (hasBookings === 'with') {
    where.userBookings = { some: {} }
  }

  if (hasBookings === 'without') {
    where.userBookings = { none: {} }
  }

  const [users, confirmedStats] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        surname: true,
        patronymic: true,
        role: true,
        email: true,
        phone: true,
        emailVerified: true,
        isTemporary: true,
        createdAt: true,
        _count: {
          select: {
            userBookings: true,
            ownerListings: true
          }
        }
      }
    }),
    prisma.booking.groupBy({
      by: ['userId'],
      where: {
        status: {
          in: [...CONFIRMED_BOOKING_STATUSES]
        },
        userId: {
          not: null
        },
        user: where
      },
      _count: {
        _all: true
      },
      _sum: {
        totalPrice: true
      }
    })
  ])

  const confirmedByUserId = new Map<number, { count: number, sum: number }>()

  for (const stat of confirmedStats) {
    if (stat.userId == null) {
      continue
    }

    confirmedByUserId.set(stat.userId, {
      count: stat._count._all,
      sum: stat._sum.totalPrice ?? 0
    })
  }

  const direction = sortOrder === 'asc'
    ? 1
    : -1
  const rows = users
    .map((user): UsersTableRow => {
      const confirmed = confirmedByUserId.get(user.id)

      return {
        id: user.id,
        fullName: buildFullName(user.name, user.surname, user.patronymic),
        role: user.role,
        email: user.email,
        phone: user.phone,
        emailVerified: user.emailVerified,
        isTemporary: user.isTemporary,
        createdAt: user.createdAt,
        bookingsCount: user._count.userBookings,
        confirmedBookingsCount: confirmed?.count ?? 0,
        confirmedBookingsSum: confirmed?.sum ?? 0,
        listingsCount: user._count.ownerListings
      }
    })
    .filter(row => (search
      ? matchesSearch(row, search)
      : true))
    .sort((left, right) => {
      const result = compareRows(left, right, sortBy)

      if (result === 0) {
        return left.id - right.id
      }

      return result * direction
    })

  const totalCount = rows.length
  const start = (page - 1) * pageSize

  return {
    items: rows.slice(start, start + pageSize).map(toResponseItem),
    page,
    pageSize,
    totalCount,
    totalPages: totalCount === 0
      ? 0
      : Math.ceil(totalCount / pageSize)
  }
})
