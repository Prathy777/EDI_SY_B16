import React, { useState, useEffect } from 'react';
import { ShoppingCart, Search, Filter, ShieldCheck, MapPin, Database, ArrowRight, Leaf, X, Landmark, Loader2 } from 'lucide-react';
import { getContract } from '../utils/web3';
import { ethers } from 'ethers';

const Marketplace = () => {
    const [crops, setCrops] = useState([]);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(null);

    // Modal buy states
    const [showBuyModal, setShowBuyModal] = useState(false);
    const [selectedCrop, setSelectedCrop] = useState(null);
    const [buyQuantity, setBuyQuantity] = useState(100);
    const [loadingBuy, setLoadingBuy] = useState(false);
    const [txProgress, setTxProgress] = useState('');

    useEffect(() => {
        const savedUser = localStorage.getItem('agrochain_user');
        if (savedUser) {
            setUser(JSON.parse(savedUser));
        }
    }, [showBuyModal]);

    const fetchCrops = async () => {
        try {
            const response = await fetch('http://localhost:5001/api/crops');
            const data = await response.json();
            setCrops(data);
        } catch (error) {
            console.error("Failed to fetch crops:", error);
            // Mock data fallback
            setCrops([
                {
                    _id: '1',
                    cropType: 'Golden Durum Wheat',
                    quantity: 5000,
                    pricePerUnit: 0.001,
                    location: 'Punjab, India',
                    farmerName: 'Karan Singh',
                    qualityGrade: 'A',
                    healthScore: 94,
                    blockchainListingId: 1,
                    image: 'https://images.unsplash.com/photo-1542744094-24638eff58bb?auto=format&fit=crop&q=80&w=400'
                },
                {
                    _id: '2',
                    cropType: 'Organic Basmati Rice',
                    quantity: 2500,
                    pricePerUnit: 0.002,
                    location: 'Haryana, India',
                    farmerName: 'Arjun Verma',
                    qualityGrade: 'A',
                    healthScore: 98,
                    blockchainListingId: 2,
                    image: 'https://images.unsplash.com/photo-1536679545597-c2e5e1946495?auto=format&fit=crop&q=80&w=400'
                },
                {
                    _id: '3',
                    cropType: 'Premium Soybeans',
                    quantity: 8000,
                    pricePerUnit: 0.0015,
                    location: 'Madhya Pradesh, India',
                    farmerName: 'Suresh Patel',
                    qualityGrade: 'B',
                    healthScore: 82,
                    blockchainListingId: 3,
                    image: 'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&q=80&w=400'
                }
            ]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCrops();
    }, []);

    const openPurchaseModal = (crop) => {
        if (!user) {
            alert("Please connect your wallet first using 'Connect Hub'.");
            return;
        }
        if (user.role !== 'Buyer') {
            alert(`Unauthorized: Only Buyers can make purchases. You are registered as a ${user.role}.`);
            return;
        }
        setSelectedCrop(crop);
        setBuyQuantity(Math.min(crop.quantity, 100));
        setShowBuyModal(true);
        setTxProgress('');
    };

    const handlePurchaseSubmit = async (e) => {
        e.preventDefault();
        if (!selectedCrop || !user) return;

        if (buyQuantity > selectedCrop.quantity) {
            alert("Quantity exceeds available stock!");
            return;
        }

        setLoadingBuy(true);
        setTxProgress('blockchain-order');

        try {
            const contract = await getContract(true);
            const priceInWei = ethers.parseEther(selectedCrop.pricePerUnit.toString());
            const totalPriceInWei = priceInWei * BigInt(buyQuantity);

            // Step 1: Create Order on Smart Contract
            setTxProgress('Requesting MetaMask signature for Order...');
            const tx1 = await contract.createOrder(selectedCrop.blockchainListingId, buyQuantity);
            setTxProgress('Awaiting blockchain confirmation for Order...');
            const receipt1 = await tx1.wait();

            // Find OrderCreated event
            const event = receipt1.logs.map(log => {
                try { return contract.interface.parseLog(log); } catch (e) { return null; }
            }).find(parsed => parsed && parsed.name === 'OrderCreated');

            if (!event) throw new Error("Order registration not verified on-chain.");
            const blockchainOrderId = Number(event.args.orderId);

            // Step 2: Fund Escrow on Smart Contract
            setTxProgress('Requesting MetaMask signature to Fund Escrow...');
            const tx2 = await contract.fundEscrow(blockchainOrderId, { value: totalPriceInWei });
            setTxProgress('Awaiting block confirmation for Escrow Funding...');
            await tx2.wait();

            // Step 3: Register Order on Backend
            setTxProgress('Syncing purchase records with database...');
            const orderRes = await fetch('http://localhost:5001/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    buyerId: user._id,
                    listingId: selectedCrop._id,
                    quantity: buyQuantity,
                    totalPrice: selectedCrop.pricePerUnit * buyQuantity,
                    blockchainOrderId
                })
            });

            if (!orderRes.ok) throw new Error("Failed to register order with server.");
            const orderData = await orderRes.json();

            // Step 4: Update order status on backend to EscrowFunded
            await fetch(`http://localhost:5001/api/orders/${orderData._id}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'EscrowFunded' })
            });

            setTxProgress('success');
            setTimeout(() => {
                setShowBuyModal(false);
                fetchCrops();
            }, 2000);

        } catch (error) {
            console.error("Order workflow failed:", error);
            alert(error.reason || error.message || "Web3 checkout process failed.");
        } finally {
            setLoadingBuy(false);
        }
    };

    return (
        <div className="max-w-7xl mx-auto p-6 space-y-8 animate-in fade-in duration-500">
            {/* Header & Search */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h2 className="text-4xl font-black text-slate-900 tracking-tight">Decentralized Market</h2>
                    <p className="text-slate-500 font-medium">Direct transparency from farm to table via blockchain.</p>
                </div>

                <div className="relative w-full md:w-96 group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-green-600 transition-colors" size={20} />
                    <input
                        type="text"
                        placeholder="Search crops, regions..."
                        className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-2xl shadow-sm focus:ring-4 focus:ring-green-500/10 focus:border-green-500 outline-none transition-all font-medium"
                    />
                </div>
            </div>

            {/* Categories & Filter */}
            <div className="flex items-center space-x-3 overflow-x-auto pb-2 scrollbar-hide">
                <button className="flex items-center space-x-2 px-6 py-2.5 bg-green-600 text-white rounded-full font-bold shadow-lg shadow-green-600/20 whitespace-nowrap"><Filter size={18} /><span>All Crops</span></button>
                <button className="px-6 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-full font-bold hover:bg-slate-50 transition whitespace-nowrap">Grains</button>
                <button className="px-6 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-full font-bold hover:bg-slate-50 transition whitespace-nowrap">Legumes</button>
                <button className="px-6 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-full font-bold hover:bg-slate-50 transition whitespace-nowrap">Spices</button>
            </div>

            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="h-[400px] bg-slate-100 animate-pulse rounded-3xl" />
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {crops.map((crop) => (
                        <div key={crop._id} className="group bg-white rounded-3xl border border-slate-200 overflow-hidden hover:shadow-2xl hover:shadow-green-900/10 transition-all duration-500 hover:-translate-y-2">
                            {/* Image Header */}
                            <div className="relative h-56 overflow-hidden bg-slate-100 flex items-center justify-center">
                                {crop.image ? (
                                    <img
                                        src={crop.image}
                                        alt={crop.cropType}
                                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                                    />
                                ) : (
                                    <Leaf size={48} className="text-slate-300" />
                                )}
                                <div className="absolute top-4 left-4 flex space-x-2">
                                    {crop.qualityGrade && (
                                        <span className="px-3 py-1 bg-white/90 backdrop-blur-md rounded-full text-xs font-black text-slate-900 shadow-sm border border-white/20">GRADE {crop.qualityGrade}</span>
                                    )}
                                    {crop.healthScore && (
                                        <span className={`${crop.healthScore > 80 ? 'bg-green-600/90' : crop.healthScore > 50 ? 'bg-orange-500/90' : 'bg-red-600/90'} backdrop-blur-md rounded-full text-xs font-black text-white px-3 py-1 shadow-sm border border-white/20`}>{crop.healthScore}% HEALTHY</span>
                                    )}
                                </div>
                            </div>

                            {/* Content */}
                            <div className="p-6 space-y-4">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h3 className="text-xl font-extrabold text-slate-900 tracking-tight group-hover:text-green-700 transition-colors">{crop.cropType}</h3>
                                        <div className="flex items-center text-slate-500 mt-1 space-x-1">
                                            <MapPin size={14} />
                                            <span className="text-sm font-semibold">{crop.location || 'Distributed'}</span>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-lg font-black text-slate-900">{crop.pricePerUnit} ETH</p>
                                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">per kg</p>
                                    </div>
                                </div>

                                <div className="py-4 border-y border-slate-100 flex justify-between gap-4">
                                    <div className="flex-1">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Available Quantity</p>
                                        <div className="flex items-center space-x-1 text-slate-800 font-black">
                                            <Database size={16} className="text-slate-400" />
                                            <p className="text-md">{(crop.quantity || 0).toLocaleString()} kg</p>
                                        </div>
                                    </div>
                                    <div className="flex-1 text-right">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Farmer</p>
                                        <p className="text-md text-slate-800 font-bold truncate">{crop.farmerName || (crop.farmerId ? crop.farmerId.name : 'Unknown')}</p>
                                    </div>
                                </div>

                                <button
                                    onClick={() => openPurchaseModal(crop)}
                                    className="w-full h-14 bg-slate-900 text-white rounded-2xl font-black flex items-center justify-center space-x-2 hover:bg-green-600 transition-all active:scale-95 group/btn"
                                >
                                    <ShoppingCart size={20} className="group-hover/btn:rotate-12 transition-transform" />
                                    <span>Purchase</span>
                                    <ArrowRight size={18} className="opacity-40 group-hover/btn:translate-x-1 transition-transform" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Purchase Modal overlay */}
            {showBuyModal && selectedCrop && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => !loadingBuy && setShowBuyModal(false)}></div>
                    <div className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 p-6 space-y-6">
                        <div className="flex justify-between items-center border-b pb-3">
                            <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                                <Landmark className="text-green-600" size={24} />
                                Web3 Checkout
                            </h3>
                            <button onClick={() => !loadingBuy && setShowBuyModal(false)} className="p-2 text-slate-400 hover:text-slate-900 rounded-full hover:bg-slate-100"><X size={20} /></button>
                        </div>

                        {txProgress === 'success' ? (
                            <div className="text-center py-6 space-y-3 animate-in zoom-in-95">
                                <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
                                    <CheckCircle2 size={36} />
                                </div>
                                <h4 className="text-xl font-extrabold text-slate-900">Payment Secured!</h4>
                                <p className="text-sm text-slate-500">Funds are locked in the AgroChain escrow contract.</p>
                            </div>
                        ) : (
                            <form onSubmit={handlePurchaseSubmit} className="space-y-4">
                                <div className="p-4 bg-slate-50 rounded-2xl border space-y-1">
                                    <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Product</p>
                                    <p className="font-extrabold text-slate-900 text-lg">{selectedCrop.cropType}</p>
                                    <p className="text-xs text-slate-500 font-medium">Listed by {selectedCrop.farmerName}</p>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Available</label>
                                        <p className="mt-1 p-3 bg-slate-50 rounded-xl text-md font-bold text-slate-800 border border-slate-100">{selectedCrop.quantity} kg</p>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Price per kg</label>
                                        <p className="mt-1 p-3 bg-slate-50 rounded-xl text-md font-bold text-green-700 border border-slate-100">{selectedCrop.pricePerUnit} ETH</p>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Quantity (kg)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max={selectedCrop.quantity}
                                        value={buyQuantity}
                                        onChange={(e) => setBuyQuantity(parseInt(e.target.value) || 1)}
                                        className="w-full mt-1 p-3 bg-white border border-slate-200 rounded-xl font-bold"
                                        required
                                    />
                                </div>

                                <div className="p-4 bg-green-50/50 border border-green-100 rounded-2xl flex justify-between items-center">
                                    <span className="text-sm font-bold text-slate-600">Total Escrow Amount:</span>
                                    <span className="text-xl font-black text-green-700">{(selectedCrop.pricePerUnit * buyQuantity).toFixed(4)} ETH</span>
                                </div>

                                {txProgress && (
                                    <div className="p-4 bg-blue-50 border border-blue-100 rounded-2xl flex items-center gap-3 animate-pulse">
                                        <Loader2 className="animate-spin text-blue-500 shrink-0" size={18} />
                                        <p className="text-xs text-blue-800 font-bold">{
                                            txProgress === 'blockchain-order' ? 'Pre-registering order metadata...' :
                                            txProgress === 'Requesting MetaMask signature for Order...' ? 'Sign order registration on MetaMask...' :
                                            txProgress === 'Awaiting blockchain confirmation for Order...' ? 'Confirming order on blocks...' :
                                            txProgress === 'Requesting MetaMask signature to Fund Escrow...' ? 'Confirm escrow payment signature...' :
                                            txProgress === 'Awaiting block confirmation for Escrow Funding...' ? 'Confirming payment locks...' :
                                            txProgress === 'Syncing purchase records with database...' ? 'Synchronising database logs...' :
                                            txProgress
                                        }</p>
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={loadingBuy}
                                    className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black flex items-center justify-center gap-2 transition disabled:opacity-50"
                                >
                                    {loadingBuy ? <Loader2 className="animate-spin" size={20} /> : <Landmark size={20} />}
                                    <span>Secure Purchase & Pay</span>
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Marketplace;
