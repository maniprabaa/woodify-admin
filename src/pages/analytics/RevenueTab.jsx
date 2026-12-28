import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, LineChart, Pie, PieChart,
  ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import {
  IndianRupee, ShoppingBag, Receipt, Package, TrendingUp, CalendarRange, Trophy, Flame, Snowflake, Tag, MapPin,
  CreditCard, Store, Lightbulb, Percent,
} from 'lucide-react';
import { C, PALETTE, fmt, tooltipStyle, axis, Kpi, ChartCard, Insight, Segmented, BarList, stagger, item } from '../../components/analytics/ui';

function PeakMonths({ seasonality, peak, yoy }) {
  const [view, setView] = useState('index');
  const top = new Set(peak.top3);
  const best = peak.best;
  const worst = peak.worst;
  const hasHistory = Boolean(peak.top3?.length);
  const chartData = seasonality.map((s) => ({ ...s, pctVsTypical: Math.round((s.index - 1) * 100) }));

  return (
    <ChartCard
      className="xl:col-span-3"
      icon={CalendarRange}
      title="Peak sales months"
      subtitle="Which calendar months sell the most — growth-adjusted seasonal index across all your order history"
      action={<Segmented value={view} onChange={setView} layoutId="peak-view" options={[{ value: 'index', label: 'Seasonal index' }, { value: 'avg', label: 'Avg revenue' }, { value: 'yoy', label: 'Year vs year' }]} />}
    >
      <div className="grid gap-6 lg:grid-cols-4">
        <div className="space-y-3 lg:col-span-1">
          {best && (
            <motion.div variants={item} className="relative overflow-hidden rounded-2xl bg-walnut p-5 text-cream">
              <motion.span className="absolute -right-6 -top-6 h-24 w-24 rounded-full border border-honey/30" animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 3, repeat: Infinity }} />
              <p className="flex items-center gap-1.5 text-xs uppercase tracking-widest text-honey"><Trophy size={14} /> Best month</p>
              <p className="mt-2 font-serif text-4xl">{new Date(2000, best.monthIndex).toLocaleString('en', { month: 'long' })}</p>
              <p className="mt-1 text-sm text-cream/75">
                <b className="text-honey">{Math.round((best.index - 1) * 100)}% above</b> a typical month · avg {fmt.money(best.avgRevenue)}
              </p>
            </motion.div>
          )}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            <div className="rounded-2xl bg-sand/60 p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-bark/60"><Flame size={13} className="text-oak" /> Top 3 months</p>
              <p className="mt-1 font-semibold">{hasHistory ? peak.top3.join(' · ') : '—'}</p>
            </div>
            <div className="rounded-2xl bg-sand/60 p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-bark/60"><Snowflake size={13} className="text-moss" /> Slowest month</p>
              <p className="mt-1 font-semibold">
                {hasHistory && worst?.month ? (
                  <>
                    {worst.month}{' '}
                    <span className="text-xs font-normal text-bark/60">
                      ({Math.round((worst.index - 1) * 100)}%)
                    </span>
                  </>
                ) : (
                  '—'
                )}
              </p>
            </div>
            <div className="rounded-2xl bg-sand/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-bark/60">Strongest quarter</p>
              <p className="mt-1 font-semibold">{hasHistory ? peak.bestQuarter?.name : '—'}</p>
            </div>
            <div className="rounded-2xl bg-sand/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-bark/60">Best weekday</p>
              <p className="mt-1 font-semibold">{hasHistory ? peak.bestWeekday : '—'}</p>
            </div>
          </div>
        </div>

        <div className="h-80 lg:col-span-3">
          <ResponsiveContainer>
            {view === 'yoy' ? (
              <LineChart data={yoy.data} margin={{ left: 0, right: 10, top: 10 }}>
                <CartesianGrid stroke={C.grid} vertical={false} />
                <XAxis dataKey="month" {...axis} />
                <YAxis {...axis} tickFormatter={fmt.compactMoney} width={55} />
                <Tooltip {...tooltipStyle} formatter={(v) => fmt.money(v)} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                {yoy.years.map((y, i) => (
                  <Line key={y} type="monotone" dataKey={y} stroke={[C.sage, C.honey, C.oak, C.bark][i % 4]} strokeWidth={i === yoy.years.length - 1 ? 3 : 2} dot={{ r: 3 }} connectNulls animationDuration={1200} />
                ))}
              </LineChart>
            ) : (
              <BarChart data={chartData} margin={{ left: 0, right: 10, top: 20 }}>
                <CartesianGrid stroke={C.grid} vertical={false} />
                <XAxis dataKey="month" {...axis} />
                {view === 'index' ? (
                  <YAxis {...axis} domain={[0, 'auto']} tickFormatter={(v) => `${v.toFixed(1)}×`} width={45} />
                ) : (
                  <YAxis {...axis} tickFormatter={fmt.compactMoney} width={55} />
                )}
                <Tooltip
                  {...tooltipStyle}
                  formatter={(v, _n, p) =>
                    view === 'index'
                      ? [`${v.toFixed(2)}× (${p.payload.pctVsTypical >= 0 ? '+' : ''}${p.payload.pctVsTypical}% vs typical)`, 'Seasonal index']
                      : [fmt.money(v), `Avg revenue (${p.payload.years} yr${p.payload.years === 1 ? '' : 's'})`]
                  }
                />
                {view === 'index' && <ReferenceLine y={1} stroke={C.bark} strokeDasharray="4 4" label={{ value: 'typical month', position: 'insideTopLeft', fontSize: 11, fill: C.bark }} />}
                <Bar dataKey={view === 'index' ? 'index' : 'avgRevenue'} radius={[8, 8, 0, 0]} animationDuration={1100}>
                  {chartData.map((s) => (
                    <Cell key={s.month} fill={s.month === best?.month ? C.oak : top.has(s.month) ? C.honey : s.month === worst?.month ? C.sage : '#dccbb3'} />
                  ))}
                </Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-4">
        {peak.quarters.map((q, i) => (
          <motion.div key={q.name} variants={item} className="rounded-xl border border-walnut/10 p-3">
            <div className="flex items-center justify-between text-xs"><span className="font-semibold">{q.name}</span><span className="text-bark/60">{Number.isFinite(q.index) ? `${q.index.toFixed(2)}×` : '—'}</span></div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sand">
              <motion.div className="h-full rounded-full" style={{ background: q.name === peak.bestQuarter?.name ? C.oak : C.honey }} initial={{ width: 0 }} animate={{ width: `${Number.isFinite(q.index) ? Math.min(q.index / 1.6, 1) * 100 : 0}%` }} transition={{ duration: 1, delay: 0.2 + i * 0.1 }} />
            </div>
          </motion.div>
        ))}
      </div>
    </ChartCard>
  );
}

export default function RevenueTab({ data }) {
  const { summary: s, monthly, peak } = data;
  const bestInRange = peak.bestMonthInRange;
  const topCat = data.byCategory[0];
  const totalCat = data.byCategory.reduce((a, c) => a + c.revenue, 0) || 1;

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Revenue" metric={s.revenue} format={fmt.money} icon={IndianRupee} hint="Total of delivered, shipped & processing orders (excludes cancelled and refunded)." />
        <Kpi label="Orders" metric={s.orders} icon={ShoppingBag} accent="bg-moss" />
        <Kpi label="Avg order value" metric={s.aov} format={fmt.money} icon={Receipt} accent="bg-bark" hint="Revenue ÷ orders." />
        <Kpi label="Items sold" metric={s.itemsSold} icon={Package} accent="bg-honey" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi label="Discounts given" metric={s.discounts} format={fmt.money} icon={Percent} accent="bg-oak/70" invert />
        <Kpi label="Lost to cancels/refunds" metric={s.lostRevenue} format={fmt.money} icon={Receipt} accent="bg-red-400" invert />
        <Kpi label="Cancel / refund rate" metric={s.cancelRate} format={(v) => fmt.pct(v)} icon={Percent} accent="bg-red-400" invert />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <ChartCard className="xl:col-span-2" icon={TrendingUp} title="Revenue trend" subtitle="Monthly revenue & orders, with the previous period as a dashed line">
          <div className="h-80">
            <ResponsiveContainer>
              <ComposedChart data={monthly} margin={{ left: 0, right: 0, top: 10 }}>
                <defs>
                  <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={C.oak} stopOpacity={0.45} />
                    <stop offset="100%" stopColor={C.oak} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={C.grid} vertical={false} />
                <XAxis dataKey="label" {...axis} />
                <YAxis yAxisId="l" {...axis} tickFormatter={fmt.compactMoney} width={55} />
                <YAxis yAxisId="r" orientation="right" {...axis} width={30} />
                <Tooltip {...tooltipStyle} formatter={(v, n) => (n === 'Orders' ? v : fmt.money(v))} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Area yAxisId="l" type="monotone" dataKey="revenue" name="Revenue" stroke={C.oak} strokeWidth={2.5} fill="url(#revFill)" animationDuration={1300} />
                {monthly.some((m) => m.prevRevenue) && <Line yAxisId="l" type="monotone" dataKey="prevRevenue" name="Previous period" stroke={C.bark} strokeOpacity={0.45} strokeDasharray="5 5" dot={false} />}
                <Bar yAxisId="r" dataKey="orders" name="Orders" fill={C.moss} fillOpacity={0.35} radius={[4, 4, 0, 0]} barSize={14} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <div className="space-y-5">
          <ChartCard icon={Lightbulb} title="Highlights">
            <div className="space-y-3">
              {bestInRange && (
                <Insight icon={Trophy}>
                  Best month in this period was <b>{bestInRange.label}</b> with <b>{fmt.money(bestInRange.revenue)}</b> from {bestInRange.orders} orders.
                </Insight>
              )}
              {peak.best && (
                <Insight icon={Flame}>
                  Historically <b>{peak.top3.join(', ')}</b> are your busiest months — plan stock, staffing and campaigns for {peak.bestQuarter?.name.split(' ')[0]}.
                </Insight>
              )}
              {topCat && (
                <Insight icon={Tag} tone="moss">
                  <b>{topCat.name}</b> drives {Math.round((topCat.revenue / totalCat) * 100)}% of revenue this period.
                </Insight>
              )}
            </div>
          </ChartCard>
          <ChartCard icon={Tag} title="Revenue by category">
            <div className="h-44">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={data.byCategory} dataKey="revenue" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={3} animationDuration={1100}>
                    {data.byCategory.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Pie>
                  <Tooltip {...tooltipStyle} formatter={(v) => fmt.money(v)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
              {data.byCategory.map((c, i) => (
                <li key={c.name} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />{c.name} <span className="ml-auto text-bark/55">{Math.round((c.revenue / totalCat) * 100)}%</span></li>
              ))}
            </ul>
          </ChartCard>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <PeakMonths seasonality={data.seasonality} peak={peak} yoy={data.yoy} />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <ChartCard className="xl:col-span-2" icon={Trophy} title="Top-selling products" subtitle="By revenue in the selected period">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead><tr className="text-left text-xs uppercase tracking-wider text-bark/50"><th className="pb-2">#</th><th className="pb-2">Product</th><th className="pb-2">Category</th><th className="pb-2 text-right">Units</th><th className="pb-2 text-right">Revenue</th></tr></thead>
              <tbody>
                {data.topProducts.map((p, i) => (
                  <motion.tr key={p.name} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.05 }} className="border-t border-walnut/5">
                    <td className="py-2.5 font-serif text-lg text-oak">{i + 1}</td>
                    <td className="py-2.5 font-medium">{p.name}</td>
                    <td className="py-2.5 text-bark/65">{p.category}</td>
                    <td className="py-2.5 text-right tabular-nums">{p.units}</td>
                    <td className="py-2.5 text-right font-semibold tabular-nums">{fmt.money(p.revenue)}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>
        <ChartCard icon={CalendarRange} title="Sales by weekday">
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={data.weekday} margin={{ left: -10 }}>
                <XAxis dataKey="name" {...axis} />
                <YAxis {...axis} tickFormatter={fmt.compactMoney} />
                <Tooltip {...tooltipStyle} formatter={(v) => fmt.money(v)} />
                <Bar dataKey="revenue" radius={[6, 6, 0, 0]} animationDuration={1000}>
                  {data.weekday.map((w) => <Cell key={w.name} fill={w.name === peak.bestWeekday ? C.oak : C.honey} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <ChartCard icon={Store} title="Sales channels"><BarList rows={data.byChannel} extra={(r) => `${r.orders} orders`} /></ChartCard>
        <ChartCard icon={CreditCard} title="Payment methods"><BarList rows={data.byPayment} extra={(r) => `${r.orders}`} /></ChartCard>
        <ChartCard icon={MapPin} title="Top cities"><BarList rows={data.byCity.slice(0, 6)} /></ChartCard>
        <ChartCard icon={Package} title="Revenue by wood"><BarList rows={data.byWood.slice(0, 6)} /></ChartCard>
      </div>

      <ChartCard icon={Receipt} title="Average order value trend">
        <div className="h-48">
          <ResponsiveContainer>
            <AreaChart data={monthly} margin={{ left: 0, right: 10 }}>
              <CartesianGrid stroke={C.grid} vertical={false} />
              <XAxis dataKey="label" {...axis} />
              <YAxis {...axis} tickFormatter={fmt.compactMoney} width={55} />
              <Tooltip {...tooltipStyle} formatter={(v) => fmt.money(v)} />
              <Area type="monotone" dataKey="aov" name="AOV" stroke={C.moss} fill={C.moss} fillOpacity={0.15} strokeWidth={2} animationDuration={1200} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    </motion.div>
  );
}
