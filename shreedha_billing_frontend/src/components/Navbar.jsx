import React, { useState } from 'react';

const Navbar = ({
  activeTab,
  onTabChange,
  totalOfflineUnitsSold,
  totalOfflineRevenue
}) => {
  const [logoError, setLogoError] = useState(false);

  return (
    <header className="bg-slate-950 text-white border-b border-slate-800 sticky top-0 z-30 shadow-sm">
      <div className="px-6 py-3 flex flex-wrap items-center justify-between gap-4 max-w-[1600px] mx-auto">
        <div className="flex items-center">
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

        {/* Two Clean Navigation Tabs */}
        <nav className="bg-slate-900 p-1 rounded-xl border border-slate-800 flex items-center gap-1">
          <button
            type="button"
            onClick={() => onTabChange('billing')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold tracking-wide transition-all cursor-pointer ${
              activeTab === 'billing'
                ? 'bg-amber-400 text-slate-950 shadow-xs'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            1. Billing App
          </button>
          <button
            type="button"
            onClick={() => onTabChange('products')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold tracking-wide transition-all cursor-pointer ${
              activeTab === 'products'
                ? 'bg-amber-400 text-slate-950 shadow-xs'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            2. Print Barcode
          </button>
        </nav>

        <div className="flex items-center gap-3 text-xs tabular-nums">
          <div className="bg-slate-900 border border-slate-800 px-3.5 py-1.5 rounded-xl">
            <span className="text-slate-400 font-medium">Units Sold: </span>
            <span className="font-extrabold text-emerald-400">{totalOfflineUnitsSold}</span>
          </div>
          <div className="bg-slate-900 border border-slate-800 px-3.5 py-1.5 rounded-xl">
            <span className="text-slate-400 font-medium">Sales Total: </span>
            <span className="font-extrabold text-amber-300">
              ₹{(totalOfflineRevenue || 0).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;