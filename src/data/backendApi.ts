import type { MenuItem } from '../types/menu'
const origin = (import.meta.env.VITE_API_URL as string | undefined)?.trim().replace(/\/+$/, '')
export const backendEnabled = Boolean(origin)
export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!origin) throw new Error('BACKEND_NOT_CONFIGURED')
  const response = await fetch(origin + path, { ...options, headers: { Accept: 'application/json', ...options.headers } })
  if (!response.ok) throw new Error('API_' + response.status)
  return response.json() as Promise<T>
}
export async function fetchMenu(signal?: AbortSignal): Promise<MenuItem[]> {
  const result = await apiRequest<{items: MenuItem[]; total: number}>('/api/menu', { signal })
  if (!Array.isArray(result.items)) throw new Error('INVALID_MENU')
  return result.items
}
