import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, auth } from '../lib/api';

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!auth.token) return setReady(true);
    api.get('/auth/me').then(setUser).catch(() => auth.clear()).finally(() => setReady(true));
  }, []);

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('auth:logout', onLogout);
    return () => window.removeEventListener('auth:logout', onLogout);
  }, []);

  const login = useCallback(async (email, password) => {
    const { token, user } = await api.post('/auth/login', { email, password });
    auth.set(token);
    setUser(user);
  }, []);

  const logout = useCallback(() => {
    auth.clear();
    setUser(null);
  }, []);

  const isAdmin = String(user?.role || '').toLowerCase() === 'admin';
  const isEditor = String(user?.role || '').toLowerCase() === 'editor';

  return <Ctx.Provider value={{ user, ready, login, logout, isAdmin, isEditor }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
