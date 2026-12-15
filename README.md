# BookSwap Hub

Share, lend and exchange books. React + Tailwind frontend (port 5173) and Hono (Node.js) backend (port 3000) run separately, with a Neon PostgreSQL database.
Requires Node 22+ and a Neon database.

## Folder structure

    bookswap-hub/
    ├── frontend/                 React + Vite + Tailwind (port 5173)
    │   ├── index.html
    │   ├── vite.config.js        Dev proxy: /api -> http://localhost:3000
    │   └── src/
    │       ├── main.jsx          React entry
    │       ├── App.jsx           Page selection, session, protected pages
    │       ├── index.css         Tailwind theme and shared styles
    │       ├── pages/            About, Browse, MyShelf (List a Book), Requests, Home
    │       ├── components/       Navbar, AuthForm, BookCover, BookDetails, Pagination
    │       ├── constants/        Genres, conditions and sort options
    │       ├── hooks/            useApi (load data, run actions)
    │       ├── services/         api.js (API client + saved session)
    │       └── utils/            resizeImage (shrinks covers before upload)
    └── backend/                  Hono API (port 3000)
        ├── .env.example
        └── src/
            ├── server.js         Entry point: config check, starts the server
            ├── app.js            Hono app: middleware and routes
            ├── routes/           HTTP endpoints (auth, books, covers, requests, stats)
            ├── middleware/       requireAuth (JWT check)
            ├── services/         Business logic (auth, books + covers, lending/exchange rules)
            ├── constants/        Allowed genres, conditions, cover size limit
            ├── db/               Neon client, schema.sql, setup.js
            └── utils/            Validation, error and image helpers

## Setup

    cd backend
    npm install
    cp .env.example .env     # fill in DATABASE_URL and JWT_SECRET
    npm run db:setup         # create or update tables (run it again after updating the project)

    cd ../frontend
    npm install

## Run (two terminals)

    cd backend  && npm run dev     # API       -> http://localhost:3000
    cd frontend && npm run dev     # React app -> http://localhost:5173

The frontend calls `/api/...` and Vite forwards it to the backend (see `frontend/vite.config.js`).

## Production
- Backend: `cd backend && npm start`
- Frontend: `cd frontend && npm run build`, then host `frontend/dist` on a static host or run `npm run preview`.
  `/api` must be routed to the backend by your host or reverse proxy (`vite preview` already does this using the same proxy setting).

## Book covers
- The "List a Book" form uploads an optional cover (JPG, PNG or WebP). The browser shrinks it to a small JPEG first.
- The server accepts covers up to 1 MB, checks the real file type, and stores the image in the `book_covers` table.
- Covers are served from `GET /api/covers/:bookId` and are public (image tags cannot send a login token).
  Removing a book deletes its cover.

## Rules
- Lending: owner accepts, owner marks it returned. Student-only books are due in 1 year; others have no due date.
- Exchange: requester offers an available book; on accept both are marked exchanged.
- Accepting a request rejects other pending requests for the same books.

## Before production
Add rate limiting on auth, move the token to an HttpOnly cookie, and add tests and migrations.
