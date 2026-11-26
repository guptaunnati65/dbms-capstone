import { ChevronLeft, ChevronRight } from 'lucide-react';

const Pagination = ({ page, pages, total, onPageChange }) => {
  if (!pages || pages <= 1) return null;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4">
      <p className="text-xs font-medium text-slate-500">
        Showing page <span className="font-bold text-navy-900">{page}</span> of{' '}
        <span className="font-bold text-navy-900">{pages}</span> ({total} total records)
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="px-3 py-1.5 rounded-lg border border-lavender-200 bg-white text-sm font-medium text-navy-800 hover:bg-lavender-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
        >
          <ChevronLeft className="w-4 h-4" /> Prev
        </button>
        {Array.from({ length: pages }, (_, i) => i + 1)
          .filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 1)
          .map((p, idx, arr) => (
            <span key={p} className="flex items-center gap-1.5">
              {idx > 0 && arr[idx - 1] !== p - 1 && (
                <span className="text-slate-400 text-xs px-1">...</span>
              )}
              <button
                type="button"
                onClick={() => onPageChange(p)}
                className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                  p === page
                    ? 'bg-navy-800 text-white shadow-sm'
                    : 'bg-white border border-lavender-200 text-slate-700 hover:bg-lavender-50'
                }`}
              >
                {p}
              </button>
            </span>
          ))}
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pages}
          className="px-3 py-1.5 rounded-lg border border-lavender-200 bg-white text-sm font-medium text-navy-800 hover:bg-lavender-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
        >
          Next <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default Pagination;
