// Book cover image, or a placeholder when the book has no cover.
// Pass a width class such as "w-32"; the height follows a 2:3 book shape.
export default function BookCover({ bookId, hasCover, title, className = 'w-32' }) {
  const shape = `aspect-[2/3] rounded-md ${className}`;

  if (!hasCover) {
    return (
      <div role="img" aria-label="No cover" className={`${shape} grid place-items-center bg-ink/5 text-3xl`}>
        📘
      </div>
    );
  }
  return <img src={`/api/covers/${bookId}`} alt={`Cover of ${title}`} loading="lazy" className={`${shape} object-cover shadow-sm`} />;
}
