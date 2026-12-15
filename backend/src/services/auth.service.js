// Authentication helpers: password hashing and session token creation.
import { randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import { sign } from 'hono/jwt';

const derive = promisify(scrypt);

// Passwords are stored as salted scrypt hashes ("salt:hash"), never as plain text.
// Pass an existing salt to re-hash a login attempt for comparison.
export async function hashPassword(plain, salt = randomBytes(16).toString('hex')) {
  return `${salt}:${(await derive(plain, salt, 64)).toString('hex')}`;
}

// Signed JWT that expires after 24 hours.
export async function createSession(user) {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24;
  const token = await sign({ sub: user.id, exp }, process.env.JWT_SECRET, 'HS256');
  return { token, user: { id: user.id, name: user.name } };
}
