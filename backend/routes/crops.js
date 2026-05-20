const express = require('express');
const router = express.Router();
const CropListing = require('../models/CropListing');

// In production: add authentication middleware

// Get all active crops
router.get('/', async (req, res) => {
    try {
        const crops = await CropListing.find({ status: 'Active' }).populate('farmerId', 'name walletAddress contact');
        res.json(crops);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get single crop by ID
router.get('/:id', async (req, res) => {
    try {
        const crop = await CropListing.findById(req.params.id).populate('farmerId', 'name walletAddress contact');
        if (!crop) return res.status(404).json({ error: 'Crop not found' });
        res.json(crop);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create a new crop listing (typically called after blockchain confirmation)
router.post('/', async (req, res) => {
    try {
        const { 
            farmerId, cropType, quantity, pricePerUnit, images, ipfsHash, 
            blockchainListingId, qualityGrade, healthScore, diseaseName, 
            farmerName, location 
        } = req.body;

        const crop = new CropListing({ 
            farmerId, cropType, quantity, pricePerUnit, images, ipfsHash, 
            blockchainListingId, qualityGrade, healthScore, diseaseName, 
            farmerName, location 
        });
        await crop.save();

        const io = req.app.get('socketio');
        if (io) {
            io.emit('notification', {
                type: 'CROP_LISTED',
                message: `New listing: ${cropType} (${quantity} kg) listed by farmer ${farmerName || 'Unknown'}`,
                crop
            });
        }

        res.status(201).json(crop);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Quick-list: Create a listing directly from Disease Prediction page (no auth/blockchain required)
router.post('/quick-list', async (req, res) => {
    try {
        const { cropType, quantity, pricePerUnit, qualityGrade, healthScore, diseaseName, farmerName, location, image } = req.body;

        if (!cropType || !quantity || !pricePerUnit) {
            return res.status(400).json({ error: 'cropType, quantity, and pricePerUnit are required.' });
        }

        const crop = new CropListing({
            cropType,
            quantity: Number(quantity),
            pricePerUnit: Number(pricePerUnit),
            qualityGrade,
            healthScore: healthScore !== undefined && healthScore !== null ? Number(healthScore) : undefined,
            diseaseName,
            farmerName: farmerName || 'Unknown Farmer',
            location: location || 'India',
            image,
            status: 'Active'
        });
        await crop.save();

        res.status(201).json({ status: 'success', listing: crop });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
