import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Mail, Phone, Trash2, Wallet, Inbox as InboxIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { StatusPill } from './Dashboard';
import ConfirmDialog from '../components/ConfirmDialog';

const STATUSES = ['all', 'new', 'in-progress', 'closed'];

export default function Inquiries() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);

  useEffect(() => {
    api
      .get('/inquiries?limit=200')
      .then((d) => {
        setItems(d.items);
        setSelected(d.items[0] || null);
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  const shown = useMemo(() => (filter === 'all' ? items : items.filter((i) => i.status === filter)), [items, filter]);
  const counts = useMemo(
    () => Object.fromEntries(STATUSES.map((s) => [s, s === 'all' ? items.length : items.filter((i) => i.status === s).length])),
    [items]
  );

  const shownIds = useMemo(() => shown.map((i) => i._id), [shown]);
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

  async function setStatus(q, status) {
    try {
      const updated = await api.put(`/inquiries/${q._id}`, { status });
      setItems((l) => l.map((x) => (x._id === q._id ? updated : x)));
      setSelected(updated);
      toast.success(`Marked as ${status.replace('-', ' ')}`);
    } catch (e) {
      toast.error(e.message);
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
      const deletedSet = new Set(res.deletedIds || []);
      setItems((l) => l.filter((x) => !deletedSet.has(x._id)));
      if (selected && deletedSet.has(selected._id)) setSelected(null);
      setSelectedIds(new Set());
      toast.success(`Deleted ${res.deleted} inqui${res.deleted === 1 ? 'ry' : 'ries'}`);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBulkBusy(false);
      setBulkDeleting(false);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`relative rounded-xl px-4 py-2 text-sm font-medium capitalize ${filter === s ? 'text-cream' : 'bg-white hover:bg-sand'}`}
          >
            {filter === s && <motion.span layoutId="inq-filter" className="absolute inset-0 rounded-xl bg-walnut" />}
            <span className="relative">
              {s.replace('-', ' ')} <span className="opacity-60">({counts[s]})</span>
            </span>
          </button>
        ))}
        {selectedIds.size > 0 && (
          <button type="button" onClick={() => setBulkDeleting(true)} className="btn ml-auto bg-red-600 text-sm text-white hover:bg-red-700">
            <Trash2 size={16} /> Delete selected ({selectedIds.size})
          </button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="card max-h-[70vh] overflow-y-auto lg:col-span-2">
          {!loading && shown.length > 0 && (
            <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-walnut/10 bg-[#faf7f2]/95 px-4 py-2 backdrop-blur">
              <input
                type="checkbox"
                checked={allShownSelected}
                onChange={toggleAllShown}
                className="h-4 w-4 accent-oak"
                aria-label="Select all inquiries"
              />
              <span className="text-xs text-bark/60">Select all in view</span>
            </div>
          )}
          {loading && (
            <div className="space-y-3 p-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-xl bg-sand/60" />
              ))}
            </div>
          )}
          <AnimatePresence initial={false}>
            {shown.map((q) => (
              <motion.button
                layout
                key={q._id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, height: 0 }}
                onClick={() => setSelected(q)}
                className={`relative block w-full border-b border-walnut/5 p-4 text-left transition ${
                  selected?._id === q._id ? 'bg-sand/60' : 'hover:bg-sand/30'
                } ${selectedIds.has(q._id) ? 'bg-sand/40' : ''}`}
              >
                {selected?._id === q._id && <motion.span layoutId="inq-active" className="absolute inset-y-0 left-0 w-1 bg-oak" />}
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(q._id)}
                    onChange={(e) => toggleOne(q._id, e)}
                    onClick={(e) => e.stopPropagation()}
                    className="h-4 w-4 shrink-0 accent-oak"
                    aria-label={`Select inquiry from ${q.name}`}
                  />
                  <p className="font-medium">{q.name}</p>
                  {q.status === 'new' && <span className="h-2 w-2 animate-pulse rounded-full bg-oak" />}
                  <span className="ml-auto text-xs text-bark/50">{new Date(q.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="mt-1 pl-6 text-sm text-bark/70">{q.subject}</p>
                <p className="mt-1 line-clamp-1 pl-6 text-xs text-bark/50">{q.message}</p>
              </motion.button>
            ))}
          </AnimatePresence>
          {!loading && !shown.length && <p className="p-10 text-center text-bark/50">No inquiries.</p>}
        </div>

        <div className="lg:col-span-3">
          <AnimatePresence mode="wait">
            {selected ? (
              <motion.div key={selected._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="card p-6">
                <div className="flex items-start gap-4">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-oak font-serif text-2xl text-cream">{selected.name[0]}</span>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-serif text-2xl">{selected.subject}</h2>
                    <p className="text-sm text-bark/60">
                      from {selected.name} · {new Date(selected.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <StatusPill status={selected.status} />
                </div>
                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  <a href={`mailto:${selected.email}`} className="flex items-center gap-2 rounded-xl bg-sand/50 p-3 text-sm hover:bg-sand">
                    <Mail size={16} className="text-oak" /> <span className="truncate">{selected.email}</span>
                  </a>
                  <p className="flex items-center gap-2 rounded-xl bg-sand/50 p-3 text-sm">
                    <Phone size={16} className="text-oak" /> {selected.phone || '—'}
                  </p>
                  <p className="flex items-center gap-2 rounded-xl bg-sand/50 p-3 text-sm">
                    <Wallet size={16} className="text-oak" /> {selected.budget || '—'}
                  </p>
                </div>
                <p className="mt-6 whitespace-pre-line leading-relaxed text-bark/85">{selected.message}</p>
                <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-walnut/10 pt-5">
                  <span className="mr-2 text-sm text-bark/60">Set status:</span>
                  {['new', 'in-progress', 'closed'].map((s) => (
                    <motion.button
                      whileTap={{ scale: 0.94 }}
                      key={s}
                      disabled={selected.status === s}
                      onClick={() => setStatus(selected, s)}
                      className={`btn capitalize ${selected.status === s ? 'bg-walnut text-cream' : 'btn-ghost'}`}
                    >
                      {s.replace('-', ' ')}
                    </motion.button>
                  ))}
                  <button onClick={() => setDeleting(selected)} className="btn ml-auto text-red-600 hover:bg-red-50">
                    <Trash2 size={16} /> Delete
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card grid h-64 place-items-center text-bark/40">
                <div className="text-center">
                  <InboxIcon className="mx-auto mb-2" size={36} /> Select an inquiry
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <ConfirmDialog open={!!deleting} title="Delete inquiry?" text={`The message from ${deleting?.name} will be removed.`} onCancel={() => setDeleting(null)} onConfirm={remove} />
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
