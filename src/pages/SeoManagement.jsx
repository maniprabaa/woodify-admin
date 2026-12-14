import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  Globe2,
  Languages,
  ListFilter,
  Search,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import Img from '../components/Img';
import SeoProductEditor from '../components/SeoProductEditor';
import { SEO_STATUS_FILTERS, TRANSLATION_FILTERS, statusTone } from '../lib/seoHelpers';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 220, damping: 24 } } };

function SummaryCard({ label, value, icon: Icon, tone = 'bg-oak' }) {
  return (
    <motion.div variants={item} className="card flex items-start gap-4 p-5">
      <span className={`grid h-11 w-11 place-items-center rounded-2xl ${tone} text-cream`}>
        <Icon size={18} />
      </span>
      <div>
        <p className="text-xs uppercase tracking-widest text-bark/50">{label}</p>
        <p className="mt-1 font-serif text-3xl">{value ?? '—'}</p>
      </div>
    </motion.div>
  );
}

function Badge({ children, className = '' }) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${className}`}>{children}</span>;
}

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function SeoManagement() {
  const [summary, setSummary] = useState(null);
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [seoStatus, setSeoStatus] = useState('');
  const [translation, setTranslation] = useState('');
  const [sitemap, setSitemap] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [editingId, setEditingId] = useState(null);

  const loadSummary = useCallback(async () => {
    try {
      const data = await api.get('/seo-products/summary');
      setSummary(data);
    } catch (e) {
      toast.error(e.message);
    }
  }, []);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
        sort: '-updatedAt',
      });
      if (q.trim()) params.set('q', q.trim());
      if (category) params.set('category', category);
      if (seoStatus) params.set('seoStatus', seoStatus);
      if (translation) params.set('translation', translation);
      if (sitemap) params.set('sitemap', sitemap);
      const data = await api.get(`/seo-products?${params}`);
      setItems(data.items || []);
      setPages(data.pages || 1);
      setTotal(data.total || 0);
      setCategories(data.categories || []);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, [page, q, category, seoStatus, translation, sitemap]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    setPage(1);
  }, [q, category, seoStatus, translation, sitemap]);

  async function refreshAll(detail) {
    await Promise.all([loadSummary(), loadList()]);
    if (detail?.product?._id) {
      setItems((list) =>
        list.map((row) =>
          row._id === detail.product._id
            ? {
                ...row,
                name: detail.product.name,
                seo: detail.product.seo,
                status: detail.status,
                updatedAt: detail.product.updatedAt,
              }
            : row
        )
      );
    }
  }

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item} className="relative overflow-hidden rounded-3xl bg-walnut p-7 text-cream">
        <p className="text-sm uppercase tracking-widest text-honey">SEO Management</p>
        <h2 className="mt-2 font-serif text-3xl md:text-4xl">Product SEO dashboard</h2>
        <p className="mt-3 max-w-2xl text-sm text-cream/70">
          Reads directly from Product Management. New products appear here automatically with generated English/Tamil SEO — no separate registration.
        </p>
        <p className="mt-2 text-xs text-cream/50">Statuses describe configuration and sitemap eligibility. They do not claim Google indexing.</p>
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Total products" value={summary?.total} icon={FileSearch} tone="bg-walnut" />
        <SummaryCard label="Complete English SEO" value={summary?.enComplete} icon={CheckCircle2} tone="bg-moss" />
        <SummaryCard label="Complete Tamil SEO" value={summary?.taComplete} icon={Languages} tone="bg-oak" />
        <SummaryCard label="Missing SEO metadata" value={summary?.missingMetadata} icon={AlertTriangle} tone="bg-bark" />
        <SummaryCard label="SEO warnings" value={summary?.withWarnings} icon={ShieldAlert} tone="bg-honey" />
        <SummaryCard label="Sitemap eligible" value={summary?.sitemapEligible} icon={Globe2} tone="bg-moss" />
        <SummaryCard label="Not index-eligible" value={summary?.notIndexEligible} icon={ListFilter} tone="bg-walnut" />
        <SummaryCard label="Auto-synced catalogue" value="Live" icon={Sparkles} tone="bg-oak" />
      </div>

      <motion.div variants={item} className="card space-y-4 p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-bark/40" />
            <input
              className="input pl-9"
              placeholder="Search product name or slug…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <select className="input lg:w-48" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          <select className="input lg:w-52" value={seoStatus} onChange={(e) => setSeoStatus(e.target.value)}>
            {SEO_STATUS_FILTERS.map((f) => (
              <option key={f.value || 'all'} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
          <select className="input lg:w-48" value={translation} onChange={(e) => setTranslation(e.target.value)}>
            {TRANSLATION_FILTERS.map((f) => (
              <option key={f.value || 'all-tr'} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
          <select className="input lg:w-44" value={sitemap} onChange={(e) => setSitemap(e.target.value)}>
            <option value="">Sitemap: all</option>
            <option value="eligible">Sitemap eligible</option>
            <option value="ineligible">Not sitemap eligible</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead>
              <tr className="border-b border-walnut/10 text-xs uppercase tracking-wider text-bark/45">
                <th className="pb-3 pr-3 font-medium">Product</th>
                <th className="pb-3 pr-3 font-medium">Category</th>
                <th className="pb-3 pr-3 font-medium">Live</th>
                <th className="pb-3 pr-3 font-medium">English</th>
                <th className="pb-3 pr-3 font-medium">Tamil</th>
                <th className="pb-3 pr-3 font-medium">Translation</th>
                <th className="pb-3 pr-3 font-medium">Sitemap</th>
                <th className="pb-3 pr-3 font-medium">Updated</th>
                <th className="pb-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-walnut/5">
                    <td colSpan={9} className="py-4">
                      <div className="h-12 animate-pulse rounded-xl bg-sand/70" />
                    </td>
                  </tr>
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-bark/55">
                    No products match these filters. Create products in Product Management — they appear here automatically.
                  </td>
                </tr>
              ) : (
                items.map((row) => {
                  const s = row.status || {};
                  return (
                    <tr key={row._id} className="border-b border-walnut/5 align-middle hover:bg-sand/40">
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-3">
                          <Img src={row.primaryImage || row.images?.[0]} className="h-12 w-12 rounded-xl object-cover" />
                          <div className="min-w-0">
                            <p className="truncate font-medium">{row.name}</p>
                            <p className="truncate font-mono text-xs text-bark/45">{s.enSlug || row.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-3">{row.category?.name || '—'}</td>
                      <td className="py-3 pr-3">
                        <Badge className={row.active ? 'bg-moss/15 text-moss' : 'bg-red-100 text-red-700'}>
                          {row.active ? 'Published' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="py-3 pr-3">
                        <Badge className={statusTone(s.enStatus)}>{s.enStatus || '—'}</Badge>
                      </td>
                      <td className="py-3 pr-3">
                        <Badge className={statusTone(s.taStatus)}>{s.taStatus || '—'}</Badge>
                      </td>
                      <td className="py-3 pr-3">
                        <Badge className={statusTone(s.translationStatus === 'ready' ? 'complete' : s.translationStatus)}>
                          {s.translationStatus || 'missing'}
                        </Badge>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="flex flex-col gap-1">
                          <Badge className={s.sitemapEligible ? 'bg-moss/15 text-moss' : 'bg-sand text-bark/60'}>
                            {s.sitemapEligible ? 'Eligible' : 'No'}
                          </Badge>
                          {s.hasWarnings ? <span className="text-[11px] text-bark/50">{s.warnings?.length || 0} warning(s)</span> : null}
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-bark/65">{formatDate(s.lastSeoUpdate || row.updatedAt)}</td>
                      <td className="py-3">
                        <button type="button" className="btn-primary !px-3 !py-1.5 text-xs" onClick={() => setEditingId(row._id)}>
                          Edit SEO
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-sm text-bark/60">
          <p>
            {total} product{total === 1 ? '' : 's'} · page {page} of {pages}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              className="rounded-full border border-walnut/15 px-3 py-1.5 disabled:opacity-40"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= pages}
              className="rounded-full border border-walnut/15 px-3 py-1.5 disabled:opacity-40"
              onClick={() => setPage((p) => Math.min(pages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {editingId ? (
          <SeoProductEditor
            key={editingId}
            productId={editingId}
            open
            onClose={() => setEditingId(null)}
            onSaved={refreshAll}
          />
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}
