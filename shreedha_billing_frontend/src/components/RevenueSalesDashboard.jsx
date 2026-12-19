import React from 'react';

const CHANNEL_COLORS = {
  Amazon: '#d97706',
  Flipkart: '#0284c7',
  Myntra: '#db2777',
  Website: '#9f1239',
  'Offline Store': '#059669',
  'Gifts / Influencer': '#7c3aed'
};

const CHANNEL_BADGES = {
  Amazon: 'bg-amber-50 text-amber-800 border-amber-200',
  Flipkart: 'bg-sky-50 text-sky-800 border-sky-200',
  Myntra: 'bg-pink-50 text-pink-800 border-pink-200',
  Website: 'bg-rose-50 text-rose-800 border-rose-200',
  'Offline Store': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Gifts / Influencer': 'bg-purple-50 text-purple-800 border-purple-200'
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

const RevenueSalesDashboard = ({ analytics, loading, onGoToReturns }) => {
  const kpis = analytics?.kpis || {};
  const channels = analytics?.channels || [];
  const skuLedger = analytics?.skuLedger || [];
  const pkgRate = kpis.packagingRatePerUnit || 45;

  const channelPieSegments = channels.map((c) => ({
    label: c.channel,
    value: c.netRevenue,
    color: CHANNEL_COLORS[c.channel] || '#64748b'
  }));

  const costSplitSegments = [
    { label: 'Product COGS', value: kpis.totalCogs || 0, color: '#334155' },
    { label: `Packaging Charges (₹${pkgRate}/pc)`, value: kpis.totalPackagingCost || 0, color: '#0284c7' },
    { label: 'Return Loss', value: kpis.totalReturnCost || 0, color: '#e11d48' },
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
            Active inventory across all Shreedha SKUs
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
            After Pkg (₹{Math.round(kpis.totalPackagingCost || 0)}) &amp; Return Loss (₹
            {Math.round(kpis.totalReturnCost || 0)})
          </div>
        </div>

        <div className="bg-slate-950 text-white rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400">
            Packaging Charges &amp; Return Loss
          </span>
          <div className="text-2xl font-black text-white mt-2">
            ₹{Math.round((kpis.totalPackagingCost || 0) + (kpis.totalReturnCost || 0)).toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-300 mt-1">
            Packaging (₹{pkgRate}×{kpis.totalSaleUnits || 0}): ₹
            {Math.round(kpis.totalPackagingCost || 0).toLocaleString('en-IN')} · Return Loss: ₹
            {Math.round(kpis.totalReturnCost || 0).toLocaleString('en-IN')}
          </div>
          <button
            type="button"
            onClick={onGoToReturns}
            className="mt-3 w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase py-2 rounded-xl cursor-pointer transition-colors"
          >
            Open Return Tab →
          </button>
        </div>
      </div>

      {/* 2 Donut Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <h3 className="text-sm font-extrabold text-slate-900">Channel Revenue Pie Share</h3>
          <p className="text-xs text-slate-500 mb-5">
            Revenue distribution across Amazon, Flipkart, Myntra, Website, Offline Store &amp; Gifts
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
            Auto packaging charges (₹{pkgRate}/product), return loss, and true net profit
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
          <span className="text-xs font-bold bg-sky-50 border border-sky-200 px-3 py-1 rounded-lg text-sky-800">
            Auto Packaging Charge: ₹{pkgRate} / product
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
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
              Har SKU ka channel-wise price split, ₹{pkgRate}/pc packaging charge, return loss aur net profit
            </p>
          </div>
          <span className="text-xs font-bold text-slate-500">{skuLedger.length} Active SKUs</span>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-[13px] text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-slate-100 text-slate-600 uppercase text-[11px] font-black border-b border-slate-200">
                <th className="py-2.5 px-3.5">SKU</th>
                <th className="py-2.5 px-3.5">Channel &amp; Price Breakdown</th>
                <th className="py-2.5 px-3.5 text-center">Net Sold</th>
                <th className="py-2.5 px-3.5 text-center">Returns</th>
                <th className="py-2.5 px-3.5 text-right">Pkg (₹{pkgRate}/pc)</th>
                <th className="py-2.5 px-3.5 text-right">Return Loss</th>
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
                  <td className="py-2.5 px-3.5 text-right font-bold text-sky-700">
                    ₹{Math.round(row.packagingCost || 0).toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-bold text-rose-700">
                    ₹{Math.round(row.returnCost || 0).toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-black text-slate-900">
                    ₹{Math.round(row.totalRevenue || 0).toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-black text-indigo-700">
                    ₹{Math.round(row.netProfit || 0).toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
              {skuLedger.length === 0 && (
                <tr>
                  <td colSpan="8" className="py-10 text-center text-slate-400 font-semibold">
                    Abhi koi sale ya return record nahi hua hai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default RevenueSalesDashboard;