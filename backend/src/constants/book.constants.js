// Allowed book options. Keep in sync with db/schema.sql and the frontend constants.
export const GENRES = ['fiction', 'non-fiction', 'mystery','sci-fi', 'Poetry', 'fantasy', 'biography'];
export const CONDITIONS = ['new', 'like-new', 'good', 'fair'];

// Cover images are stored in the database, so they are kept small.
export const COVER_MAX_BYTES = 1024 * 1024;
