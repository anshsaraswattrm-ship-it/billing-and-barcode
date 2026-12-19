import React, { useState } from 'react';

const CHANNEL_COLORS = {
  Amazon: '#d97706',
  Flipkart: '#0284c7',
  Myntra: '#db2777',
  Website: '#9f1239',
  'Offline Store': '#059669'
};

const CHANNEL_BADGES = {
  Amazon: 'bg-amber-50 text-amber-800 border-amber-200',
  Flipkart: 'bg-sky-50 text-sky-800 border-sky-200',
  Myntra: 'bg-pink-50 text-pink-800 border-pink-200',
  Website: 'bg-rose-50 text-rose-800 border-rose-200',
  'Offline Store': 'bg-emerald-50 text-emerald-800 border-emerald-200'
};

const buildConicGradient = (segments) => {
  const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0);
  if (total <= 0) return 'conic-gradient(#e2e8f0 0deg 360deg)';
  let acc = 0;
  const stops = segments
    .filter((s) => s.value > 0)
    .map((s) => {
      const start = (acc / total) * 360;
      acc += s.value;
      const end = (acc / total) * 360;
      return `${s.color} ${start.toFixed(1)}deg ${end.toFixed(1)}deg`;
    });
  return `conic-gradient(${stops.join(', ')})`;
};

const RevenueSalesDashboard = ({ analytics, loading, onGoToSalesReturn, onUpdatePackaging }) => {
  const [showRestockModal, setShowRestockModal] = useState(false);
  const [savingPkg, setSavingPkg] = useState(false);

  const pkg = analytics?.packaging || {};
  const kpis = analytics?.kpis || {};
  const channels = analytics?.channels || [];
  const skuLedger = analytics?.skuLedger || [];

  const [form, setForm] = useState({
    addPolythene: '',
    addPackages: '',
    addCards: '',
    polytheneCost: pkg.polytheneCost ?? 0,
    packagesCost: pkg.packagesCost ?? 0,
    cardsCost: pkg.cardsCost ?? 0,
    returnFeePerPc: pkg.returnFeePerPc ?? 0
  });

  const openModal = () => {
    setForm({
      addPolythene: '',
      addPackages: '',
      addCards: '',
      polytheneCost: pkg.polytheneCost ?? 0,
      packagesCost: pkg.packagesCost ?? 0,
      cardsCost: pkg.cardsCost ?? 0,
      returnFeePerPc: pkg.returnFeePerPc ?? 0
    });
    setShowRestockModal(true);
  };

  const handleSavePkg = async (e) => {
    e.preventDefault();
    setSavingPkg(true);
    try {
      await onUpdatePackaging(form);
      setShowRestockModal(false);
    } finally {
      setSavingPkg(false);
    }
  };

  const channelPieSegments = channels.map((c) => ({
    label: c.channel,
    value: c.netRevenue,
    color: CHANNEL_COLORS[c.channel] || '#64748b'
  }));

  const costSplitSegments = [
    { label: 'Product COGS', value: kpis.totalCogs || 0, color: '#334155' },
    { label: 'Packaging Cost', value: kpis.totalPackagingCost || 0, color: '#0284c7' },
    { label: 'Return Cost', value: kpis.totalReturnCost || 0, color: '#e11d48' },
    { label: 'True Net Profit', value: Math.max(0, kpis.trueNetProfit || 0), color: '#059669' }
  ];

  const totalCostBase = costSplitSegments.reduce((s, x) => s + x.value, 0);

  if (loading && !analytics) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm font-bold text-slate-500">
        Loading Revenue &amp; Sales Analytics...
      </div>
    );
  }

  return (
    <div className="space-y-4 tabular-nums">
      {/* Packaging & Return Rate Strip */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200">
            <span className="text-[10px] font-bold text-sky-700 uppercase block">
              Polythene (₹{pkg.polytheneCost || 0})
            </span>
            <span className="font-extrabold text-slate-900">
              C: {pkg.polytheneCurrent || 0} / T: {pkg.polytheneTotal || 0}
            </span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200">
            <span className="text-[10px] font-bold text-amber-700 uppercase block">
              Packages (₹{pkg.packagesCost || 0})
            </span>
            <span className="font-extrabold text-slate-900">
              C: {pkg.packagesCurrent || 0} / T: {pkg.packagesTotal || 0}
            </span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-200">
            <span className="text-[10px] font-bold text-purple-700 uppercase block">
              Cards (₹{pkg.cardsCost || 0})
            </span>
            <span className="font-extrabold text-slate-900">
              C: {pkg.cardsCurrent || 0} / T: {pkg.cardsTotal || 0}
            </span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200">
            <span className="text-[10px] font-bold text-rose-700 uppercase block">Ret Fee / Pc</span>
            <span className="font-extrabold text-rose-800">₹{pkg.returnFeePerPc || 0}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={openModal}
          className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider cursor-pointer"
        >
          + Restock &amp; Rates
        </button>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Total Stock Value
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
              {kpis.totalUnitsLeft || 0} Units Left
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-3">
            ₹{Math.round(kpis.totalCapitalInvested || 0).toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Active stock across all Shreedha SKUs
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Total Revenue Realized
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
              {kpis.totalNetUnits || 0} Net Units
            </span>
          </div>
          <div className="text-2xl font-black text-emerald-700 mt-3">
            ₹{Math.round(kpis.totalRevenue || 0).toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Sale: {kpis.totalSaleUnits || 0} pcs · Return: {kpis.totalReturnUnits || 0} pcs (
            {(kpis.returnRatePct || 0).toFixed(1)}%)
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              True Net Profit
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold">
              {(kpis.netMarginPct || 0).toFixed(1)}% Net Margin
            </span>
          </div>
          <div className="text-2xl font-black text-indigo-700 mt-3">
            ₹{Math.round(kpis.trueNetProfit || 0).toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            After COGS, Pkg (₹{Math.round(kpis.totalPackagingCost || 0)}) &amp; Ret Fee (₹
            {Math.round(kpis.totalReturnCost || 0)})
          </div>
        </div>

        <div className="bg-slate-950 text-white rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400">
            Return Cost &amp; Packaging Drain
          </span>
          <div className="text-2xl font-black text-white mt-2">
            ₹{Math.round((kpis.totalPackagingCost || 0) + (kpis.totalReturnCost || 0)).toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-300 mt-1">
            Pkg: ₹{Math.round(kpis.totalPackagingCost || 0)} · Ret Cost: ₹
            {Math.round(kpis.totalReturnCost || 0)}
          </div>
          <button
            type="button"
            onClick={onGoToSalesReturn}
            className="mt-3 w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase py-2 rounded-xl cursor-pointer transition-colors"
          >
            Open Sales &amp; Return →
          </button>
        </div>
      </div>

      {/* 2 Donut Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <h3 className="text-sm font-extrabold text-slate-900">Channel Revenue Pie Share</h3>
          <p className="text-xs text-slate-500 mb-5">
            Revenue distribution across Amazon, Flipkart, Myntra, Website, and Offline Store
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div
              className="w-36 h-36 rounded-full flex items-center justify-center shrink-0"
              style={{ background: buildConicGradient(channelPieSegments) }}
            >
              <div className="w-24 h-24 rounded-full bg-white flex flex-col items-center justify-center text-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Total Rev</span>
                <span className="text-sm font-black text-slate-900">
                  ₹{Math.round(kpis.totalRevenue || 0).toLocaleString('en-IN')}
                </span>
              </div>
            </div>
            <div className="flex-1 w-full space-y-2.5 text-xs">
              {channels.map((c) => (
                <div key={c.channel} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: CHANNEL_COLORS[c.channel] }}
                    />
                    <span className="font-bold text-slate-700">{c.channel}</span>
                  </div>
                  <span className="font-extrabold text-slate-900">
                    ₹{Math.round(c.netRevenue).toLocaleString('en-IN')}{' '}
                    <span className="text-slate-400 font-semibold">
                      ({c.sharePct.toFixed(1)}%)
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <h3 className="text-sm font-extrabold text-slate-900">Revenue Allocation &amp; Cost Split</h3>
          <p className="text-xs text-slate-500 mb-5">
            Product COGS, packaging cost, return fee drain, and true net profit
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div
              className="w-36 h-36 rounded-full flex items-center justify-center shrink-0"
              style={{ background: buildConicGradient(costSplitSegments) }}
            >
              <div className="w-24 h-24 rounded-full bg-white flex flex-col items-center justify-center text-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Net Profit</span>
                <span className="text-sm font-black text-slate-900">
                  ₹{Math.round(kpis.trueNetProfit || 0).toLocaleString('en-IN')}
                </span>
              </div>
            </div>
            <div className="flex-1 w-full space-y-2.5 text-xs">
              {costSplitSegments.map((seg) => {
                const pct = totalCostBase > 0 ? (seg.value / totalCostBase) * 100 : 0;
                return (
                  <div key={seg.label} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="font-bold text-slate-700">{seg.label}</span>
                    </div>
                    <span className="font-extrabold text-slate-900">
                      ₹{Math.round(seg.value).toLocaleString('en-IN')}{' '}
                      <span className="text-slate-400 font-semibold">({pct.toFixed(1)}%)</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Channel-Wise Cards */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              Channel-Wise Sales, Returns &amp; Revenue
            </h3>
            <p className="text-xs text-slate-500">
              Per-channel sales, returns, net realized units, and revenue share
            </p>
          </div>
          <span className="text-xs font-bold bg-slate-100 border border-slate-200 px-3 py-1 rounded-lg text-slate-700">
            Return Fee Rate: ₹{pkg.returnFeePerPc || 0} / pc
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {channels.map((c) => (
            <div
              key={c.channel}
              className="border border-slate-200 rounded-xl p-4 bg-slate-50/40 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                    CHANNEL_BADGES[c.channel]
                  }`}
                >
                  {c.channel}
                </span>
                <span className="text-[11px] font-bold text-slate-500">
                  {c.sharePct.toFixed(0)}% rev
                </span>
              </div>
              <div className="text-xl font-black text-slate-900 mt-3">
                ₹{Math.round(c.netRevenue).toLocaleString('en-IN')}
              </div>
              <div className="flex items-center justify-between text-xs mt-2 pt-2 border-t border-slate-200/80">
                <span className="font-bold text-slate-600">Net: {c.netUnits} pcs</span>
                <span className="font-bold text-slate-700">
                  S: {c.saleUnits} · <span className="text-rose-600">R: {c.returnUnits}</span>
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SKU & Price-Wise Profitability Ledger */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              SKU &amp; Price-Wise Revenue Ledger
            </h3>
            <p className="text-xs text-slate-500">
              Same SKU alag-alag price par bika ho toh exact breakdown aur total revenue yahan dikhta hai
            </p>
          </div>
          <span className="text-xs font-bold text-slate-500">{skuLedger.length} Active SKUs</span>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-[13px] text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="bg-slate-100 text-slate-600 uppercase text-[11px] font-black border-b border-slate-200">
                <th className="py-2.5 px-3.5">SKU</th>
                <th className="py-2.5 px-3.5">Channel &amp; Price Breakdown</th>
                <th className="py-2.5 px-3.5 text-center">Net Sold</th>
                <th className="py-2.5 px-3.5 text-center">Returns</th>
                <th className="py-2.5 px-3.5 text-right">Return Cost</th>
                <th className="py-2.5 px-3.5 text-right">Total Revenue</th>
                <th className="py-2.5 px-3.5 text-right">Net Profit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {skuLedger.map((row) => (
                <tr key={row.sku} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3.5 font-extrabold text-slate-900">{row.sku}</td>
                  <td className="py-2.5 px-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {row.splits.map((sp, i) => (
                        <span
                          key={i}
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${
                            CHANNEL_BADGES[sp.channel] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {sp.channel}: {sp.saleQty}×₹{sp.unitPrice}
                          {sp.returnQty > 0 ? ` (-${sp.returnQty} ret)` : ''}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-2.5 px-3.5 text-center font-extrabold text-emerald-700">
                    {row.netUnits}
                  </td>
                  <td className="py-2.5 px-3.5 text-center font-extrabold text-rose-600">
                    {row.returnUnits}
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-bold text-rose-700">
                    ₹{Math.round(row.returnCost).toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-black text-slate-900">
                    ₹{Math.round(row.totalRevenue).toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-black text-indigo-700">
                    ₹{Math.round(row.netProfit).toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
              {skuLedger.length === 0 && (
                <tr>
                  <td colSpan="7" className="py-10 text-center text-slate-400 font-semibold">
                    Abhi koi sale ya return record nahi hua hai. Sales &amp; Return tab se entry karo.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Restock & Rates Modal */}
      {showRestockModal && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePkg}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="text-sm font-extrabold uppercase tracking-wider">
                Restock Packaging &amp; Rates
              </h3>
              <button
                type="button"
                onClick={() => setShowRestockModal(false)}
                className="text-xs font-bold bg-slate-800 px-2.5 py-1 rounded cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Add Polythene Qty</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={form.addPolythene}
                    onChange={(e) => setForm({ ...form, addPolythene: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Polythene Cost (₹/pc)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={form.polytheneCost}
                    onChange={(e) => setForm({ ...form, polytheneCost: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Add Packages Qty</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={form.addPackages}
                    onChange={(e) => setForm({ ...form, addPackages: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Package Cost (₹/pc)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={form.packagesCost}
                    onChange={(e) => setForm({ ...form, packagesCost: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Add Cards Qty</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={form.addCards}
                    onChange={(e) => setForm({ ...form, addCards: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Card Cost (₹/pc)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={form.cardsCost}
                    onChange={(e) => setForm({ ...form, cardsCost: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-rose-700 mb-1">
                  Return Delivery Fee (₹ / returned pc)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.returnFeePerPc}
                  onChange={(e) => setForm({ ...form, returnFeePerPc: e.target.value })}
                  className="w-full border border-rose-300 rounded-lg px-3 py-2 font-bold"
                />
              </div>

              <button
                type="submit"
                disabled={savingPkg}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white py-2.5 rounded-xl font-extrabold uppercase tracking-wider cursor-pointer"
              >
                {savingPkg ? 'Saving...' : 'Save Packaging & Rates'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default RevenueSalesDashboard;