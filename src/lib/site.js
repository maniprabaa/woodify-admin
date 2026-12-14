/**
 * Public website URL for previews and "open on site" links.
 * Prefer VITE_SITE_URL (set at build time). Fall back by admin hostname
 * so production never silently points at localhost.
 */
const PROD_SITE = 'https://woodify.techvoid.dev';
const LOCAL_SITE = 'http://localhost:3000';

function fromHostname() {
  if (typeof window === 'undefined') return '';
  const host = window.location.hostname || '';
  if (host === 'localhost' || host === '127.0.0.1') return LOCAL_SITE;
  // woodifyadmin.techvoid.dev → woodify.techvoid.dev
  if (host.startsWith('woodifyadmin.')) return `https://${host.replace(/^woodifyadmin\./, 'woodify.')}`;
  if (host.includes('techvoid.dev') || host.includes('tecvoid.dev')) return PROD_SITE;
  return '';
}

export function getSiteUrl() {
  const env = (import.meta.env.VITE_SITE_URL || '').trim().replace(/\/$/, '');
  // Ignore localhost env when the admin itself is served from production
  if (env && !(typeof window !== 'undefined' && window.location.hostname !== 'localhost' && /localhost|127\.0\.0\.1/.test(env))) {
    return env;
  }
  return fromHostname() || env || LOCAL_SITE;
}

export function previewUrl(path) {
  const base = getSiteUrl();
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${base}${p}`;
}
