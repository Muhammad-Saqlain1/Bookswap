// Shared HTTP helpers: error helper, Zod validation and common input schemas.
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';

export const fail = (status, message) => {
  throw new HTTPException(status, { message });
};

// Validates input with Zod and returns a 400 for the first problem.
export function parse(schema, data) {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const [issue] = result.error.issues;
  return fail(400, `${issue.path.join('.') || 'body'}: ${issue.message}`);
}

export const body = async (c, schema) => parse(schema, await c.req.json().catch(() => null));
// Reads a multipart/form-data request: validates the text fields with Zod and
// returns them with the uploaded file (or null when no file was sent).
export async function multipart(c, schema, fileField) {
  const { [fileField]: file, ...fields } = await c.req.parseBody().catch(() => ({}));
  return { data: parse(schema, fields), file: file instanceof File && file.size > 0 ? file : null };
}

export const checkbox = z.literal('on').optional().transform((value) => value === 'on');
export const id = z.coerce.number().int().positive().max(2147483647);
