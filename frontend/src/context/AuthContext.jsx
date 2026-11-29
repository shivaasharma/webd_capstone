import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authRequest, request, setAccessToken } from '../api';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    request('/auth/refresh', { method: 'POST' }, false)
      .then((data) => { setAccessToken(data.accessToken); return request('/auth/me', {}, false); })
      .then((data) => { if (alive) setUser(data.user); })
      .catch(() => { if (alive) setUser(null); })
      .finally(() => { if (alive) setLoading(false); });
    const expire = () => setUser(null);
    window.addEventListener('session-expired', expire);
    return () => { alive = false; window.removeEventListener('session-expired', expire); };
  }, []);
  const value = useMemo(() => ({ user, loading,
    async login(email, password) { const data = await authRequest('/auth/login', { email, password }); setUser(data.user); },
    async register(name, email, password) { const data = await authRequest('/auth/register', { name, email, password }); setUser(data.user); },
    async logout() { await request('/auth/logout', { method: 'POST' }, false).catch(() => {}); setAccessToken(null); setUser(null); },
  }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
