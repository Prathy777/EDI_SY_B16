import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Home, LayoutDashboard, ShoppingCart, ShieldCheck, Leaf, UserCircle, Bug, X, LogOut, AlertTriangle, Shield } from 'lucide-react';
import Marketplace from './components/Marketplace';
import FarmerDashboard from './components/FarmerDashboard';
import ProductVerification from './components/ProductVerification';
import DiseasePrediction from './components/DiseasePrediction';
import AdminPanel from './components/AdminPanel';
import { connectWallet, getContract } from './utils/web3';
import io from 'socket.io-client';

function App() {
  const [user, setUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' or 'register'
  const [authError, setAuthError] = useState('');
  const [notifications, setNotifications] = useState([]);

  // Load session on startup
  useEffect(() => {
    const savedUser = localStorage.getItem('agrochain_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  // WebSockets notifications listener
  useEffect(() => {
    const socket = io('http://localhost:5001');
    socket.on('notification', (notif) => {
      setNotifications(prev => [notif, ...prev].slice(0, 5));
      setTimeout(() => {
        setNotifications(prev => prev.filter(n => n !== notif));
      }, 6000);
    });
    return () => socket.disconnect();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('agrochain_user');
    localStorage.removeItem('agrochain_token');
    setUser(null);
  };

  const handleMetaMaskConnect = async () => {
    setAuthError('');
    try {
      const address = await connectWallet();
      // Try login
      const res = await fetch('http://localhost:5001/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ walletAddress: address })
      });
      const data = await res.json();
      
      if (res.ok) {
        localStorage.setItem('agrochain_user', JSON.stringify(data.user));
        localStorage.setItem('agrochain_token', data.token);
        setUser(data.user);
        setShowAuthModal(false);
      } else {
        setAuthMode('register');
        setAuthError('Wallet not registered on database. Please fill in your name and role to register.');
        setTimeout(() => {
          const input = document.querySelector('input[name="walletAddress"]');
          if (input) {
            input.value = address;
          }
        }, 100);
      }
    } catch (err) {
      setAuthError(err.message || 'MetaMask connection failed');
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    const form = e.target;
    const walletAddress = form.walletAddress.value;

    if (!walletAddress) {
      setAuthError('Wallet address is required');
      return;
    }

    try {
      if (authMode === 'login') {
        const res = await fetch('http://localhost:5001/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ walletAddress })
        });
        const data = await res.json();

        if (!res.ok) throw new Error(data.error || 'Login failed');

        localStorage.setItem('agrochain_user', JSON.stringify(data.user));
        localStorage.setItem('agrochain_token', data.token);
        setUser(data.user);
        setShowAuthModal(false);

      } else {
        const role = form.role.value;
        const name = form.name.value;
        const contact = form.contact.value;

        // Blockchain registration transaction
        let roleInt = 1; // Farmer
        if (role === 'Buyer') roleInt = 2;
        if (role === 'Inspector') roleInt = 3;

        setAuthError('Blockchain Action: Please sign registration in MetaMask...');
        try {
          const contract = await getContract(true);
          const tx = await contract.registerUser(roleInt, name);
          setAuthError('Waiting for blockchain confirmation...');
          await tx.wait();
        } catch (contractErr) {
          console.error("Blockchain registration error:", contractErr);
          if (contractErr.message && contractErr.message.includes("Already registered")) {
            console.log("Already registered on-chain. Proceeding to database sync.");
          } else {
            throw new Error(contractErr.reason || contractErr.message || "On-chain registration failed");
          }
        }

        setAuthError('Syncing credentials with database...');
        const res = await fetch('http://localhost:5001/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ walletAddress, role, name, contact })
        });
        const data = await res.json();

        if (!res.ok) throw new Error(data.error || 'Registration failed');

        localStorage.setItem('agrochain_user', JSON.stringify(data.user));
        localStorage.setItem('agrochain_token', data.token);
        setUser(data.user);
        setShowAuthModal(false);
      }
    } catch (err) {
      setAuthError(err.message);
    }
  };

  return (
    <Router>
      <div className="min-h-screen flex flex-col bg-slate-50/50 font-sans selection:bg-green-100">
        <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200 shadow-sm">
          <div className="container mx-auto px-6 h-20 flex justify-between items-center">
            <Link to="/" className="text-2xl font-black flex items-center space-x-2 group">
              <div className="p-2 bg-green-600 rounded-xl text-white group-hover:rotate-12 transition-transform shadow-lg shadow-green-600/20">
                <Leaf size={24} />
              </div>
              <span className="tracking-tighter bg-gradient-to-r from-slate-900 to-slate-600 bg-clip-text text-transparent">AgroChain</span>
            </Link>

            <div className="hidden md:flex space-x-10 items-center">
              <Link to="/marketplace" className="text-sm font-bold text-slate-600 hover:text-green-600 transition-colors flex items-center gap-2">
                <ShoppingCart size={18} />
                <span>Marketplace</span>
              </Link>
              <Link to="/dashboard" className="text-sm font-bold text-slate-600 hover:text-green-600 transition-colors flex items-center gap-2">
                <LayoutDashboard size={18} />
                <span>Dashboard</span>
              </Link>
              <Link to="/verify" className="text-sm font-bold text-slate-600 hover:text-green-600 transition-colors flex items-center gap-2">
                <ShieldCheck size={18} />
                <span>Verify</span>
              </Link>
              <Link to="/disease" className="text-sm font-bold text-slate-600 hover:text-red-500 transition-colors flex items-center gap-2">
                <Bug size={18} />
                <span>Disease AI</span>
              </Link>
              {user && (
                <Link to="/admin" className="text-sm font-bold text-slate-600 hover:text-green-600 transition-colors flex items-center gap-2">
                  <Shield size={18} />
                  <span>Admin</span>
                </Link>
              )}
            </div>

            <div className="flex items-center space-x-4">
              {user ? (
                <div className="flex items-center gap-4">
                  <div className="hidden sm:flex flex-col items-end">
                    <span className="text-sm font-bold text-slate-900">{user.name}</span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{user.role}</span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="p-2.5 bg-slate-100 text-slate-600 rounded-xl hover:bg-red-50 hover:text-red-600 transition-colors"
                    title="Logout"
                  >
                    <LogOut size={20} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="hidden sm:flex items-center space-x-2 px-5 py-2.5 bg-slate-900 border border-slate-800 text-white rounded-xl font-bold hover:bg-slate-800 transition active:scale-95 shadow-lg shadow-slate-900/10"
                >
                  <UserCircle size={20} className="text-slate-400" />
                  <span>Connect Hub</span>
                </button>
              )}
            </div>
          </div>
        </nav>

        <main className="flex-grow container mx-auto pt-28 pb-12 px-6">
          <Routes>
            <Route path="/" element={
              <div className="py-20 text-center animate-in fade-in slide-in-from-bottom-12 duration-1000">
                <div className="inline-block p-4 bg-green-50 rounded-3xl text-green-600 mb-8 border border-green-100">
                  <Leaf size={48} />
                </div>
                <h1 className="text-7xl font-black text-slate-900 tracking-tighter mb-8 leading-[1.1]">
                  Building a <span className="bg-gradient-to-r from-green-600 to-emerald-500 bg-clip-text text-transparent underline decoration-green-600/20 decoration-8 underline-offset-8">Transparent</span> <br /> Agricultural Future.
                </h1>
                <p className="text-xl text-slate-500 max-w-3xl mx-auto font-medium leading-relaxed">
                  AgroChain uses Ethereum and AI to bridge the trust gap between smallholder farmers and global buyers.
                  Quality is verified in real-time, payments are secured in escrow.
                </p>
                <div className="mt-12 flex items-center justify-center gap-4">
                  <Link to="/marketplace" className="h-14 px-8 bg-green-600 text-white rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-green-700 transition shadow-xl shadow-green-600/30">
                    Explore Market
                  </Link>
                  <button
                    onClick={() => !user && setShowAuthModal(true)}
                    className="h-14 px-8 bg-white text-slate-900 border border-slate-200 rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-slate-50 transition"
                  >
                    {user ? <Link to="/dashboard">Go to Dashboard</Link> : "Join as a Farmer"}
                  </button>
                </div>
              </div>
            } />
            <Route path="/marketplace" element={<Marketplace />} />
            <Route path="/dashboard" element={<FarmerDashboard />} />
            <Route path="/verify" element={<ProductVerification />} />
            <Route path="/disease" element={<DiseasePrediction />} />
            <Route path="/admin" element={<AdminPanel />} />
          </Routes>
        </main>

        <footer className="border-t border-slate-200 bg-white/50 py-12 mt-auto">
          <div className="container mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-slate-900 rounded-lg flex items-center justify-center text-white">
                <Leaf size={16} />
              </div>
              <span className="font-black text-slate-900 tracking-tight">AgroChain</span>
            </div>
            <p className="text-slate-400 text-sm font-bold uppercase tracking-widest italic leading-none pt-1">
              Decentralized Agriculture & Infrastructure © 2026
            </p>
            <div className="flex gap-8">
              <span className="text-slate-400 font-bold text-xs uppercase cursor-pointer hover:text-slate-900 transition-colors">Privacy</span>
              <span className="text-slate-400 font-bold text-xs uppercase cursor-pointer hover:text-slate-900 transition-colors">Terms</span>
              <span className="text-slate-400 font-bold text-xs uppercase cursor-pointer hover:text-slate-900 transition-colors">Contact</span>
            </div>
          </div>
        </footer>

        {/* Auth Modal Overlay */}
        {showAuthModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setShowAuthModal(false)}></div>

            <div className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <div className="flex items-center gap-2 text-slate-900">
                  <UserCircle size={24} className="text-green-600" />
                  <h3 className="text-xl font-black tracking-tight cursor-default">Connect Hub</h3>
                </div>
                <button onClick={() => setShowAuthModal(false)} className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>

              <div className="p-6">
                <div className="flex p-1 bg-slate-100 rounded-xl mb-6">
                  <button
                    className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${authMode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    onClick={() => { setAuthMode('login'); setAuthError(''); }}
                  >
                    Login
                  </button>
                  <button
                    className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${authMode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    onClick={() => { setAuthMode('register'); setAuthError(''); }}
                  >
                    Register
                  </button>
                </div>

                {authError && (
                  <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3">
                    <AlertTriangle size={18} className="text-red-500 mt-0.5 shrink-0" />
                    <p className="text-sm font-medium text-red-800">{authError}</p>
                  </div>
                )}

                <form onSubmit={handleAuthSubmit} className="space-y-4">
                  {/* Connect Wallet Helper */}
                  {window.ethereum && (
                    <button
                      type="button"
                      onClick={handleMetaMaskConnect}
                      className="w-full mb-2 py-3 bg-green-50 hover:bg-green-100 text-green-700 rounded-xl font-bold flex items-center justify-center gap-2 border border-green-200 transition-all active:scale-[0.98]"
                    >
                      <UserCircle size={20} className="text-green-600" />
                      <span>Connect with MetaMask</span>
                    </button>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Wallet Address</label>
                    <input
                      type="text"
                      name="walletAddress"
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 outline-none focus:bg-white focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all font-mono text-sm"
                      placeholder="0x..."
                    />
                  </div>

                  {authMode === 'register' && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-300">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Full Name</label>
                        <input
                          type="text"
                          name="name"
                          required
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 outline-none focus:bg-white focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all font-medium"
                          placeholder="Arjun Verma"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Role</label>
                          <select
                            name="role"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 outline-none focus:bg-white focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all font-medium appearance-none cursor-pointer"
                          >
                            <option value="Farmer">Farmer</option>
                            <option value="Buyer">Buyer</option>
                            <option value="Inspector">Inspector</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Contact</label>
                          <input
                            type="text"
                            name="contact"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 outline-none focus:bg-white focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all font-medium"
                            placeholder="+91..."
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full mt-4 py-3.5 bg-slate-900 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-all active:scale-[0.98] shadow-lg shadow-slate-900/10"
                  >
                    <span>{authMode === 'login' ? 'Sign In' : 'Create Account'}</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Toast Notifications */}
        <div className="fixed bottom-6 right-6 z-[200] space-y-3 max-w-sm w-full pointer-events-none">
          {notifications.map((notif, index) => (
            <div key={index} className="pointer-events-auto bg-slate-900/95 backdrop-blur-md text-white border border-slate-800 p-4 rounded-2xl shadow-2xl flex gap-3 items-start animate-in slide-in-from-bottom-5 duration-300">
              <div className="p-2 bg-green-500/20 text-green-400 rounded-xl shrink-0 mt-0.5 animate-pulse">
                <Leaf size={16} />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-green-400">{notif.type.replace('_', ' ')}</p>
                <p className="text-sm font-medium mt-1 leading-normal text-slate-200">{notif.message}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Router>
  );
}

export default App;
