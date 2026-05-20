const { PinataSDK } = require("pinata-web3");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const IPFS_MOCK_DIR = path.join(__dirname, "..", "ipfs_mock");

// Ensure mock directory exists
if (!fs.existsSync(IPFS_MOCK_DIR)) {
    fs.mkdirSync(IPFS_MOCK_DIR, { recursive: true });
}

const isPinataConfigured = () => {
    const jwt = process.env.PINATA_JWT;
    return jwt && jwt !== "your_pinata_jwt" && jwt.trim() !== "";
};

let pinata = null;
if (isPinataConfigured()) {
    try {
        pinata = new PinataSDK({
            pinataJwt: process.env.PINATA_JWT
        });
    } catch (e) {
        console.error("Failed to initialize PinataSDK, using mock fallback:", e);
    }
}

/**
 * Uploads JSON object to IPFS (or mock filesystem fallback).
 * @param {object} jsonData 
 * @returns {Promise<string>} IPFS hash/CID
 */
const uploadJSONToIPFS = async (jsonData) => {
    if (isPinataConfigured() && pinata) {
        try {
            const upload = await pinata.upload.json(jsonData);
            return upload.IpfsHash;
        } catch (error) {
            console.error("Pinata upload.json failed, falling back to mock:", error);
        }
    }

    // Mock IPFS
    const hash = "Qm" + crypto.createHash("sha256").update(JSON.stringify(jsonData)).digest("hex").substring(0, 42);
    fs.writeFileSync(path.join(IPFS_MOCK_DIR, hash), JSON.stringify(jsonData, null, 2));
    console.log(`[IPFS Mock] Uploaded JSON, CID: ${hash}`);
    return hash;
};

/**
 * Uploads file buffer to IPFS (or mock filesystem fallback).
 * @param {Buffer} fileBuffer 
 * @param {string} fileName 
 * @returns {Promise<string>} IPFS hash/CID
 */
const uploadFileToIPFS = async (fileBuffer, fileName) => {
    if (isPinataConfigured() && pinata) {
        try {
            // In Node.js environment, upload file via Blob/File or fs readStream depending on pinata SDK
            // We construct Blob/File as supported in node 18+ / node 20+
            const blob = new Blob([fileBuffer]);
            const file = new File([blob], fileName);
            const upload = await pinata.upload.file(file);
            return upload.IpfsHash;
        } catch (error) {
            console.error("Pinata upload.file failed, falling back to mock:", error);
        }
    }

    // Mock IPFS file
    const hash = "Qm" + crypto.createHash("sha256").update(fileBuffer).digest("hex").substring(0, 42);
    fs.writeFileSync(path.join(IPFS_MOCK_DIR, hash), fileBuffer);
    console.log(`[IPFS Mock] Uploaded file, CID: ${hash}`);
    return hash;
};

module.exports = {
    uploadJSONToIPFS,
    uploadFileToIPFS,
    IPFS_MOCK_DIR
};
