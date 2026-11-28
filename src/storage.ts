// Small helpers to remember settings on this phone (saved words, text size...).
// localStorage can fail (private mode, full storage), so every call is safe.

const PREFIX = 'ennis-explorer:';

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function save<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Not important: the app still works, it just does not remember.
  }
}
