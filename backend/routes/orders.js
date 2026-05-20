const express = require('express');
const router = express.Router();
const Order = require('../models/Order');

// Get orders by user (buyer or seller context)
router.get('/user/:userId', async (req, res) => {
    try {
        const userId = req.params.userId;
        // For a buyer
        const ordersAsBuyer = await Order.find({ buyerId: userId }).populate('listingId');
        // NOTE: To get orders as farmer, we need to populate listingId and filter where farmerId == userId
        res.json({ asBuyer: ordersAsBuyer });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create new order (called when Buyer commits on blockchain)
router.post('/', async (req, res) => {
    try {
        const { buyerId, listingId, quantity, totalPrice, blockchainOrderId } = req.body;
        const order = new Order({ buyerId, listingId, quantity, totalPrice, blockchainOrderId });
        await order.save();
        res.status(201).json(order);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update order status based on blockchain events (Funding, Delivery, Completion)
router.patch('/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true });
        if (!order) return res.status(404).json({ error: 'Order not found' });
        res.json(order);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
