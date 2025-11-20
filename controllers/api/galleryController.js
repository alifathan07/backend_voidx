import { prisma } from '../../db.js';
import path from 'path';
import fs from 'fs/promises';
import { processAndStoreImage } from '../../middlewares/upload.js';

// GET /api/gallery?limit=24&page=1&sectionId=
export const galleryList = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit || '24'), 100);
    const page = Math.max(parseInt(req.query.page || '1'), 1);
  const sectionId = req.params.sectionId ? parseInt(req.params.sectionId) : (req.query.sectionId ? parseInt(req.query.sectionId) : undefined);

    const where = sectionId ? { sectionId } : {};
    const take = limit;
    const skip = (page - 1) * take;

    const [items, total] = await Promise.all([
      prisma.galleryImage.findMany({ where, orderBy: { createdAt: 'desc' }, take, skip }),
      prisma.galleryImage.count({ where })
    ]);

    res.json({ data: items, meta: { total, page, limit } });
  } catch (err) {
    console.error('galleryList error', err);
    res.status(500).json({ message: 'Failed to fetch gallery' });
  }
};

// POST /api/gallery/:sectionId/upload
export const uploadGalleryImage = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const sectionId = parseInt(req.params.sectionId);
    const section = await prisma.section.findUnique({ where: { id: sectionId } });
    if (!section) return res.status(404).json({ message: 'Section not found' });

    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    const info = await processAndStoreImage(req.file.buffer, req.file.originalname, uploadsDir);

    const created = await prisma.galleryImage.create({
      data: {
        sectionId,
        filename: info.filename,
        url: info.url,
        thumbnail: info.thumbnail,
        width: info.width || null,
        height: info.height || null,
        metadata: { format: info.format }
      }
    });

    // Optionally keep backwards compatibility by appending to section.content.images
    try {
      const current = section.content || {};
      if (typeof current === 'object') {
        const images = Array.isArray(current.images) ? current.images : [];
        await prisma.section.update({ where: { id: sectionId }, data: { content: { ...current, images: [...images, { id: created.id, url: created.url }] } } });
      }
    } catch (e) {
      console.warn('Could not update section content images array:', e.message || e);
    }

    res.status(201).json({ data: created });
  } catch (err) {
    console.error('uploadGalleryImage error', err);
    res.status(500).json({ message: 'Failed uploading image' });
  }
};

// DELETE /api/gallery/:sectionId/:imageId
export const deleteGalleryImage = async (req, res) => {
  try {
    const sectionId = parseInt(req.params.sectionId);
    const imageId = parseInt(req.params.imageId);
    const img = await prisma.galleryImage.findUnique({ where: { id: imageId } });
    if (!img || img.sectionId !== sectionId) return res.status(404).json({ message: 'Image not found' });

    // delete files
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    const filePath = path.join(uploadsDir, img.filename);
    const thumbPath = img.thumbnail ? path.join(uploadsDir, 'thumbs', path.basename(img.thumbnail)) : null;
    try { await fs.unlink(filePath); } catch (e) { /* ignore */ }
    if (thumbPath) try { await fs.unlink(thumbPath); } catch (e) { /* ignore */ }

    await prisma.galleryImage.delete({ where: { id: imageId } });

    // Also remove from section.content.images if present
    const section = await prisma.section.findUnique({ where: { id: sectionId } });
    if (section && section.content && typeof section.content === 'object' && Array.isArray(section.content.images)) {
      const updated = section.content.images.filter(i => i.id !== imageId && i.url !== img.url);
      await prisma.section.update({ where: { id: sectionId }, data: { content: { ...section.content, images: updated } } });
    }

    res.json({ message: 'Deleted' });
  } catch (err) {
    console.error('deleteGalleryImage error', err);
    res.status(500).json({ message: 'Failed to delete image' });
  }
};

// PATCH /api/gallery/:sectionId/:imageId
export const patchGalleryImage = async (req, res) => {
  try {
    const sectionId = parseInt(req.params.sectionId);
    const imageId = parseInt(req.params.imageId);
    const { alt, metadata } = req.body;
    const img = await prisma.galleryImage.findUnique({ where: { id: imageId } });
    if (!img || img.sectionId !== sectionId) return res.status(404).json({ message: 'Image not found' });

    const updated = await prisma.galleryImage.update({ where: { id: imageId }, data: { alt: alt || img.alt, metadata: metadata ? { ...img.metadata, ...metadata } : img.metadata } });
    res.json({ data: updated });
  } catch (err) {
    console.error('patchGalleryImage error', err);
    res.status(500).json({ message: 'Failed to update image metadata' });
  }
};
