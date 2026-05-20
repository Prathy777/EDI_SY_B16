const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    walletAddress: { type: String, required: true, unique: true },
    role: { type: String, enum: ['Farmer', 'Buyer', 'Inspector'], required: true },
    name: { type: String, required: true },
    contact: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
