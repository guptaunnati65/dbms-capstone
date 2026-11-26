import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  BookCheck,
  BookUp,
  Users,
  AlertTriangle,
  BookmarkCheck,
  Plus,
  ArrowRight,
  BellRing,
} from 'lucide-react';
import { dashboardService, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import BookCover from '../components/BookCover';
import { MonthlyIssueChart, CategoryDistributionChart } from '../components/AnalyticsCharts';
import { formatDate, formatCurrency } from '../utils/formatters';

const AdminDashboard = () => {
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [statsRes, analyticsRes] = await Promise.all([
          dashboardService.getStats(),
          dashboardService.getAnalytics(),
        ]);
        setStats(statsRes.stats);
        setAnalytics(analyticsRes.analytics);
      } catch (err) {
        showToast(getErrorMessage(err, 'Failed to load dashboard data.'), 'error');
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, [showToast]);

  if (loading) return <LoadingSpinner label="Loading Admin Dashboard..." />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-500">
            Complete overview of library inventory, circulation, members, and fines
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/books/add" className="btn-secondary">
            <Plus className="w-4 h-4" /> Add Book
          </Link>
          <Link to="/circulation/issue" className="btn-primary">
            <BookUp className="w-4 h-4" /> Issue Book
          </Link>
        </div>
      </div>

      {/* 6 Required KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          title="Total Books"
          value={stats?.totalBooks ?? 0}
          subtitle={`${stats?.totalCopies ?? 0} total physical copies`}
          icon={BookOpen}
          accent="navy"
        />
        <StatCard
          title="Available Books"
          value={stats?.availableBooks ?? 0}
          subtitle="Copies ready on shelves"
          icon={BookCheck}
          accent="emerald"
        />
        <StatCard
          title="Issued Books"
          value={stats?.issuedBooks ?? 0}
          subtitle="Currently in circulation"
          icon={BookUp}
          accent="indigo"
        />
        <StatCard
          title="Total Members"
          value={stats?.totalMembers ?? 0}
          subtitle="Active registered borrowers"
          icon={Users}
          accent="lavender"
        />
        <StatCard
          title="Overdue Books"
          value={stats?.overdueBooks ?? 0}
          subtitle={`Pending fines: ${formatCurrency(stats?.pendingFinesAmount)}`}
          icon={AlertTriangle}
          accent="rose"
        />
        <StatCard
          title="Pending Reservations"
          value={stats?.pendingReservations ?? 0}
          subtitle="Awaiting return or pickup"
          icon={BookmarkCheck}
          accent="amber"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MonthlyIssueChart data={analytics?.monthlyStats || []} />
        <CategoryDistributionChart data={analytics?.categoryDistribution || []} />
      </div>

      {/* Recent Transactions & Overdue Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card-surface p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-navy-900">Recent Transactions</h3>
            <Link
              to="/transactions"
              className="text-xs font-bold text-lavender-700 hover:underline flex items-center gap-1"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-lavender-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-3">Book</th>
                  <th className="py-2.5 px-3">Member</th>
                  <th className="py-2.5 px-3">Due Date</th>
                  <th className="py-2.5 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lavender-50 text-sm">
                {(analytics?.recentTransactions || []).map((tx) => (
                  <tr key={tx._id} className="hover:bg-lavender-50/40 transition-colors">
                    <td className="py-3 pr-3 font-semibold text-navy-900 max-w-[200px] truncate">
                      {tx.book?.title || 'Deleted Book'}
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      {tx.member?.fullName}
                      <span className="block text-[11px] text-slate-400">{tx.member?.studentId}</span>
                    </td>
                    <td className="py-3 px-3 text-slate-600 text-xs">{formatDate(tx.dueDate)}</td>
                    <td className="py-3 pl-3 text-right">
                      <StatusBadge status={tx.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Overdue Book Notifications */}
        <div className="card-surface p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BellRing className="w-4 h-4 text-rose-500" />
              <h3 className="text-base font-bold text-navy-900">Overdue Notifications</h3>
            </div>
            <Link to="/fines" className="text-xs font-bold text-lavender-700 hover:underline">
              Manage Fines
            </Link>
          </div>

          {(analytics?.overdueNotifications || []).length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No overdue books right now.</p>
          ) : (
            <div className="space-y-3">
              {analytics.overdueNotifications.slice(0, 5).map((item) => (
                <div
                  key={item._id}
                  className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-100 space-y-1"
                >
                  <p className="text-xs font-bold text-navy-900 truncate">{item.book?.title}</p>
                  <p className="text-xs text-slate-600">
                    Borrower: <span className="font-semibold">{item.member?.fullName}</span> (
                    {item.member?.studentId})
                  </p>
                  <p className="text-[11px] font-semibold text-rose-700">
                    Due on {formatDate(item.dueDate)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recently Added Books */}
      <div className="card-surface p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-navy-900">Recently Added Books</h3>
          <Link
            to="/books"
            className="text-xs font-bold text-lavender-700 hover:underline flex items-center gap-1"
          >
            Browse Catalogue <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(analytics?.recentBooks || []).map((book) => (
            <Link
              key={book._id}
              to={`/books/${book._id}`}
              className="flex items-center gap-3.5 p-3 rounded-xl border border-lavender-100 hover:bg-lavender-50/60 transition-colors"
            >
              <BookCover
                coverImage={book.coverImage}
                title={book.title}
                author={book.author}
                className="w-12 h-16"
                compact
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-navy-900 truncate">{book.title}</p>
                <p className="text-xs text-slate-500 truncate">{book.author}</p>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-[11px] font-semibold text-lavender-700">{book.category}</span>
                  <span className="text-[11px] text-slate-400">
                    • {book.availableCopies}/{book.totalCopies} avail
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
