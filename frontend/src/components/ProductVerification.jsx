import React, { useState } from 'react';
import { Search, ShieldCheck, History, Info, FileText, ExternalLink, Box, Database, Loader2, User, Leaf } from 'lucide-react';
import { getContract } from '../utils/web3';

const ProductVerification = () => {
    const [listingId, setListingId] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);
    const [verificationData, setVerificationData] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');

    const handleVerify = async (e) => {
        e.preventDefault();
        if (!listingId.trim()) return;

        setIsVerifying(true);
        setErrorMsg('');
        setVerificationData(null);

        try {
            // 1. Fetch listing details from backend matching DB ID or blockchain ID
            const response = await fetch('http://localhost:5001/api/crops');
            if (!response.ok) throw new Error("Could not contact AgroChain trust service.");
            const crops = await response.json();
            
            const crop = crops.find(c => 
                c._id === listingId || 
                (c.blockchainListingId && c.blockchainListingId.toString() === listingId)
            );

            if (!crop) {
                throw new Error("No registered crop listing found matching that ID.");
            }

            // 2. Query Smart Contract for live transaction trace
            let onChainActive = false;
            let farmerAddressOnChain = '';
            try {
                const contract = await getContract();
                const contractListing = await contract.listings(crop.blockchainListingId);
                onChainActive = contractListing.active;
                farmerAddressOnChain = contractListing.farmer;
            } catch (ethError) {
                console.warn("Could not load smart contract details", ethError);
            }

            setVerificationData({
                listingId: crop._id,
                blockchainListingId: crop.blockchainListingId,
                cropType: crop.cropType,
                harvestDate: crop.createdAt ? crop.createdAt.split('T')[0] : new Date().toLocaleDateString(),
                origin: crop.location || 'Distributed',
                farmer: farmerAddressOnChain || crop.farmerId?.walletAddress || '0x...',
                farmerName: crop.farmerName || crop.farmerId?.name || 'Farmer',
                qualityGrade: crop.qualityGrade || 'A',
                healthScore: crop.healthScore || 90,
                diseaseName: crop.diseaseName || 'None Detected',
                ipfsHash: crop.ipfsHash || 'N/A',
                ipfsUrl: crop.ipfsHash ? `http://localhost:5001/ipfs_mock/${crop.ipfsHash}` : '#',
                onChainActive
            });

        } catch (error) {
            console.error("Verification failed:", error);
            setErrorMsg(error.message || "Failed to audit batch token.");
        } finally {
            setIsVerifying(false);
        }
    };

    return (
        <div className="max-w-5xl mx-auto p-6 space-y-12 animate-in fade-in duration-500">
            {/* Hero Section */}
            <div className="text-center space-y-4 py-8 bg-gradient-to-br from-green-900 to-slate-900 rounded-[3rem] text-white overflow-hidden relative shadow-2xl">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                    <ShieldCheck size={160} />
                </div>
                <div className="relative z-10 px-6">
                    <h2 className="text-5xl font-black tracking-tight mb-2">Trust Engine</h2>
                    <p className="text-green-400 font-bold uppercase tracking-[0.2em] text-sm">Blockchain-Verified Agricultural Goods</p>

                    <form onSubmit={handleVerify} className="mt-8 max-w-xl mx-auto flex gap-2">
                        <div className="relative flex-grow">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                            <input
                                type="text"
                                value={listingId}
                                onChange={(e) => setListingId(e.target.value)}
                                placeholder="Enter Listing ID or Blockchain Lot ID..."
                                className="w-full pl-12 pr-4 py-5 bg-white text-slate-900 rounded-2xl shadow-xl outline-none focus:ring-4 focus:ring-green-500/30 transition-all font-black text-sm"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={isVerifying}
                            className="px-8 bg-green-500 text-white rounded-2xl font-black shadow-lg shadow-green-500/20 hover:bg-green-400 transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2"
                        >
                            {isVerifying ? <Loader2 className="animate-spin" size={24} /> : 'Verify'}
                        </button>
                    </form>
                </div>
            </div>

            {errorMsg && (
                <div className="max-w-md mx-auto p-4 bg-red-50 text-red-700 border border-red-100 rounded-2xl text-center font-bold text-sm">
                    {errorMsg}
                </div>
            )}

            {verificationData && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in fade-in slide-in-from-bottom-6 duration-700">
                    {/* Certificate Card */}
                    <div className="bg-white rounded-[2rem] border-2 border-slate-100 p-8 shadow-xl relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4">
                            <ShieldCheck className="text-green-500" size={48} />
                        </div>

                        <h3 className="text-2xl font-black text-slate-900 flex items-center gap-2 mb-8">
                            <FileText className="text-slate-400" />
                            Quality Certificate
                        </h3>

                        <div className="space-y-6">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Crop Category</p>
                                    <p className="text-lg font-black text-slate-900">{verificationData.cropType}</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">AI Inspection score</p>
                                    <p className="text-2xl font-black text-green-600">{verificationData.healthScore}% Healthy</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4 border-t border-slate-50 pt-4">
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Inspector Grade</p>
                                    <p className="text-2xl font-black text-blue-600">Grade {verificationData.qualityGrade}</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Disease Classification</p>
                                    <p className="text-sm font-extrabold text-slate-800">{verificationData.diseaseName}</p>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-slate-50 space-y-1">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Farmer Origin</p>
                                <p className="text-sm font-bold text-slate-800 flex items-center gap-1"><User size={14} className="text-slate-400" /> {verificationData.farmerName} ({verificationData.origin})</p>
                            </div>
                        </div>
                    </div>

                    {/* Technical Traceability Card */}
                    <div className="bg-slate-900 rounded-[2rem] p-8 text-white space-y-8 flex flex-col justify-between">
                        <div>
                            <h3 className="text-2xl font-black flex items-center gap-2 mb-8">
                                <Database className="text-green-500" />
                                Technical Trace
                            </h3>

                            <div className="space-y-6 text-sm">
                                <div className="flex items-center justify-between">
                                    <span className="text-slate-400 font-bold flex items-center gap-2"><Box size={16} /> Ledger Index</span>
                                    <span className="font-mono text-green-400 text-xs">Lot ID #{verificationData.blockchainListingId}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-slate-400 font-bold flex items-center gap-2"><Leaf size={16} /> Farmer Node</span>
                                    <span className="font-mono text-slate-300 text-xs">{verificationData.farmer.substring(0, 16)}...</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-slate-400 font-bold flex items-center gap-2"><Info size={16} /> IPFS JSON Hash</span>
                                    <span className="font-mono text-blue-400 text-xs truncate max-w-[200px]">{verificationData.ipfsHash}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-slate-400 font-bold flex items-center gap-2"><History size={16} /> On-chain State</span>
                                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                                        verificationData.onChainActive ? 'bg-green-500/20 text-green-400 border-green-500/30' : 'bg-red-500/20 text-red-400 border-red-500/30'
                                    }`}>
                                        {verificationData.onChainActive ? 'Active Listing' : 'Locked/Completed'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-4">
                            <a
                                href={verificationData.ipfsUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="flex-1 h-14 bg-white/10 hover:bg-white/20 transition-all rounded-2xl flex items-center justify-center gap-2 font-bold border border-white/5 text-sm"
                            >
                                <ExternalLink size={18} />
                                <span>Inspect Metadata</span>
                            </a>
                        </div>
                    </div>
                </div>
            )}

            {!verificationData && !isVerifying && (
                <div className="text-center py-20 px-6 border-2 border-dashed border-slate-200 rounded-[3rem]">
                    <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Info className="text-slate-300" size={40} />
                    </div>
                    <h3 className="text-2xl font-black text-slate-800 tracking-tight">Ready to Verify</h3>
                    <p className="text-slate-500 mt-2 max-w-sm mx-auto font-medium">Scan a QR code or enter a lot number to pull real-time data from the Ethereum network.</p>
                </div>
            )}
        </div>
    );
};

export default ProductVerification;
