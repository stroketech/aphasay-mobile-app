import type { Row } from './model';

type Storage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, data: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

// Serialize read-modify-write even across rapid exits and reopens. Reset can
// recover from malformed storage without reading it first.
export function localLog(store: Storage) {
  let tail = Promise.resolve();
  function queue(operation: () => Promise<Row[]>) {
    const pending = tail.then(operation);
    tail = pending.then(() => {}, () => {});
    return pending;
  }
  return {
    read(key: string, normalize: (data: unknown) => Row[], append?: Row) {
      return queue(async () => {
        const raw = await store.getItem(key);
        const rows = normalize(raw === null ? [] : JSON.parse(raw));
        if (!append) return rows;
        const next = normalize([append, ...rows]);
        await store.setItem(key, JSON.stringify(next));
        return next;
      });
    },
    clear(key: string) {
      return queue(async () => {
        await store.removeItem(key);
        return [];
      });
    },
  };
}
