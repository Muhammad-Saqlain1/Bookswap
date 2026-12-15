// Auth middleware: protects routes that need a signed-in user.
import { verify } from 'hono/jwt';
import { fail } from '../utils/http.js';

// Verifies the Bearer token and exposes the user id to route handlers
// through c.get('userId').
export async function requireAuth(c, next) {
  const token = c.req.header('Authorization')?.replace('Bearer ', '');
  const payload = token && (await verify(token, process.env.JWT_SECRET, 'HS256').catch(() => null));
  if (!payload) fail(401, 'Please sign in');
  c.set('userId', payload.sub);
  await next();
}
