import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookmarkCheck,
  BookUp,
  Edit3,
  Trash2,
  MapPin,
  Calendar,
  Building2,
  Hash,
  Layers,
} from 'lucide-react';
import { bookService, reservationService, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import BookCover from '../components/BookCover';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatDate } from '../utils/formatters';

const BookDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const isStaff = user?.role === 'admin' || user?.role === 'librarian';

  const [book, setBook] = useState(null);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [reserving, setReserving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadBook = useCallback(async () => {
    setLoading(true);
    try {
      const res = await bookService.getById(id);
      setBook(res.book);
      setMeta(res.meta || {});
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to load book details.'), 'error');
      navigate('/books');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, showToast]);

  useEffect(() => {
    loadBook();
  }, [loadBook]);

  const handleReserve = async () => {
    setReserving(true);
    try {
      await reservationService.create({ bookId: book._id });
      showToast('Book reserved successfully!', 'success');
      loadBook();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setReserving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await bookService.remove(book._id);
      showToast('Book deleted successfully.', 'success');
      navigate('/books');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
      setDeleting(false);
      setConfirmOpen(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading book details..." />;
  if (!book) return null;

  const isAvailable = book.availableCopies > 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link to="/books" className="btn-secondary">
          <ArrowLeft className="w-4 h-4" /> Back to Catalogue
        </Link>

        {isStaff && (
          <div className="flex items-center gap-2.5">
            {isAvailable && (
              <Link to={`/circulation/issue?bookId=${book._id}`} className="btn-primary">
                <BookUp className="w-4 h-4" /> Issue Copy
              </Link>
            )}
            <Link to={`/books/${book._id}/edit`} className="btn-secondary">
              <Edit3 className="w-4 h-4" /> Edit
            </Link>
            <button
              onClick={() => setConfirmOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-sm inline-flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" /> Delete
            </button>
          </div>
        )}
      </div>

      <div className="card-surface p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-4 lg:col-span-3 flex flex-col items-center">
          <BookCover
            coverImage={book.coverImage}
            title={book.title}
            author={book.author}
            className="w-48 h-68 shadow-soft"
          />
          <div className="mt-4 w-full p-3.5 rounded-xl bg-lavender-50 border border-lavender-100 text-center">
            <p className="text-xs font-semibold text-slate-500">Availability</p>
            <p className="text-lg font-extrabold text-navy-900 mt-0.5">
              {book.availableCopies} / {book.totalCopies} Copies
            </p>
            <div className="mt-1.5">
              <StatusBadge
                status={isAvailable ? 'available' : 'unavailable'}
                label={isAvailable ? 'Available on Shelf' : 'Currently Checked Out'}
              />
            </div>
          </div>

          {!isStaff && isAuthenticated && (
            <div className="w-full mt-4">
              {meta.userActiveBorrow ? (
                <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-semibold text-indigo-800 text-center">
                  You currently have this book borrowed (Due {formatDate(meta.userActiveBorrow.dueDate)})
                </div>
              ) : meta.userReservation ? (
                <div className="p-3 rounded-xl bg-lavender-100 border border-lavender-300 text-xs font-semibold text-lavender-900 text-center">
                  Reservation Status: <span className="uppercase">{meta.userReservation.status}</span>
                </div>
              ) : !isAvailable ? (
                <button
                  onClick={handleReserve}
                  disabled={reserving}
                  className="btn-lavender w-full"
                >
                  <BookmarkCheck className="w-4 h-4" />
                  {reserving ? 'Reserving...' : 'Reserve This Book'}
                </button>
              ) : (
                <p className="text-xs text-center text-slate-500 mt-2">
                  Visit shelf <span className="font-bold text-navy-900">{book.shelfLocation}</span>{' '}
                  or request at circulation desk to borrow.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="md:col-span-8 lg:col-span-9 space-y-6">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-lavender-100 text-lavender-800 text-xs font-bold mb-2">
              {book.category}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">{book.title}</h1>
            <p className="text-base font-medium text-slate-600 mt-1">by {book.author}</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-lavender-50/70 border border-lavender-100">
              <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                <Hash className="w-3.5 h-3.5 text-lavender-600" /> ISBN
              </p>
              <p className="text-xs font-bold text-navy-900 mt-1 break-all">{book.isbn}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-lavender-50/70 border border-lavender-100">
              <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-lavender-600" /> Publisher
              </p>
              <p className="text-xs font-bold text-navy-900 mt-1">{book.publisher}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-lavender-50/70 border border-lavender-100">
              <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-lavender-600" /> Published
              </p>
              <p className="text-xs font-bold text-navy-900 mt-1">{book.publicationYear}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-lavender-50/70 border border-lavender-100">
              <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-lavender-600" /> Shelf Location
              </p>
              <p className="text-xs font-bold text-navy-900 mt-1">{book.shelfLocation}</p>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-navy-900 mb-2">Synopsis & Description</h3>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {book.description}
            </p>
          </div>

          <div className="pt-4 border-t border-lavender-100 flex flex-wrap items-center gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-lavender-600" /> Active Reservations:{' '}
              <strong className="text-navy-900">{meta.activeReservationsCount ?? 0}</strong>
            </span>
            <span>Added on {formatDate(book.createdAt)}</span>
          </div>

          {isStaff && meta.recentBorrows?.length > 0 && (
            <div className="pt-4 border-t border-lavender-100">
              <h3 className="text-sm font-bold text-navy-900 mb-3">Recent Circulation Activity</h3>
              <div className="space-y-2">
                {meta.recentBorrows.map((tx) => (
                  <div
                    key={tx._id}
                    className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50"
                  >
                    <span className="font-semibold text-navy-900">
                      {tx.member?.fullName} ({tx.member?.studentId})
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-slate-500">Issued {formatDate(tx.issueDate)}</span>
                      <StatusBadge status={tx.status} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete Book"
        message={`Delete "${book.title}" permanently? This cannot be undone.`}
        confirmText="Delete Book"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};

export default BookDetailsPage;
