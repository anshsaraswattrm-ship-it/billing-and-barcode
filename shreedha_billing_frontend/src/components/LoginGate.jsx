import React, { useRef, useState } from 'react';

const PANEL_BOXES = [
  { username: 'offline',  label: 'Offline Store',      badge: 'POS + PDF' },
  { username: 'flipkart', label: 'Flipkart',           badge: 'Panel' },
  { username: 'amazon',   label: 'Amazon',             badge: 'Panel' },
  { username: 'myntra',   label: 'Myntra',             badge: 'Panel' },
  { username: 'website',  label: 'Website',            badge: 'Panel' },
  { username: 'gifts',    label: 'Gifts / Influencer', badge: 'Free ₹0' },
  { username: 'admin',    label: 'Admin',              badge: 'Full Access' },
  { username: 'it',       label: 'IT Department',      badge: 'Full Access' }
];

const LoginGate = ({ apiBase, onLoginSuccess }) => {
  const passwordRef = useRef(null);
  const [selectedPanel, setSelectedPanel] = useState(PANEL_BOXES[0]);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSelectBox = (panel) => {
    setSelectedPanel(panel);
    setError('');
    setTimeout(() => passwordRef.current?.focus(), 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: selectedPanel.username, password })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Invalid password');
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
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-800">
        <div className="bg-[#6B0F1A] px-6 py-5 text-center border-b-4 border-[#C59B38]">
          <h1 className="text-2xl font-black tracking-[0.25em] text-white">SHREEDHA</h1>
          <p className="text-[11px] font-bold text-[#E6CFA0] uppercase tracking-wider mt-1">
            Select Panel &amp; Enter Password
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 text-xs">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 rounded-xl font-bold text-center">
              {error}
            </div>
          )}

          <div>
            <label className="block font-black uppercase text-slate-600 mb-2">
              1. Click Your Panel
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PANEL_BOXES.map((panel) => {
                const isActive = selectedPanel.username === panel.username;
                return (
                  <button
                    key={panel.username}
                    type="button"
                    onClick={() => handleSelectBox(panel)}
                    className={`p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
                      isActive
                        ? 'bg-slate-950 text-white border-amber-400 shadow-md'
                        : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-400 hover:bg-slate-100'
                    }`}
                  >
                    <span className="font-extrabold text-[12px] leading-tight">
                      {panel.label}
                    </span>
                    <span
                      className={`text-[10px] font-bold mt-1 ${
                        isActive ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    >
                      {panel.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block font-black uppercase text-slate-600 mb-1.5">
              2. Password for <span className="text-[#6B0F1A]">{selectedPanel.label}</span>
            </label>
            <input
              ref={passwordRef}
              type="password"
              required
              autoFocus
              placeholder="Enter password..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-50 focus:bg-white border-2 border-slate-300 focus:border-slate-950 rounded-xl px-3.5 py-2.5 text-sm font-bold outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-slate-950 hover:bg-slate-800 text-amber-300 py-3 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50 transition-colors"
          >
            {loading ? 'Verifying...' : `Login as ${selectedPanel.label}`}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginGate;