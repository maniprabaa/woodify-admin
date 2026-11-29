import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loader2, Lock, Mail, TreePine } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const BG = 'https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=1600&q=80';

export default function Login() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState('admin@woodify.com');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(0);

  if (user) return <Navigate to="/" replace />;

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
    } catch (err) {
      toast.error(err.message);
      setShake((s) => s + 1);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-walnut lg:block">
        <motion.img src={BG} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={{ duration: 2.5, ease: 'easeOut' }} onError={(e) => (e.currentTarget.style.display = 'none')} />
        <div className="absolute inset-0 bg-gradient-to-t from-walnut via-walnut/40" />
        {[0, 1, 2, 3].map((i) => (
          <motion.span key={i} className="absolute left-1/2 top-1/2 rounded-full border border-honey/20"
            style={{ width: 200 + i * 140, height: 150 + i * 100, x: '-50%', y: '-50%' }}
            initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3 + i * 0.15, duration: 1 }} />
        ))}
        <motion.div className="absolute bottom-0 p-14 text-cream" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
          <p className="font-serif text-5xl leading-tight">Manage the workshop,<br /><span className="italic text-honey">one board at a time.</span></p>
          <p className="mt-4 text-cream/70">Products, projects, testimonials and customer inquiries — all in one place.</p>
        </motion.div>
      </div>

      <div className="grid place-items-center p-6">
        <motion.form
          key={shake}
          onSubmit={submit}
          initial={shake ? { x: 0 } : { opacity: 0, y: 30 }}
          animate={shake ? { x: [0, -12, 12, -8, 8, 0] } : { opacity: 1, y: 0 }}
          transition={{ duration: shake ? 0.4 : 0.6 }}
          className="w-full max-w-sm"
        >
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-walnut text-honey"><TreePine /></span>
          <h1 className="mt-6 font-serif text-4xl">Sign in</h1>
          <p className="mt-2 text-sm text-bark/70">Woodify admin dashboard</p>

          <div className="mt-8 space-y-4">
            <label className="block">
              <span className="label">Email</span>
              <span className="relative block">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-bark/40" />
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input pl-10" />
              </span>
            </label>
            <label className="block">
              <span className="label">Password</span>
              <span className="relative block">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-bark/40" />
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input pl-10" />
              </span>
            </label>
          </div>
          <button disabled={loading} className="btn-primary mt-6 w-full py-3">
            {loading && <Loader2 size={16} className="animate-spin" />} Sign in
          </button>
          <p className="mt-6 rounded-xl bg-sand/70 p-3 text-center text-xs text-bark/70">
            Demo: <b>admin@woodify.com</b> / <b>admin123</b>
          </p>
        </motion.form>
      </div>
    </div>
  );
}
