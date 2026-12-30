import type { PersistedLearningState } from "@/types/learning";
import type { LearningRepository, StorageWriteResult } from "./repository";
import { parsePersistedLearningState } from "./stateSchema";

const DB_NAME = "socratia-learning-db";
const DB_VERSION = 1;
const STORE_NAME = "state";
const STATE_KEY = "primary";
const LS_FALLBACK_KEY = "socratia-learning-state-v1";

export function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { name?: string; code?: number; message?: string };
  return (
    e.name === "QuotaExceededError" ||
    e.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    e.code === 22 ||
    e.code === 1014 ||
    /quota/i.test(e.message ?? "")
  );
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB open failed"));
  });
}

export class IndexedDbLearningRepository implements LearningRepository {
  async loadState(): Promise<PersistedLearningState | null> {
    if (typeof window === "undefined") return null;

    try {
      const db = await openDb();
      const value = await new Promise<unknown>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(STATE_KEY);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => reject(req.error);
      });
      db.close();
      if (value !== null) {
        const validated = parsePersistedLearningState(value);
        if (validated) return validated;
      }
    } catch {
      // Fall back transparently to LocalStorage
    }

    try {
      const raw = window.localStorage.getItem(LS_FALLBACK_KEY);
      if (!raw) return null;
      return parsePersistedLearningState(JSON.parse(raw));
    } catch {
      return null;
    }
  }

  async saveState(state: PersistedLearningState): Promise<StorageWriteResult> {
    if (typeof window === "undefined") {
      return { ok: true, quotaExceeded: false, persistedTo: "memory-only" };
    }

    let lsSaved = false;
    let quotaExceeded = false;

    // 1. Try fast LocalStorage mirror for immediate reload resilience
    try {
      window.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(state));
      lsSaved = true;
    } catch (err) {
      if (isQuotaExceededError(err)) {
        quotaExceeded = true;
      }
    }

    // 2. Write to the single IndexedDB database (handles larger scripts/PDFs)
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        store.put(state, STATE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
      });
      db.close();
      return { ok: true, quotaExceeded: false, persistedTo: "indexeddb" };
    } catch (err) {
      if (isQuotaExceededError(err)) {
        quotaExceeded = true;
      }
      if (lsSaved) {
        return {
          ok: true,
          quotaExceeded,
          persistedTo: "localstorage",
        };
      }
      return {
        ok: false,
        quotaExceeded,
        persistedTo: "memory-only",
      };
    }
  }

  async resetState(): Promise<void> {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(LS_FALLBACK_KEY);
    } catch {
      // ignore
    }
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).delete(STATE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {
      // ignore
    }
  }
}

export const learningRepository: LearningRepository =
  new IndexedDbLearningRepository();
