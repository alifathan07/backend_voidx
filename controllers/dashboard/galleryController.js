// Dashboard gallery controller for admin CRUD
import { prisma } from '../../db.js';

export const getGallery = async (req, res) => {
  try {
    const gallery = await prisma.galleryItem.findMany({ orderBy: { order: 'asc' } });
    res.json(gallery);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch gallery' });
  }
};

export const uploadGallery = async (req, res) => {
  try {
    // Assume file upload handled by middleware, file info in req.file
    const { caption, altText, order } = req.body;
    const imageUrl = req.file?.path || req.body.imageUrl;
    const item = await prisma.galleryItem.create({
      data: { imageUrl, caption, altText, order: Number(order) || 0 }
    });
    res.status(201).json(item);
  } catch (err) {
    res.status(400).json({ message: 'Failed to upload gallery image' });
  }
};

export const updateGallery = async (req, res) => {
  try {
    const { id } = req.params;
    const item = await prisma.galleryItem.update({ where: { id: Number(id) }, data: req.body });
    res.json(item);
  } catch (err) {
    res.status(400).json({ message: 'Failed to update gallery item' });
  }
};

export const deleteGallery = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.galleryItem.delete({ where: { id: Number(id) } });
    res.status(204).end();
  } catch (err) {
    res.status(400).json({ message: 'Failed to delete gallery item' });
  }
};
