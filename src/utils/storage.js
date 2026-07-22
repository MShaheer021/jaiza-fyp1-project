export function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}
export function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function updateStorage(key, fallback, updater) {
  const current = readStorage(key, fallback);
  const next = updater(current);
  writeStorage(key, next);
  return next;
}
