const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const asyncHandler = require('../utils/asyncHandler');

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10,
    message: { success: false, message: 'Too many requests from this IP, please try again after 15 minutes' }
});

// Helper to get secret
const getSecret = () => {
    if (!process.env.JWT_SECRET) throw new Error("FATAL: JWT_SECRET is not defined");
    return process.env.JWT_SECRET;
};

// POST /api/auth/signup
router.post('/signup', authLimiter, [
    body('username').notEmpty().withMessage('Username is required').trim().escape(),
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('phone').notEmpty().withMessage('Phone is required').trim().escape()
], asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { username, email, phone, password } = req.body;

    let user = await User.findOne({ email });
    if (user) {
        return res.status(400).json({ success: false, message: 'User already exists with this email' });
    }

    user = new User({
        username,
        email,
        phone,
        password
    });

    await user.save();

    const payload = {
        user: {
            id: user.id
        }
    };

    const token = jwt.sign(payload, getSecret(), { expiresIn: '1h' });
    res.status(201).json({ token, user: { id: user.id, username: user.username, email: user.email } });
}));

// POST /api/auth/login
router.post('/login', authLimiter, [
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required')
], asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    let user = await User.findOne({ email });
    if (!user) {
        return res.status(400).json({ success: false, message: 'Invalid Credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
        return res.status(400).json({ success: false, message: 'Invalid Credentials' });
    }

    const payload = {
        user: {
            id: user.id
        }
    };

    const token = jwt.sign(payload, getSecret(), { expiresIn: '1h' });
    res.json({ token, user: { id: user.id, username: user.username, email: user.email } });
}));

module.exports = router;
