import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { LayoutDashboard, Inbox, LogOut, Menu, TreePine, ExternalLink, ChevronsLeft, LineChart, PanelTop, Package, MenuSquare, Info, SearchCheck, MapPinned, HeartPulse, Megaphone, Sparkles, FileText } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { resources } from '../resources';
import { getSiteUrl } from '../lib/site';

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/homepage', label: 'Homepage', icon: PanelTop },
  { to: '/products-page', label: 'Products Page', icon: Package },
  { to: '/about-page', label: 'About Page', icon: Info },
  { to: '/navigation', label: 'Navigation', icon: MenuSquare },
  { to: '/seo', label: 'SEO Management', icon: SearchCheck },
  { to: '/seo-site', label: 'Site & Local SEO', icon: MapPinned },
  { to: '/seo-health', label: 'SEO Health', icon: HeartPulse },
  { to: '/analytics', label: 'Analytics', icon: LineChart },
  { to: '/discount-campaigns', label: 'Discount Campaigns', icon: Megaphone, group: 'Marketing' },
  { to: '/interactive-elements', label: 'Interactive Elements', icon: Sparkles },
  ...Object.entries(resources).map(([k, r]) => ({ to: `/${k}`, label: r.title, icon: r.icon })),
  { to: '/inquiries', label: 'Inquiries', icon: Inbox },
  { to: '/quotations', label: 'Quotations', icon: FileText },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const { pathname } = useLocation();
  const heading =
    pathname === '/products/new'
      ? 'New product'
      : /^\/products\/[a-f0-9]{24}$/i.test(pathname)
        ? 'Edit product'
        : pathname.startsWith('/discount-campaigns')
          ? 'Discount Campaigns'
          : pathname.startsWith('/quotations/')
            ? 'Quotation'
            : pathname.startsWith('/interactive-elements')
            ? 'Interactive Elements'
            : nav.find((n) => (n.to === '/' ? pathname === '/' : pathname.startsWith(n.to)))?.label || 'Admin';

  const renderSidebar = (id, onNavigate, compact = false) => (
    <div className="flex h-full min-h-0 flex-col bg-walnut text-cream/80">
      <div className="flex shrink-0 items-center gap-3 px-5 py-6">
        <motion.span whileHover={{ rotate: 20 }} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-oak text-cream">
          <TreePine size={20} />
        </motion.span>
        <AnimatePresence>
          {!compact && (
            <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="whitespace-nowrap">
              <p className="font-serif text-xl leading-none text-cream">Woodify</p>
              <p className="text-[11px] uppercase tracking-widest text-honey/70">Admin</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <nav className="sidebar-scroll min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 pb-2">
        {nav.map((n) => (
          <div key={n.to}>
            {n.group && !compact && (
              <p className="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-widest text-honey/60">{n.group}</p>
            )}
            <NavLink to={n.to} end={n.to === '/'} onClick={onNavigate} className="relative block" title={n.label}>
              {({ isActive }) => (
                <span className={`relative flex items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm transition ${isActive ? 'text-walnut' : 'hover:bg-cream/5 hover:text-cream'}`}>
                  {isActive && (
                    <motion.span layoutId={`side-active-${id}`} className="absolute inset-0 rounded-xl bg-honey" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />
                  )}
                  <n.icon size={18} className="relative shrink-0" />
                  {!compact && <span className="relative font-medium">{n.label}</span>}
                </span>
              )}
            </NavLink>
          </div>
        ))}
      </nav>

      <div className="shrink-0 space-y-1 border-t border-cream/10 p-3">
        <a href={getSiteUrl()} target="_blank" rel="noreferrer" className="flex items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm hover:bg-cream/5">
          <ExternalLink size={18} className="shrink-0" /> {!compact && 'View website'}
        </a>
        <button onClick={logout} className="flex w-full items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm hover:bg-red-500/15 hover:text-red-200">
          <LogOut size={18} className="shrink-0" /> {!compact && 'Log out'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      <motion.aside
        animate={{ width: collapsed ? 76 : 256 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="sticky top-0 hidden h-screen min-h-0 shrink-0 overflow-hidden lg:block"
      >
        {renderSidebar('desk', undefined, collapsed)}
      </motion.aside>

      <AnimatePresence>
        {mobile && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/40 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobile(false)} />
            <motion.aside className="fixed inset-y-0 left-0 z-50 flex h-dvh w-64 flex-col lg:hidden" initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: 'spring', stiffness: 300, damping: 32 }}>
              {renderSidebar('mob', () => setMobile(false))}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center gap-4 border-b border-walnut/10 bg-[#faf7f2]/80 px-5 py-4 backdrop-blur md:px-8">
          <button className="lg:hidden" onClick={() => setMobile(true)} aria-label="Open menu"><Menu /></button>
          <button className="hidden rounded-lg p-1.5 hover:bg-sand lg:block" onClick={() => setCollapsed((c) => !c)} aria-label="Collapse sidebar">
            <motion.span animate={{ rotate: collapsed ? 180 : 0 }} className="block"><ChevronsLeft size={18} /></motion.span>
          </button>
          <h1 className="font-serif text-2xl">{heading}</h1>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium">{user?.name}</p>
              <p className="text-xs text-bark/60">{user?.email}</p>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-full bg-oak font-semibold text-cream">{user?.name?.[0] || 'A'}</span>
          </div>
        </header>
        <main
          className={
            ['/homepage', '/products-page', '/navigation', '/about-page', '/discount-campaigns/', '/interactive-elements'].some((p) => pathname.startsWith(p))
              ? 'h-[calc(100vh-4.75rem)] overflow-hidden p-3 md:p-4'
              : 'p-5 md:p-8'
          }
        >
          {children}
        </main>
      </div>
    </div>
  );
}
