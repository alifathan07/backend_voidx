import { prisma } from '../db.js';

async function main() {
  console.log('Running seed script...');

  const pages = [
    {
      title: 'Home',
      sections: [
        {
          title: 'VoidX Ritual',
          type: 'hero',
          content: { text: 'VoidX is a ritual techno project. Welcome to the ceremony.' , subtitle: 'Underground techno and ritual sounds.'},
          author: 'VoidX',
          buttonText: 'See Events',
          buttonLink: '/events'
        },
        {
          title: 'Main Event',
          type: 'events',
          content: { description: 'Our next big event — come lose yourself.' },
          date: new Date().toISOString().slice(0,10),
          time: '23:00 - 06:00',
          location: 'Underground Club',
          image: '',
          buttonText: 'Get Tickets',
          buttonLink: '/events'
        }
      ]
    },
    {
      title: 'Events',
      sections: [
        {
          title: 'Upcoming Events',
          type: 'text',
          content: { text: 'All upcoming events will appear here.' }
        }
      ]
    },
    {
      title: 'Gallery',
      sections: [
        {
          title: 'Photo Gallery',
          type: 'gallery',
          content: { images: [] },
          isNew: true
        }
      ]
    },
    {
      title: 'About',
      sections: [
        {
          title: 'About VoidX',
          type: 'text',
          content: { text: 'VoidX blends techno with ritual performance. Founded to explore collective transcendence through sound.' }
        }
      ]
    },
    {
      title: 'Contact',
      sections: [
        {
          title: 'Contact / Bookings',
          type: 'text',
          content: { text: 'For bookings and press contact: contact@voidx.example' }
        }
      ]
    }
  ];

  for (const p of pages) {
    let page = await prisma.page.findUnique({ where: { title: p.title } });
    if (!page) {
      page = await prisma.page.create({ data: { title: p.title } });
      console.log('Created page', p.title);
    } else {
      console.log('Page exists:', p.title);
    }

    const existingSections = await prisma.section.findMany({ where: { pageId: page.id } });
    if (existingSections.length === 0) {
      for (const s of p.sections) {
        await prisma.section.create({ data: {
          pageId: page.id,
          title: s.title || null,
          type: s.type || 'text',
          isNew: true,
          content: s.content || {},
          image: s.image || null,
          date: s.date || null,
          time: s.time || null,
          location: s.location || null,
          buttonText: s.buttonText || null,
          buttonLink: s.buttonLink || null,
          quote: s.quote || null,
          author: s.author || null
        }});
      }
      console.log('Seeded sections for page', p.title);
    } else {
      console.log('Sections exist for page', p.title, '- skipping');
    }
  }

  console.log('Seed finished.');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
