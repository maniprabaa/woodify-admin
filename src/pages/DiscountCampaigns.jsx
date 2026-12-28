import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Copy, Megaphone, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import ConfirmDialog from '../components/ConfirmDialog';

const STATUS_CLASS = {
  draft: 'bg-sand text-bark',
  scheduled: 'bg-honey/40 text-walnut',
  active: 'bg-moss/15 text-moss',
  expired: 'bg-red-100 text-red-700',
};

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function DiscountCampaigns() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const data = await api.get(`/discount-campaigns${q ? `?q=${encodeURIComponent(q)}` : ''}`);
      setItems(data.items || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createCampaign() {
    try {
      const created = await api.post('/discount-campaigns', { name: 'New discount campaign' });
      toast.success('Campaign created');
      navigate(`/discount-campaigns/${created.id}`);
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function duplicate(id) {
    try {
      const copy = await api.post(`/discount-campaigns/${id}/duplicate`);
      toast.success('Campaign duplicated');
      navigate(`/discount-campaigns/${copy.id}`);
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function toggle(campaign) {
    try {
      if (campaign.enabled) await api.post(`/discount-campaigns/${campaign.id}/deactivate`);
      else await api.post(`/discount-campaigns/${campaign.id}/activate`);
      toast.success(campaign.enabled ? 'Campaign deactivated' : 'Campaign activated');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    try {
      await api.del(`/discount-campaigns/${pendingDelete.id}`);
      toast.success('Campaign deleted');
      setPendingDelete(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-oak">Marketing</p>
          <h2 className="font-serif text-3xl">Discount Campaigns</h2>
          <p className="mt-1 text-sm text-bark/60">Create hanging-tag campaigns, preview them, and publish when ready.</p>
        </div>
        <button type="button" onClick={createCampaign} className="btn-primary">
          <Plus size={16} /> New campaign
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} className="input max-w-sm" placeholder="Search campaigns" />
        <button type="button" onClick={load} className="btn-ghost">Search</button>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-sand/60 text-xs uppercase tracking-wider text-bark/60">
            <tr>
              <th className="px-4 py-3">Campaign</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Schedule</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-bark/50">Loading campaigns…</td></tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-bark/50">
                  <Megaphone className="mx-auto mb-2 opacity-40" />
                  No campaigns yet. Create one to replace the hardcoded hanging tag.
                </td>
              </tr>
            ) : items.map((c) => (
              <tr key={c.id} className="border-t border-walnut/10">
                <td className="px-4 py-3">
                  <Link to={`/discount-campaigns/${c.id}`} className="font-medium hover:text-oak">{c.name}</Link>
                  <p className="text-xs text-bark/50">{c.description || 'No description'}</p>
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${STATUS_CLASS[c.status] || STATUS_CLASS.draft}`}>{c.status}</span>
                </td>
                <td className="px-4 py-3 text-xs text-bark/70">
                  {formatDate(c.startAt)} → {formatDate(c.endAt)}
                </td>
                <td className="px-4 py-3">{c.priority}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <Link to={`/discount-campaigns/${c.id}`} className="btn-ghost px-2 py-1" title="Edit"><Pencil size={14} /></Link>
                    <button type="button" onClick={() => duplicate(c.id)} className="btn-ghost px-2 py-1" title="Duplicate"><Copy size={14} /></button>
                    <button type="button" onClick={() => toggle(c)} className="btn-ghost px-2 py-1" title={c.enabled ? 'Deactivate' : 'Activate'}><Power size={14} /></button>
                    <button type="button" onClick={() => setPendingDelete(c)} className="btn-ghost px-2 py-1 text-red-700" title="Delete"><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete campaign?"
        text={`This removes "${pendingDelete?.name || ''}" from the admin and the website.`}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
