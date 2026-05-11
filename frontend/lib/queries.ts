/** Query-key registry. Centralised so refetch invalidation can fan out cleanly. */
export const qk = {
  triage: ["triage"] as const,
  workers: (q?: string) => ["workers", q ?? ""] as const,
  worker: (id: string) => ["workers", id] as const,
  sites: ["sites"] as const,
  permits: ["permits"] as const,
  forecast: ["forecast"] as const,
};
