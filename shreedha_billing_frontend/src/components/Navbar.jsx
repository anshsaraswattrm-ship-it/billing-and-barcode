import React, { useState } from 'react';

const TABS = [
  { id: 'billing', label: '1. Billing App & Sale' },
  { id: 'products', label: '2. Print Barcode' },
  { id: 'revenue', label: '3. Revenue & Sales' },
  { id: 'returns', label: '4. Return' }
];

const Navbar = ({
  activeTab,
  onTabChange,
  totalOfflineUnitsSold,
  totalOfflineRevenue,
  panelUser,
  onLogout
}) => {
  const [logoError, setLogoError] = useState(false);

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

        {/* Four Clean Navigation Tabs */}
        <nav className="bg-slate-900 p-1 rounded-xl border border-slate-800 flex flex-wrap items-center gap-1">
          {TABS.map((tab) => (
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

        <div className="flex items-center gap-2.5 text-xs tabular-nums shrink-0">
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
          <div className="hidden xl:block bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl">
            <span className="text-slate-400 font-medium">Offline: </span>
            <span className="font-extrabold text-amber-300">
              {totalOfflineUnitsSold} pcs · ₹{(totalOfflineRevenue || 0).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;