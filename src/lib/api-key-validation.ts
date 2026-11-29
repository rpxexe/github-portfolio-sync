export function normalizeApiKeyName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

export function hasDuplicateActiveKeyName(
  existingKeys: Array<{ name: string; revokedAt: Date | string | null }>,
  candidateName: string
): boolean {
  const normalized = normalizeApiKeyName(candidateName).toLowerCase();
  if (!normalized) return false;
  return existingKeys.some(
    (k) =>
      k.revokedAt === null &&
      normalizeApiKeyName(k.name).toLowerCase() === normalized
  );
}
