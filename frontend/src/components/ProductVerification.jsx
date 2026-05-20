import React, { useState } from 'react';
import { Search, ShieldCheck, History, Info, FileText, ExternalLink, Box, Database, Loader2 } from 'lucide-react';

const ProductVerification = () => {
    const [listingId, setListingId] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);
    const [verificationData, setVerificationData] = useState(null);

    const handleVerify = (e) => {
        e.preventDefault();
        if (!listingId) return;

        setIsVerifying(true);
        // Mock blockchain & backend fetch
        setTimeout(() => {
            setVerificationData({
                listingId: listingId,
                cropType: 'Golden Durum Wheat',
                harvestDate: '2026-02-15',
                origin: 'Punjab, India',
                farmer: '0x3c44...7d8e',
                qualityCert: 'AI-QC-9844-XZ',
                healthScore: 96.5,
                grade: 'A+',
                blockchainHash: '0x8b2f9f846040516108b2919061230456',
                ipfsHash: 'QmXoyp...3n8j',
                status: 'Delivered to Escrow'
            });
            setIsVerifying(false);
        }, 1500);
    };

    return (
        <div className="max-w-5xl mx-auto p-6 space-y-12">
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
                                placeholder="Enter Listing ID or Batch Token..."
                                className="w-full pl-12 pr-4 py-5 bg-white text-slate-900 rounded-2xl shadow-xl outline-none focus:ring-4 focus:ring-green-500/30 transition-all font-black"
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
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Crop Type</p>
                                    <p className="text-lg font-black text-slate-900">{verificationData.cropType}</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Health Score</p>
                                    <p className="text-2xl font-black text-green-600">{verificationData.healthScore}%</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4 border-t border-slate-50 pt-4">
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Quality Grade</p>
                                    <p className="text-2xl font-black text-blue-600">{verificationData.grade}</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">ID</p>
                                    <p className="text-md font-mono font-bold text-slate-500">#{verificationData.listingId}</p>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-slate-50">
                                <p className="text-xs text-slate-500 font-medium leading-relaxed italic">
                                    "This product has been analyzed by AgroChain AI and its quality markers are permanently hash-locked for consumer protection."
                                </p>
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
                                    <span className="text-slate-400 font-bold flex items-center gap-2"><Box size={16} /> Block Hash</span>
                                    <span className="font-mono text-green-400 text-xs">{verificationData.blockchainHash.substring(0, 16)}...</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-slate-400 font-bold flex items-center gap-2"><Info size={16} /> IPFS Record</span>
                                    <span className="font-mono text-blue-400 text-xs">{verificationData.ipfsHash}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-slate-400 font-bold flex items-center gap-2"><History size={16} /> Audit Status</span>
                                    <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-[10px] font-black uppercase tracking-widest border border-green-500/30">Verified Active</span>
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-4">
                            <button className="flex-1 h-14 bg-white/10 hover:bg-white/20 transition-all rounded-2xl flex items-center justify-center gap-2 font-bold border border-white/5">
                                <ExternalLink size={18} />
                                <span>View on Explorer</span>
                            </button>
                            <button className="flex-1 h-14 bg-green-600 hover:bg-green-500 transition-all rounded-2xl flex items-center justify-center gap-2 font-black">
                                <ShoppingCart size={18} />
                                <span>Purchase Batch</span>
                            </button>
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
