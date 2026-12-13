/**
 * Parse a prize's `image_url` field into one or more valid image sources.
 * Supports single URLs/data-URIs as well as pipe-separated local/remote paths
 * (e.g. "/ነጠላ.png|/ዳዊት.png" for combined prizes).
 */
export function parsePrizeImages(imageUrl?: string | null): string[] {
  const raw = String(imageUrl || '').trim();
  if (!raw) return [];
  if (raw.startsWith('data:')) {
    return [raw];
  }
  return raw
    .split('|')
    .map((part) => part.trim())
    .filter((part) => Boolean(part) && !part.includes('share.google'));
}

/**
 * Split a prize description into concise spec/feature tags on separators.
 */
export function splitPrizeSpecs(description?: string | null): string[] {
  if (!description) return [];
  return description
    .split(/[•,\n|]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}
