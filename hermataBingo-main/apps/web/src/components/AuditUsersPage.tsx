import React, { useState, useEffect } from 'react';
import { getAllUsers, updateUser, deleteUser, addBalance, resetUserPassword, User } from '../api';
import AddUserModal from './AddUserModal';

interface AuditUsersPageProps {
    onLogout: () => void;
    onGoToGame?: () => void;
}

const AuditUsersPage: React.FC<AuditUsersPageProps> = ({ onLogout, onGoToGame }) => {
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const data = await getAllUsers();
            setUsers(data);
        } catch (err: any) {
            setMessage({ text: `Failed to load users: ${err.message}`, ok: false });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleToggleStatus = async (user: User) => {
        const newStatus = !user.is_active;
        try {
            await updateUser(user.id, { is_active: newStatus });
            setUsers(users.map(u => u.id === user.id ? { ...u, is_active: newStatus } : u));
            setMessage({ text: `User ${user.username} ${newStatus ? 'activated' : 'suspended'}.`, ok: true });
        } catch (err: any) {
            setMessage({ text: `Failed to update status: ${err.message}`, ok: false });
        }
    };

    const handleDelete = async (user: User) => {
        if (!window.confirm(`Are you sure you want to delete user ${user.username}?`)) return;
        try {
            await deleteUser(user.id);
            setUsers(users.filter(u => u.id !== user.id));
            setMessage({ text: `User ${user.username} deleted.`, ok: true });
        } catch (err: any) {
            setMessage({ text: `Failed to delete user: ${err.message}`, ok: false });
        }
    };

    const handleRefill = async (user: User) => {
        const amountStr = window.prompt(`Enter amount to add to ${user.username}'s balance:`);
        if (!amountStr) return;
        const amount = parseFloat(amountStr);
        if (isNaN(amount) || amount <= 0) {
            alert('Invalid amount');
            return;
        }
        try {
            const result = await addBalance(user.id, amount);
            setMessage({ text: `Added ${amount} ETB to ${user.username}. New Balance: ${result.newBalance}`, ok: true });
            fetchUsers();
        } catch (err: any) {
            setMessage({ text: `Failed to add balance: ${err.message}`, ok: false });
        }
    };

    const handleResetPassword = async (user: User) => {
        const newPassword = window.prompt(`Enter new password for ${user.username}:`);
        if (!newPassword) return;
        if (newPassword.length < 6) {
            alert('Password must be at least 6 characters');
            return;
        }
        try {
            await resetUserPassword(user.id, { password: newPassword });
            setMessage({ text: `Password for ${user.username} has been reset.`, ok: true });
        } catch (err: any) {
            setMessage({ text: `Failed to reset password: ${err.message}`, ok: false });
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#0f172a] text-slate-200 font-sans overflow-hidden">
            {/* Ambient Background Elements */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full pointer-events-none"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/10 blur-[120px] rounded-full pointer-events-none"></div>

            {/* Header */}
            <header className="relative z-10 glass-panel !rounded-none border-b border-white/5 px-8 py-4 flex justify-between items-center shadow-2xl">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-white tracking-tight">User Management</h1>
                        <p className="text-xs text-slate-400 font-medium uppercase tracking-widest">Admin Dashboard</p>
                    </div>
                </div>

                <div className="flex gap-3">
                    <button 
                        onClick={() => setIsAddModalOpen(true)}
                        className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-blue-600/20 active:scale-95 flex items-center gap-2"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
                        Add User
                    </button>
                    {onGoToGame && (
                        <button onClick={onGoToGame} className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold transition-all border border-white/10 active:scale-95">
                            Go to Game
                        </button>
                    )}
                    <button onClick={onLogout} className="px-5 py-2.5 bg-red-600/10 hover:bg-red-600/20 text-red-500 rounded-xl font-bold transition-all border border-red-500/20 active:scale-95">
                        Logout
                    </button>
                </div>
            </header>

            {/* Main Content */}
            <main className="relative z-10 flex-1 p-8 overflow-auto">
                {/* Status Message */}
                {message && (
                    <div className={`mb-6 p-4 rounded-2xl flex items-center justify-between border transition-all duration-300 ${message.ok ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
                        <div className="flex items-center gap-3 font-medium">
                            {message.ok ? (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                            ) : (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                            )}
                            {message.text}
                        </div>
                        <button onClick={() => setMessage(null)} className="text-current opacity-50 hover:opacity-100 text-xl">×</button>
                    </div>
                )}

                {loading ? (
                    <div className="h-full flex flex-col items-center justify-center gap-4 text-slate-500">
                        <div className="w-12 h-12 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin"></div>
                        <p className="font-bold tracking-wider uppercase text-sm">Synchronizing Users...</p>
                    </div>
                ) : (
                    <div className="glass-panel border border-white/5 overflow-hidden shadow-2xl">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-white/[0.02] border-b border-white/5">
                                        <th className="p-5 text-xs font-bold text-slate-400 uppercase tracking-widest">Username</th>
                                        <th className="p-5 text-xs font-bold text-slate-400 uppercase tracking-widest">Email / Phone</th>
                                        <th className="p-5 text-xs font-bold text-slate-400 uppercase tracking-widest">Role</th>
                                        <th className="p-5 text-xs font-bold text-slate-400 uppercase tracking-widest text-center">Balance</th>
                                        <th className="p-5 text-xs font-bold text-slate-400 uppercase tracking-widest">Status</th>
                                        <th className="p-5 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {users.map(u => (
                                        <tr key={u.id} className="hover:bg-white/[0.02] transition-colors group">
                                            <td className="p-5">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center text-sm font-bold text-slate-300">
                                                        {u.username.substring(0, 2).toUpperCase()}
                                                    </div>
                                                    <span className="font-bold text-white group-hover:text-blue-400 transition-colors">{u.username}</span>
                                                </div>
                                            </td>
                                            <td className="p-5">
                                                <div className="flex flex-col">
                                                    <span className="text-slate-400 font-medium">{u.email}</span>
                                                    {u.phone && <span className="text-[10px] text-slate-500 font-bold">{u.phone}</span>}
                                                </div>
                                            </td>
                                            <td className="p-5">
                                                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm ${u.is_super_admin ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'}`}>
                                                    {u.role || (u.is_super_admin ? 'Super Admin' : 'User')}
                                                </span>
                                            </td>
                                            <td className="p-5 text-center">
                                                <span className="font-bold text-green-400">
                                                    {typeof u.balance === 'number' ? u.balance.toLocaleString() : u.balance} ETB
                                                </span>
                                            </td>
                                            <td className="p-5">
                                                <div className="flex items-center gap-2">
                                                    <div className={`w-2 h-2 rounded-full ${u.is_active ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                                                    <span className={`text-xs font-bold ${u.is_active ? 'text-green-400' : 'text-red-400'}`}>
                                                        {u.is_active ? 'Active' : 'Suspended'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="p-5 text-right">
                                                <div className="flex justify-end gap-2 opacity-80 group-hover:opacity-100 transition-opacity">
                                                    <button 
                                                        onClick={() => handleRefill(u)}
                                                        title="Refill Balance"
                                                        className="w-9 h-9 flex items-center justify-center bg-green-500/10 hover:bg-green-500 text-green-500 hover:text-white rounded-lg transition-all active:scale-90 border border-green-500/20"
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                                    </button>
                                                    <button 
                                                        onClick={() => handleResetPassword(u)}
                                                        title="Reset Password"
                                                        className="w-9 h-9 flex items-center justify-center bg-purple-500/10 hover:bg-purple-500 text-purple-500 hover:text-white rounded-lg transition-all active:scale-90 border border-purple-500/20"
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                                                    </button>
                                                    <button 
                                                        onClick={() => handleToggleStatus(u)}
                                                        title={u.is_active ? 'Suspend Account' : 'Activate Account'}
                                                        className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all active:scale-90 border ${u.is_active ? 'bg-amber-500/10 hover:bg-amber-500 text-amber-500 hover:text-white border-amber-500/20' : 'bg-indigo-500/10 hover:bg-indigo-500 text-indigo-500 hover:text-white border-indigo-500/20'}`}
                                                    >
                                                        {u.is_active ? (
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>
                                                        ) : (
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                                        )}
                                                    </button>
                                                    <button 
                                                        onClick={() => handleDelete(u)}
                                                        disabled={!!u.is_super_admin}
                                                        title="Delete User"
                                                        className="w-9 h-9 flex items-center justify-center bg-red-500/10 hover:bg-red-600 text-red-500 hover:text-white rounded-lg transition-all active:scale-90 border border-red-500/20 disabled:opacity-30 disabled:cursor-not-allowed"
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {users.length === 0 && (
                                        <tr>
                                            <td colSpan={6} className="p-12 text-center">
                                                <div className="flex flex-col items-center gap-3 text-slate-500">
                                                    <svg className="w-12 h-12 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                                                    <p className="font-medium">No users found in the system</p>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </main>

            {/* Modal */}
            <AddUserModal 
                isOpen={isAddModalOpen} 
                onClose={() => setIsAddModalOpen(false)} 
                onUserAdded={() => {
                    fetchUsers();
                    setMessage({ text: 'New user created successfully!', ok: true });
                }}
            />
        </div>
    );
};

export default AuditUsersPage;
