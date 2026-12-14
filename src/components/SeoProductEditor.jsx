import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, Loader2, RefreshCw, Shield, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { getSiteUrl } from '../lib/site';
import {
  SEO_LIMITS,
  buildSeoPayload,
  clipPreview,
  localeFromProduct,
  searchPreviewUrl,
} from '../lib/seoHelpers';

function Field({ label, hint, manual, children, count, max }) {
  return (
    <label className="block space-y-1.5">
      <span className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-bark/55">
        {label}
        {manual ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-oak/15 px-2 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-oak">
            <Shield size={10} /> Manual
          </span>
        ) : null}
        {max != null ? (
          <span className={`ml-auto normal-case tracking-normal ${(count || 0) > max ? 'text-red-600' : 'text-bark/40'}`}>
            {count || 0}/{max}
          </span>
        ) : null}
      </span>
      {children}
      {hint ? <span className="block text-xs text-bark/50">{hint}</span> : null}
    </label>
  );
}

function GooglePreview({ locale, title, description, slug }) {
  const url = searchPreviewUrl(getSiteUrl(), locale, slug);
  const displayTitle = clipPreview(title || 'SEO title preview', 60) || 'SEO title preview';
  const displayDesc = clipPreview(description || 'Meta description will appear here as you type.', 155);
  return (
    <div className="rounded-2xl border border-walnut/10 bg-white p-4">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-bark/45">
        Approximate {locale === 'ta' ? 'Tamil' : 'English'} search preview
      </p>
      <p className="mt-1 text-[11px] text-bark/50">Not a guarantee of Google’s exact display.</p>
      <div className="mt-3 space-y-1">
        <p className="truncate text-sm text-[#202124]">{url.replace(/^https?:\/\//, '')}</p>
        <p className="text-lg leading-snug text-[#1a0dab]">{displayTitle}</p>
        <p className="text-sm leading-snug text-[#4d5156]">{displayDesc}</p>
      </div>
    </div>
  );
}

const MANUAL_KEYS = ['title', 'description', 'slug', 'imageAlt'];

export default function SeoProductEditor({ productId, open, onClose, onSaved }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [regenBusy, setRegenBusy] = useState(false);
  const [product, setProduct] = useState(null);
  const [status, setStatus] = useState(null);
  const [tab, setTab] = useState('en');
  const [enabled, setEnabled] = useState(true);
  const [index, setIndex] = useState(true);
  const [follow, setFollow] = useState(true);
  const [en, setEn] = useState(localeFromProduct(null, 'en'));
  const [ta, setTa] = useState(localeFromProduct(null, 'ta'));

  useEffect(() => {
    if (!open || !productId) return undefined;
    let cancelled = false;
    setLoading(true);
    api
      .get(`/seo-products/${productId}`)
      .then((data) => {
        if (cancelled) return;
        setProduct(data.product);
        setStatus(data.status);
        setEnabled(data.product?.seo?.enabled !== false);
        setIndex(data.product?.seo?.index !== false);
        setFollow(data.product?.seo?.follow !== false);
        setEn(localeFromProduct(data.product, 'en'));
        setTa(localeFromProduct(data.product, 'ta'));
      })
      .catch((e) => {
        toast.error(e.message);
        onClose?.();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, productId, onClose]);

  const liveWarnings = useMemo(() => status?.warnings || [], [status]);
  const locale = tab === 'ta' ? ta : en;
  const setLocale = tab === 'ta' ? setTa : setEn;

  function patchLocale(key, value) {
    setLocale((prev) => {
      const next = { ...prev, [key]: value };
      if (MANUAL_KEYS.includes(key)) {
        next.manuallyEdited = { ...prev.manuallyEdited, [key]: true };
      }
      return next;
    });
  }

  async function save() {
    if (!productId) return;
    setSaving(true);
    try {
      const seo = buildSeoPayload({ enabled, index, follow, en, ta });
      const saved = await api.put(`/products/${productId}`, { seo });
      setProduct(saved);
      setEn(localeFromProduct(saved, 'en'));
      setTa(localeFromProduct(saved, 'ta'));
      const detail = await api.get(`/seo-products/${productId}`);
      setStatus(detail.status);
      toast.success('SEO saved');
      onSaved?.(detail);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function regenerate() {
    if (!productId) return;
    setRegenBusy(true);
    try {
      const saved = await api.post(`/products/${productId}/regenerate-seo`);
      setProduct(saved);
      setEnabled(saved?.seo?.enabled !== false);
      setIndex(saved?.seo?.index !== false);
      setFollow(saved?.seo?.follow !== false);
      setEn(localeFromProduct(saved, 'en'));
      setTa(localeFromProduct(saved, 'ta'));
      const detail = await api.get(`/seo-products/${productId}`);
      setStatus(detail.status);
      toast.success('Automatic SEO regenerated (manual fields preserved)');
      onSaved?.(detail);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setRegenBusy(false);
    }
  }

  if (!open) return null;

  const siteSlug = tab === 'ta' ? ta.slug : en.slug || product?.slug;
  const openPath = siteSlug ? `/${tab}/products/${siteSlug}` : `/${tab}/products`;

  return (
    <AnimatePresence>
      <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 24, opacity: 0 }}
          className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl bg-[#faf7f2] shadow-2xl sm:rounded-3xl"
        >
          <div className="flex items-start justify-between gap-4 border-b border-walnut/10 px-5 py-4 md:px-6">
            <div>
              <p className="text-xs uppercase tracking-widest text-oak">SEO editor</p>
              <h2 className="font-serif text-2xl">{product?.name || 'Product SEO'}</h2>
              <p className="mt-1 text-sm text-bark/60">{product?.category?.name || 'Uncategorised'} · {product?.active === false ? 'Inactive' : 'Published'}</p>
            </div>
            <button type="button" onClick={onClose} className="rounded-xl p-2 hover:bg-sand" aria-label="Close">
              <X size={18} />
            </button>
          </div>

          {loading ? (
            <div className="grid place-items-center py-24">
              <Loader2 className="animate-spin text-oak" />
            </div>
          ) : (
            <div className="grid min-h-0 flex-1 gap-0 overflow-y-auto lg:grid-cols-[1.2fr_0.9fr]">
              <div className="space-y-5 p-5 md:p-6">
                <div className="flex flex-wrap gap-4 rounded-2xl bg-sand/60 p-4 text-sm">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
                    SEO enabled
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={index} onChange={(e) => setIndex(e.target.checked)} />
                    Allow indexing
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} />
                    Allow follow
                  </label>
                </div>

                <div className="flex gap-2">
                  {['en', 'ta'].map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setTab(loc)}
                      className={`rounded-full px-4 py-2 text-sm font-medium ${tab === loc ? 'bg-walnut text-cream' : 'bg-sand text-bark/70'}`}
                    >
                      {loc === 'en' ? 'English SEO' : 'Tamil SEO'}
                    </button>
                  ))}
                </div>

                {tab === 'ta' ? (
                  <Field label="Translation readiness" hint="Ready pages can be indexed when SEO allows it. Never mark Ready without genuine Tamil product content.">
                    <select className="input" value={ta.translationStatus || 'missing'} onChange={(e) => patchLocale('translationStatus', e.target.value)}>
                      <option value="missing">Missing</option>
                      <option value="incomplete">Incomplete</option>
                      <option value="ready">Ready</option>
                    </select>
                  </Field>
                ) : null}

                <div className="grid gap-4">
                  <Field label="SEO title" manual={locale.manuallyEdited?.title} count={(locale.title || '').length} max={SEO_LIMITS.title}>
                    <input className="input" value={locale.title || ''} onChange={(e) => patchLocale('title', e.target.value)} />
                  </Field>
                  <Field label="Meta description" manual={locale.manuallyEdited?.description} count={(locale.description || '').length} max={SEO_LIMITS.description}>
                    <textarea className="input min-h-24" value={locale.description || ''} onChange={(e) => patchLocale('description', e.target.value)} />
                  </Field>
                  <Field label="SEO slug" manual={locale.manuallyEdited?.slug} hint="Lowercase letters, numbers, hyphens. Must be unique.">
                    <input className="input font-mono text-sm" value={locale.slug || ''} onChange={(e) => patchLocale('slug', e.target.value)} />
                  </Field>
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Focus keyword" count={(locale.focusKeyword || '').length} max={SEO_LIMITS.focusKeyword}>
                      <input className="input" value={locale.focusKeyword || ''} onChange={(e) => patchLocale('focusKeyword', e.target.value)} />
                    </Field>
                    <Field label="Image alt text" manual={locale.manuallyEdited?.imageAlt} count={(locale.imageAlt || '').length} max={SEO_LIMITS.imageAlt}>
                      <input className="input" value={locale.imageAlt || ''} onChange={(e) => patchLocale('imageAlt', e.target.value)} />
                    </Field>
                  </div>
                  <Field label="Secondary keywords" hint="Comma-separated. Max 12.">
                    <input
                      className="input"
                      value={Array.isArray(locale.secondaryKeywords) ? locale.secondaryKeywords.join(', ') : locale.secondaryKeywords || ''}
                      onChange={(e) =>
                        patchLocale(
                          'secondaryKeywords',
                          e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
                        )
                      }
                    />
                  </Field>
                  <Field label="Open Graph title" count={(locale.ogTitle || '').length} max={SEO_LIMITS.ogTitle}>
                    <input className="input" value={locale.ogTitle || ''} onChange={(e) => patchLocale('ogTitle', e.target.value)} />
                  </Field>
                  <Field label="Open Graph description" count={(locale.ogDescription || '').length} max={SEO_LIMITS.ogDescription}>
                    <textarea className="input min-h-20" value={locale.ogDescription || ''} onChange={(e) => patchLocale('ogDescription', e.target.value)} />
                  </Field>
                  <Field label="Open Graph image URL" hint="Absolute https URL, or leave blank to use the product image.">
                    <input className="input" value={locale.ogImage || ''} onChange={(e) => patchLocale('ogImage', e.target.value)} placeholder="https://…" />
                  </Field>
                </div>
              </div>

              <div className="space-y-4 border-t border-walnut/10 bg-sand/40 p-5 md:border-l md:border-t-0 md:p-6">
                <GooglePreview locale={tab} title={locale.title} description={locale.description} slug={siteSlug} />

                <div className="rounded-2xl border border-walnut/10 bg-white p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-bark/45">Status (not Google index claims)</p>
                  <ul className="mt-3 space-y-2 text-sm">
                    <li className="flex justify-between gap-3"><span>SEO configured</span><b>{status?.seoConfigured ? 'Yes' : 'No'}</b></li>
                    <li className="flex justify-between gap-3"><span>Published</span><b>{status?.published ? 'Yes' : 'No'}</b></li>
                    <li className="flex justify-between gap-3"><span>Eligible for indexing</span><b>{status?.indexEligible ? 'Yes' : 'No'}</b></li>
                    <li className="flex justify-between gap-3"><span>Eligible for sitemap</span><b>{status?.sitemapEligible ? 'Yes' : 'No'}</b></li>
                    <li className="flex justify-between gap-3"><span>Included in generated sitemap</span><b>{status?.includedInSitemap ? 'Yes' : 'No'}</b></li>
                  </ul>
                </div>

                <div className="rounded-2xl border border-walnut/10 bg-white p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-bark/45">Validation</p>
                  {liveWarnings.length === 0 ? (
                    <p className="mt-3 text-sm text-moss">No warnings from the last saved evaluation.</p>
                  ) : (
                    <ul className="mt-3 space-y-2 text-sm">
                      {liveWarnings.map((w) => (
                        <li
                          key={`${w.code}-${w.locale || ''}-${w.message}`}
                          className={
                            w.severity === 'error' ? 'text-red-700' : w.severity === 'warn' ? 'text-bark' : 'text-bark/60'
                          }
                        >
                          {w.message}
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-3 text-xs text-bark/45">Warnings refresh after save or regenerate. Hard limits are enforced by the API.</p>
                </div>

                <a
                  href={`${getSiteUrl()}${openPath}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-medium text-oak hover:underline"
                >
                  <ExternalLink size={14} /> Open public page
                </a>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-walnut/10 bg-[#faf7f2] px-5 py-4 md:px-6">
            <button
              type="button"
              disabled={regenBusy || loading}
              onClick={regenerate}
              className="inline-flex items-center gap-2 rounded-full border border-walnut/15 px-4 py-2 text-sm font-medium hover:bg-sand disabled:opacity-50"
            >
              {regenBusy ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
              Regenerate auto fields
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="rounded-full px-4 py-2 text-sm font-medium hover:bg-sand">
                Cancel
              </button>
              <button type="button" disabled={saving || loading} onClick={save} className="btn-primary disabled:opacity-50">
                {saving ? <Loader2 size={16} className="animate-spin" /> : null}
                Save SEO
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
