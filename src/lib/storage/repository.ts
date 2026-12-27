import type { PersistedLearningState } from "@/types/learning";

/**
 * Clean storage abstraction so IndexedDB/LocalStorage can later be swapped
 * for a remote Postgres/Supabase backend without touching UI or domain code.
 */
export interface LearningRepository {
  loadState(): Promise<PersistedLearningState | null>;
  saveState(state: PersistedLearningState): Promise<void>;
  resetState(): Promise<void>;
}
