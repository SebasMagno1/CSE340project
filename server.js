import 'dotenv/config';

import express from 'express';
import path from 'path';
import session from 'express-session';
import flash from 'connect-flash';
import { fileURLToPath } from 'url';

// Existing routes.
import categoryRoute from './src/routes/categoryRoute.js';
import projectRoute from './src/routes/projectRoute.js';
import organizationRoute from './src/routes/organizationRoute.js';

// Week 05 authentication routes.
import userRoute from './src/routes/userRoute.js';

import { buildHome } from './src/controllers/homeController.js';

import {
    showNewOrganizationForm,
    processNewOrganizationForm,
    showEditOrganizationForm,
    processEditOrganizationForm
} from './src/controllers/organizationController.js';

import {
    showNewProjectForm,
    processNewProjectForm,
    showEditProjectForm,
    processEditProjectForm,
    showAssignCategoriesForm,
    processAssignCategoriesForm
} from './src/controllers/projectController.js';

import {
    showNewCategoryForm,
    processNewCategoryForm,
    showEditCategoryForm,
    processEditCategoryForm
} from './src/controllers/categoryController.js';

const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Trust proxy when deployed behind a hosting provider.
if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
}

// View engine.
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'src', 'views'));

// Static files.
app.use(express.static(path.join(__dirname, 'public')));

// Request body parsing.
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Session configuration.
app.use(session({
    name: 'connect.sid',
    secret: process.env.SESSION_SECRET ||
        'development-only-change-this-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        maxAge: 60 * 60 * 1000,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production'
    }
}));

// Flash messages.
app.use(flash());

// Global template variables.
app.use((req, res, next) => {
    res.locals.messages = req.flash();
    res.locals.currentUser = req.session.user || null;
    res.locals.isLoggedIn = Boolean(req.session.user);

    next();
});

// Home page.
app.get('/', buildHome);

// Organization forms.
app.get('/new-organization', showNewOrganizationForm);
app.post('/new-organization', processNewOrganizationForm);

app.get('/edit-organization/:id', showEditOrganizationForm);
app.post('/edit-organization/:id', processEditOrganizationForm);

// Project forms.
app.get('/new-project', showNewProjectForm);
app.post('/new-project', processNewProjectForm);

app.get('/edit-project/:id', showEditProjectForm);
app.post('/edit-project/:id', processEditProjectForm);

app.get('/assign-categories/:projectId', showAssignCategoriesForm);
app.post('/assign-categories/:projectId', processAssignCategoriesForm);

// Category forms.
app.get('/new-category', showNewCategoryForm);
app.post('/new-category', processNewCategoryForm);

app.get('/edit-category/:id', showEditCategoryForm);
app.post('/edit-category/:id', processEditCategoryForm);

// Existing application routes.
app.use('/organizations', organizationRoute);
app.use('/organization', organizationRoute);

app.use('/projects', projectRoute);
app.use('/project', projectRoute);

app.use('/categories', categoryRoute);
app.use('/category', categoryRoute);

// Week 05 user routes.
app.use('/', userRoute);

// 404 handler.
app.use((req, res) => {
    res.status(404).render('errors/404', {
        title: 'Page Not Found'
    });
});

// General error handler.
app.use((error, req, res, next) => {
    console.error(error);

    if (res.headersSent) {
        return next(error);
    }

    res.status(500).render('errors/500', {
        title: 'Server Error'
    });
});

// Start server.
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});