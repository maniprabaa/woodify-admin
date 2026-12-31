import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, money } from '../lib/api';

const STATUSES = [
  { value: '', label: 'All statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'viewed', label: 'Viewed' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'declined', label: 'Declined' },
  { value: 'revision_requested', label: 'Revision Requested' },
  { value: 'expired', label: 'Expired' },
  { value: 'cancelled', label: 'Cancelled' },
];

const SUMMARY = [
  { key: 'total', label: 'Total' },
  { key: 'draft', label: 'Draft' },
  { key: 'sent', label: 'Sent' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'revision_requested', label: 'Revision' },
  { key: 'expired', label: 'Expired' },
];

function fmtDay(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString();
}

export function QuotationStatusPill({ status }) {
  const map = {
    draft: 'bg-sand text-bark',
    sent: 'bg-oak/15 text-oak',
    viewed: 'bg-honey/30 text-bark',
    accepted: 'bg-moss/15 text-moss',
    declined: 'bg-walnut/10 text-bark',
    revision_requested: 'bg-oak/20 text-walnut',
    expired: 'bg-sand text-bark/70',
    cancelled: 'bg-red-50 text-red-700',
  };
  const label = STATUSES.find((s) => s.value === status)?.label || status;
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${map[status] || 'bg-sand text-bark'}`}>{label}</span>;
}

export default function Quotations() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({ q: '', status: '', from: '', to: '', sort: 'createdAt', order: 'desc' });

  const queryString = useMemo(() => {
    const qs = new URLSearchParams({ page: String(page), limit: '20', sort: filters.sort, order: filters.order });
    if (filters.q) qs.set('q', filters.q);
    if (filters.status) qs.set('status', filters.status);
    if (filters.from) qs.set('from', filters.from);
    if (filters.to) qs.set('to', filters.to);
    return qs.toString();
  }, [filters, page]);

  useEffect(() => {
    api.get('/quotations/summary').then(setSummary).catch((e) => toast.error(e.message));
  }, []);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/quotations?${queryString}`)
      .then((data) => {
        setItems(data.items || []);
        setTotal(data.total || 0);
        setPages(data.pages || 1);
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [queryString]);

  function updateFilter(key, value) {
    setPage(1);
    setFilters((f) => ({ ...f, [key]: value }));
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {SUMMARY.map((card) => (
          <div key={card.key} className="card p-4">
            <p className="text-xs uppercase tracking-wider text-bark/55">{card.label}</p>
            <p className="mt-2 font-serif text-3xl">{summary ? summary[card.key] ?? 0 : '—'}</p>
          </div>
        ))}
      </div>

      <div className="card grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-5">
        <label className="relative md:col-span-2">
          <Search size={16} className="absolute left-3 top-3 text-bark/40" />
          <input className="input pl-9" placeholder="Search quotation, customer or enquiry" value={filters.q} onChange={(e) => updateFilter('q', e.target.value)} />
        </label>
        <select className="input" value={filters.status} onChange={(e) => updateFilter('status', e.target.value)}>
          {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <input className="input" type="date" value={filters.from} onChange={(e) => updateFilter('from', e.target.value)} />
        <input className="input" type="date" value={filters.to} onChange={(e) => updateFilter('to', e.target.value)} />
        <select className="input" value={`${filters.sort}:${filters.order}`} onChange={(e) => {
          const [sort, order] = e.target.value.split(':');
          setFilters((f) => ({ ...f, sort, order }));
        }}>
          <option value="createdAt:desc">Newest first</option>
          <option value="createdAt:asc">Oldest first</option>
          <option value="amount:desc">Amount high to low</option>
          <option value="amount:asc">Amount low to high</option>
        </select>
      </div>

      <p className="text-sm text-bark/60">{total} {total === 1 ? 'quotation' : 'quotations'}</p>

      <div className="card overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-walnut/10 text-xs uppercase tracking-wider text-bark/55">
            <tr>
              <th className="px-3 py-3">Quotation</th>
              <th className="px-3 py-3">Customer</th>
              <th className="px-3 py-3">Enquiry</th>
              <th className="px-3 py-3">Date</th>
              <th className="px-3 py-3">Valid until</th>
              <th className="px-3 py-3">Amount</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Version</th>
              <th className="px-3 py-3">Prepared by</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={9} className="px-4 py-8 text-center text-bark/50">Loading quotations…</td></tr>}
            {!loading && items.map((q) => (
              <tr key={q._id} className="cursor-pointer border-b border-walnut/5 hover:bg-sand/40" onClick={() => navigate(`/quotations/${q._id}`)}>
                <td className="px-3 py-3 font-medium">{q.quotationNumber}</td>
                <td className="px-3 py-3">{q.customer?.name}</td>
                <td className="px-3 py-3">{q.enquiryNumber || '—'}</td>
                <td className="px-3 py-3">{fmtDay(q.quotationDate)}</td>
                <td className="px-3 py-3">{fmtDay(q.validUntil)}</td>
                <td className="px-3 py-3">{money(q.grandTotal)}</td>
                <td className="px-3 py-3"><QuotationStatusPill status={q.status} /></td>
                <td className="px-3 py-3">v{q.currentVersion}</td>
                <td className="px-3 py-3">{q.preparedBy || '—'}</td>
              </tr>
            ))}
            {!loading && !items.length && <tr><td colSpan={9} className="px-4 py-10 text-center text-bark/50">No quotations match these filters.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-end gap-2">
        <button className="btn-ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
        <span className="text-sm text-bark/60">Page {page} of {pages}</span>
        <button className="btn-ghost" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</button>
      </div>
      <p className="text-xs text-bark/50">Create a quotation from an enquiry. Accepted quotations are not converted into orders in this phase. <Link to="/inquiries" className="text-oak hover:underline">Open enquiries</Link></p>
    </div>
  );
}
