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
