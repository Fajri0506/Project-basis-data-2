import axios from 'axios';

let csrfTokenStore: string | null = null;

export function setCsrfToken(token: string | null) {
  csrfTokenStore = token;
}

export function getCookieValue(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : null;
}

export const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toUpperCase();
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const token = csrfTokenStore || getCookieValue('csrf_token');
    if (token) {
      config.headers['X-CSRF-Token'] = token;
    }
  }
  return config;
});

export function getApiErrorMessage(err: unknown, fallback = 'Terjadi kesalahan pada server'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { message?: string; details?: Array<{ path?: string; message?: string }> }
      | undefined;
    if (data?.details && Array.isArray(data.details) && data.details.length > 0) {
      return `${data.message || fallback}: ${data.details.map((d) => d.message).join(', ')}`;
    }
    if (data?.message) return data.message;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}
