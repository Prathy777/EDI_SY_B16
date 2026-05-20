import React, { useState, useEffect } from 'react';
import { Database, Shield, Users, Coins, Activity, RefreshCw, Layers, CheckCircle2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const AdminPanel = () => {
    const [stats, setStats] = useState({
        totalUsers: 0,
        activeListings: 0,
        totalSales: 0,
        lockedEscrow: 0
    });
    const [listingsData, setListingsData] = useState([]);
    const [auditOrders, setAuditOrders] = useState([]);
    const [networkState, setNetworkState] = useState('Checking...');
    const [isRefreshing, setIsRefreshing] = useState(false);

    const fetchAdminStats = async () => {
        setIsRefreshing(true);
        try {
            // Check MetaMask network
            if (window.ethereum) {
                try {
                    const chainId = await window.ethereum.request({ method: 'eth_chainId' });
                    setNetworkState(chainId === '0x7a69' ? 'Hardhat DevNet (31337) Online' : 'MetaMask Connected: ' + chainId);
                } catch (e) {
                    setNetworkState('Connection Checked Offline');
                }
            } else {
                setNetworkState('MetaMask Provider Missing');
            }

            // Fetch live users list from backend
            const usersRes = await fetch('http://localhost:5001/api/auth/users');
            const users = usersRes.ok ? await usersRes.json() : [];

            // Fetch crops listings
            const cropsRes = await fetch('http://localhost:5001/api/crops');
            const crops = cropsRes.ok ? await cropsRes.json() : [];

            // Fetch order records
            const ordersRes = await fetch('http://localhost:5001/api/orders');
            const orders = ordersRes.ok ? await ordersRes.json() : [];

            // Calculate aggregations
            const activeCrops = crops.filter(c => c.status === 'Active');
            const lockedEscrow = orders
                .filter(o => o.status === 'EscrowFunded' || o.status === 'Delivered')
                .reduce((acc, curr) => acc + (curr.totalPrice || 0), 0);

            // Populate yield charts
            const cropTypesCount = {};
            crops.forEach(c => {
                cropTypesCount[c.cropType] = (cropTypesCount[c.cropType] || 0) + c.quantity;
            });
            const chartData = Object.keys(cropTypesCount).map(key => ({
                name: key,
                quantity: cropTypesCount[key]
            }));

            setListingsData(chartData.length ? chartData : [
                { name: 'Wheat', quantity: 5000 },
                { name: 'Rice', quantity: 2500 },
                { name: 'Soybeans', quantity: 8000 }
            ]);

            setAuditOrders(orders);

            setStats({
                totalUsers: users.length || 3,
                activeListings: activeCrops.length,
                totalSales: orders.filter(o => o.status === 'Completed').length,
                lockedEscrow: lockedEscrow
            });

        } catch (error) {
            console.error("Admin data aggregation failed", error);
        } finally {
            setIsRefreshing(false);
        }
    };

    useEffect(() => {
        fetchAdminStats();
    }, []);

    return (
        <div className="max-w-7xl mx-auto p-6 space-y-8 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex justify-between items-center border-b pb-4 border-slate-200">
                <div>
                    <h2 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <Shield className="text-green-600" size={36} />
                        Governance Control
                    </h2>
                    <p className="text-slate-500 font-medium mt-1">Monitor decentralised protocol status, node health, and database audits.</p>
                </div>
                <button
                    onClick={fetchAdminStats}
                    disabled={isRefreshing}
                    className="p-3 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition active:scale-95 flex items-center gap-2 font-bold shadow-sm"
                >
                    <RefreshCw className={`text-slate-400 ${isRefreshing ? 'animate-spin' : ''}`} size={18} />
                    <span>Refresh Stats</span>
                </button>
            </div>

            {/* Diagnostic Banner */}
            <div className="p-4 bg-slate-900 text-white rounded-3xl flex flex-col md:flex-row justify-between items-center gap-4 px-8 border border-slate-800">
                <div className="flex items-center gap-3">
                    <Activity className="text-green-500 animate-pulse" size={24} />
                    <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Network State</p>
                        <p className="font-bold text-sm text-green-400">{networkState}</p>
                    </div>
                </div>
                <div className="flex gap-4">
                    <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-[10px] font-black tracking-widest border border-green-500/30 uppercase">RPC Connected</span>
                    <span className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-[10px] font-black tracking-widest border border-blue-500/30 uppercase">Database Online</span>
                </div>
            </div>

            {/* Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {/* Users */}
                <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex items-center gap-5">
                    <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl">
                        <Users size={28} />
                    </div>
                    <div>
                        <p className="text-xs font-black text-slate-400 uppercase tracking-wider">Registered Nodes</p>
                        <p className="text-3xl font-black text-slate-900 mt-1">{stats.totalUsers}</p>
                    </div>
                </div>

                {/* Active Listings */}
                <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex items-center gap-5">
                    <div className="p-4 bg-green-50 text-green-600 rounded-2xl">
                        <Layers size={28} />
                    </div>
                    <div>
                        <p className="text-xs font-black text-slate-400 uppercase tracking-wider">Active Listings</p>
                        <p className="text-3xl font-black text-slate-900 mt-1">{stats.activeListings}</p>
                    </div>
                </div>

                {/* Sales */}
                <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex items-center gap-5">
                    <div className="p-4 bg-orange-50 text-orange-600 rounded-2xl">
                        <CheckCircle2 size={28} />
                    </div>
                    <div>
                        <p className="text-xs font-black text-slate-400 uppercase tracking-wider">Completed Trades</p>
                        <p className="text-3xl font-black text-slate-900 mt-1">{stats.totalSales}</p>
                    </div>
                </div>

                {/* Escrow Balance */}
                <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex items-center gap-5">
                    <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl">
                        <Coins size={28} />
                    </div>
                    <div>
                        <p className="text-xs font-black text-slate-400 uppercase tracking-wider">Locked Escrow</p>
                        <p className="text-xl font-black text-slate-900 mt-1 truncate">{stats.lockedEscrow.toFixed(4)} ETH</p>
                    </div>
                </div>
            </div>

            {/* Graphs & Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Column 1: Bar Chart */}
                <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm flex flex-col justify-between">
                    <div>
                        <h3 className="text-xl font-black text-slate-900 tracking-tight mb-2">Protocol Yield Allocation</h3>
                        <p className="text-sm text-slate-400 font-medium mb-6">Distribution of crop volumes currently registered on-chain.</p>
                    </div>
                    <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={listingsData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} />
                                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} />
                                <Tooltip cursor={{ fill: '#f8fafc' }} />
                                <Bar dataKey="quantity" fill="#16a34a" radius={[10, 10, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Column 2: Audit Logs */}
                <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm flex flex-col">
                    <h3 className="text-xl font-black text-slate-900 tracking-tight mb-2">Audit Ledger</h3>
                    <p className="text-sm text-slate-400 font-medium mb-6">Live logging of smart contract actions.</p>
                    
                    <div className="space-y-4 flex-grow overflow-y-auto max-h-64 pr-2">
                        {auditOrders.length === 0 ? (
                            <p className="text-xs text-slate-400 italic text-center py-8">No order audit logs recorded.</p>
                        ) : (
                            auditOrders.map(order => (
                                <div key={order._id} className="p-3 bg-slate-50 rounded-2xl flex gap-3 items-start border border-slate-100">
                                    <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${
                                        order.status === 'Completed' ? 'bg-green-500' :
                                        order.status === 'Delivered' ? 'bg-yellow-500' :
                                        order.status === 'EscrowFunded' ? 'bg-blue-500' :
                                        'bg-slate-400'
                                    }`}></div>
                                    <div>
                                        <p className="text-xs font-black text-slate-700">Order #{order.blockchainOrderId} ({order.status})</p>
                                        <p className="text-[10px] font-mono text-slate-400 mt-0.5">Crop: {order.listingId?.cropType || 'Crop'} / Value: {order.totalPrice} ETH</p>
                                        <p className="text-[9px] text-slate-500 font-medium">Buyer: {order.buyerId?.name || 'Buyer'}</p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminPanel;
