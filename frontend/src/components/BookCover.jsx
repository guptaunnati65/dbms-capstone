import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { resolveCoverUrl } from '../utils/formatters';

const BookCover = ({ coverImage, title, author, className = 'w-14 h-20', compact = false }) => {
  const [imgError, setImgError] = useState(false);
  const src = resolveCoverUrl(coverImage);

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={title || 'Book cover'}
        onError={() => setImgError(true)}
        className={`object-cover rounded-xl border border-lavender-100 bg-lavender-50 shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`rounded-xl bg-gradient-to-br from-navy-800 via-navy-700 to-lavender-700 text-white flex flex-col items-center justify-center p-2 text-center border border-lavender-300/30 shrink-0 overflow-hidden ${className}`}
    >
      <BookOpen className={compact ? 'w-4 h-4 text-lavender-200' : 'w-6 h-6 text-lavender-200 mb-1'} />
      {!compact && (
        <>
          <span className="text-[10px] font-semibold leading-tight line-clamp-2 text-white/95">
            {title || 'Untitled'}
          </span>
          {author && (
            <span className="text-[8px] text-lavender-200 truncate w-full mt-0.5">{author}</span>
          )}
        </>
      )}
    </div>
  );
};

export default BookCover;
