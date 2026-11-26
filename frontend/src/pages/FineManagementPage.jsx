import { useCallback, useEffect, useState } from 'react';
import { Receipt, Search, CreditCard, Download, CheckCircle2, Ban } from 'lucide-react';
import { fineService, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatDate, formatCurrency, exportToCSV } from '../utils/formatters';

const FineManagementPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isStaff = user?.role === 'admin' || user?.role === 'librarian';

  const [fines, setFines] = useState([]);
  const [summary, setSummary] = useState({
    pendingTotal: 0,
    paidTotal: 0,
    waivedTotal: 0,
    pendingCount: 0,
  });
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [actionTarget, setActionTarget] = useState(null); // { fine, action: 'pay' | 'waive' }
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [processing, setProcessing] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  const fetchFines = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fineService.getAll({ status: statusFilter, search: debouncedSearch });
      setFines(res.fines || []);
      setSummary(
        res.summary || { pendingTotal: 0, paidTotal: 0, waivedTotal: 0, pendingCount: 0 }
      );
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load fines.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch, showToast]);

  useEffect(() => {
    fetchFines();
  }, [fetchFines]);

  const handleProcessFine = async () => {
    if (!actionTarget) return;
    setProcessing(true);
    try {
      await fineService.pay(actionTarget.fine._id, {
        action: actionTarget.action,
        paymentMethod,
      });
      showToast(
        actionTarget.action === 'waive'
          ? 'Fine waived successfully.'
          : 'Fine payment recorded!',
        'success'
      );
      setActionTarget(null);
      fetchFines();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleExportFines = () => {
    const rows = fines.map((f) => ({
      Member: f.member?.fullName,
      StudentID: f.member?.studentId,
      Book: f.book?.title,
      DaysOverdue: f.daysOverdue,
      AmountUSD: f.amount,
      Status: f.status,
      PaymentMethod: f.paymentMethod || '-',
      PaidAt: f.paidAt ? formatDate(f.paidAt) : '-',
    }));
    exportToCSV(rows, `library-fines-${new Date().toISOString().slice(0, 10)}.csv`);
    showToast('Fine report exported to CSV.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Fine Management</h1>
          <p className="text-sm text-slate-500">
            Track overdue late-return assessments, payment status, and fine collection reports
          </p>
        </div>
        {fines.length > 0 && (
          <button onClick={handleExportFines} className="btn-secondary">
            <Download className="w-4 h-4" /> Export Fine Report
          </button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Pending Fines"
          value={formatCurrency(summary.pendingTotal)}
          subtitle={`${summary.pendingCount} unpaid assessment(s)`}
          icon={Receipt}
          accent="rose"
        />
        <StatCard
          title="Collected Fines"
          value={formatCurrency(summary.paidTotal)}
          subtitle="Total settled payments"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Waived Fines"
          value={formatCurrency(summary.waivedTotal)}
          subtitle="Approved administrative waivers"
          icon={Ban}
          accent="lavender"
        />
      </div>

      {/* Filter Bar */}
      <div className="card-surface p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by member name, student ID, or book title..."
            className="input-field pl-10"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field sm:w-48"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="waived">Waived</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner label="Loading fine ledger..." />
      ) : fines.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No fines found"
          description="Great news — there are no fine records matching the current filter."
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-lavender-50/70 border-b border-lavender-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {isStaff && <th className="py-3.5 px-4">Member</th>}
                  <th className="py-3.5 px-4">Book</th>
                  <th className="py-3.5 px-4">Days Late</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Settled Date</th>
                  {isStaff && <th className="py-3.5 px-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-lavender-50 text-sm">
                {fines.map((f) => (
                  <tr key={f._id} className="hover:bg-lavender-50/30">
                    {isStaff && (
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-navy-900 text-xs">{f.member?.fullName}</p>
                        <p className="text-[11px] text-slate-500">{f.member?.studentId}</p>
                      </td>
                    )}
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-navy-900">{f.book?.title}</p>
                      <p className="text-[11px] text-slate-500">{f.notes}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-slate-700">
                      {f.daysOverdue} day(s)
                    </td>
                    <td className="py-3.5 px-4 text-sm font-extrabold text-navy-900">
                      {formatCurrency(f.amount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={f.status} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {f.paidAt ? `${formatDate(f.paidAt)} (${f.paymentMethod})` : 'Unpaid'}
                    </td>
                    {isStaff && (
                      <td className="py-3.5 px-4 text-right">
                        {f.status === 'pending' ? (
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => setActionTarget({ fine: f, action: 'pay' })}
                              className="btn-primary text-xs px-3 py-1.5"
                            >
                              <CreditCard className="w-3.5 h-3.5" /> Record Pay
                            </button>
                            <button
                              onClick={() => setActionTarget({ fine: f, action: 'waive' })}
                              className="btn-secondary text-xs px-3 py-1.5"
                            >
                              Waive
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            By {f.recordedBy?.name || 'Staff'}
                          </span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Payment Method / Confirm Dialog */}
      {actionTarget && actionTarget.action === 'pay' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-lavender-100 shadow-soft max-w-md w-full p-6 space-y-4 animate-fade-up">
            <h3 className="text-lg font-extrabold text-navy-900">Record Fine Payment</h3>
            <p className="text-sm text-slate-600">
              Confirm payment of{' '}
              <strong className="text-navy-900">{formatCurrency(actionTarget.fine.amount)}</strong>{' '}
              from <strong>{actionTarget.fine.member?.fullName}</strong>.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="input-field"
              >
                <option value="cash">Cash</option>
                <option value="card">Debit / Credit Card</option>
                <option value="online">Online / Campus Wallet</option>
              </select>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setActionTarget(null)}
                disabled={processing}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button onClick={handleProcessFine} disabled={processing} className="btn-primary">
                {processing ? 'Recording...' : 'Confirm Payment'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(actionTarget && actionTarget.action === 'waive')}
        title="Waive Fine"
        message={`Waive the ${formatCurrency(actionTarget?.fine?.amount)} fine for ${actionTarget?.fine?.member?.fullName}?`}
        confirmText="Waive Fine"
        variant="primary"
        loading={processing}
        onConfirm={handleProcessFine}
        onCancel={() => setActionTarget(null)}
      />
    </div>
  );
};

export default FineManagementPage;
