/**
 * Derives a human-readable display name from an authenticated user's email
 * address. The email local part (before @) is used as the display label only —
 * it is NOT a verified legal name.
 *
 * Transformation:
 *   1. Take the part before "@".
 *   2. Strip any plus-addressing suffix (e.g. "john+work@example.com" → "john").
 *   3. Replace ".", "_" and "-" with spaces.
 *   4. Trim leading/trailing spaces.
 *   5. Capitalize the first letter of each resulting word.
 *
 * Examples:
 *   moses.supuni@example.com   → Moses Supuni
 *   john_chepe@example.com     → John Chepe
 *   mary-matchaya@example.com  → Mary Matchaya
 *   yankho@example.com         → Yankho
 */
export function displayNameFromEmail(email: string | null | undefined): string {
  if (!email) return "Account User";
  const localPart = email.split("@")[0] ?? "";
  if (!localPart) return "Account User";
  const stripped = localPart.split("+")[0] ?? "";
  const spaced = stripped.replace(/[._-]/g, " ").trim();
  if (!spaced) return "Account User";
  return spaced
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

/**
 * Generate avatar initials from a display name.
 * Examples:
 *   Moses Supuni → MS
 *   John Chepe   → JC
 *   Yankho       → Y
 */
export function initialsFromDisplayName(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0]!.charAt(0).toUpperCase();
  return (words[0]!.charAt(0) + words[words.length - 1]!.charAt(0)).toUpperCase();
}
