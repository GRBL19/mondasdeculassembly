import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Cpu, Lock, User, AlertCircle, ShieldCheck } from 'lucide-react';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e, customUser = null, customPass = null) => {
    if (e) e.preventDefault();
    setError('');
    setLoading(true);

    const u = customUser || username;
    const p = customPass || password;

    if (!u || !p) {
      setError('Username dan password wajib diisi');
      setLoading(false);
      return;
    }

    const res = await login(u, p);
    setLoading(false);

    if (res.success) {
      navigate(res.redirectPath, { replace: true });
    } else {
      setError(res.message);
    }
  };

  // Quick Login untuk Pengujian 5 Peran (Disesuaikan Palet Husky)
  const quickLogins = [
    { role: 'Operator', user: 'operator1', label: 'Operator' },
    { role: 'Teknisi', user: 'teknisi1', label: 'Teknisi' },
    { role: 'SPV Produksi', user: 'spv1', label: 'SPV Produksi' },
    { role: 'QA', user: 'qa1', label: 'QA' },
    { role: 'Admin Sistem', user: 'admin', label: 'Admin Sistem' }
  ];

  return (
    <div className="min-h-screen bg-husky-950 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Background Decorative Gradient Rings */}
      <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-husky-700/20 blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-husky-300/10 blur-3xl pointer-events-none"></div>

      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl border border-husky-800/40 overflow-hidden relative z-10">
        {/* Header Branding */}
        <div className="bg-gradient-to-b from-husky-950 via-husky-900 to-husky-800 p-8 text-center text-white relative">
          <div className="w-16 h-16 bg-gradient-to-tr from-husky-700 to-husky-300 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg shadow-husky-950/60">
            <Cpu size={32} className="text-husky-950 stroke-[2.5]" />
          </div>
          <h2 className="text-xl font-bold tracking-tight text-husky-100">SISTEM MONITORING DOWNTIME</h2>
          <p className="text-xs text-husky-300 font-semibold tracking-wider uppercase mt-1">
            Mesin Injection Molding Husky 7
          </p>
          <p className="text-[11px] text-husky-300/70 mt-0.5">PT Uniplastindo Interbuana - Plant Cikarang</p>
        </div>

        {/* Login Form */}
        <div className="p-8">
          {error && (
            <div className="mb-5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center space-x-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-husky-900 uppercase tracking-wider mb-1">
                Username
              </label>
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-3 text-husky-700/60" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username"
                  className="w-full pl-10 pr-4 py-2.5 bg-husky-50 border border-husky-100 rounded-xl text-xs text-husky-950 focus:bg-white focus:outline-none focus:ring-2 focus:ring-husky-700 transition"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-husky-900 uppercase tracking-wider mb-1">
                Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-3 text-husky-700/60" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full pl-10 pr-4 py-2.5 bg-husky-50 border border-husky-100 rounded-xl text-xs text-husky-950 focus:bg-white focus:outline-none focus:ring-2 focus:ring-husky-700 transition"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-husky-900 hover:bg-husky-800 text-husky-100 text-xs font-bold rounded-xl shadow-md transition disabled:opacity-50"
            >
              {loading ? 'Mengotentikasi...' : 'Masuk ke Sistem'}
            </button>
          </form>

          {/* Quick Demo Access Bar */}
          <div className="mt-8 pt-6 border-t border-husky-100">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold text-husky-800 uppercase tracking-wider flex items-center gap-1">
                <ShieldCheck size={14} className="text-husky-700" /> Login Cepat (5 Peran Terkunci)
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {quickLogins.map((item) => (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => {
                    setUsername(item.user);
                    setPassword('password123');
                    handleLogin(null, item.user, 'password123');
                  }}
                  className="p-2 rounded-xl border border-husky-100 bg-husky-50 hover:bg-husky-100 text-husky-900 font-semibold text-left transition flex items-center justify-between"
                >
                  <span>{item.label}</span>
                  <span className="text-[10px] text-husky-700 font-bold bg-white px-1.5 py-0.5 rounded border border-husky-300/40">1-Klik</span>
                </button>
              ))}
            </div>
            <p className="text-[10px] text-husky-700/70 text-center mt-3">
              Satu akun otomatis terkunci pada satu peran tanpa opsi pilih role.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
