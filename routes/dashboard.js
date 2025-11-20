import express from "express";
import { isLoggedIn } from "../middlewares/auth.js";
import {prisma} from "../db.js";
import { fetchUsers } from "../controllers/dashboard/authController.js";
import {   addSectionEvents, createPage, viewPage, editSection, updateSection, deleteSection, updatePage, addSection, uploadSectionImage, removeSectionImage } from "../controllers/dashboard/pagesController.js";
import { upload } from "../middlewares/upload.js";
// import { viewPage } from "../controllers/api/pagesControlller.js";
export const dashboardRouter = express.Router();
// make session available to all EJS views rendered by this router
dashboardRouter.use((req, res, next) => {
    res.locals.session = req.session;
    next();
});
dashboardRouter.use(isLoggedIn);
dashboardRouter.use("/", async(req, res, next) => {
    const pages = await prisma.page.findMany({
        orderBy: { createdAt: 'asc' },
        include: {
            _count: { select: { sections: true } }
        }
    });
    res.locals.pages = pages;
    res.locals.user = req.session.user;

    next();
});
dashboardRouter.get('/' , (req , res) => {
    res.render("dashboard/index");
});

// pages

dashboardRouter.post('/pages'  , createPage);
dashboardRouter.get('/pages/:id' , viewPage);
dashboardRouter.post('/pages/:id/section/event' , addSectionEvents);
dashboardRouter.post('/pages/:id/section' , addSection);
dashboardRouter.post('/pages/:id/update', updatePage);

// section edit routes
dashboardRouter.get('/sections/edit/:id', editSection);
dashboardRouter.post('/sections/:id/update', updateSection);
dashboardRouter.post('/sections/:id/delete', deleteSection);
dashboardRouter.post('/sections/:id/upload', upload.single('image'), uploadSectionImage);
dashboardRouter.post('/sections/:id/remove-image', removeSectionImage);

dashboardRouter.get("/users", fetchUsers)



