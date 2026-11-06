import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Bell, Activity, LogOut, CheckCircle2, AlertTriangle, Shield, Clock } from 'lucide-react';
import api from '../api/client';

const Header = () => {
  const { user, logout } = useAuth();
  const [machineStatus, setMachineStatus] = useState({
    status: 'Running',
    detail: 'Memproduksi 17.0 GR Clear (92% Eff Target)'
  });
  const [notifications, setNotifications] = useState([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchStatusAndNotif = async () => {
      try {
        const notifRes = await api.get('/master/notifikasi');
        if (notifRes.data?.success) {
          setNotifications(notifRes.data.data);
        }

        const dtRes = await api.get('/downtime?limit=1');
        const latest = dtRes.data?.data?.[0];
        if (latest && !latest.waktu_selesai) {
          setMachineStatus({
            status: 'Downtime',
            detail: latest.alarm ? latest.alarm.nama_alarm : (latest.penyebab || 'Gangguan Mesin Sedang Berlangsung')
          });
        } else {
          setMachineStatus({
            status: 'Running',
            detail: 'Kondisi Operasional Normal (Husky 7)'
          });
        }
      } catch (e) {
        // Fallback default
      }
    };

    fetchStatusAndNotif();
    const interval = setInterval(fetchStatusAndNotif, 15000);
    return () => clearInterval(interval);
  }, []);

  const unreadCount = notifications.filter(n => !n.dibaca).length;

  return (
    <header className="h-16 bg-white border-b border-husky-100 px-6 flex items-center justify-between shadow-sm sticky top-0 z-30 font-sans">
      {/* 1. Status Mesin Husky 7 Indicator */}
      <div className="flex items-center space-x-3">
        <div className="flex items-center space-x-2 bg-husky-50 px-3 py-1.5 rounded-xl border border-husky-100">
          <Activity size={18} className="text-husky-700" />
          <span className="text-xs font-semibold text-husky-900 uppercase tracking-wider">Mesin Husky 7:</span>
          {machineStatus.status === 'Running' ? (
            <div className="flex items-center space-x-1.5">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-husky-300 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-husky-700"></span>
              </span>
              <span className="text-xs font-bold text-husky-900 bg-husky-100 px-2.5 py-0.5 rounded-lg border border-husky-300">
                RUNNING / NORMAL
              </span>
            </div>
          ) : (
            <div className="flex items-center space-x-1.5">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
              </span>
              <span className="text-xs font-bold text-red-700 bg-red-50 px-2.5 py-0.5 rounded-lg border border-red-200">
                DOWNTIME ACTIVE
              </span>
            </div>
          )}
        </div>
        <span className="hidden lg:inline text-xs text-husky-800/80 italic max-w-xs truncate">
          {machineStatus.detail}
        </span>
      </div>

      {/* 2. Plant Time, Notifications, User Profile & Logout */}
      <div className="flex items-center space-x-4">
        {/* Plant Cikarang Local Time */}
        <div className="hidden md:flex items-center space-x-1.5 text-xs text-husky-900 font-mono bg-husky-100/70 px-3 py-1 rounded-lg border border-husky-300/60">
          <Clock size={14} className="text-husky-700" />
          <span>{currentTime.toLocaleTimeString('id-ID')} WIB</span>
        </div>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotifDropdown(!showNotifDropdown)}
            className="relative p-2 text-husky-800 hover:text-husky-950 hover:bg-husky-100 rounded-xl transition"
            title="Notifikasi"
          >
            <Bell size={19} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-husky-700 text-husky-100 text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifDropdown && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-husky-100 py-2 z-50 animate-in fade-in slide-in-from-top-2">
              <div className="px-4 py-2 border-b border-husky-100 flex items-center justify-between">
                <span className="text-xs font-bold text-husky-900 uppercase tracking-wider">Notifikasi Sistem</span>
                <span className="text-[11px] bg-husky-100 text-husky-800 px-2 py-0.5 rounded-full font-bold">
                  {unreadCount} Baru
                </span>
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-husky-50">
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">Tidak ada notifikasi baru</p>
                ) : (
                  notifications.map((notif) => (
                    <div key={notif.id} className="p-3 hover:bg-husky-50 text-xs">
                      <p className="text-husky-900 font-medium">{notif.pesan}</p>
                      <span className="text-[10px] text-husky-700/70 mt-1 block">
                        {new Date(notif.waktu_kirim).toLocaleTimeString('id-ID')} WIB
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Pill */}
        <div className="flex items-center space-x-3 pl-3 border-l border-husky-100">
          <div className="text-right">
            <p className="text-xs font-bold text-husky-950 leading-tight">{user?.nama || 'Pengguna'}</p>
            <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border bg-husky-100 text-husky-900 border-husky-300">
              {user?.role || 'Guest'}
            </span>
          </div>

          <button
            onClick={logout}
            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition"
            title="Keluar / Logout"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
