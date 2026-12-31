import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Mail, Phone, Trash2, Inbox as InboxIcon, Search, Paperclip } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { StatusPill } from './Dashboard';
import ConfirmDialog from '../components/ConfirmDialog';

const STATUSES = [
  { value: '', label: 'All statuses' },
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'in_discussion', label: 'In Discussion' },
  { value: 'awaiting_customer', label: 'Awaiting Customer Response' },
  { value: 'follow_up_required', label: 'Follow-up Required' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'not_interested', label: 'Not Interested' },
  { value: 'closed', label: 'Closed' },
];

const TYPES = [
  { value: '', label: 'All types' },
  { value: 'product', label: 'Ready-made product' },
  { value: 'custom', label: 'Custom woodwork' },
  { value: 'bulk', label: 'Bulk order' },
  { value: 'general', label: 'General' },
];

const PRIORITIES = [
  { value: '', label: 'All priorities' },
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

const COMM_TYPES = [
  { value: 'email', label: 'Email sent' },
  { value: 'phone', label: 'Phone call completed' },
  { value: 'whatsapp', label: 'WhatsApp communication' },
  { value: 'customer_response', label: 'Customer response' },
  { value: 'follow_up', label: 'Follow-up completed' },
];

const SUMMARY_CARDS = [
  { key: 'total', label: 'Total Enquiries' },
  { key: 'new', label: 'New Enquiries' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'in_discussion', label: 'In Discussion' },
  { key: 'follow_up_required', label: 'Follow-up Required' },
  { key: 'qualified', label: 'Qualified' },
  { key: 'closed', label: 'Closed' },
];

function typeLabel(type) {
  return TYPES.find((t) => t.value === type)?.label || type || 'General';
}

function fmtDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString();
}

function fmtDay(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString();
}

export default function Inquiries() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [quotations, setQuotations] = useState([]);
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({
    q: '',
    inquiryType: '',
    status: '',
    priority: '',
    assignedTo: '',
    from: '',
    to: '',
  });
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [note, setNote] = useState('');
  const [comm, setComm] = useState({ type: 'phone', description: '' });
  const [followUpDate, setFollowUpDate] = useState('');
  const [busy, setBusy] = useState(false);

  const queryString = useMemo(() => {
    const qs = new URLSearchParams({ page: String(page), limit: '20' });
    Object.entries(filters).forEach(([k, v]) => {
      if (v) qs.set(k, v);
    });
    return qs.toString();
  }, [filters, page]);

  async function loadSummary() {
    const data = await api.get('/inquiries/summary');
    setSummary(data);
  }

  async function loadList(selectId) {
    setLoading(true);
    try {
      const data = await api.get(`/inquiries?${queryString}`);
      setItems(data.items || []);
      setTotal(data.total || 0);
      setPages(data.pages || 1);
      const preferred = selectId || params.get('id');
      const visible = data.items || [];
      if (preferred && visible.some((i) => i._id === preferred)) {
        await openDetail(preferred);
      } else if (visible[0]) {
        await openDetail(visible[0]._id);
      } else {
        setSelected(null);
      }
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function openDetail(id) {
    setDetailLoading(true);
    try {
      const doc = await api.get(`/inquiries/${id}`);
      setSelected(doc);
      setFollowUpDate(doc.followUpDate ? String(doc.followUpDate).slice(0, 10) : '');
      api.get(`/quotations?enquiryId=${doc._id}&limit=20`).then((data) => setQuotations(data.items || [])).catch(() => setQuotations([]));
    } catch (e) {
      toast.error(e.message);
    } finally {
      setDetailLoading(false);
    }
  }

  useEffect(() => {
    api.get('/inquiries/admins').then((d) => setAdmins(d.items || [])).catch(() => {});
    loadSummary().catch((e) => toast.error(e.message));
  }, []);

  useEffect(() => {
    loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryString]);

  const shownIds = useMemo(() => items.map((i) => i._id), [items]);
  const allShownSelected = shownIds.length > 0 && shownIds.every((id) => selectedIds.has(id));

  function toggleOne(id, e) {
    e?.stopPropagation?.();
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllShown() {
    setSelectedIds((prev) => {
      if (allShownSelected) {
        const next = new Set(prev);
        shownIds.forEach((id) => next.delete(id));
        return next;
      }
      const next = new Set(prev);
      shownIds.forEach((id) => next.add(id));
      return next;
    });
  }

  function updateFilter(key, value) {
    setPage(1);
    setFilters((f) => ({ ...f, [key]: value }));
  }

  async function refreshAfter(updated) {
    setSelected(updated);
    setItems((list) => list.map((x) => (x._id === updated._id ? { ...x, ...updated } : x)));
    await loadSummary();
  }

  async function run(action, success) {
    if (busy) return;
    setBusy(true);
    try {
      const updated = await action();
      if (updated?._id) await refreshAfter(updated);
      if (success) toast.success(success);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    try {
      await api.del(`/inquiries/${deleting._id}`);
      setItems((l) => l.filter((x) => x._id !== deleting._id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(deleting._id);
        return next;
      });
      if (selected?._id === deleting._id) setSelected(null);
      await loadSummary();
      toast.success('Inquiry deleted');
    } catch (e) {
      toast.error(e.message);
    }
    setDeleting(null);
  }

  async function bulkRemove() {
    const ids = [...selectedIds];
    if (!ids.length) return;
    setBulkBusy(true);
    try {
      const res = await api.post('/inquiries/bulk-delete', { ids });
      const deletedSet = new Set(res.deletedIds || ids);
      setItems((l) => l.filter((x) => !deletedSet.has(x._id)));
      if (selected && deletedSet.has(selected._id)) setSelected(null);
      setSelectedIds(new Set());
      await loadSummary();
      toast.success(`Deleted ${res.deleted} inqui${res.deleted === 1 ? 'ry' : 'ries'}`);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBulkBusy(false);
      setBulkDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-7">
        {SUMMARY_CARDS.map((card) => (
          <div key={card.key} className="card p-4">
            <p className="text-xs uppercase tracking-wider text-bark/55">{card.label}</p>
            <p className="mt-2 font-serif text-3xl">{summary ? summary[card.key] ?? 0 : '—'}</p>
          </div>
        ))}
      </div>

      <div className="card grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-4">
        <label className="relative md:col-span-2">
          <Search size={16} className="absolute left-3 top-3 text-bark/40" />
          <input
            className="input pl-9"
            placeholder="Search number, name, email or phone"
            value={filters.q}
            onChange={(e) => updateFilter('q', e.target.value)}
          />
        </label>
        <select className="input" value={filters.inquiryType} onChange={(e) => updateFilter('inquiryType', e.target.value)}>
          {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <select className="input" value={filters.status} onChange={(e) => updateFilter('status', e.target.value)}>
          {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select className="input" value={filters.priority} onChange={(e) => updateFilter('priority', e.target.value)}>
          {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
        <select className="input" value={filters.assignedTo} onChange={(e) => updateFilter('assignedTo', e.target.value)}>
          <option value="">All admins</option>
          <option value="unassigned">Unassigned</option>
          {admins.map((a) => <option key={a._id} value={a._id}>{a.name || a.email}</option>)}
        </select>
        <input className="input" type="date" value={filters.from} onChange={(e) => updateFilter('from', e.target.value)} />
        <input className="input" type="date" value={filters.to} onChange={(e) => updateFilter('to', e.target.value)} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm text-bark/60">{total} {total === 1 ? 'enquiry' : 'enquiries'}</p>
        {selectedIds.size > 0 && (
          <button type="button" onClick={() => setBulkDeleting(true)} className="btn ml-auto bg-red-600 text-sm text-white hover:bg-red-700">
            <Trash2 size={16} /> Delete selected ({selectedIds.size})
          </button>
        )}
      </div>

      <div className="card overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-walnut/10 text-xs uppercase tracking-wider text-bark/55">
            <tr>
              <th className="px-3 py-3">
                <input type="checkbox" checked={allShownSelected} onChange={toggleAllShown} className="h-4 w-4 accent-oak" aria-label="Select all inquiries" />
              </th>
              <th className="px-3 py-3">Number</th>
              <th className="px-3 py-3">Customer</th>
              <th className="px-3 py-3">Email</th>
              <th className="px-3 py-3">Phone</th>
              <th className="px-3 py-3">Type</th>
              <th className="px-3 py-3">Product / project</th>
              <th className="px-3 py-3">Qty</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Priority</th>
              <th className="px-3 py-3">Assigned</th>
              <th className="px-3 py-3">Created</th>
              <th className="px-3 py-3">Follow-up</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={13} className="px-4 py-8 text-center text-bark/50">Loading enquiries…</td>
              </tr>
            )}
            {!loading && items.map((q) => (
              <tr
                key={q._id}
                onClick={() => {
                  setParams(q._id ? { id: q._id } : {});
                  openDetail(q._id);
                }}
                className={`cursor-pointer border-b border-walnut/5 hover:bg-sand/40 ${selected?._id === q._id ? 'bg-sand/50' : ''}`}
              >
                <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                  <input type="checkbox" checked={selectedIds.has(q._id)} onChange={(e) => toggleOne(q._id, e)} className="h-4 w-4 accent-oak" />
                </td>
                <td className="px-3 py-3 font-medium">{q.inquiryNumber || '—'}</td>
                <td className="px-3 py-3">{q.customerName || q.name}</td>
                <td className="px-3 py-3">{q.email}</td>
                <td className="px-3 py-3">{q.phone || '—'}</td>
                <td className="px-3 py-3">{typeLabel(q.inquiryType)}</td>
                <td className="px-3 py-3">{q.productName || q.subject || '—'}</td>
                <td className="px-3 py-3">{q.quantity ?? '—'}</td>
                <td className="px-3 py-3"><StatusPill status={q.status} /></td>
                <td className="px-3 py-3 capitalize">{q.priority || 'normal'}</td>
                <td className="px-3 py-3">{q.assignedTo?.name || '—'}</td>
                <td className="px-3 py-3">{fmtDay(q.createdAt)}</td>
                <td className="px-3 py-3">{fmtDay(q.followUpDate)}</td>
              </tr>
            ))}
            {!loading && !items.length && (
              <tr>
                <td colSpan={13} className="px-4 py-10 text-center text-bark/50">No enquiries match these filters.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-end gap-2">
        <button className="btn-ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
        <span className="text-sm text-bark/60">Page {page} of {pages}</span>
        <button className="btn-ghost" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</button>
      </div>

      <AnimatePresence mode="wait">
        {selected ? (
          <motion.div key={selected._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="card p-6">
            {detailLoading ? <p className="text-bark/50">Loading enquiry…</p> : (
              <>
                <div className="flex flex-wrap items-start gap-4">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-oak font-serif text-2xl text-cream">{(selected.customerName || selected.name || '?')[0]}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs uppercase tracking-wider text-bark/50">{selected.inquiryNumber || 'Enquiry'}</p>
                    <h2 className="font-serif text-2xl">{selected.productName || selected.subject}</h2>
                    <p className="text-sm text-bark/60">
                      {typeLabel(selected.inquiryType)} · {fmtDate(selected.createdAt)}
                    </p>
                  </div>
                  <StatusPill status={selected.status} />
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <a href={`mailto:${selected.email}`} className="flex items-center gap-2 rounded-xl bg-sand/50 p-3 text-sm hover:bg-sand">
                    <Mail size={16} className="text-oak" /> <span className="truncate">{selected.email}</span>
                  </a>
                  <p className="flex items-center gap-2 rounded-xl bg-sand/50 p-3 text-sm">
                    <Phone size={16} className="text-oak" /> {selected.phone || '—'}
                  </p>
                  <p className="rounded-xl bg-sand/50 p-3 text-sm">Customer: {selected.customerName || selected.name}</p>
                  {selected.companyName ? <p className="rounded-xl bg-sand/50 p-3 text-sm">Company: {selected.companyName}</p> : null}
                  <p className="rounded-xl bg-sand/50 p-3 text-sm">Quantity: {selected.quantity ?? '—'}</p>
                  <p className="rounded-xl bg-sand/50 p-3 text-sm">Budget: {selected.budget || '—'}</p>
                  {selected.woodworkType ? <p className="rounded-xl bg-sand/50 p-3 text-sm">Woodwork: {selected.woodworkType}</p> : null}
                  {selected.dimensions ? <p className="rounded-xl bg-sand/50 p-3 text-sm">Dimensions: {selected.dimensions}</p> : null}
                  {selected.material ? <p className="rounded-xl bg-sand/50 p-3 text-sm">Material: {selected.material}</p> : null}
                  {selected.deliveryLocation ? <p className="rounded-xl bg-sand/50 p-3 text-sm">Delivery: {selected.deliveryLocation}</p> : null}
                  {selected.expectedDate ? <p className="rounded-xl bg-sand/50 p-3 text-sm">Expected: {fmtDay(selected.expectedDate)}</p> : null}
                  {selected.productSlug ? <p className="rounded-xl bg-sand/50 p-3 text-sm">Slug: {selected.productSlug}</p> : null}
                </div>

                {selected.productImage ? (
                  <img src={selected.productImage} alt="" className="mt-4 h-28 w-28 rounded-xl object-cover" />
                ) : null}

                <p className="mt-6 whitespace-pre-line leading-relaxed text-bark/85">{selected.description || selected.message}</p>

                {selected.attachments?.length ? (
                  <div className="mt-4 flex flex-wrap gap-3">
                    {selected.attachments.map((file) => (
                      <a key={file.url} href={file.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl bg-sand/50 px-3 py-2 text-sm hover:bg-sand">
                        <Paperclip size={14} /> {file.filename || 'Attachment'}
                      </a>
                    ))}
                  </div>
                ) : null}

                <div className="mt-8 grid gap-4 border-t border-walnut/10 pt-5 md:grid-cols-3">
                  <label className="grid gap-1 text-sm">Status
                    <select
                      className="input"
                      value={selected.status}
                      disabled={busy}
                      onChange={(e) => run(() => api.put(`/inquiries/${selected._id}/status`, { status: e.target.value }), 'Status updated')}
                    >
                      {STATUSES.filter((s) => s.value).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm">Priority
                    <select
                      className="input"
                      value={selected.priority || 'normal'}
                      disabled={busy}
                      onChange={(e) => run(() => api.put(`/inquiries/${selected._id}/priority`, { priority: e.target.value }), 'Priority updated')}
                    >
                      {PRIORITIES.filter((p) => p.value).map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm">Assigned admin
                    <select
                      className="input"
                      value={selected.assignedTo?._id || ''}
                      disabled={busy}
                      onChange={(e) => run(() => api.put(`/inquiries/${selected._id}/assign`, { assignedTo: e.target.value || null }), 'Assignment updated')}
                    >
                      <option value="">Unassigned</option>
                      {admins.map((a) => <option key={a._id} value={a._id}>{a.name || a.email}</option>)}
                    </select>
                  </label>
                </div>

                <div className="mt-6 grid gap-6 lg:grid-cols-2">
                  <div>
                    <h3 className="font-serif text-xl">Follow-up</h3>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <input className="input max-w-[12rem]" type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} />
                      <button className="btn-primary" disabled={busy} onClick={() => run(() => api.put(`/inquiries/${selected._id}/follow-up`, { followUpDate }), 'Follow-up saved')}>Save date</button>
                      <button className="btn-ghost" disabled={busy || !selected.followUpDate || selected.followUpCompleted} onClick={() => run(() => api.put(`/inquiries/${selected._id}/follow-up`, { completed: true }), 'Follow-up completed')}>Mark complete</button>
                    </div>
                    <p className="mt-2 text-sm text-bark/60">
                      {selected.followUpDate ? `Due ${fmtDay(selected.followUpDate)}` : 'No follow-up date'}
                      {selected.followUpCompleted ? ' · completed' : ''}
                    </p>
                  </div>
                  <div>
                    <h3 className="font-serif text-xl">Internal notes</h3>
                    <textarea className="input mt-3 min-h-20" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add an internal note" />
                    <button
                      className="btn-primary mt-2"
                      disabled={busy || note.trim().length < 2}
                      onClick={() => run(async () => {
                        const updated = await api.post(`/inquiries/${selected._id}/notes`, { text: note });
                        setNote('');
                        return updated;
                      }, 'Note added')}
                    >
                      Add note
                    </button>
                    <ul className="mt-3 space-y-2">
                      {(selected.internalNotes || []).slice().reverse().map((n) => (
                        <li key={n._id || n.createdAt} className="rounded-xl bg-sand/50 p-3 text-sm">
                          <p>{n.text}</p>
                          <p className="mt-1 text-xs text-bark/50">{n.adminName || 'Admin'} · {fmtDate(n.createdAt)}</p>
                        </li>
                      ))}
                      {!(selected.internalNotes || []).length && <li className="text-sm text-bark/50">No internal notes yet.</li>}
                    </ul>
                  </div>
                </div>

                <div className="mt-6 grid gap-6 lg:grid-cols-2">
                  <div>
                    <h3 className="font-serif text-xl">Status history</h3>
                    <ul className="mt-3 space-y-2">
                      {(selected.statusHistory || []).slice().reverse().map((h) => (
                        <li key={h._id || `${h.to}-${h.createdAt}`} className="rounded-xl bg-sand/50 p-3 text-sm">
                          {(h.from ? `${h.from} → ` : '') + h.to} · {h.adminName || 'Website'} · {fmtDate(h.createdAt)}
                        </li>
                      ))}
                      {!(selected.statusHistory || []).length && <li className="text-sm text-bark/50">No status history yet.</li>}
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-serif text-xl">Communication history</h3>
                    <p className="mt-1 text-xs text-bark/55">Logged manually. This does not confirm that an email or WhatsApp message was delivered.</p>
                    <div className="mt-3 grid gap-2">
                      <select className="input" value={comm.type} onChange={(e) => setComm((c) => ({ ...c, type: e.target.value }))}>
                        {COMM_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                      </select>
                      <textarea className="input min-h-20" value={comm.description} onChange={(e) => setComm((c) => ({ ...c, description: e.target.value }))} placeholder="What was discussed?" />
                      <button
                        className="btn-primary"
                        disabled={busy || comm.description.trim().length < 2}
                        onClick={() => run(async () => {
                          const updated = await api.post(`/inquiries/${selected._id}/communications`, comm);
                          setComm({ type: 'phone', description: '' });
                          return updated;
                        }, 'Communication logged')}
                      >
                        Log communication
                      </button>
                    </div>
                    <ul className="mt-3 space-y-2">
                      {(selected.communicationHistory || []).slice().reverse().map((c) => (
                        <li key={c._id || c.createdAt} className="rounded-xl bg-sand/50 p-3 text-sm">
                          <p className="font-medium capitalize">{String(c.type || '').replace(/_/g, ' ')}</p>
                          <p>{c.description}</p>
                          <p className="mt-1 text-xs text-bark/50">{c.adminName || 'Admin'} · {fmtDate(c.createdAt)} · delivery not confirmed</p>
                        </li>
                      ))}
                      {!(selected.communicationHistory || []).length && <li className="text-sm text-bark/50">No communication logged yet.</li>}
                    </ul>
                  </div>
                </div>

                <div className="mt-8 space-y-3 border-t border-walnut/10 pt-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      className="btn-primary"
                      disabled={busy}
                      onClick={() => run(async () => {
                        const created = await api.post('/quotations', { enquiryId: selected._id });
                        navigate(`/quotations/${created._id}`);
                        return selected;
                      }, 'Quotation created')}
                    >
                      Create Quotation
                    </button>
                    <button onClick={() => setDeleting(selected)} className="btn ml-auto text-red-600 hover:bg-red-50">
                      <Trash2 size={16} /> Delete
                    </button>
                  </div>
                  {quotations.length ? (
                    <ul className="space-y-2">
                      {quotations.map((q) => (
                        <li key={q._id}>
                          <button className="text-sm text-oak hover:underline" onClick={() => navigate(`/quotations/${q._id}`)}>
                            {q.quotationNumber} · {q.status} · v{q.currentVersion}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-bark/50">No quotations yet for this enquiry.</p>
                  )}
                </div>
              </>
            )}
          </motion.div>
        ) : (
          <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card grid h-48 place-items-center text-bark/40">
            <div className="text-center">
              <InboxIcon className="mx-auto mb-2" size={36} /> Select an enquiry
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog open={!!deleting} title="Delete inquiry?" text={`The enquiry from ${deleting?.customerName || deleting?.name} will be removed.`} onCancel={() => setDeleting(null)} onConfirm={remove} />
      <ConfirmDialog
        open={bulkDeleting}
        title={`Delete ${selectedIds.size} inqui${selectedIds.size === 1 ? 'ry' : 'ries'}?`}
        text="Selected inquiries will be permanently removed."
        confirmLabel={bulkBusy ? 'Deleting…' : 'Delete selected'}
        onCancel={() => !bulkBusy && setBulkDeleting(false)}
        onConfirm={bulkRemove}
      />
    </div>
  );
}
