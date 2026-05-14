import React, { useState, useEffect } from 'react';
import { authLogin } from '../api';

interface LoginPageProps {
  onLogin: (user: { id: string; username: string; email: string; role: string; isSuperAdmin: boolean }) => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [isRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [saveUsername, setSaveUsername] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // Pre-fill saved username if available
    try {
      const savedUsername = localStorage.getItem('bingo_username');
      if (savedUsername) {
        setUsername(savedUsername);
        setSaveUsername(true);
      }
    } catch { /* ignore */ }
    setLoading(false);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      if (isRegistering) {
        // Register logic would go here if backend had it, 
        // for now we just handle login as per current API implementation
      }
      const { user } = await authLogin(username, password);
      
      if (saveUsername) {
        localStorage.setItem('bingo_username', username);
      } else {
        localStorage.removeItem('bingo_username');
      }
      
      onLogin({ 
        id: user.id, 
        username: user.username,
        email: user.email,
        role: user.role,
        isSuperAdmin: user.isSuperAdmin
      });
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-900 text-white">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center h-screen w-full relative z-10">
      <div className="absolute inset-0 bg-slate-900/90 z-0"></div>
      <div className="w-full max-w-md p-8 space-y-6 bg-slate-900 rounded-2xl shadow-2xl border-2 border-slate-600 relative z-10">
        <h2 className="text-4xl font-black text-center text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300 drop-shadow-sm uppercase tracking-wide">
          {isRegistering ? 'Create Account' : 'Welcome Back'}
        </h2>

        {error && (
          <div className="p-4 text-center text-sm font-bold text-white bg-red-600/80 border border-red-400 rounded-lg shadow-md animate-pulse">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 mt-8">
          <div>
            <label className="block text-base font-bold text-cyan-300 mb-2 uppercase tracking-wider">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-5 py-4 bg-slate-800 border-2 border-slate-500 rounded-xl focus:ring-4 focus:ring-blue-500/30 focus:border-blue-400 text-white placeholder-slate-400 outline-none transition-all text-lg font-medium shadow-inner"
              placeholder="Enter your username"
              required
            />
          </div>

          <div>
            <label className="block text-base font-bold text-cyan-300 mb-2 uppercase tracking-wider">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-5 py-4 bg-slate-800 border-2 border-slate-500 rounded-xl focus:ring-4 focus:ring-blue-500/30 focus:border-blue-400 text-white placeholder-slate-400 outline-none transition-all text-lg font-medium shadow-inner"
              placeholder="Enter your password"
              required
            />
          </div>

          <div className="flex items-center pt-2">
            <input
              id="save-username"
              type="checkbox"
              checked={saveUsername}
              onChange={(e) => setSaveUsername(e.target.checked)}
              className="w-5 h-5 text-blue-500 bg-slate-800 border-slate-500 rounded focus:ring-blue-500 cursor-pointer"
            />
            <label htmlFor="save-username" className="ml-3 text-sm font-bold text-slate-300 cursor-pointer hover:text-white transition-colors">
              Save username for future use
            </label>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 px-6 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xl font-bold rounded-xl transform transition-all hover:scale-[1.02] active:scale-95 shadow-lg border border-blue-400/20 mt-4 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Processing...' : 'Log In'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;