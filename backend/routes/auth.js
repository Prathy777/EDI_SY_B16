const express = require('express');
const router = express.Router();
const User = require('../models/User');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// Standard registration for demo (in production, use wallet signatures)
router.post('/register', async (req, res) => {
    try {
        const { walletAddress, role, name, contact } = req.body;
        let user = await User.findOne({ walletAddress });

        if (user) return res.status(400).json({ error: 'User already exists' });

        user = new User({ walletAddress, role, name, contact });
        await user.save();

        const token = jwt.sign({ id: user._id, role: user.role, walletAddress }, process.env.JWT_SECRET, { expiresIn: '1d' });
        res.status(201).json({ user, token });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/login', async (req, res) => {
    try {
        const { walletAddress } = req.body;
        const user = await User.findOne({ walletAddress });

        if (!user) return res.status(404).json({ error: 'User not found' });

        const token = jwt.sign({ id: user._id, role: user.role, walletAddress }, process.env.JWT_SECRET, { expiresIn: '1d' });
        res.json({ user, token });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get all users (for statistics/governance)
router.get('/users', async (req, res) => {
    try {
        const users = await User.find({}, 'name role walletAddress createdAt');
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
