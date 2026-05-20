import React, { useState, useEffect } from 'react';
import { Upload, Activity, Tag, ChevronRight, AlertCircle, CheckCircle2, Loader2, Image as ImageIcon, ShoppingBag, Truck, Clipboard, Landmark, RefreshCw } from 'lucide-react';
import { getContract, getSigner } from '../utils/web3';
import { ethers } from 'ethers';

const FarmerDashboard = () => {
    const [user, setUser] = useState(null);
    const [activeTab, setActiveTab] = useState('overview'); // overview, list-crop, sales, purchases, inspections

    // Crop upload states
    const [selectedImages, setSelectedImages] = useState([]);
    const [previewUrls, setPreviewUrls] = useState([]);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisResult, setAnalysisResult] = useState(null);
    const [isListing, setIsListing] = useState(false);
    const [listingStep, setListingStep] = useState('upload'); // upload, analysis, details, success
    const [cropType, setCropType] = useState('Wheat');
    const [landSize, setLandSize] = useState(5.0);

    // Orders states
    const [orders, setOrders] = useState({ asBuyer: [], asSeller: [] });
    const [allListings, setAllListings] = useState([]);
    const [loadingOrders, setLoadingOrders] = useState(false);
    const [actionLoading, setActionLoading] = useState(null); // stores order ID being processed

    // Inspector states
    const [inspectorReport, setInspectorReport] = useState({ grade: 'A', notes: '' });

    useEffect(() => {
        const savedUser = localStorage.getItem('agrochain_user');
        if (savedUser) {
            const parsed = JSON.parse(savedUser);
            setUser(parsed);
            // Default active tabs by role
            if (parsed.role === 'Buyer') setActiveTab('purchases');
            else if (parsed.role === 'Inspector') setActiveTab('inspections');
            else setActiveTab('overview');
        }
    }, []);

    const fetchDashboardData = async () => {
        if (!user) return;
        setLoadingOrders(true);
        try {
            // Fetch orders
            const ordersRes = await fetch(`http://localhost:5001/api/orders/user/${user._id}`);
            if (ordersRes.ok) {
                const data = await ordersRes.json();
                setOrders(data);
            }
            // Fetch farmer's own listings
            const listingsRes = await fetch(`http://localhost:5001/api/crops`);
            if (listingsRes.ok) {
                const data = await listingsRes.json();
                if (user.role === 'Farmer') {
                    setAllListings(data.filter(l => l.farmerId === user._id || (l.farmerId && l.farmerId._id === user._id)));
                } else if (user.role === 'Inspector') {
                    // Inspectors see all listings/orders requiring review
                    setAllListings(data);
                }
            }
        } catch (err) {
            console.error("Error loading dashboard data:", err);
        } finally {
            setLoadingOrders(false);
        }
    };

    useEffect(() => {
        if (user) {
            fetchDashboardData();
        }
    }, [user]);

    const handleImageChange = (e) => {
        const files = Array.from(e.target.files);
        if (files.length > 10) {
            alert("You can only upload up to 10 images.");
            return;
        }
        setSelectedImages(files);
        const urls = files.map(file => URL.createObjectURL(file));
        setPreviewUrls(urls);
        setAnalysisResult(null);
        setListingStep('upload');
    };

    const runAIAnalysis = async () => {
        if (selectedImages.length === 0) return;

        setIsAnalyzing(true);
        const formData = new FormData();
        formData.append('crop_type', cropType);
        formData.append('land_size', landSize);
        selectedImages.forEach((img) => {
            formData.append('images', img);
        });

        try {
            const response = await fetch('http://localhost:8000/analyze', {
                method: 'POST',
                body: formData,
            });
            const data = await response.json();
            setAnalysisResult(data);
            setListingStep('analysis');
        } catch (error) {
            console.error("AI Analysis failed:", error);
            alert("AI Engine connection failed. Ensure the service is running on port 8000.");
        } finally {
            setIsAnalyzing(false);
        }
    };

    const createListing = async (e) => {
        e.preventDefault();
        setIsListing(true);
        try {
            const form = e.target;
            const price = parseFloat(form.price.value);
            const qty = parseInt(form.quantity.value);

            // 1. Upload Listing metadata to IPFS
            const metadata = {
                cropType,
                quantity: qty,
                pricePerUnit: price,
                healthScore: analysisResult.health_score,
                qualityGrade: analysisResult.quality_grade,
                diseaseName: analysisResult.ai_classification || 'None',
                farmerName: user.name,
                location: user.contact || 'Punjab, India'
            };

            const ipfsRes = await fetch('http://localhost:5001/api/ipfs/upload-json', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(metadata)
            });
            const ipfsData = await ipfsRes.json();
            const ipfsHash = ipfsData.cid;

            // 2. Call Smart Contract listCrop
            const contract = await getContract(true);
            // Crop prices are entered in ETH for prototype (e.g. 0.001 ETH/kg)
            const priceInWei = ethers.parseEther(price.toString());
            const tx = await contract.listCrop(cropType, qty, priceInWei, ipfsHash);
            
            setListingStep('details'); // progress state
            const receipt = await tx.wait();

            // Find CropListed event to get listingId
            const event = receipt.logs.map(log => {
                try { return contract.interface.parseLog(log); } catch (e) { return null; }
            }).find(parsed => parsed && parsed.name === 'CropListed');

            const blockchainListingId = event ? Number(event.args.listingId) : Date.now();

            // 3. Sync to Database
            const res = await fetch('http://localhost:5001/api/crops', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    farmerId: user._id,
                    cropType,
                    quantity: qty,
                    pricePerUnit: price,
                    images: [ipfsData.url],
                    image: ipfsData.url,
                    ipfsHash,
                    blockchainListingId,
                    qualityGrade: analysisResult.quality_grade,
                    healthScore: analysisResult.health_score,
                    diseaseName: analysisResult.ai_classification || 'None',
                    farmerName: user.name,
                    location: user.contact || 'Punjab, India'
                })
            });

            if (res.ok) {
                setListingStep('success');
                fetchDashboardData();
            } else {
                throw new Error("Failed to save crop listing to DB");
            }
        } catch (error) {
            console.error("Listing creation failed:", error);
            alert(error.reason || error.message || "Failed to publish listing.");
        } finally {
            setIsListing(false);
        }
    };

    // Buyer: Pay Escrow
    const fundEscrowHandler = async (order) => {
        setActionLoading(order._id);
        try {
            const contract = await getContract(true);
            const valueInWei = ethers.parseEther(order.totalPrice.toString());
            
            const tx = await contract.fundEscrow(order.blockchainOrderId, { value: valueInWei });
            await tx.wait();

            const res = await fetch(`http://localhost:5001/api/orders/${order._id}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'EscrowFunded' })
            });

            if (res.ok) {
                alert("Escrow Funded Successfully!");
                fetchDashboardData();
            }
        } catch (error) {
            console.error("Funding failed", error);
            alert(error.reason || error.message || "Transaction failed");
        } finally {
            setActionLoading(null);
        }
    };

    // Farmer: Mark Delivered
    const markDeliveredHandler = async (order) => {
        setActionLoading(order._id);
        try {
            const contract = await getContract(true);
            const tx = await contract.markDelivered(order.blockchainOrderId);
            await tx.wait();

            const res = await fetch(`http://localhost:5001/api/orders/${order._id}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'Delivered' })
            });

            if (res.ok) {
                alert("Order marked as Delivered!");
                fetchDashboardData();
            }
        } catch (error) {
            console.error("Delivery flag failed", error);
            alert(error.reason || error.message || "Transaction failed");
        } finally {
            setActionLoading(null);
        }
    };

    // Buyer: Release Escrow
    const releaseEscrowHandler = async (order) => {
        setActionLoading(order._id);
        try {
            const contract = await getContract(true);
            const tx = await contract.releaseEscrow(order.blockchainOrderId);
            await tx.wait();

            const res = await fetch(`http://localhost:5001/api/orders/${order._id}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'Completed' })
            });

            if (res.ok) {
                alert("Escrow released! Funds sent to Farmer.");
                fetchDashboardData();
            }
        } catch (error) {
            console.error("Escrow release failed", error);
            alert(error.reason || error.message || "Transaction failed");
        } finally {
            setActionLoading(null);
        }
    };

    // Inspector: Submit Report
    const submitInspectionReport = async (order) => {
        setActionLoading(order._id);
        try {
            // 1. Upload report to IPFS
            const metadata = {
                orderId: order.blockchainOrderId,
                grade: inspectorReport.grade,
                notes: inspectorReport.notes,
                inspector: user.name,
                timestamp: new Date().toISOString()
            };

            const ipfsRes = await fetch('http://localhost:5001/api/ipfs/upload-json', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(metadata)
            });
            const ipfsData = await ipfsRes.json();
            const ipfsHash = ipfsData.cid;

            // 2. Submit on contract
            const contract = await getContract(true);
            const tx = await contract.uploadInspectionHash(order.blockchainOrderId, ipfsHash);
            await tx.wait();

            alert(`Quality Certificate Uploaded to IPFS (CID: ${ipfsHash}) and registered on blockchain!`);
            fetchDashboardData();
        } catch (error) {
            console.error("Inspection upload failed", error);
            alert(error.reason || error.message || "Transaction failed");
        } finally {
            setActionLoading(null);
        }
    };

    if (!user) {
        return (
            <div className="max-w-4xl mx-auto p-12 text-center bg-white rounded-3xl border border-slate-200 shadow-sm mt-8 animate-in fade-in duration-300">
                <AlertCircle className="mx-auto text-slate-300 mb-4" size={48} />
                <h3 className="text-2xl font-black text-slate-900">Auth Required</h3>
                <p className="text-slate-500 mt-2">Please click 'Connect Hub' or log in to access your dashboard.</p>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto p-6 space-y-8 animate-in fade-in duration-500">
            {/* User Info Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end border-b pb-4 border-slate-200 gap-4">
                <div>
                    <h2 className="text-4xl font-black text-slate-900 tracking-tight">{user.role} Console</h2>
                    <p className="text-slate-500 font-medium mt-1">Logged in as {user.name} ({user.walletAddress.substring(0, 6)}...{user.walletAddress.substring(38)})</p>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    {user.role === 'Farmer' && (
                        <>
                            <button onClick={() => setActiveTab('overview')} className={`flex-1 md:flex-none px-5 py-2.5 rounded-xl font-bold transition text-sm ${activeTab === 'overview' ? 'bg-green-600 text-white shadow-lg shadow-green-600/20' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}>Overview</button>
                            <button onClick={() => setActiveTab('list-crop')} className={`flex-1 md:flex-none px-5 py-2.5 rounded-xl font-bold transition text-sm ${activeTab === 'list-crop' ? 'bg-green-600 text-white shadow-lg shadow-green-600/20' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}>List Harvest</button>
                            <button onClick={() => setActiveTab('sales')} className={`flex-1 md:flex-none px-5 py-2.5 rounded-xl font-bold transition text-sm ${activeTab === 'sales' ? 'bg-green-600 text-white shadow-lg shadow-green-600/20' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}>Incoming Sales</button>
                        </>
                    )}
                    {user.role === 'Buyer' && (
                        <button onClick={() => setActiveTab('purchases')} className={`flex-1 md:flex-none px-5 py-2.5 rounded-xl font-bold transition text-sm ${activeTab === 'purchases' ? 'bg-green-600 text-white shadow-lg shadow-green-600/20' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}>My Purchases</button>
                    )}
                    {user.role === 'Inspector' && (
                        <button onClick={() => setActiveTab('inspections')} className={`flex-1 md:flex-none px-5 py-2.5 rounded-xl font-bold transition text-sm ${activeTab === 'inspections' ? 'bg-green-600 text-white shadow-lg shadow-green-600/20' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}>Quality Queue</button>
                    )}
                    <button onClick={fetchDashboardData} className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50"><RefreshCw size={18} /></button>
                </div>
            </div>

            {/* TAB CONTENT: overview */}
            {activeTab === 'overview' && user.role === 'Farmer' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Active Harvest listings list */}
                    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                        <h3 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                            <Tag className="text-green-600" size={20} />
                            My Active Harvests
                        </h3>
                        <div className="space-y-3">
                            {allListings.length === 0 ? (
                                <p className="text-sm text-slate-400 italic">No listings published yet.</p>
                            ) : (
                                allListings.map(listing => (
                                    <div key={listing._id} className="p-4 bg-slate-50 rounded-2xl flex justify-between items-center border border-slate-100">
                                        <div>
                                            <p className="font-extrabold text-slate-900">{listing.cropType}</p>
                                            <p className="text-xs font-bold text-slate-400 mt-0.5">{listing.quantity} kg @ {listing.pricePerUnit} ETH/kg</p>
                                        </div>
                                        <span className={`px-2.5 py-1 text-[10px] font-black tracking-widest rounded-full uppercase border ${listing.status === 'Active' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>{listing.status}</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Sales overview */}
                    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                        <h3 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                            <ShoppingBag className="text-green-600" size={20} />
                            Sales Performance
                        </h3>
                        <div className="grid grid-cols-2 gap-4 text-center">
                            <div className="p-4 bg-green-50/50 rounded-2xl border border-green-100">
                                <p className="text-2xl font-black text-green-700">{orders.asSeller.length}</p>
                                <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mt-1">Total Orders</p>
                            </div>
                            <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100">
                                <p className="text-2xl font-black text-blue-700">
                                    {orders.asSeller.filter(o => o.status === 'Completed').length}
                                </p>
                                <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mt-1">Completed</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB CONTENT: list-crop */}
            {activeTab === 'list-crop' && user.role === 'Farmer' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Step 1: Upload */}
                    <div className={`p-6 rounded-2xl border bg-white ${listingStep === 'upload' ? 'border-green-500 ring-4 ring-green-500/10' : 'border-slate-200'}`}>
                        <div className="flex items-center space-x-3 mb-6">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${listingStep === 'upload' ? 'bg-green-600 text-white' : 'bg-slate-200 text-slate-500'}`}>1</div>
                            <h3 className="text-lg font-bold text-slate-800">Upload & Inspect</h3>
                        </div>
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Crop Type</label>
                                    <select onChange={(e) => setCropType(e.target.value)} className="w-full mt-1 p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold">
                                        <option value="Wheat">Wheat</option>
                                        <option value="Corn">Corn</option>
                                        <option value="Tomato">Tomato</option>
                                        <option value="Potato">Potato</option>
                                        <option value="Orange">Orange</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Acreage</label>
                                    <input type="number" onChange={(e) => setLandSize(parseFloat(e.target.value))} defaultValue={5.0} className="w-full mt-1 p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold" />
                                </div>
                            </div>
                            <label className="block p-8 border-2 border-dashed border-slate-300 rounded-xl hover:border-green-400 hover:bg-green-50 cursor-pointer transition-all text-center">
                                <input type="file" multiple accept="image/*" onChange={handleImageChange} className="hidden" />
                                <Upload className="mx-auto text-slate-400 mb-2" size={32} />
                                <span className="block text-sm font-semibold text-slate-700">Click to upload crop photos</span>
                                <span className="text-xs text-slate-400 mt-1">Supports JPG, PNG (Max 10 images)</span>
                            </label>
                            {previewUrls.length > 0 && (
                                <div className="grid grid-cols-4 gap-2 mt-4">
                                    {previewUrls.map((url, i) => (
                                        <img key={i} src={url} alt="Preview" className="w-full h-16 object-cover rounded-md border border-slate-200" />
                                    ))}
                                </div>
                            )}
                            <button
                                onClick={runAIAnalysis}
                                disabled={selectedImages.length === 0 || isAnalyzing}
                                className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold flex items-center justify-center space-x-2 disabled:opacity-50 hover:bg-slate-800 transition"
                            >
                                {isAnalyzing ? <Loader2 className="animate-spin" size={20} /> : <Activity size={20} />}
                                <span>{isAnalyzing ? "Analyzing Quality..." : "Run AI Inspection"}</span>
                            </button>
                        </div>
                    </div>

                    {/* Step 2: Quality Report */}
                    <div className={`p-6 rounded-2xl border bg-white ${listingStep === 'analysis' ? 'border-green-500 ring-4 ring-green-500/10' : 'border-slate-200'}`}>
                        <div className="flex items-center space-x-3 mb-6">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${analysisResult ? 'bg-green-600 text-white' : 'bg-slate-200 text-slate-500'}`}>2</div>
                            <h3 className="text-lg font-bold text-slate-800">Quality Report</h3>
                        </div>
                        {!analysisResult ? (
                            <div className="h-40 flex flex-col items-center justify-center text-slate-400 border border-slate-100 rounded-xl bg-slate-50/50 italic">
                                <ImageIcon size={40} className="mb-2 opacity-20" />
                                Waiting for inspection...
                            </div>
                        ) : (
                            <div className="space-y-6">
                                <div className="flex justify-between items-center p-4 bg-white rounded-xl border border-slate-100 shadow-sm animate-in zoom-in-95">
                                    <div>
                                        <p className="text-[10px] text-slate-400 uppercase font-black tracking-wider">Health Score</p>
                                        <p className="text-3xl font-black text-green-600">{analysisResult.health_score}%</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[10px] text-slate-400 uppercase font-black tracking-wider">Quality Grade</p>
                                        <p className="text-3xl font-black text-blue-600">{analysisResult.quality_grade}</p>
                                    </div>
                                </div>
                                <div className="space-y-2 border-t pt-4">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-500 font-bold uppercase text-xs">Estimated Yield:</span>
                                        <span className="text-slate-900 font-bold">{analysisResult.estimated_yield_kg} kg</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-500 font-bold uppercase text-xs">Suggested Rate:</span>
                                        <span className="text-slate-900 font-bold text-green-700">${analysisResult.suggested_price_range?.min || '0.001'} - ${analysisResult.suggested_price_range?.max || '0.003'} / kg</span>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setListingStep('details')}
                                    className="w-full py-3 bg-green-600 text-white rounded-xl font-bold flex items-center justify-center space-x-2 hover:bg-green-700 transition"
                                >
                                    <span>Proceed to Listing</span>
                                    <ChevronRight size={20} />
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Step 3: Blockchain Listing details */}
                    <div className={`p-6 rounded-2xl border bg-white ${listingStep === 'details' || listingStep === 'success' ? 'border-green-500 ring-4 ring-green-500/10' : 'border-slate-200'}`}>
                        <div className="flex items-center space-x-3 mb-6">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${listingStep === 'success' ? 'bg-green-600 text-white' : listingStep === 'details' ? 'bg-green-600 text-white' : 'bg-slate-200 text-slate-500'}`}>3</div>
                            <h3 className="text-lg font-bold text-slate-800">Publish Market</h3>
                        </div>
                        {listingStep === 'upload' || listingStep === 'analysis' ? (
                            <div className="h-40 flex flex-col items-center justify-center text-slate-400 border border-slate-100 rounded-xl bg-slate-50/50 italic text-center px-4">
                                Complete the quality report to list on the blockchain.
                            </div>
                        ) : listingStep === 'details' ? (
                            <form onSubmit={createListing} className="space-y-4">
                                <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl flex items-start space-x-3">
                                    <AlertCircle className="text-blue-500 mt-0.5" size={18} />
                                    <p className="text-xs text-blue-700 leading-relaxed font-medium">Your AI quality certificate is converted to IPFS JSON metadata and registered on-chain.</p>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">List Price (ETH / kg)</label>
                                    <input type="number" step="0.0001" name="price" defaultValue="0.001" className="w-full mt-1 p-3 bg-white border border-slate-200 rounded-xl text-lg font-bold outline-none" required />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Listing Volume (kg)</label>
                                    <input type="number" name="quantity" defaultValue={analysisResult?.estimated_yield_kg || 1000} className="w-full mt-1 p-3 bg-white border border-slate-200 rounded-xl text-lg font-bold outline-none" required />
                                </div>
                                <button
                                    type="submit"
                                    disabled={isListing}
                                    className="w-full py-3.5 bg-green-600 text-white rounded-xl font-bold flex items-center justify-center space-x-2 hover:bg-green-700 transition disabled:opacity-50"
                                >
                                    {isListing ? <Loader2 className="animate-spin" size={20} /> : <Tag size={20} />}
                                    <span>{isListing ? "Confirming Blockchain..." : "Publish to Blockchain"}</span>
                                </button>
                            </form>
                        ) : (
                            <div className="text-center py-4 animate-in zoom-in-95">
                                <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <CheckCircle2 size={32} />
                                </div>
                                <h4 className="text-xl font-extrabold text-slate-900 tracking-tight">Listed Successfully!</h4>
                                <p className="text-sm text-slate-500 mt-2 mb-6">Your harvest is secured by smart contract and live on marketplace.</p>
                                <button
                                    onClick={() => setListingStep('upload')}
                                    className="text-green-700 font-bold hover:underline text-sm"
                                >
                                    List another crop
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* TAB CONTENT: sales (Farmer context) */}
            {activeTab === 'sales' && user.role === 'Farmer' && (
                <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-6">
                    <div>
                        <h3 className="text-2xl font-black text-slate-900 tracking-tight">Sales Register</h3>
                        <p className="text-sm text-slate-400 font-medium">Track your buyers, check funded escrow logs, and update delivery flags.</p>
                    </div>
                    {loadingOrders ? (
                        <div className="flex justify-center py-8"><Loader2 className="animate-spin text-slate-400" size={32} /></div>
                    ) : orders.asSeller.length === 0 ? (
                        <div className="text-center p-8 bg-slate-50 rounded-2xl italic text-slate-400 text-sm">No sales records registered.</div>
                    ) : (
                        <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto pr-2">
                            {orders.asSeller.map(order => (
                                <div key={order._id} className="py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                    <div>
                                        <p className="text-sm font-black text-slate-900">Order #{order.blockchainOrderId}</p>
                                        <p className="text-xs text-slate-500 font-bold mt-1">Crop: {order.listingId?.cropType} | Qty: {order.quantity} kg | Total: {order.totalPrice} ETH</p>
                                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">Buyer: {order.buyerId?.name} ({order.buyerId?.walletAddress.substring(0, 6)}...)</p>
                                    </div>
                                    <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
                                        <span className={`px-3 py-1 text-xs font-black tracking-widest rounded-full uppercase border ${
                                            order.status === 'EscrowFunded' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                            order.status === 'Delivered' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                                            order.status === 'Completed' ? 'bg-green-50 text-green-700 border-green-200' :
                                            'bg-slate-100 text-slate-500 border-slate-200'
                                        }`}>{order.status}</span>

                                        {order.status === 'EscrowFunded' && (
                                            <button
                                                onClick={() => markDeliveredHandler(order)}
                                                disabled={actionLoading === order._id}
                                                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 flex items-center gap-2"
                                            >
                                                {actionLoading === order._id ? <Loader2 className="animate-spin" size={12} /> : <Truck size={14} />}
                                                <span>Mark Dispatched</span>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* TAB CONTENT: purchases (Buyer context) */}
            {activeTab === 'purchases' && user.role === 'Buyer' && (
                <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-6">
                    <div>
                        <h3 className="text-2xl font-black text-slate-900 tracking-tight">Order Ledger</h3>
                        <p className="text-sm text-slate-400 font-medium">Fund security escrows for your purchases and release payments upon delivery confirmation.</p>
                    </div>
                    {loadingOrders ? (
                        <div className="flex justify-center py-8"><Loader2 className="animate-spin text-slate-400" size={32} /></div>
                    ) : orders.asBuyer.length === 0 ? (
                        <div className="text-center p-8 bg-slate-50 rounded-2xl italic text-slate-400 text-sm">No orders placed.</div>
                    ) : (
                        <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto pr-2">
                            {orders.asBuyer.map(order => (
                                <div key={order._id} className="py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                    <div>
                                        <p className="text-sm font-black text-slate-900">Order #{order.blockchainOrderId}</p>
                                        <p className="text-xs text-slate-500 font-bold mt-1">Crop: {order.listingId?.cropType} | Qty: {order.quantity} kg | Rate: {order.listingId?.pricePerUnit} ETH/kg</p>
                                        <p className="text-xs font-bold text-slate-900 mt-0.5">Total Payment: {order.totalPrice} ETH</p>
                                    </div>
                                    <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
                                        <span className={`px-3 py-1 text-xs font-black tracking-widest rounded-full uppercase border ${
                                            order.status === 'EscrowFunded' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                            order.status === 'Delivered' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                                            order.status === 'Completed' ? 'bg-green-50 text-green-700 border-green-200' :
                                            'bg-slate-100 text-slate-500 border-slate-200'
                                        }`}>{order.status}</span>

                                        {order.status === 'Pending' && (
                                            <button
                                                onClick={() => fundEscrowHandler(order)}
                                                disabled={actionLoading === order._id}
                                                className="px-4 py-2 bg-green-600 text-white rounded-xl text-xs font-bold hover:bg-green-700 flex items-center gap-2"
                                            >
                                                {actionLoading === order._id ? <Loader2 className="animate-spin" size={12} /> : <Landmark size={14} />}
                                                <span>Fund Escrow</span>
                                            </button>
                                        )}

                                        {order.status === 'Delivered' && (
                                            <button
                                                onClick={() => releaseEscrowHandler(order)}
                                                disabled={actionLoading === order._id}
                                                className="px-4 py-2 bg-green-600 text-white rounded-xl text-xs font-bold hover:bg-green-700 flex items-center gap-2"
                                            >
                                                {actionLoading === order._id ? <Loader2 className="animate-spin" size={12} /> : <CheckCircle2 size={14} />}
                                                <span>Release Funds</span>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* TAB CONTENT: inspections (Inspector context) */}
            {activeTab === 'inspections' && user.role === 'Inspector' && (
                <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-6">
                    <div>
                        <h3 className="text-2xl font-black text-slate-900 tracking-tight">Quality Inspection Queue</h3>
                        <p className="text-sm text-slate-400 font-medium">Verify crop health and list official quality parameters on-chain.</p>
                    </div>
                    {loadingOrders ? (
                        <div className="flex justify-center py-8"><Loader2 className="animate-spin text-slate-400" size={32} /></div>
                    ) : (
                        <div className="space-y-6">
                            {orders.asSeller.concat(orders.asBuyer).length === 0 ? (
                                <div className="text-center p-8 bg-slate-50 rounded-2xl italic text-slate-400 text-sm">No active order records found to inspect.</div>
                            ) : (
                                orders.asSeller.concat(orders.asBuyer).map(order => (
                                    <div key={order._id} className="p-6 bg-slate-50 rounded-3xl border border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                                        <div className="space-y-1">
                                            <p className="text-sm font-black text-slate-900">Order #{order.blockchainOrderId}</p>
                                            <p className="text-xs text-slate-500 font-bold">Crop: {order.listingId?.cropType} | Qty: {order.quantity} kg | Escrow Status: {order.status}</p>
                                            {order.inspectionHash ? (
                                                <p className="text-[10px] text-green-600 font-mono flex items-center gap-1"><CheckCircle2 size={12} /> Quality Certified: {order.inspectionHash}</p>
                                            ) : (
                                                <p className="text-[10px] text-red-500 font-mono">Uninspected</p>
                                            )}
                                        </div>

                                        {!order.inspectionHash && (
                                            <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto items-end">
                                                <div>
                                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Grade</label>
                                                    <select
                                                        onChange={(e) => setInspectorReport(prev => ({ ...prev, grade: e.target.value }))}
                                                        className="mt-1 p-2 bg-white border border-slate-200 rounded-lg font-bold text-xs"
                                                    >
                                                        <option value="A">Grade A</option>
                                                        <option value="B">Grade B</option>
                                                        <option value="C">Grade C</option>
                                                    </select>
                                                </div>
                                                <div className="flex-1 md:w-48">
                                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Audit Notes</label>
                                                    <input
                                                        type="text"
                                                        placeholder="Inspect findings..."
                                                        onChange={(e) => setInspectorReport(prev => ({ ...prev, notes: e.target.value }))}
                                                        className="mt-1 p-2 bg-white border border-slate-200 rounded-lg text-xs w-full"
                                                    />
                                                </div>
                                                <button
                                                    onClick={() => submitInspectionReport(order)}
                                                    disabled={actionLoading === order._id}
                                                    className="px-4 py-2 bg-green-600 text-white rounded-xl text-xs font-bold hover:bg-green-700 flex items-center gap-2 h-[34px]"
                                                >
                                                    {actionLoading === order._id ? <Loader2 className="animate-spin" size={12} /> : <Clipboard size={14} />}
                                                    <span>Register Quality Certificate</span>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default FarmerDashboard;
