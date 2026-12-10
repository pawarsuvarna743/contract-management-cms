import { createContext, useContext, useEffect, useState } from 'react';

const ThemeCtx = createContext(null);
export const useTheme = () => useContext(ThemeCtx);

export function ThemeProvider({ children }) {
  const [pref, setPref] = useState(() => { try { return localStorage.getItem('cf_theme') || 'system'; } catch { return 'system'; } });
  const [sysDark, setSysDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)'); const fn = (e) => setSysDark(e.matches);
    mq.addEventListener('change', fn); return () => mq.removeEventListener('change', fn);
  }, []);
  const dark = pref === 'dark' || (pref === 'system' && sysDark);
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); }, [dark]);
  const set = (p) => { setPref(p); try { localStorage.setItem('cf_theme', p); } catch { /* ignore */ } };
  return <ThemeCtx.Provider value={{ pref, dark, set, toggle: () => set(dark ? 'light' : 'dark') }}>{children}</ThemeCtx.Provider>;
}
