import { API_URL } from './api';

export function apiOrigin() {
  return String(API_URL || '').replace(/\/api\/?$/, '');
}

export function resolveAssetUrl(url) {
  const value = String(url || '').trim();
  if (!value) return '';
  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  const origin = apiOrigin();
  if (!origin) return value;
  return `${origin}${value.startsWith('/') ? value : `/${value}`}`;
}

export function detectAssetType(fileOrUrl = '') {
  const value = String(fileOrUrl?.name || fileOrUrl || '').toLowerCase();
  if (value.endsWith('.svg') || value.includes('svg')) return 'svg';
  if (value.endsWith('.webp') || value.includes('webp')) return 'webp';
  if (value.endsWith('.png') || value.includes('png')) return 'png';
  if (value.endsWith('.jpg') || value.endsWith('.jpeg')) return 'jpeg';
  return 'png';
}

export function normalizeAssetUrl(value) {
  const url = String(value || '').trim();
  if (!url) return '';
  if (/^https?:\/\//i.test(url) || url.startsWith('/')) return url;
  return '';
}

export function nameFromAssetUrl(url) {
  try {
    const path = new URL(url, 'https://woodify.local').pathname;
    const file = decodeURIComponent(path.split('/').filter(Boolean).pop() || '');
    const base = file.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
    return base || 'Custom element';
  } catch {
    return 'Custom element';
  }
}
