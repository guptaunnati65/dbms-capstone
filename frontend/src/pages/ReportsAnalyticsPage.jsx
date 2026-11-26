import { useEffect, useState } from 'react';
import { Download, BarChart3, AlertTriangle, BookOpen, Receipt } from 'lucide-react';
import {
  dashboardService,
  transactionService,
  fineService,
  getErrorMessage,
} from '../services/api';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { MonthlyIssueChart, CategoryDistributionChart } from '../components/AnalyticsCharts';
import { formatDate, formatCurrency, exportToCSV } from '../utils/formatters';

const ReportsAnalyticsPage = () => {
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadReports = async () => {
      try {
        const [statsRes, analyticsRes] = await Promise.all([
          dashboardService.getStats(),
          dashboardService.getAnalytics(),
        ]);
        setStats(statsRes.stats);
        setAnalytics(analyticsRes.analytics);
      } catch (err) {
        showToast(getErrorMessage(err, 'Failed to load analytics.'), 'error');
      } finally {
        setLoading(false);
      }
    };
    loadReports();
  }, [showToast]);

  const exportAllTransactions = async () => {
    try {
      const res = await transactionService.getAll({ limit: 0 });
      const rows = (res.transactions || []).map((tx) => ({
        Book: tx.book?.title,
        ISBN: tx.book?.isbn,
        Member: tx.member?.fullName,
        StudentID: tx.member?.studentId,
        Issued: formatDate(tx.issueDate),
        Due: formatDate(tx.dueDate),
        Returned: tx.returnDate ? formatDate(tx.returnDate) : '-',
        Status: tx.status,
        FineUSD: tx.fineAmount || 0,
      }));
      exportToCSV(rows, `circulation-report-${new Date().toISOString().slice(0, 10)}.csv`);
      showToast('Circulation report downloaded.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const exportFineReport = async () => {
    try {
      const res = await fineService.getAll({});
      const rows = (res.fines || []).map((f) => ({
        Member: f.member?.fullName,
        StudentID: f.member?.studentId,
        Book: f.book?.title,
        DaysOverdue: f.daysOverdue,
        AmountUSD: f.amount,
        Status: f.status,
        PaidAt: f.paidAt ? formatDate(f.paidAt) : '-',
      }));
      exportToCSV(rows, `fine-report-${new Date().toISOString().slice(0, 10)}.csv`);
      showToast('Fine report downloaded.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Generating analytics & reports..." />;

  const fineMap = Object.fromEntries(
    (analytics?.fineBreakdown || []).map((f) => [f._id, f])
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Reports & Analytics</h1>
          <p className="text-sm text-slate-500">
            Library performance insights, category utilization, and downloadable CSV reports
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button onClick={exportAllTransactions} className="btn-primary">
            <Download className="w-4 h-4" /> Circulation CSV
          </button>
          <button onClick={exportFineReport} className="btn-secondary">
            <Download className="w-4 h-4" /> Fines CSV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Collection Utilization"
          value={
            stats?.totalCopies
              ? `${Math.round(((stats.totalCopies - stats.availableBooks) / stats.totalCopies) * 100)}%`
              : '0%'
          }
          subtitle={`${stats?.issuedBooks ?? 0} of ${stats?.totalCopies ?? 0} copies loaned`}
          icon={BookOpen}
          accent="navy"
        />
        <StatCard
          title="Overdue Loans"
          value={stats?.overdueBooks ?? 0}
          subtitle="Active past-due items"
          icon={AlertTriangle}
          accent="rose"
        />
        <StatCard
          title="Fines Collected"
          value={formatCurrency(fineMap.paid?.total || 0)}
          subtitle={`${fineMap.paid?.count || 0} settled transactions`}
          icon={Receipt}
          accent="emerald"
        />
        <StatCard
          title="Pending Fines"
          value={formatCurrency(fineMap.pending?.total || 0)}
          subtitle={`${fineMap.pending?.count || 0} outstanding fines`}
          icon={BarChart3}
          accent="amber"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MonthlyIssueChart data={analytics?.monthlyStats || []} />
        <CategoryDistributionChart data={analytics?.categoryDistribution || []} />
      </div>

      {/* Overdue Audit Table */}
      <div className="card-surface p-6">
        <h3 className="text-base font-bold text-navy-900 mb-4">Overdue Books Audit Report</h3>
        {(analytics?.overdueNotifications || []).length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">No overdue books to report.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-lavender-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-4">Book</th>
                  <th className="py-2.5 px-3">Borrower</th>
                  <th className="py-2.5 px-3">Contact</th>
                  <th className="py-2.5 px-3">Due Date</th>
                  <th className="py-2.5 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lavender-50 text-sm">
                {analytics.overdueNotifications.map((item) => (
                  <tr key={item._id} className="hover:bg-lavender-50/40">
                    <td className="py-3 pr-4 font-semibold text-navy-900">{item.book?.title}</td>
                    <td className="py-3 px-3 text-xs">
                      <span className="font-semibold text-navy-900">{item.member?.fullName}</span>
                      <span className="block text-slate-500">{item.member?.studentId}</span>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600">{item.member?.email}</td>
                    <td className="py-3 px-3 text-xs font-semibold text-rose-700">
                      {formatDate(item.dueDate)}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <StatusBadge status="overdue" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportsAnalyticsPage;
