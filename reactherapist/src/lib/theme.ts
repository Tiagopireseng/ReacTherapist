import { useEffect, useState } from 'react';

export type Theme = 'dark' | 'light';
const KEY = 'rt-theme';
const listeners = new Set<(t: Theme) => void>();

function read(): Theme {
  return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark';
}

/** Theme for the therapist area. The public site always stays dark. */
export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(read);
  useEffect(() => {
    listeners.add(setTheme);
    return () => void listeners.delete(setTheme);
  }, []);
  const toggle = () => {
    const next: Theme = read() === 'light' ? 'dark' : 'light';
    localStorage.setItem(KEY, next);
    listeners.forEach((l) => l(next));
  };
  return [theme, toggle];
}

/** Apply the theme class to <html> while the therapist area is mounted. */
export function useApplyTheme(theme: Theme) {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('theme-light', theme === 'light');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f6f2ec' : '#070a16');
    return () => {
      root.classList.remove('theme-light');
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#070a16');
    };
  }, [theme]);
}

/** Chart colors validated per surface (dataviz validator: CVD, lightness, contrast). */
export function chartTheme(theme: Theme) {
  return theme === 'light'
    ? { income: '#0b9488', expense: '#e0644d', grid: 'rgb(21 26 40 / 0.08)', tick: '#5f6779', cursor: 'rgb(21 26 40 / 0.05)', dotRing: '#ffffff', tooltip: { background: '#ffffff', border: '1px solid rgb(21 26 40 / 0.1)', borderRadius: 12, color: '#151a28', boxShadow: '0 12px 30px -12px rgb(21 26 40 / 0.25)' } }
    : { income: '#0fb3a3', expense: '#e8705a', grid: 'rgb(255 255 255 / 0.06)', tick: '#94a3b8', cursor: 'rgb(255 255 255 / 0.04)', dotRing: '#0d1224', tooltip: { background: '#151b33', border: '1px solid rgb(255 255 255 / 0.12)', borderRadius: 12, color: '#e2e8f0' } };
}
