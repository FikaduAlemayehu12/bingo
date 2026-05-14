import React, { useState, useEffect } from 'react';
import { getUserStats, applyRefillCode } from '../api';

interface User {
    id: string;
    username: string;
    credit?: number;
    role?: string;
    isSuperAdmin?: boolean;
}

interface ProfilePageProps {
    user: User;
    onNewGame: () => void;
    onLogout: () => void;
}

const ProfilePage: React.FC<ProfilePageProps> = ({ user, onNewGame, onLogout }) => {
    const [stats, setStats] = useState({ balance: 0, totalSpent: 0, totalWon: 0 });
    const [refillCode, setRefillCode] = useState('');
    const [isRefilling, setIsRefilling] = useState(false);
    const [failedAttempts, setFailedAttempts] = useState(0);
    const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

    useEffect(() => {
        getUserStats(user.id).then(setStats).catch(console.error);
    }, [user.id]);

    const handleRefill = async () => {
        if (!refillCode.trim()) return;
        setIsRefilling(true);
        setMessage(null);
        try {
            await applyRefillCode(user.id, refillCode.trim());
            setRefillCode('');
            setFailedAttempts(0);
            setMessage({ text: '✅ Code redeemed successfully!', ok: true });
            const s = await getUserStats(user.id);
            setStats(s);
        } catch (err: any) {
            const attempts = failedAttempts + 1;
            setFailedAttempts(attempts);
            setMessage({ text: `❌ ${err.message}`, ok: false });
            setRefillCode('');
            if (attempts >= 3) {
                setMessage({ text: 'Too many failed attempts. Logging out.', ok: false });
                setTimeout(onLogout, 2000);
            }
        } finally {
            setIsRefilling(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center w-full h-full">
            <div className="absolute inset-0 -z-10 bg-slate-900">
                <img src="/assets/images/bingobk.png" alt="Background" className="w-full h-full object-cover opacity-60" />
                <div className="absolute inset-0 bg-black/60"></div>
            </div>

            <div className="w-full max-w-lg bg-slate-900/95 backdrop-blur-xl border border-slate-600 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
                {/* Header */}
                <div className="bg-gradient-to-b from-slate-800 to-slate-900 p-6 text-center border-b border-slate-700">
                    <div className="w-24 h-24 mx-auto mb-3 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-4xl font-bold text-white shadow-lg ring-4 ring-slate-700">
                        {user.username.charAt(0).toUpperCase()}
                    </div>
                    <h2 className="text-3xl font-black text-white tracking-wide uppercase">{user.username}</h2>
                </div>

                <div className="p-8 space-y-6">
                    {/* Main Balance Card */}
                    <div className="bg-gradient-to-br from-blue-600/20 to-purple-600/20 border-2 border-blue-500/30 rounded-2xl p-6 text-center shadow-inner relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-2 opacity-20 group-hover:opacity-40 transition-opacity">
                            <span className="text-4xl">💰</span>
                        </div>
                        <span className="text-[10px] text-blue-400 font-black uppercase tracking-[0.3em] mb-1 block">Current Balance</span>
                        <div className="flex items-center justify-center gap-2">
                            <span className="text-5xl font-black text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]">
                                {stats.balance.toLocaleString()}
                            </span>
                            <span className="text-xl font-bold text-blue-400 mt-2">ETB</span>
                        </div>
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-black/40 p-4 rounded-xl border border-white/5 flex flex-col items-center">
                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Total Spent</span>
                            <span className="text-xl font-mono font-bold text-slate-300">{stats.totalSpent.toLocaleString()} <span className="text-xs text-slate-600">ETB</span></span>
                        </div>
                        <div className="bg-black/40 p-4 rounded-xl border border-white/5 flex flex-col items-center">
                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Games Won</span>
                            <span className="text-xl font-mono font-bold text-slate-300">{stats.totalWon}</span>
                        </div>
                    </div>

                    {/* Message */}
                    {message && (
                        <div className={`p-3 rounded-lg text-sm font-bold text-center ${message.ok ? 'bg-green-800/60 text-green-300' : 'bg-red-800/60 text-red-300'}`}>
                            {message.text}
                        </div>
                    )}

                    {/* Refill */}
                    <div className="space-y-2">
                        <label className="text-sm font-bold text-yellow-400 uppercase tracking-wider flex items-center gap-2">
                            <span className="text-lg">🔋</span> Refilling (ሒሳብ መሙያ)
                        </label>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={refillCode}
                                onChange={(e) => setRefillCode(e.target.value)}
                                placeholder="Enter Refill Code..."
                                className="flex-1 bg-white text-slate-900 font-mono font-bold text-lg px-4 py-3 rounded-xl border-2 border-slate-600 focus:border-yellow-400 outline-none"
                            />
                            <button
                                onClick={handleRefill}
                                disabled={isRefilling || !refillCode}
                                className="bg-yellow-500 hover:bg-yellow-400 disabled:bg-slate-700 disabled:text-gray-500 text-black font-black uppercase px-6 py-3 rounded-xl shadow-lg transition-all active:scale-95"
                            >
                                {isRefilling ? '...' : 'REFILL'}
                            </button>
                        </div>
                    </div>

                    <div className="h-px bg-white/10 w-full"></div>

                    {/* Start Game */}
                    <button
                        onClick={onNewGame}
                        className="w-full group relative py-5 bg-gradient-to-r from-green-600 to-emerald-500 hover:from-green-500 hover:to-emerald-400 text-white rounded-2xl font-black text-2xl shadow-[0_0_20px_rgba(34,197,94,0.4)] transition-all hover:scale-[1.02] active:scale-[0.98] overflow-hidden"
                    >
                        <div className="absolute inset-0 bg-white/20 group-hover:translate-x-full transition-transform duration-500 -skew-x-12" />
                        <span className="relative flex items-center justify-center gap-3">
                            <span>🎮</span> START NEW GAME
                        </span>
                    </button>

                    {/* Logout */}
                    <button
                        onClick={onLogout}
                        className="w-full py-4 text-red-400 font-bold hover:text-red-300 hover:bg-red-900/20 rounded-xl transition-all border border-transparent hover:border-red-900/50"
                    >
                        LOG OUT (ውጣ)
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ProfilePage;