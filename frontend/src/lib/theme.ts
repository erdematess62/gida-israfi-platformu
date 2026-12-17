import { api } from './api'
import { darken } from './format'

export type Theme = { brand: string; cream: string; warn: string; background: string; text: string }
export const DEFAULT_THEME: Theme = { brand: '#1f5f3a', cream: '#f6f1e4', warn: '#e8830c', background: '#fafafa', text: '#171717' }

export function applyTheme(t: Theme) {
  const s = document.documentElement.style
  s.setProperty('--color-brand', t.brand); s.setProperty('--color-brand-dark', darken(t.brand))
  s.setProperty('--color-cream', t.cream); s.setProperty('--color-warn', t.warn)
  s.setProperty('--app-bg', t.background); s.setProperty('--app-text', t.text)
}
export async function loadTheme() { try { applyTheme(await api('/api/theme')) } catch { /* varsayılan renkler kalır */ } }
