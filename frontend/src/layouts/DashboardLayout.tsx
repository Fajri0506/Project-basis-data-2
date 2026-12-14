import React, { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Bell,
  Building2,
  Bus,
  CalendarDays,
  CheckCheck,
  ChevronRight,
  ClipboardCheck,
  FileBarChart2,
  FilePlus2,
  GraduationCap,
  History,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Truck,
  UserCheck,
  UserCircle,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { NotificationItem, UserRole } from '../types';
import { formatDateOnly, formatDateTime, getRoleLabel } from '../utils/format';

interface NavLinkItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
}

const ROLE_MENUS: Record<UserRole, NavLinkItem[]> = {
  SUPER_ADMIN: [
    { to: '/super-admin', label: 'Dashboard Global', icon: LayoutDashboard, exact: true },
    { to: '/super-admin/departments', label: 'Manajemen Jurusan', icon: Building2 },
    { to: '/super-admin/study-programs', label: 'Program Studi', icon: GraduationCap },
    { to: '/super-admin/tenants', label: 'Manajemen Tenant', icon: ShieldCheck },
    { to: '/super-admin/users', label: 'Manajemen Pengguna', icon: Users },
    { to: '/super-admin/reservations', label: 'Seluruh Reservasi', icon: ListChecks },
    { to: '/super-admin/reports', label: 'Statistik & Laporan', icon: FileBarChart2 },
    { to: '/super-admin/audit-logs', label: 'Audit Log Sistem', icon: Activity },
    { to: '/super-admin/settings', label: 'Pengaturan Aplikasi', icon: Settings },
  ],
  PRODI_ADMIN: [
    { to: '/prodi', label: 'Dashboard Prodi', icon: LayoutDashboard, exact: true },
    { to: '/prodi/calendar', label: 'Kalender Bus', icon: CalendarDays },
    { to: '/prodi/reservations/new', label: 'Buat Reservasi', icon: FilePlus2 },
    { to: '/prodi/reservations', label: 'Daftar Reservasi', icon: ListChecks, exact: true },
    { to: '/prodi/participants', label: 'Daftar Peserta', icon: Users },
    { to: '/prodi/history', label: 'Riwayat Kegiatan', icon: History },
    { to: '/prodi/reports', label: 'Laporan Prodi', icon: FileBarChart2 },
    { to: '/prodi/profile', label: 'Profil Akun', icon: UserCircle },
  ],
  TRANSPORT_MANAGER: [
    { to: '/transport', label: 'Dashboard Transportasi', icon: LayoutDashboard, exact: true },
    { to: '/transport/buses', label: 'Data Armada Bus', icon: Bus },
    { to: '/transport/drivers', label: 'Data Sopir', icon: UserCheck },
    { to: '/transport/reservations', label: 'Pengajuan & Persetujuan', icon: ListChecks },
    { to: '/transport/calendar', label: 'Kalender Armada', icon: CalendarDays },
    { to: '/transport/maintenance', label: 'Jadwal Perawatan', icon: Wrench },
    { to: '/transport/trips', label: 'Monitoring Perjalanan', icon: Truck },
    { to: '/transport/reports', label: 'Laporan Armada', icon: FileBarChart2 },
  ],
  DRIVER: [
    { to: '/driver', label: 'Dashboard Sopir', icon: LayoutDashboard, exact: true },
    { to: '/driver/assignments', label: 'Jadwal Tugas', icon: CalendarDays },
    { to: '/driver/checklist', label: 'Checklist Kendaraan', icon: ClipboardCheck },
    { to: '/driver/history', label: 'Riwayat Perjalanan', icon: History },
    { to: '/driver/profile', label: 'Profil Sopir', icon: UserCircle },
  ],
};

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await api.get('/notifications');
      return res.data.data as { items: NotificationItem[]; unreadCount: number };
    },
    refetchInterval: 20000,
    enabled: !!user,
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.patch(`/notifications/${id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: async () => {
      await api.patch('/notifications/read-all');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('Semua notifikasi telah ditandai dibaca');
    },
  });

  if (!user) return null;

  const menus = ROLE_MENUS[user.role] || [];
  const activeMenu =
    menus.find((m) => (m.exact ? location.pathname === m.to : location.pathname.startsWith(m.to))) ||
    menus[0];

  const handleLogout = async () => {
    await logout();
    toast.success('Berhasil keluar dari sistem');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#F4F7FA] flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0A1128]/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Dark Navy Sidebar (#0A1128) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 bg-[#0A1128] text-slate-200 flex flex-col border-r border-white/10 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ width: '272px' }}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30">
              <Bus className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-white text-sm block leading-tight tracking-tight">
                BusTrip Polinela
              </span>
              <span className="text-[10px] uppercase tracking-widest text-emerald-400 font-bold">
                Multi-Tenant SaaS
              </span>
            </div>
          </Link>
          <button
            type="button"
            className="lg:hidden p-1.5 text-slate-400 hover:text-white"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {user.tenant ? (
          <div className="mx-4 mt-4 p-3.5 rounded-2xl bg-[#111C38] border border-emerald-500/30 shadow-inner">
            <div className="flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold">
                Tenant Workspace
              </p>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <p className="text-xs font-bold text-white mt-1 line-clamp-2 leading-relaxed">
              {user.tenant.name}
            </p>
          </div>
        ) : (
          <div className="mx-4 mt-4 p-3.5 rounded-2xl bg-[#111C38] border border-white/10">
            <p className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold">
              Scope Akses
            </p>
            <p className="text-xs font-bold text-white mt-1">{getRoleLabel(user.role)}</p>
          </div>
        )}

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {menus.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? location.pathname === item.to
              : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);

            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition-all ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 shadow-sm'
                    : 'text-slate-400 hover:bg-white/[0.05] hover:text-white border border-transparent'
                }`}
              >
                {isActive && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-emerald-400 shadow-[0_0_10px_#10b981]" />
                )}
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 bg-[#070D1F]">
          <div className="flex items-center gap-3 mb-3 px-1">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 flex items-center justify-center font-bold text-sm shrink-0">
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{user.fullName}</p>
              <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-rose-600 text-slate-200 hover:text-white text-xs font-semibold border border-white/10 transition"
          >
            <LogOut className="w-4 h-4" />
            Keluar Aplikasi
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Crisp White Top Navbar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between shadow-[0_1px_2px_rgba(10,17,40,0.03)]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-[#0A1128] hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5 text-sm truncate">
              <span className="hidden sm:inline font-semibold text-slate-400">
                {getRoleLabel(user.role)}
              </span>
              <ChevronRight className="hidden sm:inline w-4 h-4 text-slate-300" />
              <span className="font-extrabold text-[#0A1128] truncate">
                {activeMenu?.label || 'Dashboard'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline-block text-xs font-medium text-slate-500">
              {formatDateOnly(new Date())}
            </span>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2.5 rounded-xl bg-slate-50 border border-slate-200/90 text-[#0A1128] hover:bg-emerald-50 hover:border-emerald-200 transition"
                aria-label="Notifikasi"
              >
                <Bell className="w-4 h-4" />
                {(notifData?.unreadCount || 0) > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center shadow">
                    {notifData!.unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 bg-[#0A1128] text-white flex items-center justify-between">
                    <span className="text-xs font-bold">
                      Notifikasi ({notifData?.unreadCount || 0} belum dibaca)
                    </span>
                    {(notifData?.unreadCount || 0) > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllMutation.mutate()}
                        className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Tandai semua
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {(notifData?.items || []).length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        Belum ada notifikasi saat ini.
                      </div>
                    ) : (
                      notifData!.items.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => !n.isRead && markReadMutation.mutate(n.id)}
                          className={`p-3.5 cursor-pointer hover:bg-slate-50 transition ${
                            !n.isRead ? 'bg-emerald-50/50' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-[#0A1128]">{n.title}</p>
                            {!n.isRead && (
                              <span className="w-2 h-2 rounded-full bg-emerald-600 mt-1 shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.message}</p>
                          <p className="text-[10px] text-slate-400 mt-1.5">
                            {formatDateTime(n.createdAt)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-xs font-bold text-emerald-800">
                {user.tenant ? user.tenant.code : 'GLOBAL ACCESS'}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
