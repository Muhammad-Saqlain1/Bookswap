// Shrinks a chosen cover photo in the browser before upload, so phone photos
// (often several MB) become a small JPEG that fits the server's 1 MB limit.
const MAX_INPUT_BYTES = 10 * 1024 * 1024;
const MAX_SIDE = 800;

export async function resizeImage(file) {
  if (file.size > MAX_INPUT_BYTES) throw new Error('Choose an image smaller than 10 MB');

  // createImageBitmap rejects for files that are not images.
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('Choose a JPG, PNG or WebP image');
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const context = canvas.getContext('2d');
  // JPEG has no transparency, so flatten transparent PNGs onto white.
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  if (!blob) throw new Error('Could not process the image');
  return blob;
}
