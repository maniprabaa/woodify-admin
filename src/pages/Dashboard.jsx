import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { animate, motion } from 'framer-motion';
import { Armchair, FolderTree, Hammer, Inbox, MessageSquareQuote, Package, ArrowRight } from 'lucide-react';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import toast from 'react-hot-toast';
import { api, money } from '../lib/api';

const PALETTE = ['#b9783f', '#5f6b4f', '#e2b77c', '#4a3628', '#8a9a74', '#d39a5f'];

function CountUp({ value, format = (n) => Math.round(n).toLocaleString() }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const c = animate(0, value, { duration: 1.4, ease: 'easeOut', onUpdate: setV });
    return () => c.stop();
  }, [value]);
  return <>{format(v)}</>;
}

const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const item = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 200, damping: 22 } } };

export default function Dashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get('/stats').then(setStats).catch((e) => toast.error(e.message));
  }, []);

  if (!stats)
    return (
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => <div key={i} className="card h-32 animate-pulse bg-sand/50" />)}
      </div>
    );

  const { counts, inventory, byCategory, recentInquiries } = stats;
  const cards = [
    { label: 'Products', value: counts.products, icon: Armchair, to: '/products', color: 'bg-oak' },
    { label: 'Categories', value: counts.categories, icon: FolderTree, to: '/categories', color: 'bg-moss' },
    { label: 'Projects', value: counts.projects, icon: Hammer, to: '/projects', color: 'bg-bark' },
    { label: 'Testimonials', value: counts.testimonials, icon: MessageSquareQuote, to: '/testimonials', color: 'bg-honey' },
  ];

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* hero banner */}
      <motion.div variants={item} className="relative overflow-hidden rounded-3xl bg-walnut p-8 text-cream">
        {[0, 1, 2].map((i) => (
          <motion.span key={i} className="absolute -right-20 -top-20 rounded-full border border-honey/20"
            style={{ width: 260 + i * 120, height: 260 + i * 120 }}
            animate={{ rotate: 360 }} transition={{ duration: 30 + i * 10, repeat: Infinity, ease: 'linear' }} />
        ))}
        <p className="text-sm uppercase tracking-widest text-honey">Workshop overview</p>
        <h2 className="mt-2 font-serif text-4xl">Good to see you 👋</h2>
        <div className="mt-6 flex flex-wrap gap-10">
          {stats.sales && (
            <>
              <div>
                <p className="font-serif text-4xl text-honey"><CountUp value={stats.sales.revenue30d} format={money} /></p>
                <p className="text-sm text-cream/60">Revenue · last 30 days</p>
              </div>
              <div>
                <p className="font-serif text-4xl"><CountUp value={stats.sales.orders30d} /></p>
                <p className="text-sm text-cream/60">Orders · last 30 days</p>
              </div>
            </>
          )}
          <div>
            <p className="font-serif text-4xl"><CountUp value={inventory.value} format={money} /></p>
            <p className="text-sm text-cream/60">Inventory value</p>
          </div>
          <div>
            <p className="font-serif text-4xl"><CountUp value={inventory.stock} /></p>
            <p className="text-sm text-cream/60">Units in stock</p>
          </div>
          <div>
            <p className="font-serif text-4xl text-honey"><CountUp value={counts.newInquiries} /></p>
            <p className="text-sm text-cream/60">New inquiries</p>
          </div>
        </div>
        <Link to="/analytics" className="relative mt-6 inline-flex items-center gap-2 rounded-xl bg-cream/10 px-4 py-2 text-sm font-medium backdrop-blur transition hover:bg-honey hover:text-walnut">
          Open analytics <ArrowRight size={14} />
        </Link>
      </motion.div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <motion.div key={c.label} variants={item} whileHover={{ y: -4 }}>
            <Link to={c.to} className="card group flex items-center gap-4 p-5 transition hover:shadow-lg">
              <motion.span whileHover={{ rotate: 12, scale: 1.1 }} className={`grid h-12 w-12 place-items-center rounded-xl text-cream ${c.color}`}>
                <c.icon size={22} />
              </motion.span>
              <div>
                <p className="text-3xl font-semibold"><CountUp value={c.value} /></p>
                <p className="text-sm text-bark/60">{c.label}</p>
              </div>
              <ArrowRight size={16} className="ml-auto -translate-x-2 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <motion.div variants={item} className="card p-6 xl:col-span-2">
          <div className="mb-4 flex items-center gap-2"><Package size={18} className="text-oak" /><h3 className="font-serif text-xl">Products by category</h3></div>
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={byCategory} margin={{ left: -20 }}>
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#4a3628' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#4a3628' }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#ede2d1', opacity: 0.5 }} contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,.1)' }} />
                <Bar dataKey="count" radius={[8, 8, 0, 0]} animationDuration={1200}>
                  {byCategory.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div variants={item} className="card p-6">
          <h3 className="mb-4 font-serif text-xl">Category share</h3>
          <div className="h-56">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={byCategory} dataKey="count" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3} animationDuration={1200}>
                  {byCategory.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: 'none' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-2 grid grid-cols-2 gap-2 text-xs">
            {byCategory.map((c, i) => (
              <li key={c.name} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} /> {c.name} ({c.count})
              </li>
            ))}
          </ul>
        </motion.div>
      </div>

      <motion.div variants={item} className="card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Inbox size={18} className="text-oak" />
          <h3 className="font-serif text-xl">Recent inquiries</h3>
          <Link to="/inquiries" className="ml-auto text-sm text-oak hover:underline">View all</Link>
        </div>
        <ul className="divide-y divide-walnut/5">
          {recentInquiries.map((q, i) => (
            <motion.li key={q._id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.07 }} className="flex items-center gap-4 py-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sand font-semibold">{(q.customerName || q.name || '?')[0]}</span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{q.customerName || q.name} <span className="font-normal text-bark/50">· {q.inquiryNumber || q.subject}</span></p>
                <p className="truncate text-sm text-bark/60">{q.message}</p>
              </div>
              <StatusPill status={q.status} />
            </motion.li>
          ))}
          {!recentInquiries.length && <li className="py-6 text-center text-bark/50">No inquiries yet.</li>}
        </ul>
      </motion.div>
    </motion.div>
  );
}

const STATUS_LABELS = {
  new: 'New',
  contacted: 'Contacted',
  in_discussion: 'In Discussion',
  'in-progress': 'In Discussion',
  awaiting_customer: 'Awaiting Customer',
  follow_up_required: 'Follow-up Required',
  qualified: 'Qualified',
  not_interested: 'Not Interested',
  closed: 'Closed',
};

export function StatusPill({ status }) {
  const key = status === 'in-progress' ? 'in_discussion' : status;
  const map = {
    new: 'bg-oak/15 text-oak',
    contacted: 'bg-honey/30 text-bark',
    in_discussion: 'bg-honey/30 text-bark',
    awaiting_customer: 'bg-sand text-bark',
    follow_up_required: 'bg-oak/20 text-walnut',
    qualified: 'bg-moss/15 text-moss',
    not_interested: 'bg-walnut/10 text-bark',
    closed: 'bg-moss/15 text-moss',
  };
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${map[key] || 'bg-sand text-bark'}`}>
      {STATUS_LABELS[status] || String(status || '').replace(/[_-]/g, ' ')}
    </span>
  );
}
