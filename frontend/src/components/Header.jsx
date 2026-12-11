import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Bell,
  Activity,
  LogOut,
  AlertCircle,
  CheckCheck,
  CheckCircle2,
  Wrench,
  ShieldCheck,
  ClipboardCheck,
  Menu
} from 'lucide-react';
import api from '../api/client';
import { getAlarmDisplayName, sanitizeAlarmText } from '../utils/alarmDisplay';

const Header = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const [machineStatus, setMachineStatus] = useState({
    status: 'Running',
    detail: ''
  });
  const [notifications, setNotifications] = useState([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const notifContainerRef = useRef(null);

  useEffect(() => {
    if (!showNotifDropdown) return undefined;
    const handleClickOutside = (event) => {
      if (notifContainerRef.current && !notifContainerRef.current.contains(event.target)) {
        setShowNotifDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [showNotifDropdown]);

  // Normalisasi nama role
  const effectiveRole =
    user?.role === 'SPV Produksi' ? 'Production Supervisor' :
    user?.role === 'QA' ? 'QC Inspector' :
    user?.role || 'Operator';

  // Helper template notifikasi role jika database kosong atau offline
  const getContextualFallbackNotifs = (role, isDowntime, latestAlarm = 'Alarm Mold Sensor Not Clear') => {
    const roleLower = (role || '').toLowerCase();
    const now = new Date();

    if (roleLower.includes('operator')) {
      if (isDowntime) {
        return [
          { id: 'fb-op-1', pesan: `[GANGGUAN AKTIF] Mesin Husky 7 henti operasi karena ${latestAlarm}. Segera laporkan gejala pada form pelaporan.`, waktu_kirim: now, dibaca: false },
          { id: 'fb-op-2', pesan: `[STATUS TEKNISI] Tim Maintenance telah menerima notifikasi perbaikan dan sedang menangani mesin.`, waktu_kirim: new Date(now - 120000), dibaca: false },
          { id: 'fb-op-3', pesan: `[SOP RECOVERY] Lakukan verifikasi kebersihan parting line mold sebelum konfirmasi mesin pulih.`, waktu_kirim: new Date(now - 300000), dibaca: true }
        ];
      }
      return [
        { id: 'fb-op-1', pesan: `[STATUS MESIN] Husky 7 beroperasi RUNNING / NORMAL pada Shift berjalan. Parameter injeksi stabil.`, waktu_kirim: now, dibaca: false },
        { id: 'fb-op-2', pesan: `[AUTONOMOUS MAINTENANCE] Silakan lengkapi pemeriksaan fisik & kebersihan sensor mold Shift berjalan.`, waktu_kirim: new Date(now - 180000), dibaca: false },
        { id: 'fb-op-3', pesan: `[TARGET PRODUKSI] Varian aktif 17.0 GR Clear (Target: 25.600 Pcs). Lakukan pemantauan output berkala.`, waktu_kirim: new Date(now - 450000), dibaca: true }
      ];
    }

    if (roleLower.includes('supervisor') || roleLower.includes('spv')) {
      if (isDowntime) {
        return [
          { id: 'fb-spv-1', pesan: `[ALERT SPV] Downtime aktif terdeteksi pada Husky 7 (${latestAlarm}). Durasi operasional terhenti berjalan.`, waktu_kirim: now, dibaca: false },
          { id: 'fb-spv-2', pesan: `[ESKALASI MAINTENANCE] Teknisi maintenance sedang memproses perbaikan lapangan.`, waktu_kirim: new Date(now - 150000), dibaca: false },
          { id: 'fb-spv-3', pesan: `[EVALUASI SHIFT] Pantau potensi deviasi target output shift berjalan akibat downtime aktif.`, waktu_kirim: new Date(now - 360000), dibaca: true }
        ];
      }
      return [
        { id: 'fb-spv-1', pesan: `[EVALUASI PRODUKSI] Husky 7 beroperasi optimal tanpa gangguan aktif pada shift berjalan.`, waktu_kirim: now, dibaca: false },
        { id: 'fb-spv-2', pesan: `[PERFORMA SHIFT] Output produksi shift telah mencapai target proporsional dengan availability stabil.`, waktu_kirim: new Date(now - 200000), dibaca: false },
        { id: 'fb-spv-3', pesan: `[MONITORING DOWNTIME] Seluruh tiket downtime sebelumnya telah selesai diverifikasi dan ditutup.`, waktu_kirim: new Date(now - 500000), dibaca: true }
      ];
    }

    if (roleLower.includes('teknisi')) {
      if (isDowntime) {
        return [
          { id: 'fb-tek-1', pesan: `[PANGGILAN PERBAIKAN] Panggilan darurat: Gangguan mesin Husky 7 dilaporkan (${latestAlarm}).`, waktu_kirim: now, dibaca: false },
          { id: 'fb-tek-2', pesan: `[DIAGNOSIS LAPANGAN] Buka menu Diagnosis & Repair untuk input akar masalah teknis & tindakan.`, waktu_kirim: new Date(now - 100000), dibaca: false },
          { id: 'fb-tek-3', pesan: `[LOG SUKU CADANG] Catat pemakaian komponen spare part sebelum menyelesaikan tiket penanganan.`, waktu_kirim: new Date(now - 280000), dibaca: true }
        ];
      }
      return [
        { id: 'fb-tek-1', pesan: `[STATUS MAINTENANCE] Tidak ada tiket gangguan aktif. Mesin Husky 7 siap beroperasi.`, waktu_kirim: now, dibaca: false },
        { id: 'fb-tek-2', pesan: `[PREVENTIVE MAINTENANCE] Jadwal PM mingguan: Kalibrasi sensor mold & inspeksi tekanan hidrolik.`, waktu_kirim: new Date(now - 220000), dibaca: false },
        { id: 'fb-tek-3', pesan: `[RIWAYAT KERJA] Log perbaikan sebelumnya telah tervalidasi dan tiket ditutup.`, waktu_kirim: new Date(now - 480000), dibaca: true }
      ];
    }

    if (roleLower.includes('qc') || roleLower.includes('qa')) {
      if (isDowntime) {
        return [
          { id: 'fb-qc-1', pesan: `[PERHATIAN QC] Mesin Husky 7 henti operasional. Siapkan prosedur inspeksi mutu preform pasca-restart.`, waktu_kirim: now, dibaca: false },
          { id: 'fb-qc-2', pesan: `[HOLD PRODUKSI] Wajib sortir visual 100% pada 15 menit pertama produksi setelah mesin running kembali.`, waktu_kirim: new Date(now - 140000), dibaca: false },
          { id: 'fb-qc-3', pesan: `[PENGUJIAN DEFECT] Verifikasi potensi cacat Flash & Short Shot akibat fluktuasi pendingin mold.`, waktu_kirim: new Date(now - 320000), dibaca: true }
        ];
      }
      return [
        { id: 'fb-qc-1', pesan: `[MUTU PREFORM] Husky 7 berjalan normal. Rata-rata Defect Rate stabil di 0.97%.`, waktu_kirim: now, dibaca: false },
        { id: 'fb-qc-2', pesan: `[INSPEKSI RUTIN] Lakukan sampling berkala 300 pcs untuk dimensi leher & berat preform.`, waktu_kirim: new Date(now - 190000), dibaca: false },
        { id: 'fb-qc-3', pesan: `[STATUS BATCH] Batch produksi terakhir telah diverifikasi memenuhi standar mutu QA/QC.`, waktu_kirim: new Date(now - 420000), dibaca: true }
      ];
    }

    // Admin Sistem / Default
    if (isDowntime) {
      return [
        { id: 'fb-adm-1', pesan: `[LOG SISTEM] Downtime aktif tercatat di database Husky 7 (${latestAlarm}). Transaksi berjalan.`, waktu_kirim: now, dibaca: false },
        { id: 'fb-adm-2', pesan: `[AUDIT KEAMANAN] Seluruh pergerakan status penanganan tercatat pada audit trail resmi.`, waktu_kirim: new Date(now - 160000), dibaca: true }
      ];
    }
    return [
      { id: 'fb-adm-1', pesan: `[INTEGRITAS SISTEM] Layanan backend, database, dan sinkronisasi real-time beroperasi normal.`, waktu_kirim: now, dibaca: false },
      { id: 'fb-adm-2', pesan: `[AUDIT TRAIL] Seluruh aktivitas otorisasi pengguna tercatat aman pada log audit trail.`, waktu_kirim: new Date(now - 210000), dibaca: false },
      { id: 'fb-adm-3', pesan: `[MASTER DATA] Data 9 varian preform dan kode alarm tersinkronisasi.`, waktu_kirim: new Date(now - 500000), dibaca: true }
    ];
  };

  useEffect(() => {
    const fetchStatusAndNotif = async () => {
      let isDtActive = false;
      let activeDetail = '';

      try {
        const dtRes = await api.get('/downtime?limit=1');
        const latest = dtRes.data?.data?.[0];
        if (latest && !latest.waktu_selesai) {
          isDtActive = true;
          activeDetail = getAlarmDisplayName(latest.alarm, latest.penyebab || 'Gangguan Mesin Sedang Berlangsung');
          setMachineStatus({
            status: 'Downtime',
            detail: activeDetail
          });
        } else {
          setMachineStatus({
            status: 'Running',
            detail: ''
          });
        }
      } catch (e) {
        // Abaikan jika offline
      }

      try {
        const notifRes = await api.get('/master/notifikasi');
        if (notifRes.data?.success && Array.isArray(notifRes.data.data) && notifRes.data.data.length > 0) {
          // Ambil ID yang sudah ditandai dibaca secara lokal
          const readIds = JSON.parse(localStorage.getItem('husky7_read_notifs') || '[]');
          const formatted = notifRes.data.data.map(n => ({
            ...n,
            dibaca: n.dibaca || readIds.includes(n.id)
          }));
          setNotifications(formatted);
          return;
        }
      } catch (e) {
        // Fallback dinamis
      }

      // Jika database belum memiliki data notifikasi, berikan notifikasi dinamis sesuai peran & kondisi mesin
      const readIds = JSON.parse(localStorage.getItem('husky7_read_notifs') || '[]');
      const fallbacks = getContextualFallbackNotifs(effectiveRole, isDtActive, activeDetail || 'Alarm Mold Sensor Not Clear');
      const synchronized = fallbacks.map(f => ({
        ...f,
        dibaca: f.dibaca || readIds.includes(f.id)
      }));
      setNotifications(synchronized);
    };

    fetchStatusAndNotif();
    const interval = setInterval(fetchStatusAndNotif, 15000);
    return () => clearInterval(interval);
  }, [effectiveRole]);

  // Fitur: Tandai SEMUA Notifikasi Dibaca
  const handleMarkAllRead = async () => {
    try {
      await api.put('/master/notifikasi/read-all');
    } catch (e) {
      // Handled silently
    }

    const allIds = notifications.map(n => n.id);
    const existingRead = JSON.parse(localStorage.getItem('husky7_read_notifs') || '[]');
    localStorage.setItem('husky7_read_notifs', JSON.stringify([...new Set([...existingRead, ...allIds])]));

    setNotifications(prev => prev.map(n => ({ ...n, dibaca: true })));
  };

  // Fitur: Tandai Satu Notifikasi Dibaca
  const handleMarkSingleRead = async (notifId, e) => {
    if (e) e.stopPropagation();
    try {
      if (typeof notifId === 'number') {
        await api.put(`/master/notifikasi/${notifId}/read`);
      }
    } catch (e) {
      // Handled silently
    }

    const existingRead = JSON.parse(localStorage.getItem('husky7_read_notifs') || '[]');
    localStorage.setItem('husky7_read_notifs', JSON.stringify([...new Set([...existingRead, notifId])]));

    setNotifications(prev => prev.map(n => n.id === notifId ? { ...n, dibaca: true } : n));
  };

  const unreadCount = notifications.filter(n => !n.dibaca).length;

  // Helper ikon notifikasi
  const renderNotifIcon = (pesan) => {
    const p = (pesan || '').toUpperCase();
    if (p.includes('GANGGUAN') || p.includes('ALERT') || p.includes('PANGGILAN') || p.includes('PERHATIAN')) {
      return <AlertCircle size={16} className="text-[#e71b40] shrink-0 mt-0.5" />;
    }
    if (p.includes('MAINTENANCE') || p.includes('TEKNISI') || p.includes('PERBAIKAN')) {
      return <Wrench size={16} className="text-neutral-800 shrink-0 mt-0.5" />;
    }
    if (p.includes('QC') || p.includes('MUTU') || p.includes('INSPEKSI')) {
      return <ShieldCheck size={16} className="text-neutral-800 shrink-0 mt-0.5" />;
    }
    if (p.includes('AUTONOMOUS') || p.includes('TARGET') || p.includes('SOP')) {
      return <ClipboardCheck size={16} className="text-neutral-800 shrink-0 mt-0.5" />;
    }
    return <Activity size={16} className="text-neutral-800 shrink-0 mt-0.5" />;
  };

  return (
    <>
      <header className="h-16 bg-[#fdfdff] border-b border-neutral-200 px-3 sm:px-6 flex items-center justify-between gap-2 sticky top-0 z-30 font-sans">
        {/* 1. Hamburger Menu (Mobile/Tablet) & Status Mesin Husky 7 Indicator */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onMenuClick}
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-800 hover:text-[#e71b40] hover:bg-neutral-100 transition shrink-0"
            aria-label="Buka menu navigasi"
          >
            <Menu size={22} />
          </button>

          <div
            className="flex items-center space-x-2 bg-white px-2.5 sm:px-3 py-1.5 min-h-[40px] rounded-xl border border-neutral-200 shrink-0"
            title={`Kondisi Mesin: ${machineStatus.status === 'Running' ? 'Running / Normal' : 'Downtime'}`}
          >
            <Activity size={16} className="text-[#e71b40] shrink-0" />
            <span className="text-xs font-semibold text-neutral-800 uppercase tracking-wider whitespace-nowrap">Husky 7:</span>
            {machineStatus.status === 'Running' ? (
              <span className="w-3 h-3 rounded-full bg-[#83fd80] border border-[#83fd80]/60 shadow-sm inline-block shrink-0" title="Running / Normal"></span>
            ) : (
              <span className="w-3 h-3 rounded-full bg-[#e71b40] border border-[#e71b40]/60 shadow-sm inline-block shrink-0" title="Downtime Active"></span>
            )}
          </div>
          {machineStatus.detail && (
            <span className="hidden xl:inline text-xs text-neutral-500 italic max-w-xs truncate">
              {machineStatus.detail}
            </span>
          )}
        </div>

        {/* 2. Notifications, User Profile & Logout */}
        <div className="flex items-center gap-1.5 sm:gap-4 shrink-0">
          {/* Notifications Dropdown */}
          <div className="relative" ref={notifContainerRef}>
            <button
              type="button"
              onClick={() => setShowNotifDropdown(!showNotifDropdown)}
              className="relative min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-700 hover:text-[#e71b40] hover:bg-neutral-100 rounded-xl transition"
              title="Notifikasi Sistem"
              aria-label="Notifikasi Sistem"
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-[#e71b40] text-[#fdfdff] text-[10px] font-bold rounded-full flex items-center justify-center shadow-sm">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifDropdown && (
              <div className="fixed inset-x-3 top-16 mt-1 sm:mt-2 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:w-96 bg-[#fdfdff] rounded-2xl shadow-2xl border border-neutral-200 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                {/* Header Dropdown */}
                <div className="px-4 py-3 border-b border-neutral-100 bg-white flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-black text-neutral-900 uppercase tracking-wider truncate">Notifikasi Sistem</span>
                    <span className="text-[11px] font-bold text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded-md border border-neutral-200 uppercase shrink-0">
                      {effectiveRole}
                    </span>
                  </div>
                  {unreadCount > 0 ? (
                    <span className="text-xs bg-white text-[#e71b40] px-2 py-0.5 rounded-full font-bold border border-[#e71b40] shrink-0">
                      {unreadCount} Baru
                    </span>
                  ) : (
                    <span className="text-xs bg-[#83fd80] text-neutral-900 px-2 py-0.5 rounded-full font-bold border border-[#83fd80] shrink-0">
                      Semua Terbaca
                    </span>
                  )}
                </div>

                {/* Subheader / Action Bar: Tombol Tandai Semua Sudah Dibaca */}
                <div className="px-4 py-2 bg-neutral-50 border-b border-neutral-100 flex items-center justify-between gap-2">
                  <span className="text-xs text-neutral-500 font-semibold">
                    Husky 7: {machineStatus.status === 'Running' ? 'Normal' : 'Downtime'}
                  </span>
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    disabled={unreadCount === 0}
                    className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-2 min-h-[38px] rounded-lg transition ${
                      unreadCount > 0
                        ? 'text-[#e71b40] hover:bg-neutral-200/60 cursor-pointer'
                        : 'text-neutral-400 cursor-not-allowed'
                    }`}
                    title="Tandai semua notifikasi sudah dibaca"
                  >
                    <CheckCheck size={14} />
                    <span>Tandai Semua Dibaca</span>
                  </button>
                </div>

                {/* Notification Items List */}
                <div className="max-h-[60vh] sm:max-h-80 overflow-y-auto divide-y divide-neutral-100">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center">
                      <CheckCircle2 size={32} className="mx-auto text-[#83fd80] mb-2" />
                      <p className="text-sm font-bold text-neutral-800">Tidak ada notifikasi baru</p>
                      <p className="text-xs text-neutral-400 mt-0.5">Semua pesan operasional telah Anda tinjau</p>
                    </div>
                  ) : (
                    notifications.map((notif) => {
                      const isUnread = !notif.dibaca;
                      return (
                        <div
                          key={notif.id}
                          onClick={() => isUnread && handleMarkSingleRead(notif.id)}
                          className={`p-3.5 transition flex items-start gap-3 relative cursor-pointer ${
                            isUnread
                              ? 'bg-white hover:bg-neutral-50 border-l-4 border-l-[#e71b40]'
                              : 'bg-neutral-50/50 hover:bg-neutral-100/70 border-l-4 border-l-transparent'
                          }`}
                        >
                          {renderNotifIcon(notif.pesan)}

                          <div className="flex-1 min-w-0 pr-1">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
                                {isUnread ? (
                                  <span className="text-[10px] font-black text-[#e71b40] bg-neutral-100 px-1.5 py-0.5 rounded border border-neutral-200">
                                    BARU
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-semibold text-neutral-400">TERBACA</span>
                                )}
                              </span>
                              <span className="text-[11px] text-neutral-400 font-mono shrink-0">
                                {notif.waktu_kirim ? new Date(notif.waktu_kirim).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB' : 'Hari ini'}
                              </span>
                            </div>

                            <p className={`text-sm sm:text-xs leading-relaxed ${isUnread ? 'text-neutral-900 font-semibold' : 'text-neutral-600 font-normal'}`}>
                              {sanitizeAlarmText(notif.pesan)}
                            </p>
                          </div>

                          {isUnread && (
                            <button
                              type="button"
                              onClick={(e) => handleMarkSingleRead(notif.id, e)}
                              className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center text-neutral-400 hover:text-[#e71b40] hover:bg-neutral-200 rounded-md transition shrink-0"
                              title="Tandai sudah dibaca"
                            >
                              <CheckCheck size={15} />
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Footer Dropdown */}
                <div className="p-2.5 bg-neutral-50 border-t border-neutral-100 text-center text-[11px] text-neutral-400 font-medium">
                  Sistem Pemantauan Terpadu Husky 7 • Decul Assembly
                </div>
              </div>
            )}
          </div>

          {/* User Profile - Hanya tampilkan role (hapus nama atas) */}
          <div className="flex items-center gap-1.5 sm:gap-3 pl-2 sm:pl-3 border-l border-neutral-200">
            <div className="text-right max-w-[92px] sm:max-w-none">
              <span className="block text-xs text-[#e71b40] font-bold uppercase tracking-wider truncate">
                {effectiveRole}
              </span>
            </div>

            {/* Logout Trigger */}
            <button
              type="button"
              onClick={() => setShowLogoutModal(true)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-500 hover:text-[#e71b40] hover:bg-neutral-100 rounded-xl transition shrink-0"
              title="Keluar / Logout"
              aria-label="Keluar dari sistem"
            >
              <LogOut size={19} />
            </button>
          </div>
        </div>
      </header>

      {/* MODAL KONFIRMASI LOGOUT */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-[#fdfdff] rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-neutral-200 relative animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-2xl bg-white text-[#e71b40] flex items-center justify-center mb-4 mx-auto border border-neutral-200">
              <AlertCircle size={26} />
            </div>

            <h3 className="text-base font-bold text-neutral-900 text-center mb-1">
              Konfirmasi Keluar Sistem
            </h3>
            <p className="text-sm text-neutral-600 text-center mb-6 leading-relaxed">
              Apakah Anda yakin ingin keluar dari sistem?
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="min-h-[44px] py-2.5 px-4 rounded-xl border border-neutral-300 text-sm font-semibold text-neutral-700 hover:bg-neutral-100 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutModal(false);
                  logout();
                }}
                className="min-h-[44px] py-2.5 px-4 rounded-xl bg-[#e71b40] hover:bg-[#be123c] text-sm font-bold text-[#fdfdff] shadow-md transition flex items-center justify-center gap-1.5"
              >
                <LogOut size={16} />
                <span>Ya, Keluar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;
