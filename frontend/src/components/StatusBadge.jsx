const BADGE_STYLES = {
  available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  unavailable: 'bg-rose-50 text-rose-700 border-rose-200',
  issued: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  returned: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  overdue: 'bg-rose-50 text-rose-700 border-rose-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  ready: 'bg-lavender-100 text-lavender-700 border-lavender-300',
  fulfilled: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  expired: 'bg-slate-100 text-slate-500 border-slate-200',
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  waived: 'bg-lavender-50 text-lavender-700 border-lavender-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  inactive: 'bg-slate-100 text-slate-600 border-slate-200',
  suspended: 'bg-rose-50 text-rose-700 border-rose-200',
  admin: 'bg-navy-800 text-white border-navy-800',
  librarian: 'bg-lavender-600 text-white border-lavender-600',
  student: 'bg-lavender-100 text-navy-900 border-lavender-200',
};

const StatusBadge = ({ status, label }) => {
  const key = String(status || '').toLowerCase();
  const style = BADGE_STYLES[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${style}`}
    >
      {label || status}
    </span>
  );
};

export default StatusBadge;
