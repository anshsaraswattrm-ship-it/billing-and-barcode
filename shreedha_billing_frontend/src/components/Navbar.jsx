import React, { useState } from 'react';

const ALL_TABS = [
  { id: 'billing', label: '1. Billing App & Sale', superOnly: false },
  { id: 'products', label: '2. Print Barcode', superOnly: true },
  { id: 'revenue', label: '3. Revenue & Sales', superOnly: true },
  { id: 'returns', label: '4. Return', superOnly: false }
];

const Navbar = ({
  activeTab,
  onTabChange,
  headerStats,
  panelUser,
  onLogout
}) => {
  const [logoError, setLogoError] = useState(false);

  const isSuperUser = panelUser?.channel === 'Admin' || panelUser?.channel === 'IT';
  const visibleTabs = isSuperUser
    ? ALL_TABS
    : ALL_TABS.filter((t) => !t.superOnly).map((t, idx) => ({
        ...t,
        label: t.id === 'returns' ? '2. Return' : `${idx + 1}. Billing App & Sale`
      }));

  return (
    <header className="bg-slate-950 text-white border-b border-slate-800 sticky top-0 z-30 shadow-sm">
      <div className="px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-3 max-w-[1640px] mx-auto">
        <div className="flex items-center shrink-0">
          {!logoError ? (
            <img
              src="/SHREEDHA LOGO_Burgundy-01.png"
              alt="Shreedha"
              onError={() => setLogoError(true)}
              className="h-10 w-auto max-w-[210px] object-contain select-none"
            />
          ) : (
            <span className="text-lg font-extrabold tracking-widest uppercase text-white">
              SHREEDHA
            </span>
          )}
        </div>

        {/* Role-Based Navigation Tabs */}
        <nav className="bg-slate-900 p-1 rounded-xl border border-slate-800 flex flex-wrap items-center gap-1">
          {visibleTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold tracking-wide transition-all cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-amber-400 text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Channel-Specific Top-Right Stats + User Badge */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs tabular-nums shrink-0">
          {headerStats && (
            <div className="bg-slate-900 border border-slate-800 px-3.5 py-1.5 rounded-xl flex items-center gap-2">
              <span className="text-slate-400 font-semibold">{headerStats.label}:</span>
              <span className="font-extrabold text-emerald-400">
                {headerStats.units} pcs
              </span>
              <span className="text-slate-600">·</span>
              <span className="font-extrabold text-amber-300">
                ₹{Math.round(headerStats.revenue || 0).toLocaleString('en-IN')}
              </span>
            </div>
          )}

          {panelUser && (
            <div className="bg-emerald-950/80 border border-emerald-700/60 px-3 py-1.5 rounded-xl flex items-center gap-2">
              <span className="font-extrabold text-emerald-300 uppercase text-[11px]">
                {panelUser.channel}
              </span>
              <button
                type="button"
                onClick={onLogout}
                className="text-[10px] font-black uppercase bg-rose-600 hover:bg-rose-700 text-white px-2 py-0.5 rounded cursor-pointer"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;