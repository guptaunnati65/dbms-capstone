import { useCallback, useEffect, useState } from 'react';
import { BookDown, Search, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  transactionService,
  settingService,
  getErrorMessage,
} from '../services/api';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatDate, formatCurrency } from '../utils/formatters';

const ReturnBookPage = () => {
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [activeLoans, setActiveLoans] = useState([]);
  const [finePerDay, setFinePerDay] = useState(1.5);
  const [loading, setLoading] = useState(true);

  const [selectedLoan, setSelectedLoan] = useState(null);
  const [returnDate, setReturnDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [returning, setReturning] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  const loadActiveLoans = useCallback(async () => {
    setLoading(true);
    try {
      const [txRes, settingsRes] = await Promise.all([
        transactionService.getAll({ status: 'active', search: debouncedSearch, limit: 50 }),
        settingService.get(),
      ]);
      setActiveLoans(txRes.transactions || []);
      setFinePerDay(settingsRes.settings?.finePerDay ?? 1.5);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load active borrowings.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, showToast]);

  useEffect(() => {
    loadActiveLoans();
  }, [loadActiveLoans]);

  const estimateOverdue = (dueDateStr, retDateStr) => {
    const due = new Date(dueDateStr);
    const ret = new Date(retDateStr);
    const d1 = new Date(due.getFullYear(), due.getMonth(), due.getDate());
    const d2 = new Date(ret.getFullYear(), ret.getMonth(), ret.getDate());
    const diff = Math.floor((d2 - d1) / (1000 * 60 * 60 * 24));
    if (diff <= 0) return { days: 0, amount: 0 };
    return { days: diff, amount: Number((diff * finePerDay).toFixed(2)) };
  };

  const handleReturn = async (e) => {
    e.preventDefault();
    if (!selectedLoan) return;
    setReturning(true);
    try {
      const res = await transactionService.returnBook({
        transactionId: selectedLoan._id,
        returnDate,
        notes,
      });
      showToast(res.message || 'Book returned successfully!', 'success');
      if (res.promotedReservation) {
        showToast('Pending reservation automatically marked ready for pickup!', 'info');
      }
      setSelectedLoan(null);
      setNotes('');
      loadActiveLoans();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to process return.'), 'error');
    } finally {
      setReturning(false);
    }
  };

  const previewFine = selectedLoan ? estimateOverdue(selectedLoan.dueDate, returnDate) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Return Book</h1>
        <p className="text-sm text-slate-500">
          Record book returns, restore shelf availability, and calculate overdue fines automatically
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Active Borrowings Table */}
        <div className="lg:col-span-7 space-y-4">
          <div className="card-surface p-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-7 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search active loans by book title, ISBN, member name, or student ID..."
              className="input-field pl-10"
            />
          </div>

          {loading ? (
            <LoadingSpinner label="Loading active loans..." />
          ) : activeLoans.length === 0 ? (
            <EmptyState
              icon={BookDown}
              title="No active loans pending return"
              description="All books are currently returned or no loans matched your search."
            />
          ) : (
            <div className="card-surface divide-y divide-lavender-100 overflow-hidden">
              {activeLoans.map((tx) => {
                const isSelected = selectedLoan?._id === tx._id;
                return (
                  <button
                    key={tx._id}
                    type="button"
                    onClick={() => setSelectedLoan(tx)}
                    className={`w-full text-left p-4 flex items-center justify-between gap-4 transition-colors ${
                      isSelected ? 'bg-lavender-100/80' : 'hover:bg-lavender-50/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-navy-900 truncate">{tx.book?.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {tx.member?.fullName} ({tx.member?.studentId})
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Issued {formatDate(tx.issueDate)} • Due {formatDate(tx.dueDate)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <StatusBadge status={tx.status} />
                      <span className="text-[11px] font-semibold text-lavender-700">
                        {isSelected ? 'Selected' : 'Select →'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Return Action Card */}
        <div className="lg:col-span-5">
          <div className="card-surface p-6 sticky top-24">
            <h3 className="text-base font-bold text-navy-900 mb-4">Return Checkout Details</h3>

            {!selectedLoan ? (
              <div className="py-10 text-center text-sm text-slate-400 border border-dashed border-lavender-200 rounded-xl">
                Select an active borrowing from the list to process its return.
              </div>
            ) : (
              <form onSubmit={handleReturn} className="space-y-4">
                <div className="p-4 rounded-xl bg-lavender-50 border border-lavender-100 space-y-1">
                  <p className="text-sm font-bold text-navy-900">{selectedLoan.book?.title}</p>
                  <p className="text-xs text-slate-600">
                    Member: {selectedLoan.member?.fullName} ({selectedLoan.member?.studentId})
                  </p>
                  <p className="text-xs text-slate-500">
                    Due Date: <strong>{formatDate(selectedLoan.dueDate)}</strong>
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Return Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="input-field"
                  />
                </div>

                {previewFine && previewFine.days > 0 ? (
                  <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-rose-800">
                        Overdue Fine: {formatCurrency(previewFine.amount)}
                      </p>
                      <p className="text-xs text-rose-700 mt-0.5">
                        {previewFine.days} day(s) overdue at {formatCurrency(finePerDay)}/day. A
                        fine record will be generated automatically.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Returned on time — no fine
                    applicable.
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Return Notes (Optional)
                  </label>
                  <textarea
                    rows="2"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Book condition notes..."
                    className="input-field resize-none"
                  />
                </div>

                <button type="submit" disabled={returning} className="btn-lavender w-full py-3">
                  <BookDown className="w-4 h-4" />
                  {returning ? 'Recording Return...' : 'Complete Book Return'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReturnBookPage;
