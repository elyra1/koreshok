import type { KeyValueStorage } from '@wger/core';

/** Browser persistence: localStorage works synchronously, which is fine here. */
export const webStorage: KeyValueStorage = {
  getItem(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Private mode / quota exceeded — data still lives in the query cache.
    }
  },
};
