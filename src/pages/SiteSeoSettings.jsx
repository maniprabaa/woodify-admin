import { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const SITEMAP_URL = 'https://woodify.techvoid.dev/sitemap.xml';
const PRODUCTION_URL = 'https://woodify.techvoid.dev';

const emptyLocal = {
  phone: '',
  mapsUrl: 'https://maps.app.goo.gl/xJbWa8rjcpm28wi46',
  addressText: '',
  openingHoursText: '',
  serviceAreas: [],
  focusRegion: 'Tamil Nadu',
  acceptsIndiaEnquiries: true,
  descriptionEn: '',
  descriptionTa: '',
  combinedExperienceNote: '',
};

const emptyHomepage = {
  seoTitleEn: '',
  seoDescriptionEn: '',
  seoTitleTa: '',
  seoDescriptionTa: '',
};

const emptyService = {
  seoTitleEn: '',
  seoDescriptionEn: '',
  seoTitleTa: '',
  seoDescriptionTa: '',
  headingEn: '',
  bodyEn: '',
  headingTa: '',
  bodyTa: '',
};

const emptySearchEngines = {
  google: { htmlVerification: '', dnsTxtToken: '', configured: false, htmlConfigured: false, propertyVerified: null, instructions: [] },
  bing: { htmlVerification: '', configured: false, propertyVerified: null, instructions: [] },
  indexNow: {
    enabled: false,
    keyConfigured: false,
    keyMasked: '',
    keyFileUrl: null,
    lastAttemptAt: null,
    lastSuccessAt: null,
    lastFailureAt: null,
    failureCount: 0,
    successCount: 0,
    note: '',
  },
  sitemapUrl: SITEMAP_URL,
  productionUrl: PRODUCTION_URL,
};

function Field({ label, hint, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold uppercase tracking-wider text-bark/55">{label}</span>
      {children}
      {hint ? <span className="block text-xs text-bark/45">{hint}</span> : null}
    </label>
  );
}

function StatusPill({ ok, label }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
        ok ? 'bg-emerald-100 text-emerald-800' : 'bg-bark/10 text-bark/60'
      }`}
    >
      {label}
    </span>
  );
}

function formatWhen(value) {
  if (!value) return 'Never';
  try {
    return new Date(value).toLocaleString();
  } catch {
    return String(value);
  }
}

export default function SiteSeoSettings() {
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [canEdit, setCanEdit] = useState(true);
  const [generatingKey, setGeneratingKey] = useState(false);
  const [history, setHistory] = useState({ items: [], total: 0, page: 1 });
  const [historyLoading, setHistoryLoading] = useState(false);
  const [keyOnce, setKeyOnce] = useState('');
  const [form, setForm] = useState({
    websiteName: 'Woodify',
    websiteDescription: '',
    defaultTitle: '',
    defaultDescription: '',
    local: emptyLocal,
    customOrders: emptyService,
    bulkOrders: emptyService,
    homepage: emptyHomepage,
    searchEngines: emptySearchEngines,
    googleHtml: '',
    googleDns: '',
    bingHtml: '',
    indexNowEnabled: false,
  });

  const loadHistory = useCallback((page = 1) => {
    setHistoryLoading(true);
    api
      .get(`/seo-site/admin/indexnow/history?page=${page}&limit=15`)
      .then((data) => setHistory(data))
      .catch(() => setHistory({ items: [], total: 0, page: 1 }))
      .finally(() => setHistoryLoading(false));
  }, []);

  useEffect(() => {
    api
      .get('/seo-site/admin')
      .then((data) => {
        const se = { ...emptySearchEngines, ...(data.searchEngines || {}) };
        setCanEdit(data.permissions?.canEditSiteSeo !== false && isAdmin);
        setForm({
          websiteName: data.websiteName || 'Woodify',
          websiteDescription: data.websiteDescription || '',
          defaultTitle: data.defaultTitle || '',
          defaultDescription: data.defaultDescription || '',
          local: { ...emptyLocal, ...(data.local || {}) },
          customOrders: { ...emptyService, ...(data.customOrders || {}) },
          bulkOrders: { ...emptyService, ...(data.bulkOrders || {}) },
          homepage: { ...emptyHomepage, ...(data.homepage || {}) },
          searchEngines: se,
          googleHtml: se.google?.htmlVerification || '',
          googleDns: se.google?.dnsTxtToken || '',
          bingHtml: se.bing?.htmlVerification || '',
          indexNowEnabled: Boolean(se.indexNow?.enabled),
        });
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
    loadHistory(1);
  }, [loadHistory]);

  function patch(path, value) {
    setForm((prev) => {
      if (!path.includes('.')) return { ...prev, [path]: value };
      const [root, key] = path.split('.');
      return { ...prev, [root]: { ...prev[root], [key]: value } };
    });
  }

  async function save() {
    if (!canEdit) {
      toast.error('Editors cannot modify site SEO settings');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        websiteName: form.websiteName,
        websiteDescription: form.websiteDescription,
        defaultTitle: form.defaultTitle,
        defaultDescription: form.defaultDescription,
        local: {
          ...form.local,
          serviceAreas: Array.isArray(form.local.serviceAreas)
            ? form.local.serviceAreas
            : String(form.local.serviceAreas || '')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
        },
        customOrders: form.customOrders,
        bulkOrders: form.bulkOrders,
        homepage: form.homepage,
        localLandingPagesEnabled: false,
        localLandingSlugs: [],
        searchEngines: {
          google: {
            htmlVerification: form.googleHtml,
            dnsTxtToken: form.googleDns,
          },
          bing: {
            htmlVerification: form.bingHtml,
          },
          indexNow: {
            enabled: form.indexNowEnabled,
            // Keep existing key unless generate-key was used; masked value is ignored server-side
            key: form.searchEngines?.indexNow?.keyMasked || '',
          },
        },
      };
      const saved = await api.put('/seo-site/admin', payload);
      const se = { ...emptySearchEngines, ...(saved.searchEngines || {}) };
      setForm((prev) => ({
        ...prev,
        websiteName: saved.websiteName,
        websiteDescription: saved.websiteDescription,
        defaultTitle: saved.defaultTitle,
        defaultDescription: saved.defaultDescription,
        local: { ...emptyLocal, ...(saved.local || {}) },
        customOrders: { ...emptyService, ...(saved.customOrders || {}) },
        bulkOrders: { ...emptyService, ...(saved.bulkOrders || {}) },
        homepage: { ...emptyHomepage, ...(saved.homepage || {}) },
        searchEngines: se,
        googleHtml: se.google?.htmlVerification || '',
        googleDns: se.google?.dnsTxtToken || '',
        bingHtml: se.bing?.htmlVerification || '',
        indexNowEnabled: Boolean(se.indexNow?.enabled),
      }));
      toast.success('Site SEO settings saved');
      loadHistory(1);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function generateKey() {
    if (!canEdit) {
      toast.error('Editors cannot generate IndexNow keys');
      return;
    }
    setGeneratingKey(true);
    try {
      const data = await api.post('/seo-site/admin/indexnow/generate-key');
      setKeyOnce(data.keyOnce || '');
      setForm((prev) => ({
        ...prev,
        searchEngines: {
          ...prev.searchEngines,
          indexNow: { ...prev.searchEngines.indexNow, ...(data.searchEngines || {}), keyMasked: data.keyMasked },
        },
      }));
      toast.success('IndexNow key is hosted as the public verification file');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setGeneratingKey(false);
    }
  }

  if (loading) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="animate-spin text-oak" />
      </div>
    );
  }

  const areasValue = Array.isArray(form.local.serviceAreas)
    ? form.local.serviceAreas.join(', ')
    : form.local.serviceAreas || '';
  const se = form.searchEngines || emptySearchEngines;
  const editLocked = !canEdit;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-3xl bg-walnut p-7 text-cream">
        <p className="text-sm uppercase tracking-widest text-honey">Phase 8–9</p>
        <h2 className="mt-2 font-serif text-3xl">Site & local SEO</h2>
        <p className="mt-3 max-w-2xl text-sm text-cream/70">
          Configure verified business facts, service-page SEO, and search engine verification / IndexNow.
          Submitting or notifying is not the same as being indexed.
        </p>
        {!canEdit ? (
          <p className="mt-3 rounded-2xl bg-cream/10 px-4 py-2 text-sm text-honey">
            Read-only: your editor role cannot change site SEO or search-engine secrets. Ask an admin to update settings.
          </p>
        ) : null}
      </div>

      <fieldset disabled={editLocked} className="min-w-0 space-y-6 border-0 p-0">
      <section className="card space-y-4 p-6">
        <h3 className="font-serif text-xl">Website defaults</h3>
        <Field label="Website name">
          <input className="input" value={form.websiteName} onChange={(e) => patch('websiteName', e.target.value)} />
        </Field>
        <Field label="Website description">
          <textarea className="input min-h-24" value={form.websiteDescription} onChange={(e) => patch('websiteDescription', e.target.value)} />
        </Field>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Default title">
            <input className="input" value={form.defaultTitle} onChange={(e) => patch('defaultTitle', e.target.value)} />
          </Field>
          <Field label="Default meta description">
            <textarea className="input min-h-20" value={form.defaultDescription} onChange={(e) => patch('defaultDescription', e.target.value)} />
          </Field>
        </div>
      </section>

      <section className="card space-y-4 p-6">
        <h3 className="font-serif text-xl">Local business (verified only)</h3>
        <p className="text-sm text-bark/60">
          Maps URL does not invent a street address or coordinates. LocalBusiness JSON-LD stays off until address + phone + structured hours are supplied.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Phone">
            <input className="input" value={form.local.phone} onChange={(e) => patch('local.phone', e.target.value)} placeholder="+91 …" />
          </Field>
          <Field label="Maps URL" hint="Business-supplied short link is fine.">
            <input className="input" value={form.local.mapsUrl} onChange={(e) => patch('local.mapsUrl', e.target.value)} />
          </Field>
        </div>
        <Field label="Address text" hint="Freeform display only. Leave empty if not confirmed.">
          <textarea className="input min-h-20" value={form.local.addressText} onChange={(e) => patch('local.addressText', e.target.value)} />
        </Field>
        <Field label="Opening hours text" hint="On-page display. Structured hours for LocalBusiness schema are still required separately.">
          <textarea className="input min-h-16" value={form.local.openingHoursText} onChange={(e) => patch('local.openingHoursText', e.target.value)} />
        </Field>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Focus region">
            <input className="input" value={form.local.focusRegion} onChange={(e) => patch('local.focusRegion', e.target.value)} />
          </Field>
          <Field label="Service areas" hint="Comma-separated places Woodify genuinely serves. Empty = no coverage claims.">
            <input
              className="input"
              value={areasValue}
              onChange={(e) =>
                patch(
                  'local.serviceAreas',
                  e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
                )
              }
              placeholder="Tamil Nadu, …"
            />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.local.acceptsIndiaEnquiries !== false}
            onChange={(e) => patch('local.acceptsIndiaEnquiries', e.target.checked)}
          />
          Accept enquiries from across India (not a nationwide delivery promise)
        </label>
        <Field label="English local description">
          <textarea className="input min-h-28" value={form.local.descriptionEn} onChange={(e) => patch('local.descriptionEn', e.target.value)} />
        </Field>
        <Field label="Tamil local description">
          <textarea className="input min-h-28" value={form.local.descriptionTa} onChange={(e) => patch('local.descriptionTa', e.target.value)} />
        </Field>
        <Field label="Combined experience note">
          <input className="input" value={form.local.combinedExperienceNote} onChange={(e) => patch('local.combinedExperienceNote', e.target.value)} />
        </Field>
      </section>

      <section className="card space-y-4 p-6">
        <h3 className="font-serif text-xl">Homepage SEO</h3>
        <p className="text-sm text-bark/60">These fields control the homepage title and meta description. Leave blank to use the storefront defaults.</p>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="SEO title (EN)">
            <input className="input" value={form.homepage.seoTitleEn} onChange={(e) => patch('homepage.seoTitleEn', e.target.value)} />
          </Field>
          <Field label="SEO title (TA)">
            <input className="input" value={form.homepage.seoTitleTa} onChange={(e) => patch('homepage.seoTitleTa', e.target.value)} />
          </Field>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Meta description (EN)">
            <textarea className="input min-h-20" value={form.homepage.seoDescriptionEn} onChange={(e) => patch('homepage.seoDescriptionEn', e.target.value)} />
          </Field>
          <Field label="Meta description (TA)">
            <textarea className="input min-h-20" value={form.homepage.seoDescriptionTa} onChange={(e) => patch('homepage.seoDescriptionTa', e.target.value)} />
          </Field>
        </div>
        <div className="rounded-2xl border border-bark/10 bg-sand/40 p-4 text-sm">
          <p className="font-medium text-walnut">{form.homepage.seoTitleEn || 'Handmade Wooden Products & Wood Crafts'} · Woodify</p>
          <p className="mt-1 text-bark/70">{form.homepage.seoDescriptionEn || 'Homepage meta description preview'}</p>
        </div>
      </section>

      {[
        ['customOrders', 'Custom orders page SEO'],
        ['bulkOrders', 'Bulk orders page SEO'],
      ].map(([key, title]) => (
        <section key={key} className="card space-y-4 p-6">
          <h3 className="font-serif text-xl">{title}</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="SEO title (EN)">
              <input className="input" value={form[key].seoTitleEn} onChange={(e) => patch(`${key}.seoTitleEn`, e.target.value)} />
            </Field>
            <Field label="SEO title (TA)">
              <input className="input" value={form[key].seoTitleTa} onChange={(e) => patch(`${key}.seoTitleTa`, e.target.value)} />
            </Field>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Meta description (EN)">
              <textarea className="input min-h-20" value={form[key].seoDescriptionEn} onChange={(e) => patch(`${key}.seoDescriptionEn`, e.target.value)} />
            </Field>
            <Field label="Meta description (TA)">
              <textarea className="input min-h-20" value={form[key].seoDescriptionTa} onChange={(e) => patch(`${key}.seoDescriptionTa`, e.target.value)} />
            </Field>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Heading (EN)">
              <input className="input" value={form[key].headingEn} onChange={(e) => patch(`${key}.headingEn`, e.target.value)} />
            </Field>
            <Field label="Heading (TA)">
              <input className="input" value={form[key].headingTa} onChange={(e) => patch(`${key}.headingTa`, e.target.value)} />
            </Field>
          </div>
          <Field label="Intro body override (EN)" hint="Leave blank to use the default careful storefront copy.">
            <textarea className="input min-h-24" value={form[key].bodyEn} onChange={(e) => patch(`${key}.bodyEn`, e.target.value)} />
          </Field>
          <Field label="Intro body override (TA)">
            <textarea className="input min-h-24" value={form[key].bodyTa} onChange={(e) => patch(`${key}.bodyTa`, e.target.value)} />
          </Field>
        </section>
      ))}

      <section className="card space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-xl">Google Search Console</h3>
          <StatusPill
            ok={Boolean(form.googleHtml || form.googleDns)}
            label={form.googleHtml || form.googleDns ? 'Token configured' : 'Not configured'}
          />
        </div>
        <p className="text-sm text-bark/60">
          Configuration status only. This panel does not claim the property is verified in Google until you confirm it in Search Console.
        </p>
        <Field label="HTML meta verification content" hint="Paste the content value from Google’s HTML tag method. Leave empty to omit the meta tag.">
          <input
            className="input font-mono text-sm"
            value={form.googleHtml}
            onChange={(e) => patch('googleHtml', e.target.value)}
            placeholder="google-site-verification token"
            autoComplete="off"
          />
        </Field>
        <Field label="DNS TXT token (reference)" hint="Optional reference for DNS verification. Not published on the website.">
          <input
            className="input font-mono text-sm"
            value={form.googleDns}
            onChange={(e) => patch('googleDns', e.target.value)}
            autoComplete="off"
          />
        </Field>
        <div className="rounded-2xl bg-cream/60 p-4 text-sm text-bark/70">
          <p className="font-medium text-bark">Manual setup</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            {(se.google?.instructions || []).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
          <p className="mt-3">
            Sitemap URL:{' '}
            <a className="text-oak underline" href={SITEMAP_URL} target="_blank" rel="noreferrer">
              {SITEMAP_URL}
            </a>
          </p>
        </div>
      </section>

      <section className="card space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-xl">Bing Webmaster Tools</h3>
          <StatusPill ok={Boolean(form.bingHtml)} label={form.bingHtml ? 'Token configured' : 'Not configured'} />
        </div>
        <p className="text-sm text-bark/60">
          Meta tag is rendered only when a valid value is saved. Woodify does not invent Bing verification status.
        </p>
        <Field label="Bing HTML verification (msvalidate.01 content)">
          <input
            className="input font-mono text-sm"
            value={form.bingHtml}
            onChange={(e) => patch('bingHtml', e.target.value)}
            placeholder="Bing site verification token"
            autoComplete="off"
          />
        </Field>
        <div className="rounded-2xl bg-cream/60 p-4 text-sm text-bark/70">
          <p className="font-medium text-bark">Manual setup</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            {(se.bing?.instructions || []).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
          <p className="mt-3">
            Sitemap URL:{' '}
            <a className="text-oak underline" href={SITEMAP_URL} target="_blank" rel="noreferrer">
              {SITEMAP_URL}
            </a>
          </p>
        </div>
      </section>

      <section className="card space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-xl">IndexNow</h3>
          <div className="flex flex-wrap gap-2">
            <StatusPill ok={se.indexNow?.keyConfigured} label={se.indexNow?.keyConfigured ? 'Key set' : 'No key'} />
            <StatusPill ok={form.indexNowEnabled} label={form.indexNowEnabled ? 'Enabled' : 'Disabled'} />
          </div>
        </div>
        <p className="text-sm text-bark/60">
          {se.indexNow?.note ||
            'IndexNow notifies participating engines about URL changes. Acceptance is not proof of indexing.'}
        </p>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.indexNowEnabled}
            onChange={(e) => patch('indexNowEnabled', e.target.checked)}
            disabled={!se.indexNow?.keyConfigured && !keyOnce}
          />
          Enable IndexNow notifications (requires a key)
        </label>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Key (masked)">
            <input className="input font-mono text-sm" value={se.indexNow?.keyMasked || '—'} readOnly />
          </Field>
          <Field label="Verification file URL">
            <input
              className="input font-mono text-xs"
              value={se.indexNow?.keyFileUrl || `${PRODUCTION_URL}/8c754c6e399c414097ec8321e7f7a45f.txt`}
              readOnly
            />
          </Field>
        </div>
        {keyOnce ? (
          <div className="rounded-2xl border border-honey/40 bg-honey/10 p-3 text-sm">
            <p className="font-medium text-bark">One-time key reveal (copy now — not shown again in normal responses)</p>
            <code className="mt-1 block break-all font-mono text-xs">{keyOnce}</code>
          </div>
        ) : null}
        {canEdit ? (
          <button type="button" className="btn-secondary" disabled={generatingKey} onClick={generateKey}>
            {generatingKey ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
            Use hosted IndexNow key
          </button>
        ) : null}
        <p className="text-xs text-bark/55">
          Host the matching file in woodify-frontend/public so search engines can fetch {PRODUCTION_URL}/{'{key}'}.txt.
          The current hosted file is 8c754c6e399c414097ec8321e7f7a45f.txt.
        </p>
        <div className="grid gap-2 text-sm text-bark/65 sm:grid-cols-2">
          <p>Last attempt: {formatWhen(se.indexNow?.lastAttemptAt)}</p>
          <p>Last success: {formatWhen(se.indexNow?.lastSuccessAt)}</p>
          <p>Failures recorded: {se.indexNow?.failureCount ?? 0}</p>
          <p>Successes recorded: {se.indexNow?.successCount ?? 0}</p>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-bark">Recent notification history</h4>
            <button type="button" className="text-xs text-oak underline" onClick={() => loadHistory(history.page || 1)}>
              Refresh
            </button>
          </div>
          {historyLoading ? (
            <Loader2 className="animate-spin text-oak" size={18} />
          ) : history.items?.length ? (
            <div className="overflow-x-auto rounded-xl border border-bark/10">
              <table className="min-w-full text-left text-xs">
                <thead className="bg-cream/80 text-bark/50">
                  <tr>
                    <th className="px-3 py-2">When</th>
                    <th className="px-3 py-2">Event</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">HTTP</th>
                    <th className="px-3 py-2">URL</th>
                  </tr>
                </thead>
                <tbody>
                  {history.items.map((row) => (
                    <tr key={row.id} className="border-t border-bark/5">
                      <td className="whitespace-nowrap px-3 py-2">{formatWhen(row.attemptedAt)}</td>
                      <td className="px-3 py-2">{row.eventType}</td>
                      <td className="px-3 py-2">{row.resultStatus}</td>
                      <td className="px-3 py-2">{row.httpStatus ?? '—'}</td>
                      <td className="max-w-[220px] truncate px-3 py-2 font-mono" title={row.url}>
                        {row.url}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-bark/45">No notification attempts yet.</p>
          )}
          {history.total > (history.items?.length || 0) ? (
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-secondary text-xs"
                disabled={history.page <= 1}
                onClick={() => loadHistory(history.page - 1)}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn-secondary text-xs"
                disabled={history.page * (history.limit || 15) >= history.total}
                onClick={() => loadHistory(history.page + 1)}
              >
                Next
              </button>
            </div>
          ) : null}
          <p className="text-xs text-bark/45">
            Status meanings: eligible for sitemap ≠ present in sitemap ≠ notified ≠ accepted by provider ≠ indexed.
            Indexed status is only available from Google/Bing reports — shown as null here.
          </p>
        </div>
      </section>

      <div className="flex justify-end">
        <button type="button" className="btn-primary" disabled={saving || editLocked} onClick={save}>
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          Save site SEO
        </button>
      </div>
      </fieldset>
    </div>
  );
}
