import { prisma } from '#server/db/prisma';
import { searchListingsByTitle } from '#server/modules/listing/titleSearch';
import { hasRequiredScopes, SCOPES } from '#shared/auth/scopes';
import type {
  ListingLookupResponse,
  ListingSourceType,
} from '#shared/types/response/listing.response';

const REQUIRED_SCOPES = [SCOPES.ADMIN, SCOPES.MANAGER] as const;
const MIN_QUERY_LENGTH = 2;
const RESULT_LIMIT = 20;

function readQueryString(value: unknown) {
  const rawValue = Array.isArray(value) ? value[0] : value;

  return typeof rawValue === 'string' ? rawValue.trim() : '';
}

export default defineEventHandler(async (event): Promise<ListingLookupResponse> => {
  const actor = event.context.user;

  if (!actor) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized: User not found',
    });
  }

  if (!hasRequiredScopes(REQUIRED_SCOPES, actor)) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden: Access is denied',
    });
  }

  const q = readQueryString(getQuery(event).q);

  if (q.length < MIN_QUERY_LENGTH) {
    return { listings: [] };
  }

  const listings = await prisma.listing.findMany({
    select: {
      id: true,
      title: true,
      CID: true,
      sourceType: true,
      city: {
        select: {
          name: true,
        },
      },
    },
  });

  return {
    listings: searchListingsByTitle(listings, q)
      .slice(0, RESULT_LIMIT)
      .map((listing) => ({
        id: listing.id,
        title: listing.title,
        city: listing.city.name,
        sourceType: listing.sourceType as ListingSourceType,
        cid: listing.CID,
      })),
  };
});
