import React, { useState } from 'react';
import { Upload, Activity, Tag, ChevronRight, AlertCircle, CheckCircle2, Loader2, Image as ImageIcon } from 'lucide-react';

const FarmerDashboard = () => {
    const [selectedImages, setSelectedImages] = useState([]);
    const [previewUrls, setPreviewUrls] = useState([]);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisResult, setAnalysisResult] = useState(null);
    const [isListing, setIsListing] = useState(false);
    const [listingStep, setListingStep] = useState('upload'); // upload, analysis, details, success

    const handleImageChange = (e) => {
        const files = Array.from(e.target.files);
        if (files.length > 10) {
            alert("You can only upload up to 10 images.");
            return;
        }
        setSelectedImages(files);

        // Create preview URLs
        const urls = files.map(file => URL.createObjectURL(file));
        setPreviewUrls(urls);
        setAnalysisResult(null);
        setListingStep('upload');
    };

    const runAIAnalysis = async () => {
        if (selectedImages.length === 0) return;

        setIsAnalyzing(true);
        const formData = new FormData();
        formData.append('crop_type', 'Wheat'); // Default or from a dropdown
        formData.append('land_size', 5.0);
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

    const createListing = async () => {
        setIsListing(true);
        // This would typically involve ethers.js for blockchain and then a backend sync
        // For now, let's mock the success flow
        setTimeout(() => {
            setIsListing(false);
            setListingStep('success');
        }, 2000);
    };

    return (
        <div className="max-w-6xl mx-auto p-6 space-y-8">
            <div className="flex justify-between items-end border-b pb-4 border-slate-200">
                <div>
                    <h2 className="text-3xl font-extrabold text-slate-900">Farmer Dashboard</h2>
                    <p className="text-slate-500 mt-1">Manage your harvest, verify quality with AI, and list on the global market.</p>
                </div>
                <div className="flex space-x-2">
                    <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium border border-green-200">Active Farmer</span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Step 1: Upload */}
                <div className={`p-6 rounded-2xl border transition-all ${listingStep === 'upload' ? 'border-green-500 bg-green-50/30' : 'border-slate-200 bg-white'}`}>
                    <div className="flex items-center space-x-3 mb-6">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${listingStep === 'upload' ? 'bg-green-600 text-white' : 'bg-slate-200 text-slate-500'}`}>1</div>
                        <h3 className="text-xl font-bold text-slate-800">Upload & Inspect</h3>
                    </div>

                    <div className="space-y-4">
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

                {/* Step 2: Analysis Results */}
                <div className={`p-6 rounded-2xl border transition-all ${listingStep === 'analysis' ? 'border-green-500 bg-green-50/30' : 'border-slate-200 bg-white'}`}>
                    <div className="flex items-center space-x-3 mb-6">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${analysisResult ? 'bg-green-600 text-white' : 'bg-slate-200 text-slate-500'}`}>2</div>
                        <h3 className="text-xl font-bold text-slate-800">Quality Report</h3>
                    </div>

                    {!analysisResult ? (
                        <div className="h-40 flex flex-col items-center justify-center text-slate-400 border border-slate-100 rounded-xl bg-slate-50/50 italic">
                            <ImageIcon size={40} className="mb-2 opacity-20" />
                            Waiting for inspection...
                        </div>
                    ) : (
                        <div className="space-y-6">
                            <div className="flex justify-between items-center p-4 bg-white rounded-xl border border-slate-100 shadow-sm">
                                <div>
                                    <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Health Score</p>
                                    <p className="text-3xl font-black text-green-600">{analysisResult.health_score}%</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Quality Grade</p>
                                    <p className="text-3xl font-black text-blue-600">{analysisResult.quality_grade}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-2">
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-600 font-medium tracking-tight">Estimated Yield:</span>
                                    <span className="text-slate-900 font-bold">{analysisResult.estimated_yield_kg} kg</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-600 font-medium tracking-tight">Market Price (Suggested):</span>
                                    <span className="text-slate-900 font-bold text-green-700">${analysisResult.suggested_price_range.min} - ${analysisResult.suggested_price_range.max} / kg</span>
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

                {/* Step 3: Blockchain Listing */}
                <div className={`p-6 rounded-2xl border transition-all ${listingStep === 'details' || listingStep === 'success' ? 'border-green-500 bg-green-50/30' : 'border-slate-200 bg-white'}`}>
                    <div className="flex items-center space-x-3 mb-6">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${listingStep === 'success' ? 'bg-green-600 text-white' : listingStep === 'details' ? 'bg-green-600 text-white' : 'bg-slate-200 text-slate-500'}`}>3</div>
                        <h3 className="text-xl font-bold text-slate-800">Market Listing</h3>
                    </div>

                    {listingStep === 'upload' || listingStep === 'analysis' ? (
                        <div className="h-40 flex flex-col items-center justify-center text-slate-400 border border-slate-100 rounded-xl bg-slate-50/50 italic text-center px-4">
                            Complete the quality report to publish to the blockchain.
                        </div>
                    ) : listingStep === 'details' ? (
                        <div className="space-y-4">
                            <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl flex items-start space-x-3">
                                <AlertCircle className="text-blue-500 mt-0.5" size={18} />
                                <p className="text-xs text-blue-700 leading-relaxed font-medium">Your AI quality certificate will be permanently linked to this listing on the blockchain.</p>
                            </div>

                            <div className="space-y-3">
                                <div>
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Set Price (USD/kg)</label>
                                    <input type="number" defaultValue={analysisResult?.suggested_price_range.min} className="w-full mt-1 p-3 bg-white border border-slate-200 rounded-xl text-lg font-bold text-slate-800 outline-none focus:border-green-500" />
                                </div>
                            </div>

                            <button
                                onClick={createListing}
                                disabled={isListing}
                                className="w-full py-3 bg-green-600 text-white rounded-xl font-bold flex items-center justify-center space-x-2 hover:bg-green-700 transition disabled:opacity-50"
                            >
                                {isListing ? <Loader2 className="animate-spin" size={20} /> : <Tag size={20} />}
                                <span>{isListing ? "Confirming via Wallet..." : "Publish to Market"}</span>
                            </button>
                        </div>
                    ) : (
                        <div className="text-center py-4">
                            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                                <CheckCircle2 size={32} />
                            </div>
                            <h4 className="text-xl font-extrabold text-slate-900 tracking-tight">Listed Successfully!</h4>
                            <p className="text-sm text-slate-500 mt-2 mb-6">Your crop is now live on the decentralised marketplace.</p>
                            <button
                                onClick={() => setListingStep('upload')}
                                className="text-green-700 font-bold hover:underline"
                            >
                                List another crop
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Footer Info */}
            <div className="bg-slate-900 rounded-2xl p-6 text-white flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex items-center space-x-4">
                    <div className="p-3 bg-green-600/20 rounded-xl text-green-400 border border-green-600/30">
                        <Activity size={24} />
                    </div>
                    <div>
                        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Global Market Trend</p>
                        <p className="text-xl font-black">Wheat: $0.54 <span className="text-green-400 text-sm font-bold">▲ 2.4%</span></p>
                    </div>
                </div>
                <div className="flex -space-x-2">
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className="w-10 h-10 rounded-full border-2 border-slate-900 bg-slate-800 flex items-center justify-center text-xs font-bold">U{i}</div>
                    ))}
                    <div className="w-10 h-10 rounded-full border-2 border-slate-900 bg-green-600 flex items-center justify-center text-xs font-bold">+12</div>
                </div>
                <p className="text-slate-400 text-sm font-medium">12 other farmers are currently in active trade.</p>
            </div>
        </div>
    );
};

export default FarmerDashboard;
