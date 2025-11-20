// backend/middlewares/upload.js
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import sharp from 'sharp';

const MAX_SIZE = 6 * 1024 * 1024; // 6MB

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: MAX_SIZE },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image uploads are allowed'), false);
    }
    cb(null, true);
  }
});

async function processAndStoreImage(buffer, originalName, destFolder) {
  const id = crypto.randomBytes(12).toString('hex');
  const baseName = `${id}.webp`;
  const thumbName = `${id}_thumb.webp`;

  // ensure folders
  await fs.mkdir(destFolder, { recursive: true });
  const fullPath = path.join(destFolder, baseName);
  const thumbPath = path.join(destFolder, 'thumbs', thumbName);
  await fs.mkdir(path.dirname(thumbPath), { recursive: true });

  // write optimized webp
  const image = sharp(buffer);
  const meta = await image.metadata();
  await image
    .resize({ width: Math.min(meta.width || 2000, 2000) })
    .webp({ quality: 80 })
    .toFile(fullPath);

  // thumbnail
  await sharp(buffer)
    .resize(400, 400, { fit: 'cover' })
    .webp({ quality: 75 })
    .toFile(thumbPath);

  return {
    filename: baseName,
    url: `/uploads/${baseName}`,
    thumbnail: `/uploads/thumbs/${thumbName}`,
    width: meta.width,
    height: meta.height,
    format: 'webp'
  };
}

export { upload, processAndStoreImage };