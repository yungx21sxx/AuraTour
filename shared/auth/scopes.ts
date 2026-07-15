export enum SCOPES {
  AUTH = 'AUTH',
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  TOURIST = 'TOURIST',
  LANDLORD = 'LANDLORD',
}

type ScopedActor = {
  role?: string | null;
};

function resolveActorRole(actor?: string | ScopedActor | null) {
  if (typeof actor === 'string') {
    return actor;
  }

  return actor?.role ?? null;
}

export function hasRequiredScopes(
  requiredScopes: readonly SCOPES[],
  actor?: string | ScopedActor | null,
) {
  if (!requiredScopes.length) {
    return true;
  }

  const actorRole = resolveActorRole(actor);

  if (!actorRole) {
    return false;
  }

  if (requiredScopes.includes(SCOPES.AUTH)) {
    return true;
  }

  return requiredScopes.includes(actorRole as SCOPES);
}
