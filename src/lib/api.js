import { prepareUploadFile } from './compressImage';

export const API_URL = import.meta.env.VITE_API_URL || 'https://woodifyapi.techvoid.dev/api';
const TOKEN_KEY = 'woodify-admin-token';

export const auth = {
  get token() {
    return localStorage.getItem(TOKEN_KEY);
  },
  set(token) {
    localStorage.setItem(TOKEN_KEY, token);
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
  },
};

export async function request(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  if (auth.token) headers.Authorization = `Bearer ${auth.token}`;
  if (body) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
  } catch {
    throw new Error('Cannot reach the API. Check VITE_API_URL / that the backend is up.');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/auth/login') {
    auth.clear();
    window.dispatchEvent(new Event('auth:logout'));
  }
  if (res.status === 413) throw new Error(data.message || 'Image is too large to upload');
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}

export const api = {
  get: (p) => request(p),
  post: (p, body) => request(p, { method: 'POST', body }),
  put: (p, body) => request(p, { method: 'PUT', body }),
  patch: (p, body) => request(p, { method: 'PATCH', body }),
  del: (p) => request(p, { method: 'DELETE' }),
  upload: async (file) => {
    const prepared = await prepareUploadFile(file);
    const form = new FormData();
    form.append('image', prepared, prepared.name || file.name);
    return request('/upload', { method: 'POST', form });
  },
  importImage: (url) => request('/import-image', { method: 'POST', body: { url } }),
  download: async (path, filename) => {
    const headers = {};
    if (auth.token) headers.Authorization = `Bearer ${auth.token}`;
    const res = await fetch(`${API_URL}${path}`, { headers });
    if (res.status === 401) {
      auth.clear();
      window.dispatchEvent(new Event('auth:logout'));
    }
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || `Request failed (${res.status})`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'quotation.pdf';
    a.click();
    URL.revokeObjectURL(url);
  },
};

export const money = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0);
