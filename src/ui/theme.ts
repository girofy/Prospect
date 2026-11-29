import { useCallback, useEffect, useState } from 'react';

// Tema: automático (segue o aparelho), claro ou escuro. A escolha fica só neste navegador.
export type ThemePref = 'auto' | 'light' | 'dark';
const KEY = 'girofy_theme';

function read(): ThemePref {
  try { const v = localStorage.getItem(KEY); if (v === 'light' || v === 'dark') return v; } catch { /* sem storage */ }
  return 'auto';
}

function apply(p: ThemePref) {
  const dark = p === 'dark' || (p === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#0E0F14' : '#F6F7FB');
}

export function initTheme() { apply(read()); }

export function useTheme() {
  const [pref, setPref] = useState<ThemePref>(read);
  useEffect(() => {
    apply(pref);
    if (pref !== 'auto') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => apply('auto');
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [pref]);
  const set = useCallback((p: ThemePref) => {
    try { if (p === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, p); } catch { /* sem storage */ }
    setPref(p);
  }, []);
  const cycle = useCallback(() => set(pref === 'auto' ? 'dark' : pref === 'dark' ? 'light' : 'auto'), [pref, set]);
  return { pref, set, cycle };
}

// Preferência simples liga/desliga (ex.: mostrar metas e sequência).
export function useFlag(key: string, initial = true): [boolean, (v: boolean) => void] {
  const [v, setV] = useState<boolean>(() => {
    try { const s = localStorage.getItem(key); if (s === '0') return false; if (s === '1') return true; } catch { /* sem storage */ }
    return initial;
  });
  const set = useCallback((n: boolean) => {
    try { localStorage.setItem(key, n ? '1' : '0'); } catch { /* sem storage */ }
    setV(n);
  }, [key]);
  return [v, set];
}
