import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookmarkCheck, Search, CheckCircle, XCircle, Trash2, Plus } from 'lucide-react';
import { reservationService, bookService, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatDate } from '../utils/formatters';

const ReservationsPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isStaff = user?.role === 'admin' || user?.role === 'librarian';

  const [reservations, setReservations] = useState([]);
  const [unavailableBooks, setUnavailableBooks] = useState([]);
  const [selectedBookId, setSelectedBookId] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  const fetchReservations = useCallback(async () => {
    setLoading(true);
    try {
      const [resList, booksRes] = await Promise.all([
        reservationService.getAll({ status: statusFilter, search: debouncedSearch }),
        bookService.getAll({ availability: 'unavailable', limit: 50 }),
      ]);
      setReservations(resList.reservations || []);
      setUnavailableBooks(booksRes.books || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load reservations.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch, showToast]);

  useEffect(() => {
    fetchReservations();
  }, [fetchReservations]);

  const handleCreateReservation = async (e) => {
    e.preventDefault();
    if (!selectedBookId) return;
    setCreating(true);
    try {
      await reservationService.create({ bookId: selectedBookId });
      showToast('Reservation placed successfully!', 'success');
      setSelectedBookId('');
      fetchReservations();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await reservationService.update(id, { status });
      showToast(`Reservation marked as ${status}.`, 'success');
      fetchReservations();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await reservationService.remove(deleteTarget._id);
      showToast('Reservation deleted.', 'success');
      setDeleteTarget(null);
      fetchReservations();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Reservations</h1>
          <p className="text-sm text-slate-500">
            Track book hold queues, pickup readiness alerts, and reservation history
          </p>
        </div>
      </div>

      {/* Student Quick Reserve Bar */}
      {!isStaff && unavailableBooks.length > 0 && (
        <form
          onSubmit={handleCreateReservation}
          className="card-surface p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
        >
          <select
            value={selectedBookId}
            onChange={(e) => setSelectedBookId(e.target.value)}
            className="input-field flex-1"
          >
            <option value="">Select a checked-out book to reserve...</option>
            {unavailableBooks.map((b) => (
              <option key={b._id} value={b._id}>
                {b.title} — {b.author} (ISBN: {b.isbn})
              </option>
            ))}
          </select>
          <button type="submit" disabled={!selectedBookId || creating} className="btn-lavender">
            <Plus className="w-4 h-4" /> {creating ? 'Reserving...' : 'Place Reservation'}
          </button>
        </form>
      )}

      {/* Search & Filter */}
      <div className="card-surface p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by book title, ISBN, or member..."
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
          <option value="ready">Ready for Pickup</option>
          <option value="fulfilled">Fulfilled</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* List */}
      {loading ? (
        <LoadingSpinner label="Loading reservations..." />
      ) : reservations.length === 0 ? (
        <EmptyState
          icon={BookmarkCheck}
          title="No reservations found"
          description="Checked-out books can be reserved from the Book Catalogue."
          action={
            <Link to="/books" className="btn-secondary">
              Browse Catalogue
            </Link>
          }
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-lavender-50/70 border-b border-lavender-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Book</th>
                  {isStaff && <th className="py-3.5 px-4">Member</th>}
                  <th className="py-3.5 px-4">Requested</th>
                  <th className="py-3.5 px-4">Pickup Expiry</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lavender-50 text-sm">
                {reservations.map((r) => (
                  <tr key={r._id} className="hover:bg-lavender-50/30">
                    <td className="py-3.5 px-4">
                      <Link
                        to={`/books/${r.book?._id}`}
                        className="font-bold text-navy-900 hover:text-lavender-700"
                      >
                        {r.book?.title}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {r.book?.author} • Shelf {r.book?.shelfLocation}
                      </p>
                    </td>
                    {isStaff && (
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-navy-900 text-xs">{r.member?.fullName}</p>
                        <p className="text-[11px] text-slate-500">{r.member?.studentId}</p>
                      </td>
                    )}
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {formatDate(r.requestDate)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {r.expiryDate ? formatDate(r.expiryDate) : 'Awaiting return'}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        {isStaff && r.status === 'pending' && (
                          <button
                            onClick={() => handleStatusChange(r._id, 'ready')}
                            className="px-2.5 py-1.5 rounded-lg bg-lavender-600 text-white text-xs font-semibold hover:bg-lavender-700"
                          >
                            Notify Ready
                          </button>
                        )}
                        {isStaff && r.status === 'ready' && (
                          <button
                            onClick={() => handleStatusChange(r._id, 'fulfilled')}
                            className="p-2 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            title="Mark fulfilled"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}
                        {['pending', 'ready'].includes(r.status) && (
                          <button
                            onClick={() => handleStatusChange(r._id, 'cancelled')}
                            className="p-2 rounded-lg border border-amber-200 text-amber-700 hover:bg-amber-50"
                            title="Cancel reservation"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                        {isStaff && (
                          <button
                            onClick={() => setDeleteTarget(r)}
                            className="p-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                            title="Delete reservation"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Reservation"
        message={`Remove reservation for "${deleteTarget?.book?.title}"?`}
        confirmText="Remove"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default ReservationsPage;
