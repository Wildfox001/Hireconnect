import { useEffect, useRef } from 'react';

// Refresh mounted views after writes, when returning to the tab, and periodically.
export function useLiveRefresh(callback, enabled = true, immediate = true) {
  const latest = useRef(callback);
  latest.current = callback;
  useEffect(() => {
    if (!enabled) return;
    let timer;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { if (!document.hidden) latest.current(); }, 120);
    };
    const visible = () => { if (!document.hidden) schedule(); };
    if (immediate) schedule();
    const interval = setInterval(visible, 20000);
    window.addEventListener('focus', visible);
    window.addEventListener('hireconnect:changed', schedule);
    window.addEventListener('storage', schedule);
    document.addEventListener('visibilitychange', visible);
    return () => {
      clearTimeout(timer); clearInterval(interval);
      window.removeEventListener('focus', visible);
      window.removeEventListener('hireconnect:changed', schedule);
      window.removeEventListener('storage', schedule);
      document.removeEventListener('visibilitychange', visible);
    };
  }, [enabled, immediate]);
}

export function announceChange() {
  window.dispatchEvent(new Event('hireconnect:changed'));
  try { localStorage.setItem('hireconnect:changed', String(Date.now())); } catch { /* Storage may be disabled. */ }
}
