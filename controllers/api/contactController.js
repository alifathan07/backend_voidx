import { prisma } from '../../db.js';

export const createBooking = async (req, res) => {
  try {
    const { name, organization, email, eventDate, message } = req.body;
    if (!name || !email || !eventDate || !message) return res.status(400).json({ message: 'Missing fields' });
    // Find or create a Contact page to attach this booking as a Section of type 'booking'
    let page = await prisma.page.findFirst({ where: { title: { equals: 'Contact', mode: 'insensitive' } } });
    if (!page) {
      page = await prisma.page.create({ data: { title: 'Contact' } });
    }
    const content = { name, organization, email, eventDate, message };
    const booking = await prisma.section.create({ data: { pageId: page.id, title: name, type: 'booking', isNew: false, content } });
    res.status(201).json({ id: booking.id, createdAt: booking.createdAt });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create booking' });
  }
};
