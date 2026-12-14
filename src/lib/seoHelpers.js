/** Mirror backend SEO_LIMITS for admin UI (validation still enforced server-side). */
export const SEO_LIMITS = {
  title: 70,
  description: 160,
  ogTitle: 95,
  ogDescription: 200,
  focusKeyword: 100,
  imageAlt: 125,
  secondaryKeywords: 12,
};

export const SEO_STATUS_FILTERS = [
  { value: '', label: 'All SEO states' },
  { value: 'en_complete', label: 'English SEO complete' },
  { value: 'ta_complete', label: 'Tamil SEO complete' },
  { value: 'missing', label: 'Missing English SEO' },
  { value: 'warnings', label: 'Has warnings' },
  { value: 'partial', label: 'Partial / incomplete' },
];

export const TRANSLATION_FILTERS = [
  { value: '', label: 'All translations' },
  { value: 'ready', label: 'Tamil ready' },
  { value: 'incomplete', label: 'Tamil incomplete' },
  { value: 'missing', label: 'Tamil missing' },
];

export function statusTone(status) {
  switch (status) {
    case 'complete':
      return 'bg-moss/15 text-moss';
    case 'partial':
    case 'incomplete':
      return 'bg-honey/35 text-bark';
    case 'missing':
      return 'bg-red-100 text-red-700';
    default:
      return 'bg-sand text-bark/70';
  }
}

export function emptyLocaleSeo() {
  return {
    title: '',
    description: '',
    slug: '',
    focusKeyword: '',
    secondaryKeywords: [],
    imageAlt: '',
    ogTitle: '',
    ogDescription: '',
    ogImage: '',
    manuallyEdited: { title: false, description: false, slug: false, imageAlt: false },
    translationStatus: 'missing',
  };
}

export function localeFromProduct(product, locale) {
  const block = product?.seo?.[locale] || {};
  const base = emptyLocaleSeo();
  return {
    ...base,
    ...block,
    secondaryKeywords: Array.isArray(block.secondaryKeywords) ? block.secondaryKeywords : [],
    manuallyEdited: { ...base.manuallyEdited, ...(block.manuallyEdited || {}) },
    translationStatus: block.translationStatus || (locale === 'en' ? 'ready' : 'missing'),
  };
}

export function buildSeoPayload({ enabled, index, follow, en, ta }) {
  return {
    enabled: Boolean(enabled),
    index: Boolean(index),
    follow: Boolean(follow),
    en: {
      title: en.title || '',
      description: en.description || '',
      slug: en.slug || '',
      focusKeyword: en.focusKeyword || '',
      secondaryKeywords: Array.isArray(en.secondaryKeywords)
        ? en.secondaryKeywords.map((s) => String(s).trim()).filter(Boolean)
        : String(en.secondaryKeywords || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
      imageAlt: en.imageAlt || '',
      ogTitle: en.ogTitle || '',
      ogDescription: en.ogDescription || '',
      ogImage: en.ogImage || '',
      translationStatus: 'ready',
    },
    ta: {
      title: ta.title || '',
      description: ta.description || '',
      slug: ta.slug || '',
      focusKeyword: ta.focusKeyword || '',
      secondaryKeywords: Array.isArray(ta.secondaryKeywords)
        ? ta.secondaryKeywords.map((s) => String(s).trim()).filter(Boolean)
        : String(ta.secondaryKeywords || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
      imageAlt: ta.imageAlt || '',
      ogTitle: ta.ogTitle || '',
      ogDescription: ta.ogDescription || '',
      ogImage: ta.ogImage || '',
      translationStatus: ta.translationStatus || 'missing',
    },
  };
}

export function searchPreviewUrl(siteUrl, locale, slug) {
  const base = (siteUrl || '').replace(/\/$/, '');
  const path = slug ? `/${locale}/products/${slug}` : `/${locale}/products`;
  return `${base}${path}`;
}

export function clipPreview(text, max) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1).trim()}…`;
}
