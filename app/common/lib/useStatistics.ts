import { apiFetch } from '~/common/api/client';

export default () => {
  async function incrementStatistic(
    metric: 'views' | 'likes' | 'favorites' | 'bookings' | 'revenue' | 'submits' | 'whatsup',
    listingId: number,
  ) {
    return apiFetch(`/api/statistics/${listingId}/update`, {
      method: 'POST',
      body: {
        metric,
        value: 1,
      },
    });
  }
  return {
    incrementStatistic,
  };
};
