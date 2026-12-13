/**
 * Shared username validation pattern used across onboarding, profile update,
 * and any other endpoint that accepts a username.
 *
 * Rules:
 * - 3–30 characters
 * - Alphanumeric, underscore, hyphen, and period allowed
 * - Case-insensitive (stored in lowercase)
 */
export const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/i

export function isValidUsername(value: string): boolean {
  return USERNAME_PATTERN.test(value)
}

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase()
}
