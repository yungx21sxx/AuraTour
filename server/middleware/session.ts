import type { H3Event } from 'h3';
import { parseCookies } from 'h3';

import { getUserFromToken } from '#server/utils/auth.utils';
import { hasRequiredScopes, SCOPES } from '#shared/auth/scopes';
import { parseURL } from 'ufo';

interface ScopePermissions {
  [endpoint: string]: SCOPES[];
}

const scopeProtectedPaths: ScopePermissions = {
  '/api/auth/profile': [SCOPES.AUTH],
  '/api/admin/alean-import*': [SCOPES.ADMIN],
  '/api/admin/alean-prices*': [SCOPES.ADMIN],
  '/api/admin/seo-pages*': [SCOPES.ADMIN],
  '/api/bonus/*': [SCOPES.ADMIN, SCOPES.MANAGER],
  '/api/listings/lookup': [SCOPES.ADMIN, SCOPES.MANAGER],
  '/api/listings/admin': [SCOPES.ADMIN, SCOPES.MANAGER],
};

function toPathRegExp(pattern: string) {
  const escapedPattern = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');

  return new RegExp(`^${escapedPattern}$`);
}

function matchPath(patterns: string[], pathname: string) {
  return patterns.find((pattern) => toPathRegExp(pattern).test(pathname));
}

async function resolveSessionUser(event: H3Event, shouldThrowOnAuthError: boolean) {
  const token = parseCookies(event).auth_token;

  if (!token) {
    if (shouldThrowOnAuthError) {
      throw createError({
        statusCode: 401,
        statusMessage: 'Unauthorized: Token not provided',
      });
    }

    return null;
  }

  try {
    return await getUserFromToken(token);
  } catch (error) {
    if (shouldThrowOnAuthError) {
      throw error;
    }

    return null;
  }
}

export default defineEventHandler(async (event: H3Event) => {
  const reqUrl = event.node.req.url || '';
  const { pathname } = parseURL(reqUrl);

  if (!pathname.startsWith('/api')) {
    return;
  }

  const matchedProtectedPath = matchPath(Object.keys(scopeProtectedPaths), pathname);
  const requiredScopes = matchedProtectedPath
    ? (scopeProtectedPaths[matchedProtectedPath] ?? [])
    : [];
  const user = await resolveSessionUser(event, requiredScopes.length > 0);

  if (user) {
    event.context.user = user;
  }

  if (requiredScopes.length > 0) {
    if (!user) {
      throw createError({
        statusCode: 401,
        statusMessage: 'Unauthorized: User not found',
      });
    }

    if (!hasRequiredScopes(requiredScopes, user)) {
      throw createError({
        statusCode: 403,
        statusMessage: 'Forbidden: Access is denied',
      });
    }
  }
});
