import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  Gauge,
  Link2,
  Loader2,
  Play,
  RefreshCw,
  ShieldAlert,
  Map,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const SEVERITY_TONE = {
  error: 'bg-red-100 text-red-800',
  warn: 'bg-amber-100 text-amber-900',
  info: 'bg-sky-100 text-sky-900',
  not_checked: 'bg-bark/10 text-bark/60',
};

function Card({ label, value, hint, icon: Icon, tone = 'bg-oak' }) {
  return (
    <div className="card flex items-start gap-4 p-5">
      <span className={`grid h-11 w-11 place-items-center rounded-2xl ${tone} text-cream`}>
        <Icon size={18} />
      </span>
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-widest text-bark/50">{label}</p>
        <p className="mt-1 font-serif text-3xl">{value ?? '—'}</p>
        {hint ? <p className="mt-1 text-xs text-bark/45">{hint}</p> : null}
      </div>
    </div>
  );
}

function formatWhen(v) {
  if (!v) return 'Never';
  try {
    return new Date(v).toLocaleString();
  } catch {
    return String(v);
  }
}

function MetricBlock({ name, data }) {
  const source = data?.source || 'no_data';
  return (
    <div className="rounded-2xl border border-bark/10 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="font-medium text-bark">{name}</p>
        <span className="rounded-full bg-bark/10 px-2 py-0.5 text-[11px] uppercase tracking-wide text-bark/60">{source}</span>
      </div>
      <p className="mt-2 text-sm text-bark/65">{data?.label || 'No data available'}</p>
      {source !== 'no_data' && data?.p50 != null ? (
        <p className="mt-2 font-mono text-sm">
          p50: {data.p50}
          {data.unit === 'ms' ? 'ms' : ''}
          {data.p75 != null ? ` · p75: ${data.p75}${data.unit === 'ms' ? 'ms' : ''}` : ''}
          {data.sampleCount != null ? ` · n=${data.sampleCount}` : ''}
        </p>
      ) : null}
    </div>
  );
}

export default function SeoHealth() {
  const { isAdmin } = useAuth();
  const [overview, setOverview] = useState(null);
  const [scan, setScan] = useState(null);
  const canRunScan = Boolean(isAdmin || overview?.permissions?.canRunScan);
  const [history, setHistory] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [performance, setPerformance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [tab, setTab] = useState('overview');
  const [severity, setSeverity] = useState('');
  const [category, setCategory] = useState('');
  const [issueQ, setIssueQ] = useState('');
  const [issuesPage, setIssuesPage] = useState(1);
  const [issues, setIssues] = useState({ items: [], total: 0, pages: 1 });

  const loadOverview = useCallback(async () => {
    const data = await api.get('/seo-health/overview');
    setOverview(data);
  }, []);

  const loadHistory = useCallback(async (page = 1) => {
    const data = await api.get(`/seo-health/history?page=${page}&limit=8`);
    setHistory(data);
  }, []);

  const loadPerformance = useCallback(async () => {
    const data = await api.get('/seo-health/performance');
    setPerformance(data);
  }, []);

  const loadLatest = useCallback(async () => {
    try {
      const data = await api.get('/seo-health/latest');
      setScan(data);
      return data;
    } catch {
      setScan(null);
      return null;
    }
  }, []);

  const loadIssues = useCallback(
    async (scanId, page = 1) => {
      if (!scanId) {
        setIssues({ items: [], total: 0, pages: 1 });
        return;
      }
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (severity) params.set('severity', severity);
      if (category) params.set('category', category);
      if (issueQ.trim()) params.set('q', issueQ.trim());
      const data = await api.get(`/seo-health/scans/${scanId}?${params}`);
      setIssues({ items: data.issues || [], total: data.issuesTotal || 0, pages: data.issuesPages || 1 });
      setScan((prev) => ({ ...(prev || {}), ...data, issues: undefined }));
    },
    [severity, category, issueQ]
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([loadOverview(), loadHistory(1), loadPerformance()]);
      const latest = await loadLatest();
      if (latest?.id) await loadIssues(latest.id, 1);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, [loadOverview, loadHistory, loadPerformance, loadLatest, loadIssues]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (scan?.id) loadIssues(scan.id, issuesPage).catch((e) => toast.error(e.message));
  }, [severity, category, issueQ, issuesPage, scan?.id, loadIssues]);

  async function runScan() {
    setRunning(true);
    try {
      const result = await api.post('/seo-health/run', { scanType: 'full' });
      setScan(result);
      toast.success(`Scan complete — ${result.errorsCount} errors, ${result.warningsCount} warnings`);
      await Promise.all([loadOverview(), loadHistory(1), loadPerformance()]);
      setIssuesPage(1);
      await loadIssues(result.id, 1);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setRunning(false);
    }
  }

  if (loading && !overview) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="animate-spin text-oak" />
      </div>
    );
  }

  const tabs = [
    ['overview', 'Overview'],
    ['products', 'Product SEO'],
    ['canonical', 'Canonical / redirects'],
    ['sitemap', 'Sitemap'],
    ['structured_data', 'Structured data'],
    ['links', 'Broken links'],
    ['performance', 'Performance'],
    ['history', 'Scan history'],
  ];

  const filteredHint =
    tab === 'overview'
      ? null
      : tab === 'products'
        ? 'product'
        : tab === 'canonical'
          ? 'canonical'
          : tab === 'sitemap'
            ? 'sitemap'
            : tab === 'structured_data'
              ? 'structured_data'
              : tab === 'links'
                ? 'links'
                : null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="rounded-3xl bg-walnut p-7 text-cream">
        <p className="text-sm uppercase tracking-widest text-honey">Phase 10</p>
        <h2 className="mt-2 font-serif text-3xl">SEO Health & Diagnostics</h2>
        <p className="mt-3 max-w-2xl text-sm text-cream/70">
          Actionable diagnostics for metadata, sitemap, links, structured data, and performance readiness.
          Findings are not ranking or indexing guarantees.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          {canRunScan ? (
            <button type="button" className="btn-primary" disabled={running || overview?.scanRunning} onClick={runScan}>
              {running ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
              {running ? 'Scanning…' : 'Run full scan'}
            </button>
          ) : (
            <p className="rounded-full bg-cream/10 px-4 py-2 text-sm text-cream/70">
              Read-only access — ask an admin to run scans.
            </p>
          )}
          <button type="button" className="btn-secondary" onClick={refresh}>
            <RefreshCw size={16} /> Refresh
          </button>
          <Link to="/seo" className="btn-secondary">
            Product SEO Management
          </Link>
          <Link to="/seo-site" className="btn-secondary">
            Site & Local SEO
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Card label="Active products" value={overview?.totalActiveProducts} icon={FileSearch} />
        <Card label="EN SEO complete" value={overview?.enSeoComplete} icon={CheckCircle2} tone="bg-emerald-700" />
        <Card label="EN SEO incomplete" value={overview?.enSeoIncomplete} icon={AlertTriangle} tone="bg-amber-700" />
        <Card label="TA ready + complete" value={overview?.taReadyComplete} icon={CheckCircle2} tone="bg-emerald-700" />
        <Card label="TA missing / incomplete" value={overview?.taMissingOrIncomplete} icon={AlertTriangle} tone="bg-amber-700" />
        <Card label="Excluded from indexing" value={overview?.excludedFromIndexing} icon={ShieldAlert} tone="bg-bark" hint="Intentional noindex / SEO off" />
        <Card label="Sitemap-eligible products" value={overview?.sitemapEligibleUrlsEstimate} icon={Map} />
        <Card label="Canonical / slug warnings" value={overview?.canonicalOrSlugWarnings} icon={AlertTriangle} tone="bg-amber-700" />
        <Card
          label="Broken links (last scan)"
          value={overview?.brokenInternalLinks == null ? 'Not checked' : overview.brokenInternalLinks}
          icon={Link2}
          tone="bg-red-800"
        />
        <Card label="Last successful scan" value={formatWhen(overview?.lastSuccessfulScanAt)} icon={Activity} hint={overview?.scanOrigin || ''} />
        <Card label="Missing SEO titles" value={overview?.missingTitles == null ? 'Not checked' : overview.missingTitles} icon={AlertTriangle} tone="bg-amber-700" />
        <Card label="Missing meta descriptions" value={overview?.missingDescriptions == null ? 'Not checked' : overview.missingDescriptions} icon={AlertTriangle} tone="bg-amber-700" />
        <Card label="Duplicate titles" value={overview?.duplicateTitles == null ? 'Not checked' : overview.duplicateTitles} icon={AlertTriangle} tone="bg-amber-700" />
        <Card label="Duplicate descriptions" value={overview?.duplicateDescriptions == null ? 'Not checked' : overview.duplicateDescriptions} icon={AlertTriangle} tone="bg-amber-700" />
        <Card label="Missing H1 headings" value={overview?.missingH1 == null ? 'Not checked' : overview.missingH1} icon={AlertTriangle} tone="bg-amber-700" />
        <Card label="Missing image alt text" value={overview?.missingImageAlt == null ? 'Not checked' : overview.missingImageAlt} icon={AlertTriangle} tone="bg-amber-700" />
        <Card label="Pages excluded from indexing" value={overview?.excludedPages == null ? 'Not checked' : overview.excludedPages} icon={ShieldAlert} tone="bg-bark" />
        <Card label="Sitemap errors" value={overview?.sitemapErrors == null ? 'Not checked' : overview.sitemapErrors} icon={Map} tone="bg-red-800" />
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTab(id);
              if (id !== 'history' && id !== 'performance' && id !== 'overview') {
                setCategory(id === 'products' ? 'product' : id === 'canonical' ? '' : id);
                // canonical tab includes redirect + hreflang — leave category filter flexible
                if (id === 'canonical') setCategory('');
                if (id === 'products') setCategory('product');
                if (id === 'sitemap') setCategory('sitemap');
                if (id === 'structured_data') setCategory('structured_data');
                if (id === 'links') setCategory('links');
                setIssuesPage(1);
              }
            }}
            className={`rounded-full px-3 py-1.5 text-sm ${tab === id ? 'bg-oak text-cream' : 'bg-bark/10 text-bark/70'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'performance' ? (
        <section className="card space-y-4 p-6">
          <h3 className="font-serif text-xl">Core Web Vitals & performance</h3>
          <p className="text-sm text-bark/60">
            Sources are labeled explicitly. Field = real-user beacon. Synthetic = measured during scan. no_data = not invented.
            Reference: LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {['LCP', 'INP', 'CLS', 'TTFB'].map((m) => (
              <MetricBlock key={m} name={m} data={scan?.summary?.performance?.[m] || performance?.[m]} />
            ))}
            <MetricBlock name="Lighthouse" data={performance?.lighthouse || { source: 'no_data', label: 'Not automated' }} />
          </div>
          <div className="flex items-center gap-2 text-sm text-bark/55">
            <Gauge size={16} /> Optional field collection is active on the storefront when browsers support the APIs.
          </div>
        </section>
      ) : null}

      {tab === 'history' ? (
        <section className="card space-y-4 p-6">
          <h3 className="font-serif text-xl">Scan history</h3>
          {!history.items?.length ? (
            <p className="text-sm text-bark/45">No scans yet. Run a full scan to create the first report.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-bark/45">
                  <tr>
                    <th className="px-3 py-2">When</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">URLs</th>
                    <th className="px-3 py-2">Errors</th>
                    <th className="px-3 py-2">Warnings</th>
                    <th className="px-3 py-2">vs previous</th>
                  </tr>
                </thead>
                <tbody>
                  {history.items.map((row) => (
                    <tr key={row.id} className="border-t border-bark/10">
                      <td className="px-3 py-2">{formatWhen(row.completedAt || row.startedAt)}</td>
                      <td className="px-3 py-2">{row.status}</td>
                      <td className="px-3 py-2">{row.urlsChecked}</td>
                      <td className="px-3 py-2">{row.errorsCount}</td>
                      <td className="px-3 py-2">{row.warningsCount}</td>
                      <td className="px-3 py-2 text-xs text-bark/55">
                        {row.summary?.comparedToPrevious
                          ? `Δ errors ${row.summary.comparedToPrevious.errorsDelta}, warnings ${row.summary.comparedToPrevious.warningsDelta}`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {history.pages > 1 ? (
            <div className="flex gap-2">
              <button type="button" className="btn-secondary text-xs" disabled={history.page <= 1} onClick={() => loadHistory(history.page - 1)}>
                Previous
              </button>
              <button
                type="button"
                className="btn-secondary text-xs"
                disabled={history.page >= history.pages}
                onClick={() => loadHistory(history.page + 1)}
              >
                Next
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      {tab !== 'history' && tab !== 'performance' ? (
        <section className="card space-y-4 p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="font-serif text-xl">
                {tab === 'overview' ? 'Latest scan findings' : tabs.find((t) => t[0] === tab)?.[1]}
              </h3>
              <p className="mt-1 text-sm text-bark/55">
                {scan
                  ? `Scan ${scan.status} · ${scan.errorsCount} errors · ${scan.warningsCount} warnings · ${scan.urlsChecked} URLs checked`
                  : 'No scan results yet'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <select className="input w-auto" value={severity} onChange={(e) => { setSeverity(e.target.value); setIssuesPage(1); }}>
                <option value="">All severities</option>
                <option value="error">Error</option>
                <option value="warn">Warning</option>
                <option value="info">Informational</option>
                <option value="not_checked">Not checked</option>
              </select>
              <select
                className="input w-auto"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setIssuesPage(1);
                }}
              >
                <option value="">All categories</option>
                <option value="product">Product</option>
                <option value="canonical">Canonical</option>
                <option value="redirect">Redirect</option>
                <option value="hreflang">Hreflang</option>
                <option value="sitemap">Sitemap</option>
                <option value="structured_data">Structured data</option>
                <option value="links">Links</option>
                <option value="performance">Performance</option>
                <option value="onpage">On-page</option>
                <option value="config">Config</option>
              </select>
              <input
                className="input w-48"
                placeholder="Search issues"
                value={issueQ}
                onChange={(e) => {
                  setIssueQ(e.target.value);
                  setIssuesPage(1);
                }}
              />
            </div>
          </div>

          {scan?.summary?.sitemap && (tab === 'overview' || tab === 'sitemap') ? (
            <div className="grid gap-3 rounded-2xl bg-cream/50 p-4 text-sm sm:grid-cols-3">
              <p>Sitemap URLs: {scan.summary.sitemap.total}</p>
              <p>EN / TA: {scan.summary.sitemap.enUrls} / {scan.summary.sitemap.taUrls}</p>
              <p>Products / static: {scan.summary.sitemap.productUrls} / {scan.summary.sitemap.staticUrls}</p>
            </div>
          ) : null}

          {!issues.items?.length ? (
            <p className="text-sm text-bark/45">
              {scan ? 'No issues match this filter.' : 'Run a scan to populate diagnostics.'}
              {filteredHint ? ` (viewing ${filteredHint}-related filters when set)` : ''}
            </p>
          ) : (
            <div className="space-y-2">
              {issues.items.map((row, idx) => (
                <div key={`${row.code}-${row.url}-${idx}`} className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-bark/10 px-4 py-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${SEVERITY_TONE[row.severity] || SEVERITY_TONE.info}`}>
                        {row.severity}
                      </span>
                      <span className="text-xs text-bark/45">{row.category}</span>
                      <span className="font-mono text-xs text-bark/50">{row.code}</span>
                    </div>
                    <p className="text-sm text-bark">{row.message}</p>
                    {row.url ? (
                      <p className="truncate font-mono text-xs text-bark/45" title={row.url}>
                        {row.url}
                      </p>
                    ) : null}
                  </div>
                  {row.productId ? (
                    <Link to="/seo" className="shrink-0 text-xs font-medium text-oak underline">
                      Open SEO Management
                    </Link>
                  ) : null}
                </div>
              ))}
            </div>
          )}

          {issues.pages > 1 ? (
            <div className="flex gap-2">
              <button type="button" className="btn-secondary text-xs" disabled={issuesPage <= 1} onClick={() => setIssuesPage((p) => p - 1)}>
                Previous
              </button>
              <span className="self-center text-xs text-bark/50">
                Page {issuesPage} / {issues.pages}
              </span>
              <button
                type="button"
                className="btn-secondary text-xs"
                disabled={issuesPage >= issues.pages}
                onClick={() => setIssuesPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
