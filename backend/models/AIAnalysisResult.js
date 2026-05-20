const mongoose = require('mongoose');

const aiAnalysisSchema = new mongoose.Schema({
    listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'CropListing', required: true },
    healthScore: { type: Number },
    yieldEstimate: { type: Number }, // in kg
    suggestedPriceRange: {
        min: { type: Number },
        max: { type: Number }
    },
    aiModelVersion: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('AIAnalysisResult', aiAnalysisSchema);
