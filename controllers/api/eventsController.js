import { prisma } from '../../db.js';

export const eventsList = async (req, res) => {
  try {
    const filter = req.query.filter || 'upcoming';
    const now = new Date();
    // Sections of type 'events' store event info (title, date, time, location, content, image)
    const sections = await prisma.section.findMany({ where: { type: 'events' }, orderBy: { createdAt: 'desc' } });
    const events = sections.map((s) => {
      const date = s.date ? new Date(s.date) : null;
      return {
        id: s.id,
        title: s.title || s.bigTitle || '',
        slug: `event-${s.id}`,
        description: typeof s.content === 'string' ? s.content : (s.content || ''),
        date: s.date || null,
        startTime: s.time || null,
        city: s.location || null,
        venue: s.location || null,
        imageUrl: s.image || null,
        ticketUrl: null,
        status: date ? (date >= now ? 'UPCOMING' : 'PAST') : 'UPCOMING'
      };
    });

    let filtered = events;
    if (filter === 'upcoming') filtered = events.filter(e => !e.date || new Date(e.date) >= now);
    if (filter === 'past') filtered = events.filter(e => e.date && new Date(e.date) < now);

    res.json(filtered);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch events' });
  }
};
