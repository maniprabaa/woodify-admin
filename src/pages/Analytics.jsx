import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { IndianRupee, Users, Activity, RefreshCw, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { Segmented, Skeleton } from '../components/analytics/ui';
import RevenueTab from './analytics/RevenueTab';
import CustomersTab from './analytics/CustomersTab';
import EngagementTab from './analytics/EngagementTab';

const TABS = [
  { key: 'revenue', label: 'Revenue', icon: IndianRupee, Comp: RevenueTab },
  { key: 'customers', label: 'Customers & Retention', icon: Users, Comp: CustomersTab },
  { key: 'engagement', label: 'Engagement', icon: Activity, Comp: EngagementTab },
];
const RANGES = [
  { value: '3', label: '3M' },
  { value: '6', label: '6M' },
  { value: '12', label: '12M' },
  { value: '24', label: '24M' },
  { value: 'all', label: 'All' },
];

function toCsv(rows) {
  if (!rows?.length) return '';
  const cols = Object.keys(rows[0]).filter((k) => typeof rows[0][k] !== 'object');
  return [cols.join(','), ...rows.map((r) => cols.map((c) => JSON.stringify(r[c] ?? '')).join(','))].join('\n');
}

export default function Analytics() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'revenue';
  const range = params.get('range') || '12';
  const [cache, setCache] = useState({});
  const [loading, setLoading] = useState(false);
  const key = `${tab}:${range}`;
  const data = cache[key];

  const load = async (force = false) => {
    if (cache[key] && !force) return;
    setLoading(true);
    try {
      const d = await api.get(`/analytics/${tab}?months=${range}`);
      setCache((c) => ({ ...c, [key]: d }));
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [key]);

  const set = (k, v) => setParams((p) => { const n = new URLSearchParams(p); n.set(k, v); return n; }, { replace: true });

  function exportCsv() {
    const rows = tab === 'revenue' ? data?.monthly : tab === 'customers' ? data?.monthly : data?.trend;
    const blob = new Blob([toCsv(rows)], { type: 'text/csv' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `woodify-${tab}-${range}m.csv` });
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const Active = TABS.find((t) => t.key === tab).Comp;

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-center">
        <div className="flex flex-wrap gap-1 rounded-2xl border border-walnut/10 bg-white p-1.5">
          {TABS.map((t) => (
            <button key={t.key} onClick={() => set('tab', t.key)} className={`relative flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${tab === t.key ? 'text-cream' : 'text-bark/70 hover:text-walnut'}`}>
              {tab === t.key && <motion.span layoutId="an-tab" className="absolute inset-0 rounded-xl bg-walnut" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
              <t.icon size={16} className="relative" />
              <span className="relative">{t.label}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 xl:ml-auto">
          {data?.range && (
            <span className="text-xs text-bark/55">
              {new Date(data.range.from).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })} – today
            </span>
          )}
          <Segmented value={range} onChange={(v) => set('range', v)} options={RANGES} layoutId="an-range" />
          <button onClick={() => load(true)} className="btn-ghost px-3" title="Refresh" aria-label="Refresh">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
          <button onClick={exportCsv} disabled={!data} className="btn-ghost px-3" title="Export CSV" aria-label="Export CSV">
            <Download size={15} />
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={key} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}>
          {data ? <Active data={data} /> : <Skeleton />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
