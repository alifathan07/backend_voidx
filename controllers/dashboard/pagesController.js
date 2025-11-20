import { prisma } from "../../db.js";
import path from 'path';
import fs from 'fs/promises';
import { processAndStoreImage } from '../../middlewares/upload.js';

const slugify = (value = '') =>
    value
        .toString()
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');

const getUniqueSlug = async (baseSlug, excludeId) => {
    const root = baseSlug || 'page';
    let slug = root;
    let counter = 1;
    // eslint-disable-next-line no-constant-condition
    while (true) {
        const existing = await prisma.page.findUnique({ where: { slug } });
        if (!existing || (excludeId && existing.id === excludeId)) break;
        slug = `${root}-${counter++}`;
    }
    return slug;
};

const ensureGalleryContent = (content) => {
    if (content && typeof content === 'object' && !Array.isArray(content)) {
        const images = Array.isArray(content.images) ? [...content.images] : [];
        const copy = { ...content, images };
        if (copy.description && typeof copy.description !== 'string') {
            delete copy.description;
        }
        return copy;
    }
    return { images: [] };
};

export const createPage = async (req, res) => {
    try {
        const title = req.body.title?.trim() || 'Untitled Page';
        const baseSlug = slugify(title);
        const slug = await getUniqueSlug(baseSlug);
        const page = await prisma.page.create({ data: { title, slug } });
        if (page) {
            // redirect to the dashboard page editor for the new page
            return res.redirect(`/dashboard/pages/${page.id}`);
        }
        return res.status(500).send('Unable to create page');
    } catch (error) {
        console.log(error);
        res.status(500).send(error);
    }
};


export const viewPage = async(req, res) => {
    const page = await prisma.page.findUnique({
        where: {
            id: parseInt(req.params.id)
        },
        include: {
            sections: true

        }
    });
    const latestEvents = await prisma.section.findMany({
        where: {
            pageId: page.id,
            type: "events",
            isNew: true
        },
        orderBy: {
            createdAt: "desc"
        }
    });
    res.render('dashboard/page', {page, latestEvents});

}

export const editSection = async (req, res) => {
  const rawId = req.params.id;
  const id = parseInt(rawId, 10);
  if (!rawId || Number.isNaN(id)) {
    return res.status(400).send('Invalid section id');
  }

  const section = await prisma.section.findUnique({ where: { id } });
  if (!section) return res.status(404).send('Section not found');

  // Normalize date for the edit form: produce YYYY-MM-DD or empty string
  let dateInput = '';
  if (section.date) {
    const d = new Date(section.date);
    if (!isNaN(d.getTime())) dateInput = d.toISOString().slice(0, 10);
  }

  res.render('dashboard/edit-section', { section: { ...section, dateInput } });
};

export const updateSection = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const { title, date, time, location, content, isNew } = req.body;
        const existing = await prisma.section.findUnique({ where: { id } });
        if (!existing) return res.status(404).send('Section not found');

        let nextContent;
        if (existing.type === 'gallery') {
            const base = ensureGalleryContent(existing.content);
            if (typeof content === 'string' && content.trim()) {
                nextContent = { ...base, description: content.trim() };
            } else if (content && typeof content === 'object') {
                nextContent = ensureGalleryContent(content);
            } else {
                nextContent = base;
            }
        } else {
            nextContent = content || '';
        }

        const updated = await prisma.section.update({
            where: { id },
            data: {
                title,
                date: date || null,
                time: time || '',
                location: location || '',
                content: nextContent,
                isNew: isNew === 'true' || isNew === true
            }
        });
        res.redirect(`/dashboard/pages/${updated.pageId}`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Failed to update section');
    }
}

export const deleteSection = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const section = await prisma.section.findUnique({ where: { id } });
        if (!section) return res.status(404).send('Section not found');
        await prisma.section.delete({ where: { id } });
        res.redirect(`/dashboard/pages/${section.pageId}`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Failed to delete section');
    }
}

export const updatePage = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const { title } = req.body;
        if (!title || !title.trim()) {
            return res.status(400).send('Title is required');
        }
        const baseSlug = slugify(title);
        const slug = await getUniqueSlug(baseSlug, id);
        const page = await prisma.page.update({ where: { id }, data: { title: title.trim(), slug } });
        res.redirect(`/dashboard/pages/${page.id}`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Failed to update page');
    }
};


export const addSectionEvents = async (req, res) => {
    try {
        const pageId = parseInt(req.params.id);
        const page = await prisma.page.findUnique({ where: { id: pageId } });
        if (!page) return res.status(404).send('Page not found');

        const {
            title = 'Untitled Event',
            isNew,
            date = '',
            location = '',
            time = '',
            content = ''
        } = req.body;

        const highlight = !(isNew === 'false' || isNew === false);

        await prisma.section.create({
            data: {
                title: title.trim(),
                isNew: highlight,
                type: "events",
                date: date || null,
                location: location || '',
                time: time || '',
                content: content || '',
                image: "",
                buttonText: "",
                buttonLink: "",
                quote: "",
                author: "",
                pageId: page.id
            }
        });

        res.redirect(`/dashboard/pages/${page.id}`);
    } catch (error) {
        console.error('addSectionEvents error', error);
        res.status(500).send('Unable to add event');
    }
};

export const uploadSectionImage = async (req, res) => {
    try {
        if (!req.file) return res.status(400).send('No file uploaded');

        const sectionId = parseInt(req.params.id);
        const section = await prisma.section.findUnique({ where: { id: sectionId } });
        if (!section) return res.status(404).send('Section not found');

        const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
        const info = await processAndStoreImage(req.file.buffer, req.file.originalname, uploadsDir);

        if (section.type === 'gallery') {
            // create gallery image record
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

            // Also keep backward compatibility by appending to section.content.images array
            try {
                const current = ensureGalleryContent(section.content);
                const updatedContent = {
                    ...current,
                    images: [
                        { id: created.id, url: created.url, thumbnail: created.thumbnail || info.thumbnail },
                        ...current.images
                    ]
                };
                await prisma.section.update({
                    where: { id: sectionId },
                    data: { content: updatedContent }
                });
            } catch (e) {
                console.warn('Failed to update section content images:', e.message || e);
            }
        } else {
            // update featured image for other section types
            await prisma.section.update({ where: { id: sectionId }, data: { image: info.url } });
        }

        res.redirect(`/dashboard/sections/edit/${sectionId}`);
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).send('Error uploading image');
    }
};


export const removeSectionImage = async (req, res) => {
    try {
        const sectionId = parseInt(req.params.id);
        const imageUrl = req.body.imageUrl;

        const section = await prisma.section.findUnique({
            where: { id: sectionId }
        });

        if (!section) {
            return res.status(404).send('Section not found');
        }

        if (section.type === 'gallery') {
            // Prefer deleting a GalleryImage record if it exists
            const galleryImg = await prisma.galleryImage.findFirst({ where: { url: imageUrl, sectionId } });
            if (galleryImg) {
                // delete files
                try {
                    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
                    await fs.unlink(path.join(uploadsDir, galleryImg.filename));
                    if (galleryImg.thumbnail) await fs.unlink(path.join(uploadsDir, 'thumbs', path.basename(galleryImg.thumbnail)));
                } catch (e) { /* ignore */ }
                await prisma.galleryImage.delete({ where: { id: galleryImg.id } });
            }

            // Also remove from section.content.images if present
            const current = ensureGalleryContent(section.content);
            const updatedImages = current.images.filter(img => {
                if (typeof img === 'string') return img !== imageUrl;
                return img.url !== imageUrl;
            });
            await prisma.section.update({
                where: { id: sectionId },
                data: {
                    content: { ...current, images: updatedImages },
                    image: section.image === imageUrl ? '' : section.image
                }
            });
        } else {
            // For non-gallery sections, just clear the featured image if it matches
            if (section.image === imageUrl) {
                await prisma.section.update({ where: { id: sectionId }, data: { image: '' } });
            }
        }

        // Redirect back to the edit page
        res.redirect(`/dashboard/sections/edit/${sectionId}`);
    } catch (error) {
        console.error('Error removing image:', error);
        res.status(500).send('Error removing image');
    }
};

export const addSection = async (req, res) => {
    try {
        const pageId = parseInt(req.params.id);
        const page = await prisma.page.findUnique({ where: { id: pageId } });
        if (!page) return res.status(404).send('Page not found');

        const { title, type, content } = req.body;
        const normalizedType = (type || 'hero').toLowerCase();

        let preparedContent;
        if (normalizedType === 'gallery') {
            const base = ensureGalleryContent(null);
            if (typeof content === 'string' && content.trim()) {
                preparedContent = { ...base, description: content.trim() };
            } else if (content && typeof content === 'object') {
                preparedContent = ensureGalleryContent(content);
            } else {
                preparedContent = base;
            }
        } else {
            preparedContent = typeof content === 'string' ? content.trim() : '';
        }

        const section = await prisma.section.create({
            data: {
                title: (title && title.trim()) || 'New Section',
                type: normalizedType,
                content: preparedContent,
                image: '',
                buttonText: '',
                buttonLink: '',
                pageId: page.id
            }
        });
        res.redirect(`/dashboard/pages/${page.id}`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Failed to add section');
    }
}




// export const AddSection = async(req, res) => {
//     try {
//     const page = await prisma.page.findUnique({
//         where: { id: parseInt(req.params.id) }
//         })
//     const section = await prisma.section.create({
//         data: {
//             title: "Voidx",
//             type: "hero",
//             date : "",
//             location : "",
//             time : "",
//             content: "Welcome to Voidx, your ultimate destination for cutting-edge technology and innovation.",
//             image : "",
//             buttonText : "view events",
//             buttonLink : "",
//             quote : "",
//             author : "Test Author",
//             pageId: page.id
//         }
//     });
//     if (section) {
//         res.status(201).send(section);
//     }
//     } catch (error) {
//         console.log('====================================');
//         console.log(error);
//         console.log('====================================');
//     }
    
            

// }

