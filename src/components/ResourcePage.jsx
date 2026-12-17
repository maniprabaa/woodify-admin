import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, money } from '../lib/api';
import FormModal from './FormModal';
import ConfirmDialog from './ConfirmDialog';
import Img from './Img';

function Cell({ col, row, onToggle }) {
  const v = col.render ? col.render(row) : row[col.key];
  switch (col.type) {
    case 'thumb':
      return <Img src={Array.isArray(v) ? v[0] : v} className="h-12 w-12 rounded-lg object-cover" />;
    case 'avatar':
      return <Img src={v} className="h-10 w-10 rounded-full object-cover" />;
    case 'money':
      return (
        <span className="font-medium">
          {money(row.salePrice || v)}
          {row.salePrice ? <span className="ml-1 text-xs text-bark/40 line-through">{money(v)}</span> : null}
        </span>
      );
    case 'stock':
      return (
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${v > 10 ? 'bg-moss/15 text-moss' : v > 0 ? 'bg-honey/30 text-bark' : 'bg-red-100 text-red-700'}`}>
          {v > 0 ? v : 'Out'}
        </span>
      );
    case 'bool':
      return (
        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={() => onToggle(col.key)}
          className={`relative h-6 w-11 rounded-full transition-colors ${v ? 'bg-oak' : 'bg-walnut/15'}`}
          aria-label={`Toggle ${col.label}`}
        >
          <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow ${v ? 'right-0.5' : 'left-0.5'}`} />
        </motion.button>
      );
    case 'badge':
      return <span className="rounded-full bg-sand px-2.5 py-1 text-xs font-medium">{v}</span>;
    case 'stars':
      return (
        <span className="flex">
          {Array.from({ length: 5 }).map((_, i) => <Star key={i} size={13} className={i < v ? 'fill-honey text-honey' : 'text-bark/20'} />)}
        </span>
      );
    case 'status': {
      const map = { processing: 'bg-honey/30 text-bark', shipped: 'bg-oak/15 text-oak', delivered: 'bg-moss/15 text-moss', cancelled: 'bg-red-100 text-red-700', refunded: 'bg-walnut/10 text-bark' };
      return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${map[v] || 'bg-sand'}`}>{v}</span>;
    }
    default:
      return <span className={col.truncate ? 'line-clamp-1 max-w-xs text-bark/70' : ''}>{v ?? '—'}</span>;
  }
}

export default function ResourcePage({ config }) {
  const { endpoint, listQuery = '', columns, fields, singular, title, canCreate = true, nameKey, pageEditor } = config;
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get(`${endpoint}${listQuery}`);
      setItems(data.items);
      setSelectedIds(new Set());
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, [endpoint, listQuery]);

  useEffect(() => {
    load();
  }, [load]);

  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return items;
    return items.filter((it) => JSON.stringify(it).toLowerCase().includes(n));
  }, [items, q]);

  const shownIds = useMemo(() => shown.map((r) => r._id), [shown]);
  const allShownSelected = shownIds.length > 0 && shownIds.every((id) => selectedIds.has(id));
  const someSelected = selectedIds.size > 0;

  function toggleOne(id) {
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

  async function save(data) {
    const saved = editing?._id ? await api.put(`${endpoint}/${editing._id}`, data) : await api.post(endpoint, data);
    setItems((list) => (editing?._id ? list.map((x) => (x._id === saved._id ? saved : x)) : [saved, ...list]));
    toast.success(`${singular} ${editing?._id ? 'updated' : 'created'}`);
    setEditing(null);
  }

  async function toggle(row, key) {
    const next = !row[key];
    setItems((list) => list.map((x) => (x._id === row._id ? { ...x, [key]: next } : x)));
    try {
      await api.put(`${endpoint}/${row._id}`, { [key]: next });
    } catch (e) {
      toast.error(e.message);
      setItems((list) => list.map((x) => (x._id === row._id ? { ...x, [key]: !next } : x)));
    }
  }

  async function remove() {
    try {
      await api.del(`${endpoint}/${deleting._id}`);
      setItems((list) => list.filter((x) => x._id !== deleting._id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(deleting._id);
        return next;
      });
      toast.success(`${singular} deleted`);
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
      const res = await api.post(`${endpoint}/bulk-delete`, { ids });
      const deletedSet = new Set(res.deletedIds || []);
      setItems((list) => list.filter((x) => !deletedSet.has(x._id)));
      setSelectedIds(new Set());

      if (res.failed > 0) {
        const first = res.errors?.[0]?.message;
        toast.error(
          `Deleted ${res.deleted}, skipped ${res.failed}${first ? ` — ${first}` : ''}`
        );
      } else {
        toast.success(`Deleted ${res.deleted} ${res.deleted === 1 ? singular.toLowerCase() : title.toLowerCase()}`);
      }
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBulkBusy(false);
      setBulkDeleting(false);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-bark/60">{items.length} {title.toLowerCase()}</p>
        </div>
        <label className="relative sm:ml-auto sm:w-72">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-bark/40" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${title.toLowerCase()}…`} className="input pl-10" />
        </label>
        {canCreate && (
          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => (pageEditor ? navigate(`${pageEditor}/new`) : setEditing({}))}
            className="btn-primary"
          >
            <Plus size={16} /> New {singular.toLowerCase()}
          </motion.button>
        )}
      </div>

      {someSelected && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-walnut/10 bg-sand/50 px-4 py-3">
          <p className="text-sm font-medium">
            {selectedIds.size} selected
          </p>
          <button type="button" onClick={() => setSelectedIds(new Set())} className="btn-ghost text-xs">
            Clear
          </button>
          <button
            type="button"
            onClick={() => setBulkDeleting(true)}
            className="btn ml-auto bg-red-600 text-sm text-white hover:bg-red-700"
          >
            <Trash2 size={16} /> Delete selected
          </button>
        </div>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-walnut/10 text-left text-xs uppercase tracking-wider text-bark/50">
              <th className="w-12 px-4 py-3">
                <input
                  type="checkbox"
                  checked={allShownSelected}
                  onChange={toggleAllShown}
                  aria-label={`Select all ${title.toLowerCase()}`}
                  className="h-4 w-4 accent-oak"
                  disabled={!shown.length}
                />
              </th>
              {columns.map((c) => (
                <th key={c.key} className="px-4 py-3 font-semibold">
                  {c.label}
                </th>
              ))}
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-walnut/5">
                    <td className="px-4 py-4">
                      <div className="h-4 w-4 animate-pulse rounded bg-sand" />
                    </td>
                    {columns.map((c) => (
                      <td key={c.key} className="px-4 py-4">
                        <div className="h-4 animate-pulse rounded bg-sand" />
                      </td>
                    ))}
                    <td />
                  </tr>
                ))
              : (
                <AnimatePresence initial={true}>
                  {shown.map((row, i) => {
                    const checked = selectedIds.has(row._id);
                    return (
                      <motion.tr
                        key={row._id}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i * 0.03, 0.4) } }}
                        exit={{ opacity: 0, x: -40, transition: { duration: 0.25 } }}
                        className={`group border-b border-walnut/5 transition-colors last:border-0 hover:bg-sand/40 ${checked ? 'bg-sand/50' : ''}`}
                      >
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleOne(row._id)}
                            aria-label={`Select ${row.name || row.title || row.orderNumber || singular}`}
                            className="h-4 w-4 accent-oak"
                          />
                        </td>
                        {columns.map((c) => (
                          <td key={c.key} className="px-4 py-3">
                            <Cell col={c} row={row} onToggle={(k) => toggle(row, k)} />
                          </td>
                        ))}
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1 opacity-60 transition group-hover:opacity-100">
                            <button onClick={() => (pageEditor ? navigate(`${pageEditor}/${row._id}`) : setEditing(row))} className="rounded-lg p-2 hover:bg-white hover:text-oak" aria-label="Edit">
                              <Pencil size={16} />
                            </button>
                            <button onClick={() => setDeleting(row)} className="rounded-lg p-2 hover:bg-red-50 hover:text-red-600" aria-label="Delete">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              )}
          </tbody>
        </table>
        {!loading && !shown.length && <div className="p-12 text-center text-bark/50">No {title.toLowerCase()} found.</div>}
      </div>

      {!pageEditor && (
        <FormModal
          open={editing !== null}
          title={editing?._id ? `Edit ${singular.toLowerCase()}` : `New ${singular.toLowerCase()}`}
          fields={fields}
          initial={editing}
          onClose={() => setEditing(null)}
          onSubmit={save}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        title={`Delete ${singular.toLowerCase()}?`}
        text={`“${(nameKey && deleting?.[nameKey]) || deleting?.name || deleting?.title}” will be permanently removed.`}
        onCancel={() => setDeleting(null)}
        onConfirm={remove}
      />
      <ConfirmDialog
        open={bulkDeleting}
        title={`Delete ${selectedIds.size} ${selectedIds.size === 1 ? singular.toLowerCase() : title.toLowerCase()}?`}
        text="Selected items will be permanently removed. Items that cannot be deleted (for example categories still in use) will be skipped."
        confirmLabel={bulkBusy ? 'Deleting…' : 'Delete selected'}
        onCancel={() => !bulkBusy && setBulkDeleting(false)}
        onConfirm={bulkRemove}
      />
    </div>
  );
}
