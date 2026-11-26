import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  Eye,
  MapPin,
  Filter,
  ArrowUpDown,
  BookOpen,
} from 'lucide-react';
import { bookService, reservationService, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import BookCover from '../components/BookCover';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';

const BookCataloguePage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const isStaff = user?.role === 'admin' || user?.role === 'librarian';

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState('all');
  const [availability, setAvailability] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    const paramSearch = searchParams.get('search');
    if (paramSearch !== null && paramSearch !== search) {
      setSearch(paramSearch);
    }
  }, [searchParams]);

  const fetchBooks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await bookService.getAll({
        search: debouncedSearch,
        category,
        availability,
        sortBy,
        order,
        page,
        limit: 9,
      });
      setBooks(res.books || []);
      setCategories(res.categories || []);
      setPagination(res.pagination || { total: 0, page: 1, pages: 1 });
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load books.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, availability, sortBy, order, page, showToast]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await bookService.remove(deleteTarget._id);
      showToast(`"${deleteTarget.title}" removed from catalogue.`, 'success');
      setDeleteTarget(null);
      fetchBooks();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleQuickReserve = async (bookId) => {
    try {
      await reservationService.create({ bookId });
      showToast('Book reserved! You will be notified when a copy returns.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Book Catalogue</h1>
          <p className="text-sm text-slate-500">
            Browse, search, and manage the library collection ({pagination.total} titles)
          </p>
        </div>
        {isStaff && (
          <Link to="/books/add" className="btn-primary">
            <Plus className="w-4 h-4" /> Add New Book
          </Link>
        )}
      </div>

      {/* Filters Bar */}
      <div className="card-surface p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
              if (searchParams.has('search')) setSearchParams({});
            }}
            placeholder="Search by title, author, ISBN, or category..."
            className="input-field pl-10"
          />
        </div>

        <div className="lg:col-span-3 relative">
          <Filter className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="input-field pl-10"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            value={availability}
            onChange={(e) => {
              setAvailability(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="all">All Status</option>
            <option value="available">Available Now</option>
            <option value="unavailable">Checked Out</option>
          </select>
        </div>

        <div className="lg:col-span-2 flex items-center gap-1.5">
          <div className="relative flex-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={`${sortBy}:${order}`}
              onChange={(e) => {
                const [f, o] = e.target.value.split(':');
                setSortBy(f);
                setOrder(o);
                setPage(1);
              }}
              className="input-field pl-8 text-xs"
            >
              <option value="createdAt:desc">Newest Added</option>
              <option value="title:asc">Title (A–Z)</option>
              <option value="title:desc">Title (Z–A)</option>
              <option value="publicationYear:desc">Year (Newest)</option>
              <option value="publicationYear:asc">Year (Oldest)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Catalogue Grid */}
      {loading ? (
        <LoadingSpinner label="Searching catalogue..." />
      ) : books.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No matching books found"
          description="Try adjusting your search query, category, or availability filter."
          action={
            <button
              onClick={() => {
                setSearch('');
                setCategory('all');
                setAvailability('all');
                setPage(1);
              }}
              className="btn-secondary"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {books.map((book) => {
              const isAvail = book.availableCopies > 0;
              return (
                <div
                  key={book._id}
                  className="card-surface p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5 hover:border-lavender-300"
                >
                  <div className="flex gap-4">
                    <BookCover
                      coverImage={book.coverImage}
                      title={book.title}
                      author={book.author}
                      className="w-20 h-28"
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-lavender-700 bg-lavender-50 px-2 py-0.5 rounded-md">
                          {book.category}
                        </span>
                        <StatusBadge
                          status={isAvail ? 'available' : 'unavailable'}
                          label={isAvail ? `${book.availableCopies}/${book.totalCopies}` : 'Out'}
                        />
                      </div>
                      <Link
                        to={`/books/${book._id}`}
                        className="block text-base font-bold text-navy-900 hover:text-lavender-700 line-clamp-2 leading-snug"
                      >
                        {book.title}
                      </Link>
                      <p className="text-xs font-medium text-slate-600 truncate">
                        by {book.author} ({book.publicationYear})
                      </p>
                      <p className="text-[11px] text-slate-400">ISBN: {book.isbn}</p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-lavender-600" /> Shelf {book.shelfLocation}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-lavender-100">
                    <Link
                      to={`/books/${book._id}`}
                      className="btn-secondary text-xs px-3 py-2 flex-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> Details
                    </Link>

                    {isStaff ? (
                      <>
                        <Link
                          to={`/books/${book._id}/edit`}
                          className="p-2 rounded-xl border border-lavender-200 text-navy-800 hover:bg-lavender-50 transition-colors"
                          title="Edit book"
                        >
                          <Edit3 className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => setDeleteTarget(book)}
                          className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete book"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      !isAvail &&
                      user?.role === 'student' && (
                        <button
                          onClick={() => handleQuickReserve(book._id)}
                          className="btn-lavender text-xs px-3 py-2 flex-1"
                        >
                          Reserve Book
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination
            page={pagination.page}
            pages={pagination.pages}
            total={pagination.total}
            onPageChange={(p) => setPage(p)}
          />
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Book"
        message={`Are you sure you want to permanently remove "${deleteTarget?.title}" from the catalogue?`}
        confirmText="Delete Book"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default BookCataloguePage;
