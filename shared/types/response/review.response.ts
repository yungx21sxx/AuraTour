export type ReviewSource = 'USER' | 'ADMIN' | 'ALEAN'

export interface ListingReviewItem {
  id: number
  userName: string
  reviewedAt: string
  text: string
  source: ReviewSource
  serviceLiked: boolean | null
  /** Оценка по шкале 10. Для Алеана не отдаётся. */
  rating: number | null
  canEdit: boolean
}

export interface ListingReviewsPage {
  sourceType: 'MANUAL' | 'ALEAN'
  averageRating: number | null
  total: number
  page: number
  pageSize: number
  hasOwnReview: boolean
  items: ListingReviewItem[]
}
