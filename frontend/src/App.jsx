import { BrowserRouter, Navigate, Route, Routes, Link, Outlet } from 'react-router-dom';
import { Library } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import LoadingSpinner from './components/LoadingSpinner';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import AdminDashboard from './pages/AdminDashboard';
import LibrarianDashboard from './pages/LibrarianDashboard';
import StudentDashboard from './pages/StudentDashboard';
import BookCataloguePage from './pages/BookCataloguePage';
import BookDetailsPage from './pages/BookDetailsPage';
import AddBookPage from './pages/AddBookPage';
import EditBookPage from './pages/EditBookPage';
import MemberManagementPage from './pages/MemberManagementPage';
import IssueBookPage from './pages/IssueBookPage';
import ReturnBookPage from './pages/ReturnBookPage';
import ReservationsPage from './pages/ReservationsPage';
import FineManagementPage from './pages/FineManagementPage';
import TransactionHistoryPage from './pages/TransactionHistoryPage';
import ReportsAnalyticsPage from './pages/ReportsAnalyticsPage';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';

const AdaptiveCatalogueLayout = () => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <LoadingSpinner fullScreen label="Loading catalogue..." />;
  if (isAuthenticated) return <DashboardLayout />;

  return (
    <div className="min-h-screen bg-[#F6F5FC]">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-lavender-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-navy-800 to-lavender-600 flex items-center justify-center text-white">
              <Library className="w-5 h-5" />
            </div>
            <span className="text-lg font-extrabold text-navy-900">Athenaeum</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/login" className="btn-secondary">
              Sign In
            </Link>
            <Link to="/register" className="btn-lavender">
              Register
            </Link>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
    </div>
  );
};

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* 1–3: Public Pages */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* 7–8: Public or Authenticated Book Catalogue & Details */}
            <Route element={<AdaptiveCatalogueLayout />}>
              <Route path="/books" element={<BookCataloguePage />} />
              <Route path="/books/:id" element={<BookDetailsPage />} />
            </Route>

            {/* 4–6: Role-Specific Dashboards */}
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route element={<DashboardLayout />}>
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
              </Route>
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['librarian']} />}>
              <Route element={<DashboardLayout />}>
                <Route path="/librarian/dashboard" element={<LibrarianDashboard />} />
              </Route>
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['student']} />}>
              <Route element={<DashboardLayout />}>
                <Route path="/student/dashboard" element={<StudentDashboard />} />
              </Route>
            </Route>

            {/* 9–13 & 17: Staff-Only Routes (Admin + Librarian) */}
            <Route element={<ProtectedRoute allowedRoles={['admin', 'librarian']} />}>
              <Route element={<DashboardLayout />}>
                <Route path="/books/add" element={<AddBookPage />} />
                <Route path="/books/:id/edit" element={<EditBookPage />} />
                <Route path="/members" element={<MemberManagementPage />} />
                <Route path="/circulation/issue" element={<IssueBookPage />} />
                <Route path="/circulation/return" element={<ReturnBookPage />} />
                <Route path="/reports" element={<ReportsAnalyticsPage />} />
              </Route>
            </Route>

            {/* 14–16, 18–19: Authenticated Shared Routes (All Roles) */}
            <Route element={<ProtectedRoute allowedRoles={['admin', 'librarian', 'student']} />}>
              <Route element={<DashboardLayout />}>
                <Route path="/reservations" element={<ReservationsPage />} />
                <Route path="/fines" element={<FineManagementPage />} />
                <Route path="/transactions" element={<TransactionHistoryPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
