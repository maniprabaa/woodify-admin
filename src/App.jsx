import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Inquiries from './pages/Inquiries';
import Quotations from './pages/Quotations';
import QuotationEditor from './pages/QuotationEditor';
import Analytics from './pages/Analytics';
import ResourcePage from './components/ResourcePage';
import HomepageSettings from './pages/HomepageSettings';
import ProductsPageSettings from './pages/ProductsPageSettings';
import NavigationSettings from './pages/NavigationSettings';
import AboutPageSettings from './pages/AboutPageSettings';
import SeoManagement from './pages/SeoManagement';
import SiteSeoSettings from './pages/SiteSeoSettings';
import SeoHealth from './pages/SeoHealth';
import ProductEditor from './pages/ProductEditor';
import DiscountCampaigns from './pages/DiscountCampaigns';
import DiscountCampaignEditor from './pages/DiscountCampaignEditor';
import InteractiveElements from './pages/InteractiveElements';
import { resources } from './resources';

function Protected({ children }) {
  const { user, ready } = useAuth();
  if (!ready)
    return (
      <div className="grid min-h-screen place-items-center">
        <motion.div className="h-12 w-12 rounded-full border-4 border-oak/20 border-t-oak" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }} />
      </div>
    );
  return user ? children : <Navigate to="/login" replace />;
}

const Page = ({ children }) => (
  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease: 'easeOut' }}>
    {children}
  </motion.div>
);

export default function App() {
  const location = useLocation();
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/*"
        element={
          <Protected>
            <Layout>
              <AnimatePresence mode="wait">
                <Routes location={location} key={location.pathname}>
                  <Route index element={<Page><Dashboard /></Page>} />
                  <Route path="homepage" element={<Page><HomepageSettings /></Page>} />
                  <Route path="products-page" element={<Page><ProductsPageSettings /></Page>} />
                  <Route path="navigation" element={<Page><NavigationSettings /></Page>} />
                  <Route path="about-page" element={<Page><AboutPageSettings /></Page>} />
                  <Route path="seo" element={<Page><SeoManagement /></Page>} />
                  <Route path="seo-site" element={<Page><SiteSeoSettings /></Page>} />
                  <Route path="seo-health" element={<Page><SeoHealth /></Page>} />
                  <Route path="discount-campaigns" element={<Page><DiscountCampaigns /></Page>} />
                  <Route path="discount-campaigns/:id" element={<DiscountCampaignEditor />} />
                  <Route path="interactive-elements" element={<InteractiveElements />} />
                  <Route path="products/new" element={<Page><ProductEditor /></Page>} />
                  <Route path="products/:id" element={<Page><ProductEditor /></Page>} />
                  {Object.entries(resources).map(([key, cfg]) => (
                    <Route key={key} path={key} element={<Page><ResourcePage config={cfg} /></Page>} />
                  ))}
                  <Route path="inquiries" element={<Page><Inquiries /></Page>} />
                  <Route path="quotations" element={<Page><Quotations /></Page>} />
                  <Route path="quotations/:id" element={<Page><QuotationEditor /></Page>} />
                  <Route path="analytics" element={<Analytics />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </AnimatePresence>
            </Layout>
          </Protected>
        }
      />
    </Routes>
  );
}
