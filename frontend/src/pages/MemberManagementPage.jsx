import { useCallback, useEffect, useState } from 'react';
import {
  Search,
  UserPlus,
  Edit3,
  Trash2,
  History,
  X,
  UserX,
  Users,
} from 'lucide-react';
import { memberService, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatDate, formatCurrency } from '../utils/formatters';

const INITIAL_FORM = {
  fullName: '',
  studentId: '',
  email: '',
  phone: '',
  department: 'Computer Science',
  course: '',
  status: 'active',
  maxBorrowLimit: 5,
};

const MemberManagementPage = () => {
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [members, setMembers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);

  const [formModal, setFormModal] = useState({ open: false, mode: 'add', id: null });
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const [historyModal, setHistoryModal] = useState({ open: false, loading: false, data: null });
  const [confirmState, setConfirmState] = useState({ open: false, member: null, deactivate: false });
  const [processingDelete, setProcessingDelete] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await memberService.getAll({
        search: debouncedSearch,
        status: statusFilter,
        page,
        limit: 10,
      });
      setMembers(res.members || []);
      setPagination(res.pagination || { total: 0, page: 1, pages: 1 });
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to fetch members.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, page, showToast]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const openAddModal = () => {
    setForm(INITIAL_FORM);
    setFormModal({ open: true, mode: 'add', id: null });
  };

  const openEditModal = (m) => {
    setForm({
      fullName: m.fullName || '',
      studentId: m.studentId || '',
      email: m.email || '',
      phone: m.phone || '',
      department: m.department || '',
      course: m.course || '',
      status: m.status || 'active',
      maxBorrowLimit: m.maxBorrowLimit || 5,
    });
    setFormModal({ open: true, mode: 'edit', id: m._id });
  };

  const handleSaveMember = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (formModal.mode === 'add') {
        await memberService.create(form);
        showToast('Member registered successfully (default login password: Student@123).', 'success');
      } else {
        await memberService.update(formModal.id, form);
        showToast('Member details updated.', 'success');
      }
      setFormModal({ open: false, mode: 'add', id: null });
      fetchMembers();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const openHistory = async (memberId) => {
    setHistoryModal({ open: true, loading: true, data: null });
    try {
      const res = await memberService.getById(memberId);
      setHistoryModal({ open: true, loading: false, data: res });
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
      setHistoryModal({ open: false, loading: false, data: null });
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmState.member) return;
    setProcessingDelete(true);
    try {
      await memberService.remove(confirmState.member._id, confirmState.deactivate);
      showToast(
        confirmState.deactivate ? 'Member deactivated.' : 'Member deleted.',
        'success'
      );
      setConfirmState({ open: false, member: null, deactivate: false });
      fetchMembers();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setProcessingDelete(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Member Management</h1>
          <p className="text-sm text-slate-500">
            Register students, manage membership statuses, and inspect borrowing history
          </p>
        </div>
        <button onClick={openAddModal} className="btn-primary">
          <UserPlus className="w-4 h-4" /> Register Member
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
            placeholder="Search by full name, student ID, email, or department..."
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
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner label="Loading members..." />
      ) : members.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No members found"
          description="Register a new student member or adjust your search filter."
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-lavender-50/70 border-b border-lavender-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Member</th>
                  <th className="py-3.5 px-4">Student ID</th>
                  <th className="py-3.5 px-4">Academic</th>
                  <th className="py-3.5 px-4">Active Loans</th>
                  <th className="py-3.5 px-4">Pending Fines</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lavender-50 text-sm">
                {members.map((m) => (
                  <tr key={m._id} className="hover:bg-lavender-50/30 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-navy-900">{m.fullName}</p>
                      <p className="text-xs text-slate-500">{m.email}</p>
                      <p className="text-[11px] text-slate-400">{m.phone}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-lavender-700">
                      {m.studentId}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-xs font-semibold text-navy-900">{m.department}</p>
                      <p className="text-xs text-slate-500">{m.course}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-bold text-navy-900">
                      {m.activeBorrows} / {m.maxBorrowLimit}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-bold">
                      <span className={m.pendingFines > 0 ? 'text-rose-600' : 'text-slate-500'}>
                        {formatCurrency(m.pendingFines)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={m.status} />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openHistory(m._id)}
                          className="p-2 rounded-lg border border-lavender-200 text-lavender-700 hover:bg-lavender-50"
                          title="View borrowing history"
                        >
                          <History className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEditModal(m)}
                          className="p-2 rounded-lg border border-lavender-200 text-navy-800 hover:bg-lavender-50"
                          title="Edit member"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {m.status === 'active' && (
                          <button
                            onClick={() =>
                              setConfirmState({ open: true, member: m, deactivate: true })
                            }
                            className="p-2 rounded-lg border border-amber-200 text-amber-600 hover:bg-amber-50"
                            title="Deactivate member"
                          >
                            <UserX className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() =>
                            setConfirmState({ open: true, member: m, deactivate: false })
                          }
                          className="p-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                          title="Delete member"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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

      {/* Add/Edit Member Modal */}
      {formModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-lavender-100 shadow-soft max-w-lg w-full p-6 animate-fade-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-navy-900">
                {formModal.mode === 'add' ? 'Register New Member' : 'Edit Member Details'}
              </h3>
              <button
                onClick={() => setFormModal({ open: false, mode: 'add', id: null })}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMember} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Student ID *
                </label>
                <input
                  type="text"
                  required
                  value={form.studentId}
                  onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                  placeholder="STU-2026-1010"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Phone *</label>
                <input
                  type="text"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Department *
                </label>
                <input
                  type="text"
                  required
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Course *</label>
                <input
                  type="text"
                  required
                  value={form.course}
                  onChange={(e) => setForm({ ...form, course: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="input-field"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Borrow Limit
                </label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={form.maxBorrowLimit}
                  onChange={(e) => setForm({ ...form, maxBorrowLimit: Number(e.target.value) })}
                  className="input-field"
                />
              </div>

              <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormModal({ open: false, mode: 'add', id: null })}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : 'Save Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Individual Borrowing History Modal */}
      {historyModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-lavender-100 shadow-soft max-w-2xl w-full max-h-[85vh] flex flex-col animate-fade-up">
            <div className="p-5 border-b border-lavender-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-navy-900">
                  {historyModal.data?.member?.fullName || 'Member History'}
                </h3>
                <p className="text-xs text-slate-500">
                  {historyModal.data?.member?.studentId} • Registered{' '}
                  {formatDate(historyModal.data?.member?.registrationDate)}
                </p>
              </div>
              <button
                onClick={() => setHistoryModal({ open: false, loading: false, data: null })}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5">
              {historyModal.loading ? (
                <LoadingSpinner label="Loading member history..." />
              ) : (
                <>
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Borrowing Transactions ({historyModal.data?.history?.transactions?.length || 0})
                    </h4>
                    {(historyModal.data?.history?.transactions || []).length === 0 ? (
                      <p className="text-sm text-slate-500">No borrowing history yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {historyModal.data.history.transactions.map((tx) => (
                          <div
                            key={tx._id}
                            className="p-3 rounded-xl bg-lavender-50/60 border border-lavender-100 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-navy-900 truncate">
                                {tx.book?.title}
                              </p>
                              <p className="text-xs text-slate-500">
                                Issued {formatDate(tx.issueDate)} • Due {formatDate(tx.dueDate)}
                                {tx.returnDate && ` • Returned ${formatDate(tx.returnDate)}`}
                              </p>
                            </div>
                            <StatusBadge status={tx.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Fines ({historyModal.data?.history?.fines?.length || 0})
                    </h4>
                    {(historyModal.data?.history?.fines || []).length === 0 ? (
                      <p className="text-sm text-slate-500">No fines recorded.</p>
                    ) : (
                      <div className="space-y-2">
                        {historyModal.data.history.fines.map((f) => (
                          <div
                            key={f._id}
                            className="p-3 rounded-xl bg-slate-50 flex items-center justify-between text-xs"
                          >
                            <span className="font-semibold text-navy-900">
                              {f.book?.title} — {formatCurrency(f.amount)} ({f.daysOverdue}d late)
                            </span>
                            <StatusBadge status={f.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.deactivate ? 'Deactivate Member' : 'Delete Member'}
        message={
          confirmState.deactivate
            ? `Deactivate "${confirmState.member?.fullName}"? They will no longer be able to borrow books.`
            : `Permanently delete "${confirmState.member?.fullName}"?`
        }
        confirmText={confirmState.deactivate ? 'Deactivate' : 'Delete'}
        variant={confirmState.deactivate ? 'primary' : 'danger'}
        loading={processingDelete}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmState({ open: false, member: null, deactivate: false })}
      />
    </div>
  );
};

export default MemberManagementPage;
