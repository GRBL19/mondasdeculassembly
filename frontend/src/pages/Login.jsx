import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, User, AlertCircle, Eye, EyeOff } from 'lucide-react';
import logoMonitoring from '../assets/logo-monitoring.png';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setLoading(true);

    if (!username || !password) {
      setError('Username dan password wajib diisi');
      setLoading(false);
      return;
    }

    const res = await login(username, password);
    setLoading(false);

    if (res.success) {
      navigate(res.redirectPath, { replace: true });
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#141416] flex items-center justify-center p-4 sm:p-6 relative overflow-hidden font-sans">
      {/* Background Decorative Gradient Rings Crimson & Soft Neon */}
      <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-[#e71b40]/20 blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-[#83fd80]/10 blur-3xl pointer-events-none"></div>

      <div className="max-w-md w-full bg-[#fdfdff] rounded-3xl shadow-2xl border border-neutral-800 overflow-hidden relative z-10">
        {/* Header Branding Crimson */}
        <div className="bg-gradient-to-b from-[#e71b40] to-[#c71334] p-6 sm:p-8 text-center text-[#fdfdff] relative shadow-inner">
          <div className="w-20 h-20 bg-[#fdfdff] rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg border border-white/30 p-2.5">
            <img src={logoMonitoring} alt="Logo Monitoring Downtime" className="w-full h-full object-contain" />
          </div>
          <h2 className="text-xl font-bold tracking-tight text-[#fdfdff]">SISTEM MONITORING DOWNTIME</h2>
          <p className="text-xs text-white/90 mt-1 font-medium">PT Uniplastindo Interbuana - Plant Cikarang</p>
        </div>

        {/* Login Form */}
        <div className="p-6 sm:p-8">
          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-white border border-[#e71b40] text-[#e71b40] text-sm flex items-center space-x-2 animate-in fade-in">
              <AlertCircle size={18} className="shrink-0 text-[#e71b40]" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 uppercase tracking-wider mb-1.5">
                Username
              </label>
              <div className="relative">
                <User size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username Anda"
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-sm text-neutral-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#e71b40] transition"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  autoComplete="current-password"
                  className="w-full min-h-[44px] pl-10 pr-12 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-sm text-neutral-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#e71b40] transition"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  aria-pressed={showPassword}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-neutral-400 hover:text-neutral-600 focus:outline-none rounded-lg"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] py-3 bg-[#e71b40] hover:bg-[#c71334] text-[#fdfdff] text-sm font-bold rounded-xl shadow-lg transition disabled:opacity-50"
            >
              {loading ? 'Mengotentikasi...' : 'Masuk ke Sistem'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
