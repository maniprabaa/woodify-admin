function stripWrap(value) {
  return String(value || '')
    .trim()
    .replace(/^['"<]+|['">]+$/g, '')
    .trim();
}

function extractCandidate(raw) {
  const value = stripWrap(raw);
  if (!value) return '';
  const html = value.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
  if (html?.[1]) return stripWrap(html[1]);
  const markdown = value.match(/\((https?:\/\/[^)\s]+)\)/i);
  if (markdown?.[1]) return markdown[1];
  const absolute = value.match(/https?:\/\/[^\s"'<>]+/i);
  if (absolute?.[0]) return absolute[0].replace(/[),.;]+$/, '');
  const protocolRelative = value.match(/\/\/[^\s"'<>]+/);
  if (protocolRelative?.[0] && value.startsWith('//')) return protocolRelative[0].replace(/[),.;]+$/, '');
  return value;
}

function googleDriveId(url) {
  return url.pathname.match(/\/file\/d\/([^/]+)/)?.[1] || url.searchParams.get('id') || '';
}

export function normalizeImageUrl(input) {
  let value = extractCandidate(input);
  if (!value) return '';
  if (value.startsWith('/')) return value;
  if (value.startsWith('//')) value = `https:${value}`;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(value) && /^[\w.-]+\.[a-z]{2,}([/:?#]|$)/i.test(value)) {
    value = `https://${value}`;
  }

  try {
    const url = new URL(value);
    if (url.protocol === 'http:' && !/^(localhost|127\.0\.0\.1)$/i.test(url.hostname)) url.protocol = 'https:';
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';

    if (/(^|\.)drive\.google\.com$/i.test(url.hostname) || /(^|\.)docs\.google\.com$/i.test(url.hostname)) {
      const id = googleDriveId(url);
      if (id) return `https://lh3.googleusercontent.com/d/${id}`;
    }

    if (/(^|\.)dropbox\.com$/i.test(url.hostname)) {
      url.searchParams.set('raw', '1');
      url.searchParams.delete('dl');
      return url.toString();
    }

    if (/^(www\.)?imgur\.com$/i.test(url.hostname) && /^\/[A-Za-z0-9]+$/.test(url.pathname)) {
      return `https://i.imgur.com${url.pathname}.jpg`;
    }

    return url.toString();
  } catch {
    return '';
  }
}

export function isRemoteImageUrl(input) {
  try {
    const url = new URL(normalizeImageUrl(input) || String(input || '').trim());
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isGoogleImageUrl(input) {
  try {
    const url = new URL(normalizeImageUrl(input) || String(input || '').trim());
    const host = url.hostname.toLowerCase();
    return /(^|\.)google\.com$/.test(host) || /(^|\.)googleusercontent\.com$/.test(host) || /(^|\.)ggpht\.com$/.test(host) || host === 'photos.app.goo.gl';
  } catch {
    return false;
  }
}
