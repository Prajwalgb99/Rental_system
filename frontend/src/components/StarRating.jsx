// frontend/src/components/StarRating.jsx
import { Star } from 'lucide-react';
import { useState } from 'react';

export function StarDisplay({ rating, max = 5, size = 16 }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <Star
          key={i}
          size={size}
          className={i < Math.round(rating) ? 'star-filled' : 'star-empty'}
        />
      ))}
    </div>
  );
}

export function StarInput({ value, onChange, max = 5 }) {
  const [hover, setHover] = useState(0);

  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: max }).map((_, i) => {
        const starValue = i + 1;
        return (
          <button
            key={i}
            type="button"
            onClick={() => onChange(starValue)}
            onMouseEnter={() => setHover(starValue)}
            onMouseLeave={() => setHover(0)}
            className="transition-transform hover:scale-110"
          >
            <Star
              size={28}
              className={
                starValue <= (hover || value) ? 'star-filled' : 'star-empty'
              }
            />
          </button>
        );
      })}
      {value > 0 && (
        <span className="ml-2 text-sm text-slate-400">{value} / {max}</span>
      )}
    </div>
  );
}
