import { Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { ProtectedRoute, PublicOnlyRoute, SuperAdminRoute } from '@/components/auth/ProtectedRoute'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { PlatformLayout } from '@/components/layout/PlatformLayout'

import LoginPage from '@/pages/auth/LoginPage'
import RegisterPage from '@/pages/auth/RegisterPage'
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage'
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage'
import NotFoundPage from '@/pages/NotFoundPage'
import OrderStubPage from '@/pages/OrderStubPage'

import DashboardHome from '@/pages/dashboard/DashboardHome'
import MenuPage from '@/pages/dashboard/MenuPage'
import TablesPage from '@/pages/dashboard/TablesPage'
import ReservationsPage from '@/pages/dashboard/ReservationsPage'
import OrdersPage from '@/pages/dashboard/OrdersPage'
import KitchenPage from '@/pages/dashboard/KitchenPage'
import BillingPage from '@/pages/dashboard/BillingPage'
import InventoryPage from '@/pages/dashboard/InventoryPage'
import CustomersPage from '@/pages/dashboard/CustomersPage'
import ReportsPage from '@/pages/dashboard/ReportsPage'
import StaffPage from '@/pages/dashboard/StaffPage'
import RolesPage from '@/pages/dashboard/RolesPage'
import AttendancePage from '@/pages/dashboard/AttendancePage'
import SettingsPage from '@/pages/dashboard/SettingsPage'
import ErrorMonitorPage from '@/pages/dashboard/ErrorMonitorPage'
import LinkManagerPage from '@/pages/dashboard/LinkManagerPage'

import PlatformDashboard from '@/pages/platform/PlatformDashboard'
import OrganizationsPage from '@/pages/platform/OrganizationsPage'
import OrganizationDetailPage from '@/pages/platform/OrganizationDetailPage'

function App() {
  return (
    <>
      <Toaster position="bottom-right" richColors closeButton />
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        {/* Public QR-ordering entry point (/order/:qrToken) - no auth required,
            scanned from a table's printed QR code. See TablesPage's QR code
            generation and server/src/services/tableService.ts for the token. */}
        <Route path="/order/:qrToken" element={<OrderStubPage />} />

        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route index element={<DashboardHome />} />
            <Route path="menu" element={<MenuPage />} />
            <Route path="tables" element={<TablesPage />} />
            <Route path="reservations" element={<ReservationsPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="kitchen" element={<KitchenPage />} />
            <Route path="billing" element={<BillingPage />} />
            <Route path="inventory" element={<InventoryPage />} />
            <Route path="customers" element={<CustomersPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="staff" element={<StaffPage />} />
            <Route path="roles" element={<RolesPage />} />
            <Route path="attendance" element={<AttendancePage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="error-monitor" element={<ErrorMonitorPage />} />
            <Route path="links" element={<LinkManagerPage />} />
          </Route>
        </Route>

        {/* Super Admin / Platform area - a super admin has no restaurant
            membership at all, so it gets its own top-level layout and guard
            (SuperAdminRoute), separate from the per-restaurant dashboard shell
            above. See components/layout/PlatformLayout.tsx. */}
        <Route element={<SuperAdminRoute />}>
          <Route path="/platform" element={<PlatformLayout />}>
            <Route index element={<PlatformDashboard />} />
            <Route path="organizations" element={<OrganizationsPage />} />
            <Route path="organizations/:id" element={<OrganizationDetailPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  )
}

export default App
