// Public auth routes: registration and login.
import { timingSafeEqual } from 'node:crypto';
import { Hono } from 'hono';
import { z } from 'zod';
import { query } from '../db/client.js';
import { createSession, hashPassword } from '../services/auth.service.js';
import { body, checkbox, fail } from '../utils/http.js';

// Input validation schemas.
const email = z.string().trim().toLowerCase().email().max(254);
const password = z.string().min(8).max(128);
const registration = z.object({ name: z.string().trim().min(2).max(60), email, password, isStudent: checkbox });
const credentials = z.object({ email, password });

export const auth = new Hono()
  // Create an account and sign the user in.
  .post('/register', async (c) => {
    const data = await body(c, registration);
    const [user] = await query(
      `INSERT INTO users (name, email, password_hash, is_student) VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING RETURNING id, name`,
      [data.name, data.email, await hashPassword(data.password), data.isStudent],
    );
    if (!user) fail(409, 'That email is already registered');
    return c.json(await createSession(user), 201);
  })
  // Check credentials and return a session token.
  .post('/login', async (c) => {
    const data = await body(c, credentials);
    const [user] = await query('SELECT id, name, password_hash FROM users WHERE email = $1', [data.email]);
    // A dummy hash keeps timing similar when the email does not exist.
    const stored = user?.password_hash ?? `${'0'.repeat(32)}:${'0'.repeat(128)}`;
    const actual = await hashPassword(data.password, stored.split(':')[0]);
    const matches = timingSafeEqual(Buffer.from(actual), Buffer.from(stored));
    if (!user || !matches) fail(401, 'Wrong email or password');
    return c.json(await createSession(user));
  });
