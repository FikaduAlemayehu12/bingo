import React, { useState, useEffect } from 'react';
import { createUser, getRoles, Role } from '../api';

interface AddUserModalProps {
    isOpen: boolean;
    onClose: () => void;
    onUserAdded: () => void;
}

const AddUserModal: React.FC<AddUserModalProps> = ({ isOpen, onClose, onUserAdded }) => {
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        phone: '',
        initialBalance: 0,
        roleId: '',
    });
    const [roles, setRoles] = useState<Role[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (isOpen) {
            loadRoles();
        }
    }, [isOpen]);

    const loadRoles = async () => {
        try {
            const fetchedRoles = await getRoles();
            setRoles(fetchedRoles);
            if (fetchedRoles.length > 0) {
                setFormData(prev => ({ ...prev, roleId: fetchedRoles[0].id }));
            }
        } catch (err: any) {
            setError('Failed to load roles');
        }
    };

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const selectedRole = roles.find(r => r.id === formData.roleId);
            await createUser({
                ...formData,
                initialBalance: Number(formData.initialBalance),
                isSuperAdmin: selectedRole?.name === 'super_admin' ? 1 : 0
            });
            onUserAdded();
            onClose();
            setFormData({ username: '', email: '', password: '', phone: '', initialBalance: 0, roleId: roles[0]?.id || '' });
        } catch (err: any) {
            setError(err.message || 'Failed to create user');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 transition-opacity">
            <div className="w-full max-w-md bg-[#1e1e1e] rounded-2xl shadow-2xl border border-white/10 overflow-hidden transition-all transform scale-100 opacity-100">
                <div className="p-6 border-b border-white/5 flex justify-between items-center bg-gradient-to-r from-blue-600/20 to-purple-600/20">
                    <h2 className="text-xl font-bold text-white tracking-tight">Add New User</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors text-2xl">×</button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto custom-scrollbar">
                    {error && (
                        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm font-medium">
                            {error}
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Username</label>
                            <input
                                required
                                type="text"
                                value={formData.username}
                                onChange={e => setFormData({ ...formData, username: e.target.value })}
                                className="w-full bg-[#2a2a2a] border border-white/10 rounded-xl px-4 py-2.5 text-white focus:border-blue-500 outline-none transition-all"
                                placeholder="johndoe"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Phone Number</label>
                            <input
                                type="text"
                                value={formData.phone}
                                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                                className="w-full bg-[#2a2a2a] border border-white/10 rounded-xl px-4 py-2.5 text-white focus:border-blue-500 outline-none transition-all"
                                placeholder="+251..."
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Email Address</label>
                        <input
                            required
                            type="email"
                            value={formData.email}
                            onChange={e => setFormData({ ...formData, email: e.target.value })}
                            className="w-full bg-[#2a2a2a] border border-white/10 rounded-xl px-4 py-2.5 text-white focus:border-blue-500 outline-none transition-all"
                            placeholder="john@example.com"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Password</label>
                            <input
                                required
                                type="password"
                                value={formData.password}
                                onChange={e => setFormData({ ...formData, password: e.target.value })}
                                className="w-full bg-[#2a2a2a] border border-white/10 rounded-xl px-4 py-2.5 text-white focus:border-blue-500 outline-none transition-all"
                                placeholder="••••••••"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Initial Credit (ETB)</label>
                            <input
                                type="number"
                                value={formData.initialBalance}
                                onChange={e => setFormData({ ...formData, initialBalance: Number(e.target.value) })}
                                className="w-full bg-[#2a2a2a] border border-white/10 rounded-xl px-4 py-2.5 text-white focus:border-blue-500 outline-none transition-all"
                                placeholder="0"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Account Role</label>
                        <select
                            value={formData.roleId}
                            onChange={e => setFormData({ ...formData, roleId: e.target.value })}
                            className="w-full bg-[#2a2a2a] border border-white/10 rounded-xl px-4 py-2.5 text-white focus:border-blue-500 outline-none transition-all appearance-none cursor-pointer"
                        >
                            {roles.map(role => (
                                <option key={role.id} value={role.id}>{role.name.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</option>
                            ))}
                        </select>
                    </div>

                    <div className="pt-4 flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-3 rounded-xl transition-all active:scale-95"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold py-3 rounded-xl shadow-lg shadow-blue-600/20 transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
                        >
                            {loading ? 'Creating...' : 'Create User'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddUserModal;
