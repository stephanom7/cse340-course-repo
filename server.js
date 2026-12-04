import express from 'express';
import session from 'express-session';
import path from 'path';
import { fileURLToPath } from 'url';
import { testConnection } from './src/models/db.js';
import router from './src/controllers/routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'production';

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET || 'cse340-secret-key-2026',
    resave: false,
    saveUninitialized: true,
    cookie: { maxAge: 1000 * 60 * 60 }
}));

// Flash messages middleware
app.use((req, res, next) => {
    if (!req.session.flash) {
        req.session.flash = { success: [], error: [] };
    }
    req.flash = (type, message) => {
        if (!req.session.flash[type]) {
            req.session.flash[type] = [];
        }
        req.session.flash[type].push(message);
    };
    res.locals.flash = {
        success: req.session.flash.success || [],
        error: req.session.flash.error || []
    };
    req.session.flash = { success: [], error: [] };
    next();
});

// Global template variables for authentication and environment
app.use((req, res, next) => {
    res.locals.isLoggedIn = false;
    if (req.session && req.session.user) {
        res.locals.isLoggedIn = true;
    }

    res.locals.user = req.session.user || null;
    res.locals.NODE_ENV = NODE_ENV;
    next();
});

// Use MVC router
app.use('/', router);

// 404 Not Found middleware
app.use((req, res, next) => {
    const err = new Error('Page Not Found');
    err.status = 404;
    next(err);
});

// Global Error Handler (404 & 500)
app.use((err, req, res, next) => {
    console.error(err.stack);
    const status = err.status || 500;
    const template = status === 404 ? '404' : '500';
    res.status(status).render(template, {
        title: status === 404 ? 'Page Not Found' : 'Server Error',
        error: NODE_ENV === 'development' ? err : {}
    });
});

app.listen(PORT, async () => {
    try {
        await testConnection();
        console.log(`Server is running at http://127.0.0.1:${PORT}`);
        console.log(`Environment: ${NODE_ENV}`);
    } catch (error) {
        console.error('Error connecting to the database:', error);
    }
});