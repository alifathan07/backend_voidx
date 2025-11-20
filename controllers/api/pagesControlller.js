import { prisma } from "../../db.js";

const sectionOrder = [{ createdAt: 'asc' }, { id: 'asc' }];

export const pages = async (req, res) => {
    try {
        const list = await prisma.page.findMany({
            orderBy: { createdAt: 'asc' },
            select: { title: true, slug: true }
        });
        res.json(list.map(p => ({ title: p.title, path: p.slug })));
    } catch (error) {
        console.error('pages error', error);
        res.status(500).json({ message: 'Failed to fetch pages' });
    }
};

export const pagesFull = async (req, res) => {
    try {
        const data = await prisma.page.findMany({
            orderBy: { createdAt: 'asc' },
            include: { sections: { orderBy: sectionOrder } }
        });
        res.json(data);
    } catch (error) {
        console.error('pagesFull error', error);
        res.status(500).json({ message: 'Failed to fetch pages' });
    }
};

export const pageBySlug = async (req, res) => {
    try {
        const slug = req.params.slug?.toString().toLowerCase();
        if (!slug) return res.status(400).json({ message: 'Slug is required' });

        const page = await prisma.page.findUnique({
            where: { slug },
            include: { sections: { orderBy: sectionOrder } }
        });

        if (!page) return res.status(404).json({ message: 'Page not found' });

        res.json(page);
    } catch (error) {
        console.error('pageBySlug error', error);
        res.status(500).json({ message: 'Failed to fetch page' });
    }
};

export const pageSections = async (req, res) => {
    try {
        const identifier = req.params.identifier;
        const queryPageId = req.query.pageId;
        const querySlug = req.query.slug;

        let pageId = null;

        if (identifier) {
            const maybeId = parseInt(identifier, 10);
            if (!isNaN(maybeId)) {
                pageId = maybeId;
            } else {
                const page = await prisma.page.findUnique({ where: { slug: identifier.toLowerCase() } });
                if (!page) return res.status(404).json({ message: 'Page not found' });
                pageId = page.id;
            }
        } else if (querySlug) {
            const page = await prisma.page.findUnique({ where: { slug: String(querySlug).toLowerCase() } });
            if (!page) return res.status(404).json({ message: 'Page not found' });
            pageId = page.id;
        } else if (queryPageId) {
            const maybeId = parseInt(queryPageId, 10);
            if (!isNaN(maybeId)) pageId = maybeId;
        }

        if (pageId) {
            const sections = await prisma.section.findMany({ where: { pageId }, orderBy: sectionOrder });
            return res.json(sections);
        }

        const sections = await prisma.section.findMany({ orderBy: sectionOrder });
        res.json(sections);
    } catch (error) {
        console.error('pageSections error', error);
        res.status(500).json({ message: 'Failed to fetch sections' });
    }
};
