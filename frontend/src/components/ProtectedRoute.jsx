import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, ROLE_HOME_MAP } from '../context/AuthContext';
import { ShieldAlert } from 'lucide-react';

const ProtectedRoute = ({ allowedRoles, children }) => {
  const { user, token, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-husky-950 text-white font-sans">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-husky-300 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-husky-300">Memeriksa hak akses Husky 7...</p>
        </div>
      </div>
    );
  }

  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const userRoleHome = ROLE_HOME_MAP[user.role] || '/login';
    return (
      <div className="min-h-screen flex items-center justify-center bg-husky-50 p-6 font-sans">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-husky-100 p-8 text-center">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <ShieldAlert size={36} />
          </div>
          <h2 className="text-xl font-bold text-husky-950">Akses Ditolak (403)</h2>
          <p className="text-xs text-husky-800/80 mt-2 leading-relaxed">
            Peran Anda adalah <span className="font-bold text-husky-950 bg-husky-100 px-2 py-0.5 rounded-lg border border-husky-300">{user.role}</span>.
            Halaman ini hanya dapat diakses oleh peran: <span className="font-bold text-husky-700">{allowedRoles.join(', ')}</span>.
          </p>
          <div className="mt-6">
            <a
              href={userRoleHome}
              className="inline-flex items-center justify-center px-5 py-2.5 bg-husky-700 hover:bg-husky-800 text-white text-xs font-bold rounded-xl transition shadow-sm"
            >
              Kembali ke Dashboard Saya ({user.role})
            </a>
          </div>
        </div>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
