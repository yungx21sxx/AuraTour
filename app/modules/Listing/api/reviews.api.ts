import type { ReviewCreateDTO } from '~/modules/Listing/entities/listing/model/dto.types';
import type { IReviewResponse } from '~/modules/Listing/entities/listing/model/response.types';

type ReviewAction = 'CREATE' | 'UPDATE';

export class ReviewsApi {
  static async fetchReviews(listingId: number): Promise<IReviewResponse[]> {
    return $fetch(`/api/reviews/listing/${listingId}`);
  }

  static async createOrUpdateReview(
    action: ReviewAction,
    isAdmin: boolean,
    dto: ReviewCreateDTO,
    reviewId: number | null,
  ) {
    if (action === 'UPDATE') {
      if (reviewId === null) {
        throw new Error('Review id is required for update');
      }

      return $fetch(`/api/reviews/${reviewId}`, {
        method: 'PUT',
        body: {
          ...dto,
          isAdmin,
        },
      });
    }

    return $fetch('/api/reviews/create', {
      method: 'POST',
      body: {
        ...dto,
        isAdmin,
      },
    });
  }

  static async deleteReview(reviewId: number | null) {
    if (reviewId === null) {
      throw new Error('Review id is required for delete');
    }

    return $fetch(`/api/reviews/${reviewId}`, {
      method: 'DELETE',
    });
  }
}
