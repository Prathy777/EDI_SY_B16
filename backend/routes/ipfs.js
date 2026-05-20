const express = require('express');
const router = express.Router();
const multer = require('multer');
const { uploadFileToIPFS, uploadJSONToIPFS } = require('../utils/ipfs');

const upload = multer();

// Upload image/file to IPFS
router.post('/upload-file', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }
        const cid = await uploadFileToIPFS(req.file.buffer, req.file.originalname);
        res.json({ cid, url: `http://localhost:5001/ipfs/${cid}` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Upload JSON to IPFS
router.post('/upload-json', async (req, res) => {
    try {
        const cid = await uploadJSONToIPFS(req.body);
        res.json({ cid, url: `http://localhost:5001/ipfs/${cid}` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
