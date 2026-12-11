import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export const ROLE_HOME_MAP = {
  'Operator': '/operator?tab=report',
  'Teknisi': '/teknisi?tab=reports',
  'Production Supervisor': '/spv',
  'SPV Produksi': '/spv',
  'QC Inspector': '/qa?tab=overview',
  'QA': '/qa?tab=overview',
  'Admin Sistem': '/admin',
  'Admin': '/admin'
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Inisialisasi auth dari localStorage
  useEffect(() => {
    const savedToken = localStorage.getItem('husky7_token');
    const savedUser = localStorage.getItem('husky7_user');

    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        const parsed = JSON.parse(savedUser);
        // Normalisasi nama role jika masih versi lama di cache browser
        if (parsed.role === 'SPV Produksi') parsed.role = 'Production Supervisor';
        setUser(parsed);
      } catch (e) {
        console.error('Error parse user cache:', e);
        localStorage.removeItem('husky7_token');
        localStorage.removeItem('husky7_user');
      }
    }
    setLoading(false);
  }, []);

  /**
   * Login Handler
   * Mengembalikan target redirect path sesuai role yang terkunci
   */
  const login = async (username, password) => {
    try {
      const response = await api.post('/auth/login', { username, password });
      const { token: receivedToken, user: receivedUser } = response.data.data;

      // Normalisasi role name untuk kesesuaian spesifikasi
      if (receivedUser.role === 'SPV Produksi') receivedUser.role = 'Production Supervisor';
      setToken(receivedToken);
      setUser(receivedUser);

      localStorage.setItem('husky7_token', receivedToken);
      localStorage.setItem('husky7_user', JSON.stringify(receivedUser));

      // Redirect path langsung berdasarkan 1 role yang terkunci
      const targetPath = ROLE_HOME_MAP[receivedUser.role] || '/login';
      return { success: true, redirectPath: targetPath, user: receivedUser };
    } catch (error) {
      const msg = error.response?.data?.message || 'Login gagal, periksa koneksi Anda';
      return { success: false, message: msg };
    }
  };

  /**
   * Logout Handler
   */
  const logout = async () => {
    try {
      if (token) await api.post('/auth/logout');
    } catch (error) {
      console.error('Gagal mencatat logout:', error);
    } finally {
      setUser(null);
      setToken(null);
      localStorage.removeItem('husky7_token');
      localStorage.removeItem('husky7_user');
      window.location.href = '/login';
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
