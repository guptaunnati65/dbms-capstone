import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Clock,
  BookmarkCheck,
  Receipt,
  Sparkles,
  ArrowRight,
  Bell,
} from 'lucide-react';
import {
  dashboardService,
  transactionService,
  reservationService,
  getErrorMessage,
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import BookCover from '../components/BookCover';
import { formatDate, formatCurrency, getDaysRemaining } from '../utils/formatters';

const StudentDashboard = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [recentBooks, setRecentBooks] = useState([]);
  const [activeLoans, setActiveLoans] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStudentPortal = async () => {
      try {
        const [statsRes, analyticsRes, txRes, resList] = await Promise.all([
          dashboardService.getStats(),
          dashboardService.getAnalytics(),
          transactionService.getAll({ status: 'active', limit: 10 }),
          reservationService.getAll(),
        ]);
        setStats(statsRes.stats);
        setRecentBooks(analyticsRes.analytics?.recentBooks || []);
        setActiveLoans(txRes.transactions || []);
        setReservations(resList.reservations || []);
      } catch (err) {
        showToast(getErrorMessage(err, 'Failed to load student dashboard.'), 'error');
      } finally {
        setLoading(false);
      }
    };
    loadStudentPortal();
  }, [showToast]);

  if (loading) return <LoadingSpinner label="Loading Your Library Portal..." />;

  const s = stats?.studentStats || {};
  const readyReservations = reservations.filter((r) => r.status === 'ready');

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-navy-900 via-navy-800 to-lavender-700 text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-soft">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-lavender-200">
            <Sparkles className="w-3.5 h-3.5" /> Student Member Portal •{' '}
            {user?.memberProfile?.studentId || user?.studentId}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">Hello, {user?.name}</h1>
          <p className="text-sm text-lavender-100 mt-1">
            {user?.department} • {user?.course}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/books"
            className="px-4 py-2.5 rounded-xl bg-white text-navy-900 font-bold text-sm hover:bg-lavender-50 transition-colors inline-flex items-center gap-2"
          >
            <BookOpen className="w-4 h-4" /> Browse Books
          </Link>
          <Link
            to="/reservations"
            className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 font-semibold text-sm transition-colors"
          >
            My Reservations
          </Link>
        </div>
      </div>

      {/* Ready-for-pickup Notification */}
      {readyReservations.length > 0 && (
        <div className="p-4 rounded-2xl bg-lavender-100 border border-lavender-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-lavender-600 text-white flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-navy-900">
                Reserved Book Ready for Pickup!
              </p>
              <p className="text-xs text-slate-700 mt-0.5">
                {readyReservations.map((r) => r.book?.title).join(', ')} — please collect from the
                circulation desk before {formatDate(readyReservations[0]?.expiryDate)}.
              </p>
            </div>
          </div>
          <Link to="/reservations" className="btn-lavender text-xs shrink-0">
            View Reservation
          </Link>
        </div>
      )}

      {/* Personal Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Currently Borrowed"
          value={s.myBorrowed ?? 0}
          subtitle="Active books with you"
          icon={BookOpen}
          accent="navy"
        />
        <StatCard
          title="Overdue Books"
          value={s.myOverdue ?? 0}
          subtitle="Return promptly to avoid fines"
          icon={Clock}
          accent={s.myOverdue > 0 ? 'rose' : 'emerald'}
        />
        <StatCard
          title="Active Reservations"
          value={s.myReservations ?? 0}
          subtitle={`${s.myReadyReservations ?? 0} ready for pickup`}
          icon={BookmarkCheck}
          accent="lavender"
        />
        <StatCard
          title="Outstanding Fines"
          value={formatCurrency(s.myPendingFines ?? 0)}
          subtitle="Payable at circulation desk"
          icon={Receipt}
          accent={s.myPendingFines > 0 ? 'amber' : 'emerald'}
        />
      </div>

      {/* Currently Borrowed Books */}
      <div className="card-surface p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-navy-900">Currently Borrowed Books & Due Dates</h3>
          <Link
            to="/transactions"
            className="text-xs font-bold text-lavender-700 hover:underline flex items-center gap-1"
          >
            Borrowing History <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {activeLoans.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-slate-500">You have no books currently checked out.</p>
            <Link to="/books" className="btn-secondary mt-3 inline-flex">
              Find Your Next Read
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-lavender-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-4">Book</th>
                  <th className="py-2.5 px-3">Issued</th>
                  <th className="py-2.5 px-3">Due Date</th>
                  <th className="py-2.5 px-3">Countdown</th>
                  <th className="py-2.5 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lavender-50 text-sm">
                {activeLoans.map((loan) => {
                  const daysLeft = getDaysRemaining(loan.dueDate);
                  return (
                    <tr key={loan._id} className="hover:bg-lavender-50/40">
                      <td className="py-3 pr-4">
                        <Link
                          to={`/books/${loan.book?._id}`}
                          className="font-bold text-navy-900 hover:text-lavender-700"
                        >
                          {loan.book?.title}
                        </Link>
                        <p className="text-xs text-slate-500">{loan.book?.author}</p>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600">
                        {formatDate(loan.issueDate)}
                      </td>
                      <td className="py-3 px-3 text-xs font-semibold text-navy-900">
                        {formatDate(loan.dueDate)}
                      </td>
                      <td className="py-3 px-3 text-xs font-semibold">
                        {daysLeft < 0 ? (
                          <span className="text-rose-600">{Math.abs(daysLeft)} day(s) overdue</span>
                        ) : (
                          <span className="text-emerald-600">{daysLeft} day(s) left</span>
                        )}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <StatusBadge status={loan.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recently Added Books */}
      <div className="card-surface p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-navy-900">New Arrivals in the Library</h3>
          <Link to="/books" className="text-xs font-bold text-lavender-700 hover:underline">
            Browse All
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {recentBooks.slice(0, 6).map((book) => (
            <Link
              key={book._id}
              to={`/books/${book._id}`}
              className="flex items-center gap-3 p-3 rounded-xl border border-lavender-100 hover:bg-lavender-50/60 transition-colors"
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
                <div className="mt-1">
                  <StatusBadge
                    status={book.availableCopies > 0 ? 'available' : 'unavailable'}
                    label={book.availableCopies > 0 ? `${book.availableCopies} Available` : 'Reserve'}
                  />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
