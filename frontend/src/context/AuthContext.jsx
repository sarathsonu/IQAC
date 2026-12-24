import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

const readStoredUser = () => {
  try {
    const raw =
      localStorage.getItem('iqac_user') || sessionStorage.getItem('iqac_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const clearAuthStorage = () => {
  for (const store of [localStorage, sessionStorage]) {
    store.removeItem('access_token');
    store.removeItem('refresh_token');
    store.removeItem('iqac_user');
  }
};

const persistAuth = (data, rememberMe) => {
  clearAuthStorage();
  const store = rememberMe ? localStorage : sessionStorage;
  store.setItem('access_token', data.access);
  store.setItem('refresh_token', data.refresh);
  store.setItem('iqac_user', JSON.stringify(data.user));
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(() => {
    const stored = readStoredUser();
    if (stored?.isDemo) return false;
    return Boolean(
      localStorage.getItem('access_token') ||
        sessionStorage.getItem('access_token')
    );
  });
  const [serverReady, setServerReady] = useState(true);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    let active = true;
    let slowTimer;
    let retryTimer;

    const pingHealth = async () => {
      slowTimer = setTimeout(() => {
        if (active) {
          setServerReady(false);
          setServerError('');
        }
      }, 2500);

      try {
        await api.get('/health/');
        if (active) {
          setServerReady(true);
          setServerError('');
        }
        return true;
      } catch (err) {
        if (active) {
          setServerReady(false);
          setServerError(err?.message || 'Network error');
        }
        return false;
      } finally {
        clearTimeout(slowTimer);
      }
    };

    const initAuth = async () => {
      const ok = await pingHealth();
      if (!ok && active) {
        retryTimer = setTimeout(() => {
          if (active) pingHealth();
        }, 3000);
      }

      const token =
        localStorage.getItem('access_token') ||
        sessionStorage.getItem('access_token');

      if (!token) {
        clearAuthStorage();
        if (active) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      try {
        const { data } = await api.get('/auth/me/');
        if (active) {
          setUser(data);
          const store = localStorage.getItem('access_token')
            ? localStorage
            : sessionStorage;
          store.setItem('iqac_user', JSON.stringify(data));
        }
      } catch {
        clearAuthStorage();
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    initAuth();
    return () => {
      active = false;
      clearTimeout(slowTimer);
      clearTimeout(retryTimer);
    };
  }, []);

  const login = async ({ identifier, password, role, rememberMe = true }) => {
    const { data } = await api.post('/auth/login/', {
      identifier,
      password,
      role,
    });
    persistAuth(data, rememberMe);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register/', payload);
    persistAuth(data, true);
    setUser(data.user);
    return data.user;
  };

  const demoPreviewLogin = (role) => {
    const demoProfiles = {
      COORDINATOR: {
        id: 0,
        login_id: 'IQAC-ADM-001',
        email: 'arvind.deshmukh@dsu.edu.in',
        full_name: 'Prof. Arvind Deshmukh',
        role: 'COORDINATOR',
        department: 'IQAC',
        isDemo: true,
      },
      DEAN: {
        id: 0,
        login_id: 'DEAN-ADM-001',
        email: 'vikramaditya.kulkarni@dsu.edu.in',
        full_name: 'Dr. Vikramaditya Kulkarni',
        role: 'DEAN',
        department: 'Dean · Academic & QA',
        isDemo: true,
      },
      STAFF: {
        id: 0,
        login_id: 'FAC-PRIYA-042',
        email: 'priya.sharma@dsu.edu.in',
        full_name: 'Dr. Priya Sharma',
        role: 'STAFF',
        department: 'Dept. of Commerce',
        isDemo: true,
      },
    };
    const demoUser = demoProfiles[role] || demoProfiles.STAFF;
    sessionStorage.setItem('iqac_user', JSON.stringify(demoUser));
    setUser(demoUser);
    return demoUser;
  };

  const logout = () => {
    clearAuthStorage();
    setUser(null);
  };

  const updateProfile = async (updates) => {
    if (user?.isDemo) {
      const updated = { ...user, ...updates };
      sessionStorage.setItem('iqac_user', JSON.stringify(updated));
      setUser(updated);
      return updated;
    }
    const { data } = await api.patch('/auth/me/', updates);
    const store = localStorage.getItem('access_token')
      ? localStorage
      : sessionStorage;
    store.setItem('iqac_user', JSON.stringify(data));
    setUser(data);
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        serverReady,
        serverError,
        login,
        register,
        demoPreviewLogin,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
