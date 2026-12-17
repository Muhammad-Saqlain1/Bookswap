// Book options shown in forms and filters. Keep in sync with the backend
// (backend/src/constants/book.constants.js) and db/schema.sql.
export const GENRES = [
  { value: 'fiction', label: 'Fiction' },
  { value: 'non-fiction', label: 'Non-Fiction' },
  { value: 'mystery', label: 'Mystery' },
  { value: 'Poetry', label: 'Poetry' },
  { value: 'fantasy', label: 'Fantasy' },
  { value: 'biography', label: 'Biography' },
  { value: 'sci-fi', label: 'Sci-Fi' },
];

export const CONDITIONS = [
  { value: 'new', label: 'New' },
  { value: 'like-new', label: 'Like New' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
];

export const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'title_asc', label: 'Title A–Z' },
  { value: 'title_desc', label: 'Title Z–A' },
];

// Turns a stored value such as "like-new" into its label ("Like New").
export const labelOf = (options, value) => options.find((o) => o.value === value)?.label ?? '';
