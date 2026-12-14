import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { UserRole } from './types';
import { PublicLayout } from './layouts/PublicLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { ErrorBoundary, ForbiddenPage, NotFoundPage } from './components/ErrorPages';
import { ReservationCalendar } from './components/ReservationCalendar';
import { ReportsView } from './components/ReportsView';
import { ProfilePage } from './components/ProfilePage';

// Public Pages
import { LandingPage } from './pages/public/LandingPage';
import { AboutPage } from './pages/public/AboutPage';
import { FeaturesPage } from './pages/public/FeaturesPage';
import { GuidePage } from './pages/public/GuidePage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { AccountSecurityPage } from './pages/enterprise/AccountSecurityPage';
import { EnterpriseHubPage } from './pages/enterprise/EnterpriseHubPage';

// Super Admin Pages
import { SuperAdminDashboard } from './pages/super-admin/SuperAdminDashboard';
import { DepartmentsPage } from './pages/super-admin/DepartmentsPage';
import { StudyProgramsPage } from './pages/super-admin/StudyProgramsPage';
import { TenantsPage } from './pages/super-admin/TenantsPage';
import { UsersPage } from './pages/super-admin/UsersPage';
import { AllReservationsPage } from './pages/super-admin/AllReservationsPage';
import { AuditLogsPage } from './pages/super-admin/AuditLogsPage';
import { SettingsPage } from './pages/super-admin/SettingsPage';

// Prodi Admin Pages
import { ProdiDashboard } from './pages/prodi/ProdiDashboard';
import { CreateReservationPage } from './pages/prodi/CreateReservationPage';
import { ProdiReservationsPage } from './pages/prodi/ProdiReservationsPage';
import { ProdiReservationDetailPage } from './pages/prodi/ProdiReservationDetailPage';
import { ProdiParticipantsPage } from './pages/prodi/ProdiParticipantsPage';
import { ProdiHistoryPage } from './pages/prodi/ProdiHistoryPage';

// Transport Manager Pages
import { TransportDashboard } from './pages/transport/TransportDashboard';
import { BusesPage } from './pages/transport/BusesPage';
import { DriversPage } from './pages/transport/DriversPage';
import { TransportReservationsPage } from './pages/transport/TransportReservationsPage';
import { MaintenancePage } from './pages/transport/MaintenancePage';
import { TripsMonitoringPage } from './pages/transport/TripsMonitoringPage';

// Driver Pages
import { DriverDashboard } from './pages/driver/DriverDashboard';
import { DriverAssignmentsPage } from './pages/driver/DriverAssignmentsPage';
import { DriverTripDetailPage } from './pages/driver/DriverTripDetailPage';
import { DriverChecklistPage } from './pages/driver/DriverChecklistPage';
import { DriverHistoryPage } from './pages/driver/DriverHistoryPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function RequireAuth({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm font-semibold text-slate-600">
        Memuat sesi pengguna...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <ForbiddenPage />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <Toaster position="top-right" richColors />
            <Routes>
              {/* Public Routes */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/tentang" element={<AboutPage />} />
                <Route path="/fitur" element={<FeaturesPage />} />
                <Route path="/panduan" element={<GuidePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>

              {/* Super Admin Routes */}
              <Route
                path="/super-admin"
                element={
                  <RequireAuth allowedRoles={['SUPER_ADMIN']}>
                    <DashboardLayout />
                  </RequireAuth>
                }
              >
                <Route index element={<SuperAdminDashboard />} />
                <Route path="departments" element={<DepartmentsPage />} />
                <Route path="study-programs" element={<StudyProgramsPage />} />
                <Route path="tenants" element={<TenantsPage />} />
                <Route path="users" element={<UsersPage />} />
                <Route path="reservations" element={<AllReservationsPage />} />
                <Route path="reports" element={<ReportsView title="Statistik & Laporan Global" />} />
                <Route path="audit-logs" element={<AuditLogsPage />} />
                <Route path="enterprise" element={<EnterpriseHubPage />} />
                <Route path="security" element={<AccountSecurityPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              {/* Admin Program Studi Routes */}
              <Route
                path="/prodi"
                element={
                  <RequireAuth allowedRoles={['PRODI_ADMIN']}>
                    <DashboardLayout />
                  </RequireAuth>
                }
              >
                <Route index element={<ProdiDashboard />} />
                <Route
                  path="calendar"
                  element={<ReservationCalendar title="Kalender Ketersediaan Bus" />}
                />
                <Route path="reservations" element={<ProdiReservationsPage />} />
                <Route path="reservations/new" element={<CreateReservationPage />} />
                <Route path="reservations/:id" element={<ProdiReservationDetailPage />} />
                <Route path="participants" element={<ProdiParticipantsPage />} />
                <Route path="history" element={<ProdiHistoryPage />} />
                <Route path="reports" element={<ReportsView title="Laporan Program Studi" />} />
                <Route path="enterprise" element={<EnterpriseHubPage />} />
                <Route path="security" element={<AccountSecurityPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>

              {/* Pengelola Transportasi Routes */}
              <Route
                path="/transport"
                element={
                  <RequireAuth allowedRoles={['TRANSPORT_MANAGER']}>
                    <DashboardLayout />
                  </RequireAuth>
                }
              >
                <Route index element={<TransportDashboard />} />
                <Route path="buses" element={<BusesPage />} />
                <Route path="drivers" element={<DriversPage />} />
                <Route path="reservations" element={<TransportReservationsPage />} />
                <Route
                  path="calendar"
                  element={<ReservationCalendar title="Kalender Operasional Armada" />}
                />
                <Route path="maintenance" element={<MaintenancePage />} />
                <Route path="trips" element={<TripsMonitoringPage />} />
                <Route path="reports" element={<ReportsView title="Laporan Penggunaan Armada" />} />
                <Route path="enterprise" element={<EnterpriseHubPage />} />
                <Route path="security" element={<AccountSecurityPage />} />
              </Route>

              {/* Sopir Routes */}
              <Route
                path="/driver"
                element={
                  <RequireAuth allowedRoles={['DRIVER']}>
                    <DashboardLayout />
                  </RequireAuth>
                }
              >
                <Route index element={<DriverDashboard />} />
                <Route path="assignments" element={<DriverAssignmentsPage />} />
                <Route path="assignments/:id" element={<DriverTripDetailPage />} />
                <Route path="checklist" element={<DriverChecklistPage />} />
                <Route path="history" element={<DriverHistoryPage />} />
                <Route path="security" element={<AccountSecurityPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>

              {/* Error Routes */}
              <Route path="/403" element={<ForbiddenPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
