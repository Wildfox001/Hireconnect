const KEY = 'hireconnect_display_preferences';

export function readPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { compact: saved.compact === true, reducedMotion: saved.reducedMotion === true };
  } catch { return { compact: false, reducedMotion: false }; }
}

export function applyPreferences(preferences) {
  document.documentElement.dataset.compact = String(preferences.compact);
  document.documentElement.dataset.reducedMotion = String(preferences.reducedMotion);
}

export function savePreferences(preferences) {
  localStorage.setItem(KEY, JSON.stringify(preferences));
  applyPreferences(preferences);
}
