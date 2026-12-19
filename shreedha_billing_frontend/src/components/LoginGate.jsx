import React, { useState } from 'react';

const LoginGate = ({ apiBase, onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Invalid credentials');
        return;
      }
      onLoginSuccess(data.user);
    } catch {
      setError('Backend server not reachable');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-800">
        <div className="bg-[#6B0F1A] px-6 py-6 text-center border-b-4 border-[#C59B38]">
          <h1 className="text-2xl font-black tracking-[0.25em] text-white">SHREEDHA</h1>
          <p className="text-[11px] font-bold text-[#E6CFA0] uppercase tracking-wider mt-1">
            Panel Access Login
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 rounded-xl font-bold text-center">
              {error}
            </div>
          )}

          <div>
            <label className="block font-black uppercase text-slate-600 mb-1.5">
              Panel User ID
            </label>
            <input
              type="text"
              required
              autoFocus
              placeholder="e.g. flipkart / amazon / offline"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-slate-50 focus:bg-white border border-slate-300 focus:border-slate-900 rounded-xl px-3.5 py-2.5 text-sm font-bold outline-none"
            />
          </div>

          <div>
            <label className="block font-black uppercase text-slate-600 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-50 focus:bg-white border border-slate-300 focus:border-slate-900 rounded-xl px-3.5 py-2.5 text-sm font-bold outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-slate-950 hover:bg-slate-800 text-amber-300 py-3 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50 transition-colors"
          >
            {loading ? 'Verifying...' : 'Login to Panel'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginGate;