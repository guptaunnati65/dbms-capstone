import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BookUp, Calendar, UserCheck, BookOpen, CheckCircle2 } from 'lucide-react';
import {
  bookService,
  memberService,
  settingService,
  transactionService,
  getErrorMessage,
} from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import BookCover from '../components/BookCover';
import { formatDate } from '../utils/formatters';

const IssueBookPage = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [books, setBooks] = useState([]);
  const [members, setMembers] = useState([]);
  const [defaultDays, setDefaultDays] = useState(14);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [selectedBookId, setSelectedBookId] = useState(searchParams.get('bookId') || '');
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [borrowDays, setBorrowDays] = useState(14);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [booksRes, membersRes, settingsRes] = await Promise.all([
          bookService.getAll({ availability: 'available', limit: 0 }),
          memberService.getAll({ status: 'active', limit: 0 }),
          settingService.get(),
        ]);
        setBooks(booksRes.books || []);
        setMembers(membersRes.members || []);
        const days = settingsRes.settings?.defaultBorrowDays || 14;
        setDefaultDays(days);
        setBorrowDays(days);
      } catch (err) {
        showToast(getErrorMessage(err, 'Failed to load books or members.'), 'error');
      } finally {
        setLoading(false);
      }
    };
    loadOptions();
  }, [showToast]);

  const computedDueDate = (() => {
    const base = new Date(issueDate);
    if (Number.isNaN(base.getTime())) return null;
    return new Date(base.getTime() + (Number(borrowDays) || defaultDays) * 24 * 60 * 60 * 1000);
  })();

  const selectedBook = books.find((b) => b._id === selectedBookId);
  const selectedMember = members.find((m) => m._id === selectedMemberId);

  const handleIssue = async (e) => {
    e.preventDefault();
    if (!selectedBookId || !selectedMemberId) {
      showToast('Please select both a member and an available book.', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const res = await transactionService.issue({
        bookId: selectedBookId,
        memberId: selectedMemberId,
        issueDate,
        dueDate: computedDueDate?.toISOString(),
        borrowDays: Number(borrowDays),
        notes,
      });
      showToast(res.message || 'Book issued successfully!', 'success');
      navigate('/transactions');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not issue book.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Preparing issue desk..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Issue Book</h1>
        <p className="text-sm text-slate-500">
          Assign an available book copy to an active library member with automatic due-date calculation
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleIssue} className="lg:col-span-7 card-surface p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Select Registered Member *
            </label>
            <select
              required
              value={selectedMemberId}
              onChange={(e) => setSelectedMemberId(e.target.value)}
              className="input-field"
            >
              <option value="">-- Choose an active member --</option>
              {members.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.fullName} ({m.studentId}) — {m.activeBorrows}/{m.maxBorrowLimit} loans
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Select Available Book *
            </label>
            <select
              required
              value={selectedBookId}
              onChange={(e) => setSelectedBookId(e.target.value)}
              className="input-field"
            >
              <option value="">-- Choose an available book --</option>
              {books.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.title} — {b.author} ({b.availableCopies} avail, Shelf {b.shelfLocation})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Issue Date *
              </label>
              <input
                type="date"
                required
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Borrowing Period (Days)
              </label>
              <input
                type="number"
                min="1"
                max="90"
                value={borrowDays}
                onChange={(e) => setBorrowDays(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Desk Notes (Optional)
            </label>
            <textarea
              rows="2"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Condition remarks or special instructions..."
              className="input-field resize-none"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            <BookUp className="w-4 h-4" />
            {submitting ? 'Issuing Book...' : 'Confirm & Issue Book'}
          </button>
        </form>

        {/* Live Summary Preview */}
        <div className="lg:col-span-5 space-y-4">
          <div className="card-surface p-6 space-y-4">
            <h3 className="text-base font-bold text-navy-900">Circulation Summary</h3>

            <div className="p-4 rounded-xl bg-lavender-50 border border-lavender-100 flex items-center gap-3">
              <Calendar className="w-5 h-5 text-lavender-700 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-slate-500">Calculated Due Date</p>
                <p className="text-base font-extrabold text-navy-900">
                  {computedDueDate ? formatDate(computedDueDate) : '—'}
                </p>
              </div>
            </div>

            {selectedMember ? (
              <div className="p-4 rounded-xl border border-lavender-100 space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-lavender-700 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5" /> Borrower
                </p>
                <p className="text-sm font-bold text-navy-900">{selectedMember.fullName}</p>
                <p className="text-xs text-slate-600">
                  {selectedMember.studentId} • {selectedMember.department}
                </p>
                <p className="text-xs text-slate-500">
                  Current Active Loans: {selectedMember.activeBorrows} /{' '}
                  {selectedMember.maxBorrowLimit}
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-dashed border-lavender-200 text-xs text-slate-400">
                Select a member to verify borrowing eligibility.
              </div>
            )}

            {selectedBook ? (
              <div className="p-4 rounded-xl border border-lavender-100 flex items-center gap-3">
                <BookCover
                  coverImage={selectedBook.coverImage}
                  title={selectedBook.title}
                  author={selectedBook.author}
                  className="w-14 h-20"
                  compact
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-lavender-700 flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5" /> Selected Title
                  </p>
                  <p className="text-sm font-bold text-navy-900 truncate">{selectedBook.title}</p>
                  <p className="text-xs text-slate-500">ISBN: {selectedBook.isbn}</p>
                  <p className="text-xs font-semibold text-emerald-700 mt-1 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {selectedBook.availableCopies} copies
                    available (Shelf {selectedBook.shelfLocation})
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-dashed border-lavender-200 text-xs text-slate-400">
                Select an available book from the catalogue.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default IssueBookPage;
