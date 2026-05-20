import React, { useState, useRef, useCallback } from 'react';
import { Upload, Bug, Loader2, ShieldCheck, AlertTriangle, Leaf, ArrowRight, RotateCcw, Sparkles } from 'lucide-react';

const DiseasePrediction = () => {
    const [selectedImage, setSelectedImage] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    const [isDragOver, setIsDragOver] = useState(false);
    const fileInputRef = useRef(null);

    const handleFile = useCallback((file) => {
        if (!file || !file.type.startsWith('image/')) {
            setError('Please upload a valid image file (JPG, PNG, etc.)');
            return;
        }
        setSelectedImage(file);
        setPreviewUrl(URL.createObjectURL(file));
        setResult(null);
        setError(null);
    }, []);

    const handleImageChange = (e) => {
        const file = e.target.files?.[0];
        if (file) handleFile(file);
    };

    const handleDrop = useCallback((e) => {
        e.preventDefault();
        setIsDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) handleFile(file);
    }, [handleFile]);

    const handleDragOver = useCallback((e) => {
        e.preventDefault();
        setIsDragOver(true);
    }, []);

    const handleDragLeave = useCallback(() => {
        setIsDragOver(false);
    }, []);

    const runPrediction = async () => {
        if (!selectedImage) return;

        setIsAnalyzing(true);
        setError(null);
        setResult(null);

        const formData = new FormData();
        formData.append('image', selectedImage);

        try {
            const response = await fetch('http://localhost:8000/predict-disease', {
                method: 'POST',
                body: formData,
            });
            const data = await response.json();

            if (data.status === 'error') {
                setError(data.message || 'Prediction failed.');
            } else {
                setResult(data);
            }
        } catch (err) {
            console.error('Disease prediction failed:', err);
            setError('Could not connect to AI Engine. Make sure the server is running on port 8000.');
        } finally {
            setIsAnalyzing(false);
        }
    };

    const resetAll = () => {
        setSelectedImage(null);
        setPreviewUrl(null);
        setResult(null);
        setError(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    return (
        <div className="max-w-5xl mx-auto px-4 py-8">
            {/* Header */}
            <div className="text-center mb-12">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-red-500 to-orange-500 text-white mb-6 shadow-xl shadow-red-500/25">
                    <Bug size={32} />
                </div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-3">
                    Plant Disease <span className="bg-gradient-to-r from-red-600 to-orange-500 bg-clip-text text-transparent">Detector</span>
                </h1>
                <p className="text-slate-500 text-lg max-w-xl mx-auto font-medium">
                    Upload a photo of a plant leaf and our AI will identify potential diseases instantly using deep learning.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left: Upload Panel */}
                <div className="space-y-6">
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                            <Upload size={20} className="text-slate-400" />
                            Upload Leaf Image
                        </h3>

                        {/* Drop Zone */}
                        <div
                            onDrop={handleDrop}
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onClick={() => fileInputRef.current?.click()}
                            className={`relative rounded-xl border-2 border-dashed cursor-pointer transition-all duration-300 overflow-hidden ${isDragOver
                                    ? 'border-green-400 bg-green-50 scale-[1.02]'
                                    : previewUrl
                                        ? 'border-slate-200 bg-slate-50'
                                        : 'border-slate-300 bg-slate-50/50 hover:border-green-400 hover:bg-green-50/30'
                                }`}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleImageChange}
                                className="hidden"
                            />

                            {previewUrl ? (
                                <div className="relative group">
                                    <img
                                        src={previewUrl}
                                        alt="Uploaded leaf"
                                        className="w-full h-72 object-cover rounded-lg"
                                    />
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                                        <span className="text-white font-bold text-sm bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full">
                                            Click to change image
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <div className="py-16 flex flex-col items-center justify-center text-center px-6">
                                    <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mb-4">
                                        <Upload size={24} className="text-slate-400" />
                                    </div>
                                    <p className="font-bold text-slate-700 mb-1">
                                        Drop a leaf image here or click to browse
                                    </p>
                                    <p className="text-sm text-slate-400">
                                        Supports JPG, PNG, WEBP
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Actions */}
                        <div className="flex gap-3 mt-5">
                            <button
                                onClick={runPrediction}
                                disabled={!selectedImage || isAnalyzing}
                                className="flex-1 py-3.5 bg-gradient-to-r from-red-600 to-orange-500 text-white rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-lg hover:shadow-red-500/25 transition-all active:scale-[0.98]"
                            >
                                {isAnalyzing ? (
                                    <>
                                        <Loader2 className="animate-spin" size={20} />
                                        <span>Analyzing...</span>
                                    </>
                                ) : (
                                    <>
                                        <Sparkles size={20} />
                                        <span>Detect Disease</span>
                                    </>
                                )}
                            </button>

                            {(previewUrl || result) && (
                                <button
                                    onClick={resetAll}
                                    className="px-4 py-3.5 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all active:scale-[0.98]"
                                    title="Reset"
                                >
                                    <RotateCcw size={20} />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Supported Crops Info */}
                    <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-5 text-white">
                        <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Supported Crops</h4>
                        <div className="flex flex-wrap gap-2">
                            {['Apple', 'Tomato', 'Corn', 'Grape', 'Potato', 'Pepper', 'Cherry', 'Peach', 'Strawberry', 'Orange', 'Soybean', 'Squash', 'Blueberry', 'Raspberry'].map(crop => (
                                <span key={crop} className="px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-slate-300 border border-white/5">
                                    {crop}
                                </span>
                            ))}
                        </div>
                        <p className="text-xs text-slate-500 mt-3">Powered by ResNet9 · Trained on 38 disease classes</p>
                    </div>
                </div>

                {/* Right: Results Panel */}
                <div className="space-y-6">
                    {error && (
                        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-start gap-3 animate-in fade-in slide-in-from-top-4 duration-300">
                            <AlertTriangle className="text-red-500 shrink-0 mt-0.5" size={20} />
                            <div>
                                <p className="font-bold text-red-800 text-sm">Analysis Failed</p>
                                <p className="text-red-600 text-sm mt-1">{error}</p>
                            </div>
                        </div>
                    )}

                    {!result && !error && (
                        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                            <div className="h-64 flex flex-col items-center justify-center text-center">
                                <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center mb-4">
                                    <Leaf size={36} className="text-slate-200" />
                                </div>
                                <p className="text-slate-400 font-semibold">Upload a leaf image to see results</p>
                                <p className="text-slate-300 text-sm mt-1">Our AI analyses 38 plant disease types</p>
                            </div>
                        </div>
                    )}

                    {result && (
                        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-6 duration-500">
                            {/* Main Result Card */}
                            <div className={`rounded-2xl p-6 border shadow-sm ${result.is_healthy
                                    ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-200'
                                    : 'bg-gradient-to-br from-red-50 to-orange-50 border-red-200'
                                }`}>
                                <div className="flex items-start justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${result.is_healthy
                                                ? 'bg-green-600 text-white shadow-lg shadow-green-600/25'
                                                : 'bg-red-600 text-white shadow-lg shadow-red-600/25'
                                            }`}>
                                            {result.is_healthy ? <ShieldCheck size={24} /> : <AlertTriangle size={24} />}
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Status</p>
                                            <p className={`text-xl font-black ${result.is_healthy ? 'text-green-700' : 'text-red-700'}`}>
                                                {result.is_healthy ? 'Healthy Plant' : 'Disease Detected'}
                                            </p>
                                        </div>
                                    </div>
                                    <div className={`px-3 py-1.5 rounded-full text-xs font-bold ${result.is_healthy
                                            ? 'bg-green-600 text-white'
                                            : 'bg-red-600 text-white'
                                        }`}>
                                        {result.confidence}% confident
                                    </div>
                                </div>

                                {/* Confidence Bar */}
                                <div className="w-full h-2.5 bg-white/60 rounded-full overflow-hidden mb-4">
                                    <div
                                        className={`h-full rounded-full transition-all duration-1000 ease-out ${result.is_healthy
                                                ? 'bg-gradient-to-r from-green-500 to-emerald-400'
                                                : 'bg-gradient-to-r from-red-500 to-orange-400'
                                            }`}
                                        style={{ width: `${result.confidence}%` }}
                                    />
                                </div>
                            </div>

                            {/* Details Card */}
                            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                                <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">Diagnosis Details</h4>
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between py-3 border-b border-slate-100">
                                        <span className="text-sm font-semibold text-slate-500">Plant Type</span>
                                        <span className="text-sm font-bold text-slate-900 bg-slate-100 px-3 py-1 rounded-lg">{result.plant}</span>
                                    </div>
                                    <div className="flex items-center justify-between py-3 border-b border-slate-100">
                                        <span className="text-sm font-semibold text-slate-500">Disease</span>
                                        <span className={`text-sm font-bold px-3 py-1 rounded-lg ${result.is_healthy
                                                ? 'text-green-800 bg-green-100'
                                                : 'text-red-800 bg-red-100'
                                            }`}>
                                            {result.disease}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between py-3 border-b border-slate-100">
                                        <span className="text-sm font-semibold text-slate-500">Confidence</span>
                                        <span className="text-sm font-bold text-slate-900">{result.confidence}%</span>
                                    </div>
                                    <div className="flex items-center justify-between py-3">
                                        <span className="text-sm font-semibold text-slate-500">AI Engine</span>
                                        <span className="text-xs font-bold text-slate-400 bg-slate-50 px-3 py-1 rounded-lg border border-slate-100">{result.engine}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Quality Assessment & Pricing */}
                            {result.quality_index !== undefined && (
                                <>
                                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                                        <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">Quality & Market Assessment</h4>
                                        <div className="space-y-5">
                                            <div>
                                                <div className="flex justify-between items-end mb-2">
                                                    <span className="text-sm font-bold text-slate-700">Quality Index</span>
                                                    <span className="text-sm font-black text-slate-900">{result.quality_index} / 100</span>
                                                </div>
                                                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full ${result.quality_index > 80 ? 'bg-green-500' : result.quality_index > 50 ? 'bg-orange-400' : 'bg-red-500'}`}
                                                        style={{ width: `${result.quality_index}%` }}
                                                    />
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                                                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Severity</span>
                                                    <span className={`text-sm font-bold px-2 py-0.5 rounded ${result.is_deadly ? 'bg-red-100 text-red-700' :
                                                            result.severity === 'high' ? 'bg-orange-100 text-orange-700' :
                                                                result.severity === 'none' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                                                        }`}>
                                                        {result.severity_label}
                                                    </span>
                                                </div>
                                                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                                                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Grade</span>
                                                    <span className="text-lg font-black text-slate-800">{result.quality_grade}</span>
                                                </div>
                                            </div>

                                            <div className="p-4 bg-green-50/50 rounded-xl border border-green-100">
                                                <span className="block text-[10px] font-bold text-green-600 uppercase tracking-wider mb-2">Market Price Estimate</span>
                                                <div className="flex items-baseline gap-2">
                                                    <span className="text-3xl font-black text-slate-900">₹{result.estimated_price_inr}</span>
                                                    <span className="text-sm font-bold text-slate-500">/ {result.price_unit}</span>
                                                </div>
                                                <p className="text-xs text-slate-500 mt-1 font-medium">
                                                    Range: ₹{result.price_range_inr.min} - ₹{result.price_range_inr.max}
                                                    <span className="mx-2">•</span>
                                                    Base: ₹{result.base_price_inr}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* List to Marketplace Form */}
                                    <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-xl">
                                        <h4 className="text-lg font-black tracking-tight mb-1">List on Marketplace</h4>
                                        <p className="text-sm text-slate-400 font-medium mb-5">Sell this batch directly at the estimated market price.</p>

                                        <form className="space-y-4" onSubmit={async (e) => {
                                            e.preventDefault();
                                            const qty = e.target.quantity.value;
                                            const farmer = e.target.farmerName.value;
                                            const loc = e.target.location.value;

                                            try {
                                                const res = await fetch('http://localhost:5001/api/crops/quick-list', {
                                                    method: 'POST',
                                                    headers: { 'Content-Type': 'application/json' },
                                                    body: JSON.stringify({
                                                        cropType: result.plant,
                                                        quantity: qty,
                                                        pricePerUnit: result.estimated_price_inr,
                                                        qualityGrade: result.quality_grade,
                                                        healthScore: result.quality_index,
                                                        diseaseName: result.disease,
                                                        farmerName: farmer,
                                                        location: loc,
                                                        image: previewUrl // Note: Real app needs to upload and get persistent URL
                                                    })
                                                });
                                                if (res.ok) alert('Successfully listed on the marketplace!');
                                            } catch (err) {
                                                console.error('Failed to list:', err);
                                                alert('Failed to list item.');
                                            }
                                        }}>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Quantity ({result.price_unit})</label>
                                                    <input type="number" name="quantity" required min="1" className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-white outline-none focus:border-green-400 transition-colors" placeholder="e.g. 500" />
                                                </div>
                                                <div>
                                                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Price (₹)</label>
                                                    <input type="number" disabled value={result.estimated_price_inr} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-slate-300 outline-none cursor-not-allowed" />
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Your Name</label>
                                                    <input type="text" name="farmerName" required className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-white outline-none focus:border-green-400 transition-colors" placeholder="Karan Singh" />
                                                </div>
                                                <div>
                                                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Location</label>
                                                    <input type="text" name="location" required className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-white outline-none focus:border-green-400 transition-colors" placeholder="Punjab, India" />
                                                </div>
                                            </div>
                                            <button type="submit" className="w-full mt-2 py-3.5 bg-green-500 hover:bg-green-400 text-slate-900 rounded-xl font-black flex items-center justify-center gap-2 transition-all active:scale-[0.98]">
                                                <span>List Fruit • ₹{result.estimated_price_inr} / {result.price_unit}</span>
                                                <ArrowRight size={18} />
                                            </button>
                                        </form>
                                    </div>
                                </>
                            )}

                            {/* Action: Try Again */}
                            <button
                                onClick={resetAll}
                                className="w-full py-3.5 bg-slate-900 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-all active:scale-[0.98] shadow-lg shadow-slate-900/10"
                            >
                                <RotateCcw size={18} />
                                <span>Analyze Another Leaf</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default DiseasePrediction;
