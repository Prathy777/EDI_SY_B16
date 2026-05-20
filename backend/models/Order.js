const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'CropListing', required: true },
    quantity: { type: Number, required: true },
    totalPrice: { type: Number, required: true },
    status: { type: String, enum: ['Pending', 'EscrowFunded', 'Delivered', 'Completed', 'Cancelled'], default: 'Pending' },
    blockchainOrderId: { type: Number }
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
