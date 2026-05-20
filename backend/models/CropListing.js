const mongoose = require('mongoose');

const cropListingSchema = new mongoose.Schema({
    farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    cropType: { type: String, required: true },
    quantity: { type: Number, required: true }, // in kg
    pricePerUnit: { type: Number, required: true }, // price per kg in INR
    images: [{ type: String }], // IPFS hashes or URLs
    image: { type: String }, // single image URL for quick listings
    ipfsHash: { type: String }, // Metadata hash
    status: { type: String, enum: ['Active', 'SoldOut', 'Inactive'], default: 'Active' },
    blockchainListingId: { type: Number },
    qualityGrade: { type: String },
    healthScore: { type: Number },
    diseaseName: { type: String },
    farmerName: { type: String },
    location: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('CropListing', cropListingSchema);
