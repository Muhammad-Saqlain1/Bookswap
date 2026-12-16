export default function BookCover({
  coverUrl,
  hasCover,
  title,
  className = 'w-32'
}) {
  const shape = `aspect-[2/3] rounded-md ${className}`;

  if (!hasCover || !coverUrl) {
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
      src={coverUrl}
      alt={`Cover of ${title}`}
      loading="lazy"
      referrerPolicy="no-referrer"
      className={`${shape} object-cover shadow-sm`}
    />
  );
}