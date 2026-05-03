// frontend/src/components/Pagination.jsx
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, pages, onPageChange }) {
  if (pages <= 1) return null;

  const getPageNumbers = () => {
    const nums = [];
    const delta = 2;
    const left = Math.max(1, page - delta);
    const right = Math.min(pages, page + delta);

    if (left > 1) { nums.push(1); if (left > 2) nums.push('...'); }
    for (let i = left; i <= right; i++) nums.push(i);
    if (right < pages) { if (right < pages - 1) nums.push('...'); nums.push(pages); }

    return nums;
  };

  return (
    <div className="flex items-center justify-center gap-2 mt-8">
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page === 1}
        className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-400 
                   hover:text-slate-100 hover:border-slate-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
      >
        <ChevronLeft size={16} />
      </button>

      {getPageNumbers().map((num, i) => (
        num === '...' ? (
          <span key={i} className="w-9 h-9 flex items-center justify-center text-slate-500 text-sm">…</span>
        ) : (
          <button
            key={i}
            onClick={() => onPageChange(num)}
            className={`w-9 h-9 rounded-lg text-sm font-medium transition-all
              ${page === num
                ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/30'
                : 'bg-slate-800 border border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-100'
              }`}
          >
            {num}
          </button>
        )
      ))}

      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page === pages}
        className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-400 
                   hover:text-slate-100 hover:border-slate-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
