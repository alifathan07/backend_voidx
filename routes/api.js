import { Router } from 'express';
import { pages, pagesFull, pageSections, pageBySlug } from '../controllers/api/pagesControlller.js';
import { eventsList } from '../controllers/api/eventsController.js';
import { galleryList } from '../controllers/api/galleryController.js';

export const apiRoute = Router();

apiRoute.get('/pages', pages);
apiRoute.get('/pages/full', pagesFull);
apiRoute.get('/pages/:slug', pageBySlug);
apiRoute.get('/pages/:identifier/sections', pageSections);
apiRoute.get('/sections', pageSections);
apiRoute.get('/events', eventsList);
apiRoute.get('/gallery', galleryList);
apiRoute.get('/gallery/:sectionId', galleryList);
