import type { ListingReviewItem, ListingReviewsPage } from '#shared/types/response/review.response'
import { prisma } from '#server/db/prisma'

const PAGE_SIZE = 10

interface SessionUser {
  id: number
  name: string
  surname?: string | null
  role: string
}

function displayRating(rating: number) {
  return Number((rating * 2).toFixed(1))
}

function accountName(user: SessionUser) {
  const name = [user.name, user.surname].filter(Boolean).join(' ').trim()
  return name || 'Гость'
}

function toItem(
  row: {
    id: number
    userName: string | null
    reviewedAt: Date
    text: string
    source: ListingReviewItem['source']
    serviceLiked: boolean | null
    rating: number | null
  },
  showRating: boolean
): Omit<ListingReviewItem, 'canEdit'> {
  return {
    id: row.id,
    userName: row.userName?.trim() || 'Гость',
    reviewedAt: row.reviewedAt.toISOString(),
    text: row.text,
    source: row.source,
    serviceLiked: row.serviceLiked,
    rating: showRating && row.rating != null
      ? displayRating(row.rating)
      : null
  }
}

export async function getManualReviewSummary(listingId: number) {
  const [stats, reviewCount] = await Promise.all([
    prisma.review.aggregate({
      where: {
        listingId,
        rating: { not: null }
      },
      _avg: { rating: true }
    }),
    prisma.review.count({
      where: { listingId }
    })
  ])

  return {
    averageRating: stats._avg.rating == null
      ? null
      : displayRating(stats._avg.rating),
    reviewCount
  }
}

async function manualAverage(listingId: number) {
  const stats = await prisma.review.aggregate({
    where: {
      listingId,
      rating: { not: null }
    },
    _avg: { rating: true }
  })

  return stats._avg.rating == null
    ? null
    : displayRating(stats._avg.rating)
}

function isStaff(user: { role: string }) {
  return user.role === 'ADMIN' || user.role === 'MANAGER'
}

export async function getListingReviewsPage(
  listingId: number,
  requestedPage: number,
  viewer: { id: number, role: string } | null
): Promise<ListingReviewsPage | null> {
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { id: true, sourceType: true }
  })

  if (!listing) {
    return null
  }

  const showRating = listing.sourceType === 'MANUAL'
  const [total, hasOwnReview, averageRating] = await Promise.all([
    prisma.review.count({
      where: { listingId }
    }),
    viewer
      ? prisma.review
          .findFirst({
            where: { listingId, userId: viewer.id, source: 'USER' },
            select: { id: true }
          })
          .then(Boolean)
      : Promise.resolve(false),
    showRating
      ? manualAverage(listingId)
      : Promise.resolve(null)
  ])
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const page = Math.min(Math.max(requestedPage, 1), pageCount)
  const rows = await prisma.review.findMany({
    where: { listingId },
    orderBy: [
      { reviewedAt: 'desc' },
      { id: 'desc' }
    ],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      id: true,
      userId: true,
      userName: true,
      reviewedAt: true,
      text: true,
      source: true,
      serviceLiked: true,
      rating: true
    }
  })

  return {
    sourceType: listing.sourceType,
    averageRating,
    total,
    page,
    pageSize: PAGE_SIZE,
    hasOwnReview,
    items: rows.map(row => ({
      ...toItem(row, showRating),
      canEdit: viewer != null && (isStaff(viewer) || row.userId === viewer.id)
    }))
  }
}

function parseReviewDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)

  if (!match)
    return null

  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12)

  if (Number.isNaN(date.getTime()))
    return null

  return date
}

export async function createListingReview(
  listingId: number,
  user: SessionUser,
  input: {
    text: string
    rating?: number
    serviceLiked?: boolean
    firstName?: string
    lastName?: string
    reviewedAt?: string
  }
) {
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { id: true, sourceType: true }
  })

  if (!listing) {
    return null
  }

  const firstName = input.firstName?.trim() ?? ''
  const lastName = input.lastName?.trim() ?? ''
  const asSomeoneElse = firstName.length > 0 || lastName.length > 0
  const isStaff = user.role === 'ADMIN' || user.role === 'MANAGER'
  const ownReview = await prisma.review.findFirst({
    where: { listingId, userId: user.id, source: 'USER' },
    select: { id: true }
  })

  if ((asSomeoneElse || input.reviewedAt) && !isStaff) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Дату и имя автора может указать только сотрудник'
    })
  }

  if (asSomeoneElse && (!firstName || !lastName)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите имя и фамилию'
    })
  }

  const reviewedAt = input.reviewedAt
    ? parseReviewDate(input.reviewedAt)
    : new Date()

  if (!reviewedAt) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите дату отзыва'
    })
  }

  if (!asSomeoneElse && ownReview) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Вы уже оставили отзыв'
    })
  }

  const isManual = listing.sourceType === 'MANUAL'

  if (isManual && (input.rating == null || input.rating < 0.5 || input.rating > 5)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Поставьте оценку от 0,5 до 5'
    })
  }

  if (!isManual && typeof input.serviceLiked !== 'boolean') {
    throw createError({
      statusCode: 400,
      statusMessage: 'Отметьте, понравился ли отдых'
    })
  }

  const review = await prisma.review.create({
    data: {
      source: asSomeoneElse ? 'ADMIN' : 'USER',
      text: input.text.trim(),
      userName: asSomeoneElse
        ? `${firstName} ${lastName}`
        : accountName(user),
      rating: isManual ? input.rating : null,
      serviceLiked: isManual ? null : input.serviceLiked,
      reviewedAt,
      userId: user.id,
      listingId
    },
    select: {
      id: true,
      userName: true,
      reviewedAt: true,
      text: true,
      source: true,
      serviceLiked: true,
      rating: true
    }
  })

  return {
    review: toItem(review, isManual),
    averageRating: isManual
      ? await manualAverage(listingId)
      : null,
    total: await prisma.review.count({
      where: { listingId }
    }),
    hasOwnReview: Boolean(ownReview) || !asSomeoneElse
  }
}

export async function deleteListingReview(
  listingId: number,
  reviewId: number,
  user: SessionUser
) {
  const review = await prisma.review.findFirst({
    where: { id: reviewId, listingId },
    select: { id: true, userId: true }
  })

  if (!review)
    return null

  if (!isStaff(user) && review.userId !== user.id) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Можно удалить только свой отзыв'
    })
  }

  await prisma.review.delete({
    where: { id: reviewId }
  })

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { sourceType: true }
  })
  const isManual = listing?.sourceType === 'MANUAL'

  return {
    averageRating: isManual
      ? await manualAverage(listingId)
      : null,
    total: await prisma.review.count({
      where: { listingId }
    })
  }
}

export async function updateListingReview(
  listingId: number,
  reviewId: number,
  user: SessionUser,
  input: {
    text: string
    rating?: number
    serviceLiked?: boolean
    firstName?: string
    lastName?: string
    reviewedAt?: string
  }
) {
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { id: true, sourceType: true }
  })

  if (!listing)
    return null

  const current = await prisma.review.findFirst({
    where: { id: reviewId, listingId },
    select: { id: true, userId: true }
  })

  if (!current)
    return null

  if (!isStaff(user) && current.userId !== user.id) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Можно изменить только свой отзыв'
    })
  }

  const isManual = listing.sourceType === 'MANUAL'

  if (isManual && (input.rating == null || input.rating < 0.5 || input.rating > 5)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Поставьте оценку от 0,5 до 5'
    })
  }

  if (!isManual && typeof input.serviceLiked !== 'boolean') {
    throw createError({
      statusCode: 400,
      statusMessage: 'Отметьте, понравился ли отдых'
    })
  }

  const firstName = input.firstName?.trim() ?? ''
  const lastName = input.lastName?.trim() ?? ''

  if (isStaff(user) && (firstName || lastName) && (!firstName || !lastName)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите имя и фамилию'
    })
  }

  const reviewedAt = input.reviewedAt && isStaff(user)
    ? parseReviewDate(input.reviewedAt)
    : null

  if (input.reviewedAt && isStaff(user) && !reviewedAt) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите дату отзыва'
    })
  }

  const review = await prisma.review.update({
    where: { id: reviewId },
    data: {
      text: input.text.trim(),
      rating: isManual ? input.rating : null,
      serviceLiked: isManual ? null : input.serviceLiked,
      ...(isStaff(user) && firstName && lastName
        ? { userName: `${firstName} ${lastName}` }
        : {}),
      ...(reviewedAt
        ? { reviewedAt }
        : {})
    },
    select: {
      id: true,
      userName: true,
      reviewedAt: true,
      text: true,
      source: true,
      serviceLiked: true,
      rating: true
    }
  })

  return {
    review: toItem(review, isManual),
    averageRating: isManual
      ? await manualAverage(listingId)
      : null,
    total: await prisma.review.count({
      where: { listingId }
    })
  }
}
