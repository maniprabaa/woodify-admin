import { useEffect, useState } from 'react';
import { animate, motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, Info, Minus } from 'lucide-react';

export const C = {
  oak: '#b9783f',
  honey: '#e2b77c',
  moss: '#5f6b4f',
  bark: '#4a3628',
  walnut: '#2b1f17',
  sage: '#8a9a74',
  clay: '#d39a5f',
  sand: '#ede2d1',
  grid: '#eadfcd',
};
export const PALETTE = [C.oak, C.moss, C.honey, C.bark, C.sage, C.clay, '#a35f3c', '#6f7f8f'];

export const fmt = {
  money: (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0),
  compactMoney: (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', notation: 'compact', maximumFractionDigits: 1 }).format(n || 0),
  num: (n) => Math.round(n || 0).toLocaleString(),
  dec: (n, d = 2) => (n || 0).toFixed(d),
  pct: (n, d = 1) => `${(n || 0).toFixed(d)}%`,
  duration: (s) => {
    s = Math.round(s || 0);
    return s >= 60 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s` : `${s}s`;
  },
  date: (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'),
};

export const tooltipStyle = {
  contentStyle: { borderRadius: 12, border: 'none', boxShadow: '0 10px 30px rgba(43,31,23,.15)', fontSize: 12 },
  cursor: { fill: C.sand, opacity: 0.45 },
};
export const axis = { tick: { fontSize: 11, fill: C.bark }, axisLine: false, tickLine: false };

export function CountUp({ value, format = fmt.num, duration = 1.2 }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const c = animate(0, value || 0, { duration, ease: 'easeOut', onUpdate: setV });
    return () => c.stop();
  }, [value, duration]);
  return <>{format(v)}</>;
}

/** Change badge. `invert` = lower is better (e.g. bounce rate). */
export function Delta({ change, invert = false, suffix = 'vs prev.' }) {
  if (change === null || change === undefined)
    return <span className="text-[11px] text-bark/40" title="No comparable previous period">— no comparison</span>;
  const up = change > 0;
  const flat = Math.abs(change) < 0.05;
  const good = flat ? null : invert ? !up : up;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${good === null ? 'bg-sand text-bark/70' : good ? 'bg-moss/15 text-moss' : 'bg-red-100 text-red-700'}`}>
      <Icon size={12} />
      {Math.abs(change).toFixed(1)}%
      <span className="ml-0.5 font-normal opacity-70">{suffix}</span>
    </span>
  );
}

export const item = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 220, damping: 24 } },
};
export const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };

export function Kpi({ label, metric, format = fmt.num, invert, icon: Icon, hint, accent = 'bg-oak' }) {
  return (
    <motion.div variants={item} whileHover={{ y: -3 }} className="card relative overflow-hidden p-5">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-bark/55">
        {Icon && <span className={`grid h-7 w-7 place-items-center rounded-lg text-cream ${accent}`}><Icon size={14} /></span>}
        {label}
        {hint && (
          <span className="group relative ml-auto cursor-help normal-case tracking-normal">
            <Info size={13} className="text-bark/35" />
            <span className="pointer-events-none absolute right-0 top-5 z-20 w-56 rounded-lg bg-walnut p-2.5 text-[11px] font-normal leading-snug text-cream opacity-0 shadow-xl transition group-hover:opacity-100">{hint}</span>
          </span>
        )}
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight md:text-[1.7rem]"><CountUp value={metric?.value} format={format} /></p>
      <div className="mt-1.5"><Delta change={metric?.change} invert={invert} /></div>
    </motion.div>
  );
}

export function ChartCard({ title, subtitle, icon: Icon, action, children, className = '' }) {
  return (
    <motion.section variants={item} className={`card p-5 md:p-6 ${className}`}>
      <header className="mb-4 flex flex-wrap items-start gap-3">
        {Icon && <span className="grid h-9 w-9 place-items-center rounded-xl bg-sand text-oak"><Icon size={18} /></span>}
        <div className="min-w-0 flex-1">
          <h3 className="font-serif text-lg leading-tight">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-bark/55">{subtitle}</p>}
        </div>
        {action}
      </header>
      {children}
    </motion.section>
  );
}

export function Insight({ icon: Icon, children, tone = 'oak' }) {
  const tones = { oak: 'bg-oak/10 text-bark', moss: 'bg-moss/10 text-bark', red: 'bg-red-50 text-red-900' };
  return (
    <motion.div variants={item} className={`flex items-start gap-3 rounded-2xl p-4 text-sm leading-relaxed ${tones[tone]}`}>
      {Icon && <Icon size={18} className="mt-0.5 shrink-0 text-oak" />}
      <div>{children}</div>
    </motion.div>
  );
}

export function Segmented({ value, onChange, options, layoutId }) {
  return (
    <div className="inline-flex rounded-xl border border-walnut/10 bg-white p-1">
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)} className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold transition ${value === o.value ? 'text-cream' : 'text-bark/70 hover:text-walnut'}`}>
          {value === o.value && <motion.span layoutId={layoutId} className="absolute inset-0 rounded-lg bg-walnut" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/** Horizontal bar list with animated fills. */
export function BarList({ rows, value = 'revenue', format = fmt.money, label = 'name', extra }) {
  const max = Math.max(...rows.map((r) => r[value]), 1);
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={r[label]}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-medium capitalize">{r[label]}</span>
            <span className="shrink-0 tabular-nums text-bark/70">
              {format(r[value])}
              {extra && <span className="ml-2 text-xs text-bark/45">{extra(r)}</span>}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-sand/70">
            <motion.div
              className="h-full rounded-full"
              style={{ background: PALETTE[i % PALETTE.length] }}
              initial={{ width: 0 }}
              animate={{ width: `${(r[value] / max) * 100}%` }}
              transition={{ duration: 0.9, delay: 0.1 + i * 0.05, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Skeleton() {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="card h-32 animate-pulse bg-sand/40" />)}
      </div>
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="card h-80 animate-pulse bg-sand/40 xl:col-span-2" />
        <div className="card h-80 animate-pulse bg-sand/40" />
      </div>
    </div>
  );
}
