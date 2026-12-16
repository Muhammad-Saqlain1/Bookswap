import { createHash } from 'node:crypto';
import { COVER_MAX_BYTES } from '../constants/book.constants.js';
import { query, transaction } from '../db/client.js';
import { fail } from '../utils/http.js';
import { detectImageType } from '../utils/image.js';

// 1. Environment variables se Cloudinary ki settings check aur load karne ke liye
const cloudinaryConfig = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;

  // Agar koi bhi Cloudinary credential missing ho to 503 error throw karo
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    fail(503, 'Cloudinary is not configured');
  }

  return {
    cloud: CLOUDINARY_CLOUD_NAME,
    key: CLOUDINARY_API_KEY,
    secret: CLOUDINARY_API_SECRET
  };
};

// 2. Cloudinary API security ke liye SHA-1 signature generate karne ka function
function signature(params, secret) {
  // Tamam parameters ko alphabetically sort karke 'key=value&key2=value2' format banaya ja raha hai
  const payload = Object.keys(params)
    .sort()
    .map(key => `${key}=${params[key]}`)
    .join('&');

  // Payload ke end mein API secret jorr kar SHA-1 hash return kiya ja raha hai
  return createHash('sha1')
    .update(payload + secret)
    .digest('hex');
}

// 3. User ki upload ki hui cover image ko validate aur read karne ka function
async function readCover(file) {
  // Agar user ne koi file nahi di to null return karo
  if (!file) return null;

  // File size check karo ke 1 MB (COVER_MAX_BYTES) se zyada na ho
  if (file.size > COVER_MAX_BYTES) {
    fail(413, 'Cover image must be 1 MB or smaller');
  }

  // File ko binary Buffer mein convert karo
  const data = Buffer.from(await file.arrayBuffer());

  // File ke actual bytes se image format (JPG, PNG, WebP) detect karo
  const contentType = detectImageType(data);
  if (!contentType) {
    fail(400, 'Cover must be JPG, PNG or WebP');
  }

  return { data, contentType };
}

// 4. Image buffer ko Cloudinary par upload karne ka function
async function uploadCover(buffer, publicId) {
  const cfg = cloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000).toString();

  // Cloudinary folder aur file ID ke parameters
  const params = {
    folder: 'bookswap-hub/covers',
    public_id: publicId,
    timestamp
  };

  // Multipart form data tayyar karo image upload karne ke liye
  const form = new FormData();
  form.set('file', new Blob([buffer], { type: 'image/jpeg' }), `${publicId}.jpg`);
  form.set('api_key', cfg.key);
  form.set('timestamp', timestamp);
  form.set('folder', params.folder);
  form.set('public_id', publicId);
  form.set('signature', signature(params, cfg.secret));

  // Cloudinary upload API ko POST request bhejo
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cfg.cloud}/image/upload`,
    { method: 'POST', body: form }
  );

  const result = await response.json();

  // Agar upload fail ho jaye to error throw karo
  if (!response.ok) {
    throw new Error(result.error?.message || 'Cloudinary upload failed');
  }

  // Uploaded image ka secure URL aur public ID return karo
  return { url: result.secure_url, publicId: result.public_id };
}

// 5. Cloudinary se purani cover image delete karne ka function
async function deleteCover(publicId) {
  const cfg = cloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const params = { public_id: publicId, timestamp };

  // Delete request ke liye URL-encoded form body tayyar karo
  const form = new URLSearchParams({
    public_id: publicId,
    timestamp,
    api_key: cfg.key,
    signature: signature(params, cfg.secret)
  });

  // Cloudinary destroy API ko call karo
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cfg.cloud}/image/destroy`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form
    }
  );

  const result = await response.json();

  if (!response.ok || result.result === 'error') {
    throw new Error(result.error?.message || 'Cloudinary delete failed');
  }
}

// 6. Database mein nayi book create karne aur uska cover upload karne ka main function
export async function createBook(userId, book, coverFile) {
  // Pehle image file ko validate aur read karo
  const cover = await readCover(coverFile);

  // Database transaction ke zariye books table mein nayi entry insert karo
  const created = await transaction(async (tx) => {
    const [row] = await tx(
      `INSERT INTO books (owner_id, title, author, description, genre, book_condition, listing_type, students_only)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING id`,
      [
        userId,
        book.title,
        book.author,
        book.description,
        book.genre,
        book.condition,
        book.listingType,
        book.studentsOnly
      ]
    );
    return row;
  });

  // Agar cover image nahi di gayi thi to sirf created book ID return kar do
  if (!cover) return created;

  try {
    // Cover image ko 'book-{id}' ke naam se Cloudinary par upload karo
    const uploaded = await uploadCover(cover.data, `book-${created.id}`);

    // Upload hone ke baad book record mein image ka URL aur public ID update karo
    await query(
      `UPDATE books SET image_url = $1, image_public_id = $2 WHERE id = $3`,
      [uploaded.url, uploaded.publicId, created.id]
    );

    return { ...created, cover_url: uploaded.url };
  } catch (error) {
    // Rollback: Agar image upload fail ho jaye to database se book record bhi delete kar do
    await query('DELETE FROM books WHERE id = $1', [created.id]);
    console.error('Cloudinary upload failed:', error);
    fail(502, 'Book cover upload failed. Check Cloudinary credentials.');
  }
}

// 7. Book ko remove (soft delete) karne aur uski pending requests reject karne ka function
export async function removeBook(userId, bookId) {
  // Sirf us book ka status 'removed' karo jo is user ki ho aur filhal 'available' ho
  const [book] = await query(
    `UPDATE books SET status = 'removed'
     WHERE id = $1 AND owner_id = $2 AND status = 'available'
     RETURNING id, image_public_id`,
    [bookId, userId]
  );

  // Agar book nahi mili ya kisi aur ki hai ya pehle se removed/swapped hai to error do
  if (!book) {
    fail(409, 'Only your available books can be removed');
  }

  // Is book se judi tamam 'pending' swap/borrow requests ko 'rejected' mark kar do
  await query(
    `UPDATE requests SET status = 'rejected'
     WHERE status = 'pending' AND (book_id = $1 OR offered_book_id = $1)`,
    [bookId]
  );

  // Agar book ke sath Cloudinary image lagi thi to usay bhi delete kar do
  if (book.image_public_id) {
    try {
      await deleteCover(book.image_public_id);
    } catch (error) {
      // Image delete fail hone par sirf error log karo, process crash mat karo
      console.error('Cloudinary deletion failed:', error);
    }
  }
}
