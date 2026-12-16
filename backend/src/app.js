// Hono application: middleware and API routes only (the frontend runs on its own port).
// Kept separate from server.js so the app can be imported without opening a port.
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import { secureHeaders } from 'hono/secure-headers';
import { COVER_MAX_BYTES } from './constants/book.constants.js';
import { requireAuth } from './middleware/auth.middleware.js';
import { auth } from './routes/auth.routes.js';
import { books } from './routes/books.routes.js';
import { covers } from './routes/covers.routes.js';
import { requests } from './routes/requests.routes.js';
import { stats } from './routes/stats.routes.js';
import { cors } from 'hono/cors';

const app = new Hono();

app.use('/api/*', cors({
  origin: (origin) => {
    const allowed =
      origin === 'https://bookswap-frontend.pages.dev' ||
      /^https:\/\/[a-z0-9-]+\.bookswap-frontend\.pages\.dev$/.test(origin);

    return allowed ? origin : '';
  },
  allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  maxAge: 600,
}));

// Global security headers. Allow frontend on another origin to load cover images.
const tooLarge = (c) => c.json({ error: 'The request is too large' }, 413);
const jsonLimit = bodyLimit({ maxSize: 16 * 1024, onError: tooLarge });
const uploadLimit = bodyLimit({ maxSize: COVER_MAX_BYTES + 16 * 1024, onError: tooLarge });

//Browser ne kaha: frontend aur backend different origins hain aur ab humne cross-origin kar diya.
app.use(secureHeaders({
  crossOriginResourcePolicy: 'cross-origin',
}));

app.use('/api/*', (c, next) =>
  (c.req.method === 'POST' && c.req.path === '/api/books' ? uploadLimit : jsonLimit)(c, next),
);

// Register, login, stats and cover images are public; books and requests need a valid token.
app.route('/api/auth', auth);
app.route('/api/stats', stats);
app.route('/api/covers', covers);
app.use('/api/books/*', requireAuth);
app.use('/api/requests/*', requireAuth);
app.route('/api/books', books);
app.route('/api/requests', requests);

// Error ki tafseel server logs mein hoti hai, client ko nahi bheji jati.
app.notFound((c) => c.json({ error: 'Not found' }, 404));
app.onError((error, c) => {
  if (error instanceof HTTPException) return c.json({ error: error.message }, error.status);
  console.error(error);
  return c.json({ error: 'Something went wrong' }, 500);
});

export default app;
