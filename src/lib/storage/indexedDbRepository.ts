import type { PersistedLearningState } from "@/types/learning";
import type { LearningRepository } from "./repository";

const DB_NAME = "socratia-learning-db";
const DB_VERSION = 1;
const STORE_NAME = "state";
const STATE_KEY = "primary";
const LS_FALLBACK_KEY = "socratia-learning-state-v1";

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
      const value = await new Promise<PersistedLearningState | null>(
        (resolve, reject) => {
          const tx = db.transaction(STORE_NAME, "readonly");
          const store = tx.objectStore(STORE_NAME);
          const req = store.get(STATE_KEY);
          req.onsuccess = () =>
            resolve((req.result as PersistedLearningState) ?? null);
          req.onerror = () => reject(req.error);
        }
      );
      db.close();
      if (value) return value;
    } catch {
      // Fall back transparently to LocalStorage
    }

    try {
      const raw = window.localStorage.getItem(LS_FALLBACK_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as PersistedLearningState;
    } catch {
      return null;
    }
  }

  async saveState(state: PersistedLearningState): Promise<void> {
    if (typeof window === "undefined") return;

    // Always write fast LocalStorage mirror for immediate reload resilience
    try {
      window.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors on LS mirror; IndexedDB handles larger PDFs/scripts
    }

    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        store.put(state, STATE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {
      // LocalStorage fallback already saved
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
