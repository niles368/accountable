// Test setup: jsdom in this project does not expose localStorage by default,
// so install a minimal shim on `window` so theme persistence can be exercised.
const localStorageShim = (() => {
  const store = new Map<string, string>();
  return {
    getItem: (key: string): string | null => store.get(key) ?? null,
    setItem: (key: string, value: string): void => {
      store.set(key, value);
    },
    removeItem: (key: string): void => {
      store.delete(key);
    },
    clear: (): void => {
      store.clear();
    },
  } as Storage;
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageShim,
  writable: true,
});
