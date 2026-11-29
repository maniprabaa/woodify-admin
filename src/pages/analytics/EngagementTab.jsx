import { useState } from 'react';
import { motion } from 'framer-motion';
import { Area, AreaChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  MousePointerClick, Users, Eye, Layers, Timer, LogOut, Target, MessageSquare, Filter, Globe, Smartphone, Flame, FileText,
  Armchair, Repeat, Lightbulb, TrendingUp,
} from 'lucide-react';
import { C, PALETTE, fmt, tooltipStyle, axis, Kpi, ChartCard, Insight, Segmented, stagger, item } from '../../components/analytics/ui';

function Funnel({ steps }) {
  const max = steps[0]?.value || 1;
  return (
    <div className="space-y-3">
      {steps.map((s, i) => (
        <div key={s.stage}>
          <div className="mb-1 flex items-baseline justify-between text-sm">
            <span className="font-medium">{s.stage}</span>
            <span className="tabular-nums">
              <b>{fmt.num(s.value)}</b>
              <span className="ml-2 text-xs text-bark/50">{s.rate}% of visits</span>
            </span>
          </div>
          <div className="relative h-9 overflow-hidden rounded-xl bg-sand/50">
            <motion.div
              className="flex h-full items-center justify-end rounded-xl pr-3 text-xs font-semibold text-white"
              style={{ background: [C.walnut, C.bark, C.oak, C.honey, C.moss][i] }}
              initial={{ width: 0 }}
              animate={{ width: `${Math.max((s.value / max) * 100, 3)}%` }}
              transition={{ duration: 1, delay: 0.15 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
            >
              {i > 0 && <span className="whitespace-nowrap opacity-90">{s.stepRate}% ↓</span>}
            </motion.div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Heatmap({ rows }) {
  const max = Math.max(...rows.flatMap((r) => r.hours), 1);
  let peak = { day: '', hour: 0, v: 0 };
  rows.forEach((r) => r.hours.forEach((v, h) => { if (v > peak.v) peak = { day: r.day, hour: h, v }; }));
  const hourLabel = (h) => `${((h + 11) % 12) + 1}${h < 12 ? 'a' : 'p'}`;
  return (
    <div>
      <div className="overflow-x-auto">
        <div className="min-w-[640px]">
          <div className="ml-10 grid grid-cols-24 gap-[3px] text-[10px] text-bark/45" style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}>
            {Array.from({ length: 24 }).map((_, h) => <span key={h} className="text-center">{h % 3 === 0 ? hourLabel(h) : ''}</span>)}
          </div>
          {rows.map((r, ri) => (
            <div key={r.day} className="mt-[3px] flex items-center gap-2">
              <span className="w-8 text-xs text-bark/60">{r.day}</span>
              <div className="grid flex-1 gap-[3px]" style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}>
                {r.hours.map((v, h) => (
                  <motion.span
                    key={h}
                    title={`${r.day} ${hourLabel(h)}: ${v} sessions`}
                    className="aspect-square rounded-[4px]"
                    style={{ background: `rgba(185,120,63,${0.06 + (v / max) * 0.94})` }}
                    initial={{ opacity: 0, scale: 0.4 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 + ri * 0.04 + h * 0.008 }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-3 text-xs text-bark/60">Busiest slot: <b>{peak.day} around {hourLabel(peak.hour)}</b> — schedule Instagram posts and email campaigns just before it.</p>
    </div>
  );
}

export default function EngagementTab({ data }) {
  const { summary: s } = data;
  const [metric, setMetric] = useState('sessions');
  const topSource = data.sources[0];
  const stickiest = [...data.sources].filter((x) => x.sessions > 50).sort((a, b) => b.intentRate - a.intentRate)[0];
  const mobile = data.devices.find((d) => d.name === 'mobile');
  const bestProduct = [...data.topProducts].sort((a, b) => b.viewToSale - a.viewToSale)[0];

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Sessions" metric={s.sessions} icon={MousePointerClick} hint="A visit; a new session starts after 30 minutes of inactivity." />
        <Kpi label="Unique visitors" metric={s.visitors} icon={Users} accent="bg-moss" />
        <Kpi label="Page views" metric={s.pageViews} icon={Eye} accent="bg-bark" />
        <Kpi label="Conversion rate" metric={s.conversionRate} format={(v) => fmt.pct(v, 2)} icon={Target} accent="bg-honey" hint="Orders ÷ sessions in the period." />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi label="Pages / session" metric={s.pagesPerSession} format={(v) => fmt.dec(v)} icon={Layers} />
        <Kpi label="Avg. session" metric={s.avgSessionDuration} format={fmt.duration} icon={Timer} accent="bg-moss" />
        <Kpi label="Bounce rate" metric={s.bounceRate} format={(v) => fmt.pct(v)} icon={LogOut} accent="bg-red-400" invert hint="Single-page sessions with no interaction." />
        <Kpi label="Returning visitors" metric={s.returningVisitorRate} format={(v) => fmt.pct(v)} icon={Repeat} accent="bg-bark" hint="Visitors with 2+ sessions in the period." />
        <Kpi label="Inquiries" metric={s.inquiries} icon={MessageSquare} accent="bg-honey" />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          icon={TrendingUp}
          title="Traffic over time"
          subtitle={`Per ${data.range.granularity}`}
          action={<Segmented value={metric} onChange={setMetric} layoutId="eng-metric" options={[{ value: 'sessions', label: 'Sessions' }, { value: 'pageViews', label: 'Page views' }, { value: 'inquiries', label: 'Inquiries' }]} />}
        >
          <div className="h-80">
            <ResponsiveContainer>
              <AreaChart data={data.trend} margin={{ left: -10, right: 10, top: 10 }}>
                <defs>
                  <linearGradient id="engFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={C.oak} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={C.oak} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={C.grid} vertical={false} />
                <XAxis dataKey="label" {...axis} minTickGap={24} />
                <YAxis {...axis} />
                <Tooltip {...tooltipStyle} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Area key={metric} type="monotone" dataKey={metric} name={{ sessions: 'Sessions', pageViews: 'Page views', inquiries: 'Inquiries' }[metric]} stroke={C.oak} strokeWidth={2.5} fill="url(#engFill)" animationDuration={1100} />
                {metric === 'sessions' && <Area type="monotone" dataKey="visitors" name="Visitors" stroke={C.moss} strokeWidth={2} fill="transparent" />}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard icon={Filter} title="Conversion funnel" subtitle="From first visit to placed order">
          <Funnel steps={data.funnel} />
        </ChartCard>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" icon={Globe} title="Traffic sources" subtitle="Volume and quality of each channel">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead><tr className="text-left text-xs uppercase tracking-wider text-bark/50"><th className="pb-2">Source</th><th className="pb-2">Share</th><th className="pb-2 text-right">Sessions</th><th className="pb-2 text-right">Pages/sess.</th><th className="pb-2 text-right">Avg. time</th><th className="pb-2 text-right">Bounce</th><th className="pb-2 text-right">Intent</th></tr></thead>
              <tbody>
                {data.sources.map((src, i) => (
                  <tr key={src.name} className="border-t border-walnut/5">
                    <td className="py-2.5 font-medium capitalize"><span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />{src.name}</td>
                    <td className="py-2.5">
                      <div className="h-2 w-24 overflow-hidden rounded-full bg-sand">
                        <motion.div className="h-full rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} initial={{ width: 0 }} animate={{ width: `${src.share}%` }} transition={{ duration: 0.9, delay: 0.1 + i * 0.05 }} />
                      </div>
                    </td>
                    <td className="py-2.5 text-right tabular-nums">{fmt.num(src.sessions)}</td>
                    <td className="py-2.5 text-right tabular-nums">{fmt.dec(src.pagesPerSession)}</td>
                    <td className="py-2.5 text-right tabular-nums">{fmt.duration(src.avgDuration)}</td>
                    <td className="py-2.5 text-right tabular-nums">{fmt.pct(src.bounceRate)}</td>
                    <td className="py-2.5 text-right font-semibold tabular-nums text-moss">{fmt.pct(src.intentRate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>

        <ChartCard icon={Smartphone} title="Devices">
          <div className="h-44">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={data.devices} dataKey="sessions" nameKey="name" innerRadius={48} outerRadius={75} paddingAngle={3} animationDuration={1100}>
                  {data.devices.map((_, i) => <Cell key={i} fill={[C.oak, C.moss, C.honey][i % 3]} />)}
                </Pie>
                <Tooltip {...tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-2 space-y-2 text-sm">
            {data.devices.map((d, i) => (
              <li key={d.name} className="flex items-center gap-2 capitalize">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: [C.oak, C.moss, C.honey][i % 3] }} />
                {d.name}
                <span className="ml-auto tabular-nums text-bark/70">{d.share}%</span>
                <span className="w-20 text-right text-xs text-bark/45">{fmt.pct(d.bounceRate, 0)} bounce</span>
              </li>
            ))}
          </ul>
        </ChartCard>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <ChartCard className="xl:col-span-2" icon={Flame} title="When visitors are active" subtitle="Sessions by day of week and hour">
          <Heatmap rows={data.heatmap} />
        </ChartCard>
        <ChartCard icon={Lightbulb} title="Insights">
          <div className="space-y-3">
            {topSource && <Insight icon={Globe}><b className="capitalize">{topSource.name}</b> brings {topSource.share}% of all visits.</Insight>}
            {stickiest && <Insight icon={Target} tone="moss"><b className="capitalize">{stickiest.name}</b> visitors show the highest buying intent ({fmt.pct(stickiest.intentRate)}).</Insight>}
            {mobile && <Insight icon={Smartphone}><b>{mobile.share}%</b> of sessions are on mobile — keep product pages fast and thumb-friendly.</Insight>}
            {bestProduct && <Insight icon={Armchair} tone="moss"><b>{bestProduct.name}</b> converts best: {fmt.pct(bestProduct.viewToSale)} of views turn into units sold.</Insight>}
          </div>
        </ChartCard>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard icon={FileText} title="Top pages">
          <ul className="divide-y divide-walnut/5 text-sm">
            {data.topPages.map((p, i) => (
              <motion.li key={p.path} variants={item} className="flex items-center gap-3 py-2.5">
                <span className="w-5 font-serif text-oak">{i + 1}</span>
                <code className="min-w-0 flex-1 truncate rounded bg-sand/50 px-2 py-0.5 text-xs">{p.path}</code>
                <span className="tabular-nums">{fmt.num(p.views)}</span>
                <span className="w-24 text-right text-xs text-bark/50">{fmt.num(p.uniqueViews)} unique</span>
              </motion.li>
            ))}
          </ul>
        </ChartCard>
        <ChartCard icon={Armchair} title="Most viewed products" subtitle="Views vs units sold in the period">
          <ul className="divide-y divide-walnut/5 text-sm">
            {data.topProducts.map((p) => (
              <motion.li key={p.name} variants={item} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1"><p className="truncate font-medium">{p.name}</p><p className="text-xs text-bark/50">{p.wood}</p></div>
                <span className="text-right tabular-nums"><Eye size={12} className="mr-1 inline text-bark/40" />{fmt.num(p.views)}</span>
                <span className="w-16 text-right tabular-nums">{p.unitsSold} sold</span>
                <span className={`w-14 rounded-full px-2 py-0.5 text-center text-xs font-semibold ${p.viewToSale >= 3 ? 'bg-moss/15 text-moss' : 'bg-sand text-bark/70'}`}>{fmt.pct(p.viewToSale)}</span>
              </motion.li>
            ))}
          </ul>
        </ChartCard>
      </div>
    </motion.div>
  );
}
