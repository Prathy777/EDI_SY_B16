import React, { useState, useEffect } from 'react';
import { ShoppingCart, Search, Filter, ShieldCheck, MapPin, Database, ArrowRight, Leaf } from 'lucide-react';

const Marketplace = () => {
    const [crops, setCrops] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchCrops = async () => {
            try {
                const response = await fetch('http://localhost:5001/api/crops');
                const data = await response.json();
                setCrops(data);
            } catch (error) {
                console.error("Failed to fetch crops:", error);
                // Mock data for demo if backend is empty or unreachable
                setCrops([
                    {
                        _id: '1',
                        cropType: 'Golden Durum Wheat',
                        quantity: 5000,
                        pricePerUnit: 0.55,
                        location: 'Punjab, India',
                        farmerName: 'Karan Singh',
                        qualityGrade: 'A',
                        healthScore: 94,
                        image: 'https://images.unsplash.com/photo-1542744094-24638eff58bb?auto=format&fit=crop&q=80&w=400'
                    },
                    {
                        _id: '2',
                        cropType: 'Organic Basmati Rice',
                        quantity: 2500,
                        pricePerUnit: 1.25,
                        location: 'Haryana, India',
                        farmerName: 'Arjun Verma',
                        qualityGrade: 'A+',
                        healthScore: 98,
                        image: 'https://images.unsplash.com/photo-1536679545597-c2e5e1946495?auto=format&fit=crop&q=80&w=400'
                    },
                    {
                        _id: '3',
                        cropType: 'Premium Soybeans',
                        quantity: 8000,
                        pricePerUnit: 0.48,
                        location: 'Madhya Pradesh, India',
                        farmerName: 'Suresh Patel',
                        qualityGrade: 'B',
                        healthScore: 82,
                        image: 'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&q=80&w=400'
                    }
                ]);
            } finally {
                setLoading(false);
            }
        };
        fetchCrops();
    }, []);

    return (
        <div className="max-w-7xl mx-auto p-6 space-y-8">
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
                                <div className="absolute top-4 right-4">
                                    <button className="p-2 bg-white/90 backdrop-blur-md rounded-full text-slate-900 shadow-sm hover:text-red-500 transition-colors">
                                        <ShieldCheck size={20} />
                                    </button>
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
                                        <p className="text-lg font-black text-slate-900">₹{crop.pricePerUnit}</p>
                                        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">per kg</p>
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

                                <button className="w-full h-14 bg-slate-900 text-white rounded-2xl font-black flex items-center justify-center space-x-2 hover:bg-green-600 transition-all active:scale-95 group/btn">
                                    <ShoppingCart size={20} className="group-hover/btn:rotate-12 transition-transform" />
                                    <span>Purchase</span>
                                    <ArrowRight size={18} className="opacity-40 group-hover/btn:translate-x-1 transition-transform" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Marketplace;
