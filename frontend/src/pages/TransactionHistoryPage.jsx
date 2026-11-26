import { useCallback, useEffect, useState } from 'react';
import { History, Search, Download } from 'lucide-react';
import { transactionService, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatDate, formatCurrency, exportToCSV } from '../utils/formatters';

const TransactionHistoryPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isStaff = user?.role === 'admin' || user?.role === 'librarian';

  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await transactionService.getAll({
        search: debouncedSearch,
        status: statusFilter,
        page,
        limit: 12,
      });
      setTransactions(res.transactions || []);
      setPagination(res.pagination || { total: 0, page: 1, pages: 1 });
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load transactions.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, page, showToast]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const handleExportCSV = async () => {
    setExporting(true);
    try {
      const res = await transactionService.getAll({
        search: debouncedSearch,
        status: statusFilter,
        limit: 0,
      });
      const rows = (res.transactions || []).map((tx) => ({
        TransactionID: tx._id,
        BookTitle: tx.book?.title || 'N/A',
        ISBN: tx.book?.isbn || 'N/A',
        MemberName: tx.member?.fullName || 'N/A',
        StudentID: tx.member?.studentId || 'N/A',
        IssueDate: formatDate(tx.issueDate),
        DueDate: formatDate(tx.dueDate),
        ReturnDate: tx.returnDate ? formatDate(tx.returnDate) : 'Not Returned',
        Status: tx.status,
        FineUSD: tx.fineAmount || 0,
      }));
      exportToCSV(rows, `library-transactions-${new Date().toISOString().slice(0, 10)}.csv`);
      showToast('Transactions exported to CSV!', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to export CSV.'), 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">
            {isStaff ? 'Transaction History' : 'My Borrowing History'}
          </h1>
          <p className="text-sm text-slate-500">
            Complete audit log of issued, returned, and overdue library books
          </p>
        </div>
        <button
          onClick={handleExportCSV}
          disabled={exporting || transactions.length === 0}
          className="btn-secondary"
        >
          <Download className="w-4 h-4" />
          {exporting ? 'Exporting...' : 'Export CSV'}
        </button>
      </div>

      {/* Filters */}
      <div className="card-surface p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by book title, ISBN, member name, or student ID..."
            className="input-field pl-10"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-48"
        >
          <option value="all">All Transactions</option>
          <option value="issued">Currently Issued</option>
          <option value="overdue">Overdue</option>
          <option value="returned">Returned</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner label="Loading transactions..." />
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={History}
          title="No transactions found"
          description="No circulation records match your current search or filter."
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-lavender-50/70 border-b border-lavender-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Book</th>
                  {isStaff && <th className="py-3.5 px-4">Member</th>}
                  <th className="py-3.5 px-4">Issue Date</th>
                  <th className="py-3.5 px-4">Due Date</th>
                  <th className="py-3.5 px-4">Return Date</th>
                  <th className="py-3.5 px-4">Fine</th>
                  <th className="py-3.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lavender-50 text-sm">
                {transactions.map((tx) => (
                  <tr key={tx._id} className="hover:bg-lavender-50/30">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-navy-900">{tx.book?.title || 'Deleted Book'}</p>
                      <p className="text-xs text-slate-500">ISBN: {tx.book?.isbn}</p>
                    </td>
                    {isStaff && (
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-navy-900 text-xs">{tx.member?.fullName}</p>
                        <p className="text-[11px] text-slate-500">{tx.member?.studentId}</p>
                      </td>
                    )}
                    <td className="py-3.5 px-4 text-xs text-slate-600">{formatDate(tx.issueDate)}</td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-navy-900">
                      {formatDate(tx.dueDate)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {tx.returnDate ? formatDate(tx.returnDate) : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-bold">
                      {tx.fineAmount > 0 ? (
                        <span className="text-rose-600">{formatCurrency(tx.fineAmount)}</span>
                      ) : (
                        <span className="text-slate-400">$0.00</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <StatusBadge status={tx.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-lavender-100">
            <Pagination
              page={pagination.page}
              pages={pagination.pages}
              total={pagination.total}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default TransactionHistoryPage;
