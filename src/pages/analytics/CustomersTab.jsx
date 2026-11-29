import { motion } from 'framer-motion';
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Users, UserPlus, Repeat, Wallet, Clock, Grid3x3, PieChart as PieIcon, Megaphone, Crown, MapPin, BarChart3, Lightbulb, HeartHandshake } from 'lucide-react';
import { C, PALETTE, fmt, tooltipStyle, axis, Kpi, ChartCard, Insight, BarList, stagger, item, CountUp } from '../../components/analytics/ui';

const SEG_STYLE = {
  Champions: { color: C.oak, emoji: '🏆' },
  Loyal: { color: C.moss, emoji: '💚' },
  New: { color: C.honey, emoji: '✨' },
  Promising: { color: C.sage, emoji: '🌱' },
  'At risk': { color: '#c0583f', emoji: '⚠️' },
  Hibernating: { color: '#9b8b7a', emoji: '💤' },
};

function heat(v) {
  if (v === null || v === undefined) return { background: 'transparent' };
  if (v === 100) return { background: C.walnut, color: '#f7f1e8' };
  const a = Math.min(v / 35, 1); // 35%+ = full colour
  return { background: `rgba(185,120,63,${0.08 + a * 0.85})`, color: a > 0.55 ? '#fff' : C.walnut };
}

function Cohorts({ cohorts }) {
  const maxLen = Math.max(...cohorts.map((c) => c.retention.length));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] border-separate border-spacing-1 text-xs">
        <thead>
          <tr className="text-bark/55">
            <th className="text-left font-semibold">Cohort</th>
            <th className="text-right font-semibold">Customers</th>
            {Array.from({ length: maxLen }).map((_, i) => <th key={i} className="font-semibold">{i === 0 ? 'M0' : `+${i}`}</th>)}
          </tr>
        </thead>
        <tbody>
          {cohorts.map((c, ri) => (
            <tr key={c.cohort}>
              <td className="whitespace-nowrap pr-2 font-medium">{c.cohort}</td>
              <td className="pr-2 text-right tabular-nums text-bark/65">{c.size}</td>
              {Array.from({ length: maxLen }).map((_, i) => {
                const v = c.retention[i];
                return (
                  <motion.td
                    key={i}
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.15 + ri * 0.03 + i * 0.02 }}
                    className="h-8 min-w-10 rounded-md text-center tabular-nums"
                    style={heat(c.size ? v : null)}
                    title={v !== undefined ? `${c.cohort}: ${v}% had returned by month +${i}` : ''}
                  >
                    {v !== undefined && c.size ? (i === 0 ? '100' : Math.round(v)) : ''}
                  </motion.td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-bark/55">Each row is a group of customers by first-purchase month; cells show the cumulative % who came back to buy again within N months.</p>
    </div>
  );
}

export default function CustomersTab({ data }) {
  const { summary: s, lifetime: l } = data;
  const atRisk = data.segments.find((x) => x.name === 'At risk');
  const champions = data.segments.find((x) => x.name === 'Champions');
  const bestSource = [...data.sources].sort((a, b) => b.repeatRate - a.repeatRate)[0];
  const totalSeg = data.segments.reduce((a, x) => a + x.customers, 0) || 1;

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Active customers" metric={s.activeCustomers} icon={Users} hint="Customers who placed at least one order in this period." />
        <Kpi label="New customers" metric={s.newCustomers} icon={UserPlus} accent="bg-honey" hint="First-ever purchase happened in this period." />
        <Kpi label="Returning customers" metric={s.returningCustomers} icon={Repeat} accent="bg-moss" hint="Bought in this period AND had bought before it." />
        <Kpi label="Revenue from repeat orders" metric={s.returningRevenueShare} format={(v) => fmt.pct(v)} icon={HeartHandshake} accent="bg-bark" hint="Share of this period's revenue that came from customers' 2nd, 3rd… orders." />
      </div>

      {/* lifetime strip */}
      <motion.div variants={item} className="grid gap-px overflow-hidden rounded-2xl bg-walnut/10 sm:grid-cols-2 xl:grid-cols-5">
        {[
          [Repeat, 'Repeat purchase rate', fmt.pct(l.repeatRate), 'of buyers ordered 2+ times'],
          [Wallet, 'Avg lifetime value', fmt.money(l.avgLifetimeValue), 'revenue per customer'],
          [BarChart3, 'Orders per customer', fmt.dec(l.avgOrdersPerCustomer), 'lifetime average'],
          [Clock, 'Days between orders', `${l.avgDaysBetweenOrders} days`, 'for repeat buyers'],
          [Users, 'Total buyers', fmt.num(l.buyers), `of ${fmt.num(l.totalCustomers)} customers`],
        ].map(([Icon, label, value, sub]) => (
          <div key={label} className="bg-white p-5">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-bark/55"><Icon size={14} className="text-oak" /> {label}</p>
            <p className="mt-2 text-2xl font-semibold">{value}</p>
            <p className="text-xs text-bark/50">{sub}</p>
          </div>
        ))}
      </motion.div>

      <div className="grid gap-5 xl:grid-cols-3">
        <ChartCard className="xl:col-span-2" icon={Repeat} title="New vs returning customers" subtitle="Customers per month, with the share of revenue from repeat orders">
          <div className="h-80">
            <ResponsiveContainer>
              <ComposedChart data={data.monthly.map((m) => ({ ...m, repeatShare: m.newRevenue + m.returningRevenue ? Math.round((m.returningRevenue / (m.newRevenue + m.returningRevenue)) * 100) : 0 }))} margin={{ left: -10, right: 0, top: 10 }}>
                <CartesianGrid stroke={C.grid} vertical={false} />
                <XAxis dataKey="label" {...axis} />
                <YAxis yAxisId="l" {...axis} />
                <YAxis yAxisId="r" orientation="right" {...axis} tickFormatter={(v) => `${v}%`} width={40} />
                <Tooltip {...tooltipStyle} formatter={(v, n) => (n.includes('%') ? `${v}%` : v)} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Bar yAxisId="l" dataKey="newCustomers" name="New" stackId="c" fill={C.honey} animationDuration={1100} />
                <Bar yAxisId="l" dataKey="returningCustomers" name="Returning" stackId="c" fill={C.moss} radius={[6, 6, 0, 0]} animationDuration={1100} />
                <Line yAxisId="r" type="monotone" dataKey="repeatShare" name="Repeat revenue %" stroke={C.oak} strokeWidth={2.5} dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard icon={Lightbulb} title="What this means">
          <div className="space-y-3">
            <Insight icon={Repeat}>
              <b>{fmt.pct(l.repeatRate, 0)}</b> of buyers come back, typically after <b>~{l.avgDaysBetweenOrders} days</b>. A follow-up email around day {Math.max(30, Math.round(l.avgDaysBetweenOrders * 0.8))} can pull that forward.
            </Insight>
            {atRisk && (
              <Insight icon={Clock} tone="red">
                <b>{atRisk.customers} repeat customers</b> haven&apos;t ordered in 180+ days — worth {fmt.money(atRisk.revenue)} lifetime. Win them back with a care-kit or refinishing offer.
              </Insight>
            )}
            {bestSource && (
              <Insight icon={Megaphone} tone="moss">
                <b>{bestSource.name}</b> customers are the most loyal ({fmt.pct(bestSource.repeatRate, 0)} repeat, {fmt.money(bestSource.ltv)} LTV).
              </Insight>
            )}
            {champions && <Insight icon={Crown}><b>{champions.customers} champions</b> bought 3+ times recently — invite them to a referral programme.</Insight>}
          </div>
        </ChartCard>
      </div>

      <ChartCard icon={Grid3x3} title="Cohort retention" subtitle="How many customers from each month's first buyers return to purchase again">
        <Cohorts cohorts={data.cohorts} />
      </ChartCard>

      <div className="grid gap-5 xl:grid-cols-3">
        <ChartCard className="xl:col-span-2" icon={PieIcon} title="Customer segments" subtitle="RFM segmentation by recency & frequency of purchase">
          <div className="mb-5 flex h-4 overflow-hidden rounded-full">
            {data.segments.map((seg, i) => (
              <motion.div key={seg.name} title={`${seg.name}: ${seg.customers}`} style={{ background: SEG_STYLE[seg.name].color }} initial={{ width: 0 }} animate={{ width: `${(seg.customers / totalSeg) * 100}%` }} transition={{ duration: 1, delay: 0.1 + i * 0.08 }} />
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.segments.map((seg) => (
              <motion.div key={seg.name} variants={item} whileHover={{ y: -3 }} className="rounded-2xl border border-walnut/10 p-4">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: SEG_STYLE[seg.name].color }} />
                  <p className="font-semibold">{SEG_STYLE[seg.name].emoji} {seg.name}</p>
                  <span className="ml-auto text-xs text-bark/55">{seg.share}%</span>
                </div>
                <p className="mt-2 text-2xl font-semibold"><CountUp value={seg.customers} /></p>
                <p className="text-xs text-bark/60">{fmt.money(seg.revenue)} lifetime · last order ~{seg.avgRecency}d ago</p>
                <p className="mt-2 text-xs leading-snug text-bark/55">{seg.description}</p>
              </motion.div>
            ))}
          </div>
        </ChartCard>

        <div className="space-y-5">
          <ChartCard icon={BarChart3} title="Purchase frequency" subtitle="Lifetime orders per customer">
            <div className="h-48">
              <ResponsiveContainer>
                <BarChart data={data.frequency} margin={{ left: -20 }}>
                  <XAxis dataKey="label" {...axis} />
                  <YAxis {...axis} allowDecimals={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="customers" radius={[6, 6, 0, 0]} animationDuration={1000}>
                    {data.frequency.map((_, i) => <Cell key={i} fill={i === 0 ? C.honey : PALETTE[i % PALETTE.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
          <ChartCard icon={MapPin} title="Customers by city">
            <BarList rows={data.cities.slice(0, 6)} extra={(r) => `${r.customers} cust.`} />
          </ChartCard>
        </div>
      </div>

      <ChartCard icon={Megaphone} title="Acquisition sources" subtitle="Which channels bring valuable, returning customers">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-bark/50"><th className="pb-2">Source</th><th className="pb-2 text-right">Customers</th><th className="pb-2 text-right">Orders</th><th className="pb-2 text-right">Revenue</th><th className="pb-2 text-right">Avg LTV</th><th className="pb-2">Repeat rate</th></tr></thead>
            <tbody>
              {data.sources.map((src, i) => (
                <tr key={src.name} className="border-t border-walnut/5">
                  <td className="py-2.5 font-medium">{src.name}</td>
                  <td className="py-2.5 text-right tabular-nums">{src.customers}</td>
                  <td className="py-2.5 text-right tabular-nums">{src.orders}</td>
                  <td className="py-2.5 text-right font-semibold tabular-nums">{fmt.money(src.revenue)}</td>
                  <td className="py-2.5 text-right tabular-nums">{fmt.money(src.ltv)}</td>
                  <td className="py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-28 overflow-hidden rounded-full bg-sand">
                        <motion.div className="h-full rounded-full bg-moss" initial={{ width: 0 }} animate={{ width: `${Math.min(src.repeatRate * 2, 100)}%` }} transition={{ duration: 0.9, delay: 0.2 + i * 0.05 }} />
                      </div>
                      <span className="text-xs tabular-nums text-bark/70">{fmt.pct(src.repeatRate)}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>

      <ChartCard icon={Crown} title="Top customers by lifetime value">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-bark/50"><th className="pb-2">Customer</th><th className="pb-2">City</th><th className="pb-2">Source</th><th className="pb-2 text-right">Orders</th><th className="pb-2 text-right">Lifetime value</th><th className="pb-2">Last order</th><th className="pb-2">Segment</th></tr></thead>
            <tbody>
              {data.topCustomers.map((c, i) => (
                <motion.tr key={c.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.04 }} className="border-t border-walnut/5">
                  <td className="py-2.5">
                    <div className="flex items-center gap-3">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-sand text-xs font-semibold">{c.name?.split(' ').map((w) => w[0]).join('')}</span>
                      <div><p className="font-medium">{c.name}</p><p className="text-xs text-bark/50">{c.email}</p></div>
                    </div>
                  </td>
                  <td className="py-2.5 text-bark/70">{c.city}</td>
                  <td className="py-2.5 text-bark/70">{c.source}</td>
                  <td className="py-2.5 text-right tabular-nums">{c.orders}</td>
                  <td className="py-2.5 text-right font-semibold tabular-nums">{fmt.money(c.revenue)}</td>
                  <td className="py-2.5 text-bark/70">{fmt.date(c.lastOrder)}</td>
                  <td className="py-2.5"><span className="rounded-full px-2 py-0.5 text-xs font-semibold text-white" style={{ background: SEG_STYLE[c.segment]?.color }}>{c.segment}</span></td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </motion.div>
  );
}
