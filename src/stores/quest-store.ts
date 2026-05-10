import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

export type QuestDifficulty = 'easy' | 'normal' | 'hard' | 'expert';

export type QuestRecord = {
  id: string;
  name: string;
  difficulty: QuestDifficulty;
  createdAt: string;
  updatedAt?: string;
};

export const QUEST_DIFFICULTIES: readonly QuestDifficulty[] = ['easy', 'normal', 'hard', 'expert'];

/**
 * Cloudflare Workers KV parity for a future `QUESTS_KV` binding in `wrangler.toml`.
 * Use the same key strings in Hono handlers: `env.QUESTS_KV.get` / `put` with JSON payloads.
 *
 * Phase 2: expose `GET /api/quests` and `PUT /api/quests/:id` that read/write these keys.
 */
export const KV_QUEST_INDEX_KEY = 'delve-bound:kv:quest:index' as const;

export function kvQuestRecordKey(id: string): string {
  return `delve-bound:kv:quest:${id}`;
}

const ZUSTAND_PERSIST_NAME = 'delve-bound-quest';

type QuestPersistSlice = {
  byId: Record<string, QuestRecord>;
  /** Quest ids, newest first */
  ids: string[];
};

type QuestStoreActions = {
  listQuests: () => QuestRecord[];
  getQuest: (id: string) => QuestRecord | undefined;
  saveQuest: (record: QuestRecord) => void;
  deleteQuest: (id: string) => void;
};

export type QuestStore = QuestPersistSlice & QuestStoreActions;

/**
 * `StateStorage` that mirrors Workers KV layout in localStorage:
 * - `KV_QUEST_INDEX_KEY` → JSON `string[]` of ids
 * - `kvQuestRecordKey(id)` → JSON `QuestRecord`
 *
 * Wrapped with `createJSONStorage` so `persist` receives the `StorageValue` shape zustand v5 expects.
 */
function createKvShapedLocalStorage(): StateStorage {
  return {
    getItem: (name: string): string | null => {
      if (name !== ZUSTAND_PERSIST_NAME) {
        return null;
      }
      try {
        const indexRaw = localStorage.getItem(KV_QUEST_INDEX_KEY);
        if (!indexRaw) {
          return null;
        }
        const ids: string[] = JSON.parse(indexRaw) as string[];
        if (!Array.isArray(ids)) {
          return null;
        }
        const byId: Record<string, QuestRecord> = {};
        for (const id of ids) {
          const row = localStorage.getItem(kvQuestRecordKey(id));
          if (row) {
            byId[id] = JSON.parse(row) as QuestRecord;
          }
        }
        return JSON.stringify({
          state: { byId, ids },
          version: 0,
        });
      } catch {
        return null;
      }
    },
    setItem: (name: string, value: string): void => {
      if (name !== ZUSTAND_PERSIST_NAME) {
        return;
      }
      try {
        const parsed = JSON.parse(value) as { state?: QuestPersistSlice; version?: number };
        const state = parsed.state;
        if (!state?.ids || !state.byId) {
          return;
        }
        const prevRaw = localStorage.getItem(KV_QUEST_INDEX_KEY);
        const prevIds: string[] = prevRaw ? (JSON.parse(prevRaw) as string[]) : [];
        const nextIds = state.ids;
        localStorage.setItem(KV_QUEST_INDEX_KEY, JSON.stringify(nextIds));
        for (const id of nextIds) {
          const rec = state.byId[id];
          if (rec) {
            localStorage.setItem(kvQuestRecordKey(id), JSON.stringify(rec));
          }
        }
        for (const id of prevIds) {
          if (!nextIds.includes(id)) {
            localStorage.removeItem(kvQuestRecordKey(id));
          }
        }
      } catch {
        // ignore corrupt writes
      }
    },
    removeItem: (name: string): void => {
      if (name !== ZUSTAND_PERSIST_NAME) {
        return;
      }
      try {
        const indexRaw = localStorage.getItem(KV_QUEST_INDEX_KEY);
        if (indexRaw) {
          const ids = JSON.parse(indexRaw) as string[];
          if (Array.isArray(ids)) {
            for (const id of ids) {
              localStorage.removeItem(kvQuestRecordKey(id));
            }
          }
        }
        localStorage.removeItem(KV_QUEST_INDEX_KEY);
      } catch {
        // ignore
      }
    },
  };
}

export const useQuestStore = create<QuestStore>()(
  persist(
    (set, get) => ({
      byId: {},
      ids: [],
      listQuests: () => {
        const { ids, byId } = get();
        return ids.map((id) => byId[id]).filter((q): q is QuestRecord => Boolean(q));
      },
      getQuest: (id) => get().byId[id],
      saveQuest: (record) => {
        set((s) => {
          const nextRecord: QuestRecord = {
            ...record,
            updatedAt: new Date().toISOString(),
          };
          const exists = Boolean(s.byId[record.id]);
          const nextById = { ...s.byId, [record.id]: nextRecord };
          const nextIds = exists ? s.ids : [record.id, ...s.ids.filter((x) => x !== record.id)];
          return { byId: nextById, ids: nextIds };
        });
      },
      deleteQuest: (id) => {
        set((s) => {
          const { [id]: _removed, ...rest } = s.byId;
          return { byId: rest, ids: s.ids.filter((x) => x !== id) };
        });
      },
    }),
    {
      name: ZUSTAND_PERSIST_NAME,
      storage: createJSONStorage(() => createKvShapedLocalStorage()),
      partialize: (s): QuestPersistSlice => ({ byId: s.byId, ids: s.ids }),
    },
  ),
);
