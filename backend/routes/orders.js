const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const CropListing = require('../models/CropListing');

// Get all orders (for statistics/governance audit)
router.get('/', async (req, res) => {
    try {
        const orders = await Order.find({})
            .populate('buyerId', 'name walletAddress')
            .populate({
                path: 'listingId',
                populate: { path: 'farmerId', select: 'name walletAddress' }
            });
        res.json(orders);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get orders by user (buyer or seller context)
router.get('/user/:userId', async (req, res) => {
    try {
        const userId = req.params.userId;
        
        // Orders where this user is the buyer
        const ordersAsBuyer = await Order.find({ buyerId: userId })
            .populate('buyerId', 'name walletAddress')
            .populate({
                path: 'listingId',
                populate: { path: 'farmerId', select: 'name walletAddress' }
            });

        // Orders where this user is the farmer/seller
        const farmerListings = await CropListing.find({ farmerId: userId });
        const listingIds = farmerListings.map(l => l._id);
        
        const ordersAsSeller = await Order.find({ listingId: { $in: listingIds } })
            .populate('buyerId', 'name walletAddress')
            .populate({
                path: 'listingId',
                populate: { path: 'farmerId', select: 'name walletAddress' }
            });

        res.json({ asBuyer: ordersAsBuyer, asSeller: ordersAsSeller });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create new order (called when Buyer commits on blockchain)
router.post('/', async (req, res) => {
    try {
        const { buyerId, listingId, quantity, totalPrice, blockchainOrderId } = req.body;
        const order = new Order({ buyerId, listingId, quantity, totalPrice, blockchainOrderId, status: 'Pending' });
        await order.save();

        // Update CropListing stock and status in DB to match contract
        const listing = await CropListing.findById(listingId);
        if (listing) {
            listing.quantity = Math.max(0, listing.quantity - quantity);
            if (listing.quantity === 0) {
                listing.status = 'SoldOut';
            }
            await listing.save();
        }

        const populatedOrder = await order.populate([
            { path: 'buyerId', select: 'name' },
            { path: 'listingId', select: 'cropType pricePerUnit' }
        ]);

        const io = req.app.get('socketio');
        if (io) {
            io.emit('notification', {
                type: 'ORDER_CREATED',
                message: `New order #${order.blockchainOrderId} created for ${populatedOrder.listingId.cropType} (${quantity} kg) by ${populatedOrder.buyerId.name}`,
                order: populatedOrder
            });
        }

        res.status(201).json(order);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update order status based on blockchain events (Funding, Delivery, Completion)
router.patch('/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true })
            .populate('buyerId', 'name')
            .populate({
                path: 'listingId',
                populate: { path: 'farmerId', select: 'name' }
            });

        if (!order) return res.status(404).json({ error: 'Order not found' });

        const io = req.app.get('socketio');
        if (io) {
            let msg = `Order #${order.blockchainOrderId} status updated to ${status}`;
            if (status === 'EscrowFunded') {
                msg = `Escrow funded for Order #${order.blockchainOrderId} (${order.listingId.cropType})`;
            } else if (status === 'Delivered') {
                msg = `Order #${order.blockchainOrderId} marked as Delivered by farmer ${order.listingId.farmerId.name}`;
            } else if (status === 'Completed') {
                msg = `Order #${order.blockchainOrderId} completed! Funds released to ${order.listingId.farmerId.name}`;
            }
            
            io.emit('notification', {
                type: `ORDER_${status.toUpperCase()}`,
                message: msg,
                order
            });
        }

        res.json(order);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
