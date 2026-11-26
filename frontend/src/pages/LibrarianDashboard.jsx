import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  BookCheck,
  BookUp,
  BookDown,
  Users,
  AlertTriangle,
  BookmarkCheck,
  Plus,
  BellRing,
} from 'lucide-react';
import { dashboardService, reservationService, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { MonthlyIssueChart, CategoryDistributionChart } from '../components/AnalyticsCharts';
import { formatDate } from '../utils/formatters';

const LibrarianDashboard = () => {
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [statsRes, analyticsRes, resList] = await Promise.all([
        dashboardService.getStats(),
        dashboardService.getAnalytics(),
        reservationService.getAll({ status: 'pending' }),
      ]);
      setStats(statsRes.stats);
      setAnalytics(analyticsRes.analytics);
      setReservations(resList.reservations || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load librarian workspace.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleMarkReady = async (id) => {
    try {
      await reservationService.update(id, { status: 'ready' });
      showToast('Reservation marked ready and member notified.', 'success');
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading Librarian Desk..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Librarian Circulation Desk</h1>
          <p className="text-sm text-slate-500">
            Manage daily book issues, returns, due dates, and member reservations
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/circulation/issue" className="btn-primary">
            <BookUp className="w-4 h-4" /> Issue Book
          </Link>
          <Link to="/circulation/return" className="btn-lavender">
            <BookDown className="w-4 h-4" /> Return Book
          </Link>
          <Link to="/books/add" className="btn-secondary">
            <Plus className="w-4 h-4" /> Add Book
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard title="Total Books" value={stats?.totalBooks ?? 0} subtitle={`${stats?.totalCopies ?? 0} copies`} icon={BookOpen} accent="navy" />
        <StatCard title="Available Books" value={stats?.availableBooks ?? 0} subtitle="On shelf" icon={BookCheck} accent="emerald" />
        <StatCard title="Issued Books" value={stats?.issuedBooks ?? 0} subtitle="Active loans" icon={BookUp} accent="indigo" />
        <StatCard title="Total Members" value={stats?.totalMembers ?? 0} subtitle="Registered borrowers" icon={Users} accent="lavender" />
        <StatCard title="Overdue Books" value={stats?.overdueBooks ?? 0} subtitle="Require follow-up" icon={AlertTriangle} accent="rose" />
        <StatCard title="Pending Reservations" value={stats?.pendingReservations ?? 0} subtitle="Queue requests" icon={BookmarkCheck} accent="amber" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MonthlyIssueChart data={analytics?.monthlyStats || []} />
        <CategoryDistributionChart data={analytics?.categoryDistribution || []} />
      </div>

      {/* Pending Reservations Queue & Overdue Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-surface p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-navy-900">Pending Reservation Queue</h3>
            <Link to="/reservations" className="text-xs font-bold text-lavender-700 hover:underline">
              Manage All
            </Link>
          </div>
          {reservations.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No pending reservations.</p>
          ) : (
            <div className="space-y-3">
              {reservations.slice(0, 5).map((r) => (
                <div
                  key={r._id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-lavender-50/70 border border-lavender-100"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-navy-900 truncate">{r.book?.title}</p>
                    <p className="text-xs text-slate-600">
                      {r.member?.fullName} ({r.member?.studentId}) • {formatDate(r.requestDate)}
                    </p>
                  </div>
                  <button
                    onClick={() => handleMarkReady(r._id)}
                    disabled={(r.book?.availableCopies || 0) < 1}
                    title={
                      (r.book?.availableCopies || 0) < 1
                        ? 'Book has 0 available copies'
                        : 'Notify member book is ready'
                    }
                    className="btn-lavender text-xs px-3 py-1.5 shrink-0"
                  >
                    Mark Ready
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card-surface p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BellRing className="w-4 h-4 text-rose-500" />
              <h3 className="text-base font-bold text-navy-900">Due & Overdue Tracking</h3>
            </div>
            <Link to="/circulation/return" className="text-xs font-bold text-lavender-700 hover:underline">
              Process Return
            </Link>
          </div>
          {(analytics?.overdueNotifications || []).length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">All loans are on schedule.</p>
          ) : (
            <div className="space-y-3">
              {analytics.overdueNotifications.slice(0, 5).map((tx) => (
                <div
                  key={tx._id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-rose-50/60 border border-rose-100"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-navy-900 truncate">{tx.book?.title}</p>
                    <p className="text-xs text-slate-600">
                      {tx.member?.fullName} • Due {formatDate(tx.dueDate)}
                    </p>
                  </div>
                  <StatusBadge status="overdue" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LibrarianDashboard;
