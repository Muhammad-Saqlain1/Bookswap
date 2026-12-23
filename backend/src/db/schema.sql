-- Tables: users, books and borrow/exchange requests. Safe to run again.
CREATE TABLE IF NOT EXISTS users (
  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,--new record ka liya automatic new key
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS books (
  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  owner_id INT NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  listing_type TEXT NOT NULL CHECK (listing_type IN ('lend','exchange')),
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','lent','exchanged','removed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS requests (
  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  book_id INT NOT NULL REFERENCES books(id),
  requester_id INT NOT NULL REFERENCES users(id),
  offered_book_id INT REFERENCES books(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected','cancelled','returned')),
  due_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS books_owner_idx ON books(owner_id);--user books query fast karne ke liye index lagaya
CREATE INDEX IF NOT EXISTS books_available_idx ON books(created_at DESC) WHERE status = 'available';-- Kisi ek kitab par kitni requests aayi hain
CREATE INDEX IF NOT EXISTS requests_book_idx ON requests(book_id);-- Kisi user ne kaun-kaun si requets ki book kaliya.
CREATE INDEX IF NOT EXISTS requests_requester_idx ON requests(requester_id);
--duplicate pending book requests par unique index lagaya.
CREATE UNIQUE INDEX IF NOT EXISTS requests_one_pending_idx ON requests(book_id, requester_id) WHERE status = 'pending';
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_student BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE books ADD COLUMN IF NOT EXISTS students_only BOOLEAN NOT NULL DEFAULT false;

-- Book details shown on the Browse and List a Book pages.
-- Nullable so books listed before these columns existed keep working; the API requires them for new books.
-- Keep the allowed values in sync with constants/book.constants.js and the frontend.
ALTER TABLE books ADD COLUMN IF NOT EXISTS genre TEXT
  CHECK (genre IN ('fiction','non-fiction','mystery','Poetry','sci-fi','fantasy','biography'));
ALTER TABLE books ADD COLUMN IF NOT EXISTS book_condition TEXT
  CHECK (book_condition IN ('new','like-new','good','fair'));

-- Cover images live in their own table so book list queries stay light.
CREATE TABLE IF NOT EXISTS book_covers (
  book_id INT PRIMARY KEY REFERENCES books(id) ON DELETE CASCADE,
  content_type TEXT NOT NULL CHECK (content_type IN ('image/jpeg','image/png','image/webp')),
  data BYTEA NOT NULL
);

-- Cloudinary image URL and public ID
ALTER TABLE books
ADD COLUMN IF NOT EXISTS image_url TEXT;

ALTER TABLE books
ADD COLUMN IF NOT EXISTS image_public_id TEXT;