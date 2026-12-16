
import { API_URL } from '../services/api.js';

export default function BookCover({
  bookId,
  hasCover,
  title,
  className = 'w-32'
}) {
  const shape = `aspect-[2/3] rounded-md ${className}`;

  if (!hasCover) {
    return (
      <div
        role="img"
        aria-label="No cover"
        className={`${shape} grid place-items-center bg-ink/5 text-3xl`}
      >
        📘
      </div>
    );
  }

  return (
    <img
      src={`${API_URL}/api/covers/${bookId}`}
      alt={`Cover of ${title}`}
      loading="lazy"
      className={`${shape} object-cover shadow-sm`}
    />
  );
}
