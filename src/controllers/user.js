import bcrypt from 'bcrypt';

import {
    createUser,
    authenticateUser,
    getAllUsers
} from '../models/users.js';

// Display registration form.
export function showUserRegistrationForm(req, res) {
    res.render('register', {
        title: 'Create Account',
        errors: [],
        user: {}
    });
}

// Process registration form.
export async function processUserRegistrationForm(req, res, next) {
    const name = req.body.name?.trim();
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    const errors = [];

    if (!name || name.length < 2 || name.length > 100) {
        errors.push('Name must be between 2 and 100 characters.');
    }

    if (
        !email ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
        errors.push('Please enter a valid email address.');
    }

    if (!password || password.length < 8) {
        errors.push('Password must contain at least 8 characters.');
    }

    if (errors.length > 0) {
        return res.status(400).render('register', {
            title: 'Create Account',
            errors,
            user: { name, email }
        });
    }

    try {
        // Encrypt the password.
        const passwordHash = await bcrypt.hash(password, 10);

        // Save the user in the database.
        await createUser(name, email, passwordHash);

        req.flash('success', 'Your account was created successfully.');

        res.redirect('/login');
    } catch (error) {
        if (error.code === '23505') {
            return res.status(400).render('register', {
                title: 'Create Account',
                errors: ['This email address is already registered.'],
                user: { name, email }
            });
        }

        next(error);
    }
}

// Display login form.
export function showLoginForm(req, res) {
    res.render('login', {
        title: 'Login',
        loggedOut: req.query.loggedout === 'true'
    });
}

// Process login form.
export async function processLoginForm(req, res, next) {
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    if (!email || !password) {
        req.flash('error', 'Enter your email and password.');
        return res.redirect('/login');
    }

    try {
        const user = await authenticateUser(email, password);

        if (!user) {
            req.flash('error', 'Invalid email or password.');
            return res.redirect('/login');
        }

        // Save safe user information in the session.
        req.session.user = user;

        req.flash('success', `Welcome, ${user.name}!`);

        res.redirect('/dashboard');
    } catch (error) {
        next(error);
    }
}

// Log out the current user.
export function processLogout(req, res, next) {
    req.session.destroy((error) => {
        if (error) {
            return next(error);
        }

        res.clearCookie('connect.sid');

        res.redirect('/login?loggedout=true');
    });
}

// Middleware: user must be logged in.
export function requireLogin(req, res, next) {
    if (!req.session.user) {
        req.flash('error', 'Please log in to access that page.');
        return res.redirect('/login');
    }

    next();
}

// Middleware: user must have the required role.
export function requireRole(role) {
    return function (req, res, next) {
        if (!req.session.user) {
            req.flash('error', 'Please log in first.');
            return res.redirect('/login');
        }

        if (req.session.user.role_name !== role) {
            req.flash('error', 'You do not have permission to access that page.');
            return res.redirect('/dashboard');
        }

        next();
    };
}

// Display dashboard.
export function showDashboard(req, res) {
    res.render('dashboard', {
        title: 'Dashboard',
        user: req.session.user
    });
}

// Display registered users. Admin only.
export async function showUsers(req, res, next) {
    try {
        const users = await getAllUsers();

        res.render('users', {
            title: 'Registered Users',
            users
        });
    } catch (error) {
        next(error);
    }
}