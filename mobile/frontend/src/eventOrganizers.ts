type Presidency = { community_id: string; community_name: string; role: 'president' };

// Preview only. Publishing must check current membership on the server.
export function presidencies(roles: unknown): Presidency[] {
  if (!Array.isArray(roles)) return [];
  return roles.filter((entry): entry is Presidency =>
    entry?.role === 'president' &&
    typeof entry.community_id === 'string' && !!entry.community_id.trim() &&
    typeof entry.community_name === 'string' && !!entry.community_name.trim());
}
