const mongoose = require('mongoose');

const inspectionReportSchema = new mongoose.Schema({
    listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'CropListing', required: true },
    inspectorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    qualityGrade: { type: String, required: true }, // A, B, C
    healthScore: { type: Number }, // 1-100
    certificateIpfsHash: { type: String, required: true },
    notes: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('InspectionReport', inspectionReportSchema);
