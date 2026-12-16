// These functions are deprecated - services should inject UserContextService directly
// Kept for backwards compatibility during transition

export function getCurrentUserId(): string {
  throw new Error(
    'getCurrentUserId() is deprecated. Inject UserContextService into your service constructor instead.'
  );
}

export function getCurrentUserRole(): string {
  throw new Error(
    'getCurrentUserRole() is deprecated. Inject UserContextService into your service constructor instead.'
  );
}

export function getCurrentUserEmail(): string {
  throw new Error(
    'getCurrentUserEmail() is deprecated. Inject UserContextService into your service constructor instead.'
  );
}