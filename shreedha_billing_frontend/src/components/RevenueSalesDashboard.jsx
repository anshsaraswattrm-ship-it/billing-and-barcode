import React, { useState } from 'react';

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

const RevenueSalesDashboard = ({
  analytics,
  loading,
  products = [],
  selectedBatch,
  onBatchChange,
  onGoToReturns,
  onAddProduct,
  onRestockProduct,
  onMarkDefective
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRestockModal, setShowRestockModal] = useState(false);
  const [showDefectiveModal, setShowDefectiveModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [newSkuForm, setNewSkuForm] = useState({
    sku: '',
    barcode: '',
    costPrice: '',
    price: '',
    stock: ''
  });

  const [restockForm, setRestockForm] = useState({
    productId: '',
    addQty: '',
    costPrice: '',
    moveToNewDec: true
  });

  const [defectiveForm, setDefectiveForm] = useState({
    productId: '',
    qty: 1,
    reason: ''
  });

  const kpis = analytics?.kpis || {};
  const channels = analytics?.channels || [];
  const skuLedger = analytics?.skuLedger || [];
  const giftLogs = analytics?.giftLogs || [];
  const defectiveLogs = analytics?.defectiveLogs || [];
  const batchCounts = analytics?.batchCounts || { new_dec: 0, till_dec: 0, all: 0 };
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
    { label: 'Defective Loss', value: kpis.totalDefectiveLoss || 0, color: '#ea580c' },
    { label: 'True Net Profit', value: Math.max(0, kpis.trueNetProfit || 0), color: '#059669' }
  ];

  const totalCostBase = costSplitSegments.reduce((s, x) => s + x.value, 0);

  const handleCreateSku = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onAddProduct(newSkuForm);
      setNewSkuForm({ sku: '', barcode: '', costPrice: '', price: '', stock: '' });
      setShowAddModal(false);
    } finally {
      setSaving(false);
    }
  };

  const handleRestock = async (e) => {
    e.preventDefault();
    if (!restockForm.productId) return alert('Select a product');
    setSaving(true);
    try {
      await onRestockProduct(restockForm);
      setRestockForm({ productId: '', addQty: '', costPrice: '', moveToNewDec: true });
      setShowRestockModal(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDefectiveSubmit = async (e) => {
    e.preventDefault();
    if (!defectiveForm.productId) return alert('Select a product');
    setSaving(true);
    try {
      await onMarkDefective(defectiveForm);
      setDefectiveForm({ productId: '', qty: 1, reason: '' });
      setShowDefectiveModal(false);
    } finally {
      setSaving(false);
    }
  };

  if (loading && !analytics) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm font-bold text-slate-500">
        Loading Revenue &amp; Sales Analytics...
      </div>
    );
  }

  return (
    <div className="space-y-4 tabular-nums">
      {/* Stock Batch Switcher + Admin/IT Stock Action Buttons */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          {[
            { id: 'new_dec', label: `New Dec Stock (${batchCounts.new_dec})` },
            { id: 'till_dec', label: `Till December Stock (${batchCounts.till_dec})` },
            { id: 'all', label: `All Combined (${batchCounts.all})` }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onBatchChange(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                selectedBatch === tab.id
                  ? 'bg-slate-950 text-amber-300 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider cursor-pointer"
          >
            + Add New SKU
          </button>
          <button
            type="button"
            onClick={() => setShowRestockModal(true)}
            className="bg-slate-900 hover:bg-slate-800 text-amber-300 px-3.5 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider cursor-pointer"
          >
            + Restock SKU
          </button>
          <button
            type="button"
            onClick={() => setShowDefectiveModal(true)}
            className="bg-orange-600 hover:bg-orange-700 text-white px-3.5 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider cursor-pointer"
          >
            ⚠ Mark Defective
          </button>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Total Stock Value (Cost)
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
              {kpis.totalUnitsLeft || 0} Units Left
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-3">
            ₹{Math.round(kpis.totalCapitalInvested || 0).toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Defective Marked: <strong className="text-orange-700">{kpis.totalDefectiveUnits || 0} pcs</strong> (₹
            {Math.round(kpis.totalDefectiveLoss || 0).toLocaleString('en-IN')})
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
            After COGS (₹{Math.round(kpis.totalCogs || 0)}), Pkg (₹
            {Math.round(kpis.totalPackagingCost || 0)}), Ret &amp; Defective
          </div>
        </div>

        <div className="bg-slate-950 text-white rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400">
            Packaging, Return &amp; Defective Drain
          </span>
          <div className="text-2xl font-black text-white mt-2">
            ₹
            {Math.round(
              (kpis.totalPackagingCost || 0) +
                (kpis.totalReturnCost || 0) +
                (kpis.totalDefectiveLoss || 0)
            ).toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-300 mt-1">
            Pkg: ₹{Math.round(kpis.totalPackagingCost || 0)} · Ret: ₹
            {Math.round(kpis.totalReturnCost || 0)} · Def: ₹
            {Math.round(kpis.totalDefectiveLoss || 0)}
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
            Product COGS, auto packaging (₹{pkgRate}/pc), return loss, defective loss &amp; net profit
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
            <div className="flex-1 w-full space-y-2 text-xs">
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
              Har SKU ka exact channel sale price, cost price, packaging, return loss, defective aur net profit
            </p>
          </div>
          <span className="text-xs font-bold text-slate-500">{skuLedger.length} Active SKUs</span>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-[13px] text-left border-collapse min-w-[920px]">
            <thead>
              <tr className="bg-slate-100 text-slate-600 uppercase text-[11px] font-black border-b border-slate-200">
                <th className="py-2.5 px-3.5">SKU</th>
                <th className="py-2.5 px-3.5">Channel &amp; Price Breakdown</th>
                <th className="py-2.5 px-3.5 text-right">Cost/Pc</th>
                <th className="py-2.5 px-3.5 text-center">Net Sold</th>
                <th className="py-2.5 px-3.5 text-center">Returns</th>
                <th className="py-2.5 px-3.5 text-center">Defective</th>
                <th className="py-2.5 px-3.5 text-right">Pkg (₹{pkgRate})</th>
                <th className="py-2.5 px-3.5 text-right">Ret Loss</th>
                <th className="py-2.5 px-3.5 text-right">Total Rev</th>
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
                  <td className="py-2.5 px-3.5 text-right font-bold text-slate-600">
                    ₹{row.costPrice || 0}
                  </td>
                  <td className="py-2.5 px-3.5 text-center font-extrabold text-emerald-700">
                    {row.netUnits}
                  </td>
                  <td className="py-2.5 px-3.5 text-center font-extrabold text-rose-600">
                    {row.returnUnits}
                  </td>
                  <td className="py-2.5 px-3.5 text-center font-extrabold text-orange-600">
                    {row.defectiveUnits || 0}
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
                  <td colSpan="10" className="py-10 text-center text-slate-400 font-semibold">
                    Is stock batch mein abhi koi entry record nahi hui hai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Gifts / Influencer Log & Defective Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-extrabold text-slate-900">
              Gifts &amp; Influencer Dispatch Log
            </h3>
            <span className="text-xs font-bold text-purple-700">{giftLogs.length} Entries</span>
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-64">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-purple-50 text-purple-900 uppercase text-[10px] font-black border-b border-purple-200">
                  <th className="py-2 px-3">Date</th>
                  <th className="py-2 px-3">Type</th>
                  <th className="py-2 px-3">Given To</th>
                  <th className="py-2 px-3">SKU</th>
                  <th className="py-2 px-3 text-center">Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {giftLogs.map((tx) => (
                  <tr key={tx._id} className="hover:bg-slate-50">
                    <td className="py-2 px-3 text-slate-500 font-mono text-[11px]">
                      {new Date(tx.createdAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-2 px-3">
                      <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 font-extrabold text-[10px]">
                        {tx.giftType || 'Gift'}
                      </span>
                    </td>
                    <td className="py-2 px-3 font-bold text-slate-900">
                      {tx.recipientName || tx.note || '—'}
                    </td>
                    <td className="py-2 px-3 font-extrabold text-slate-800">{tx.sku}</td>
                    <td className="py-2 px-3 text-center font-extrabold">{tx.qty}</td>
                  </tr>
                ))}
                {giftLogs.length === 0 && (
                  <tr>
                    <td colSpan="5" className="py-6 text-center text-slate-400">
                      No Gift / Influencer dispatches recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-extrabold text-slate-900">Defective Stock Log</h3>
            <span className="text-xs font-bold text-orange-700">{defectiveLogs.length} Entries</span>
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-64">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-orange-50 text-orange-900 uppercase text-[10px] font-black border-b border-orange-200">
                  <th className="py-2 px-3">Date</th>
                  <th className="py-2 px-3">SKU</th>
                  <th className="py-2 px-3 text-center">Qty</th>
                  <th className="py-2 px-3 text-right">Cost Loss</th>
                  <th className="py-2 px-3">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {defectiveLogs.map((tx) => (
                  <tr key={tx._id} className="hover:bg-slate-50">
                    <td className="py-2 px-3 text-slate-500 font-mono text-[11px]">
                      {new Date(tx.createdAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-2 px-3 font-extrabold text-slate-900">{tx.sku}</td>
                    <td className="py-2 px-3 text-center font-extrabold text-orange-700">
                      {tx.qty}
                    </td>
                    <td className="py-2 px-3 text-right font-bold text-rose-700">
                      ₹{tx.totalAmount}
                    </td>
                    <td className="py-2 px-3 text-slate-600">{tx.note || 'Defective'}</td>
                  </tr>
                ))}
                {defectiveLogs.length === 0 && (
                  <tr>
                    <td colSpan="5" className="py-6 text-center text-slate-400">
                      No defective items marked yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add New SKU Modal (New Dec Stock) */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateSku}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div className="bg-emerald-700 text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="text-sm font-extrabold uppercase tracking-wider">
                Add New SKU (New Dec Stock)
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-xs font-bold bg-black/20 px-2.5 py-1 rounded cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-black uppercase text-slate-600 mb-1">SKU Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ER4001GLD"
                    value={newSkuForm.sku}
                    onChange={(e) => setNewSkuForm({ ...newSkuForm, sku: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-black uppercase text-slate-600 mb-1">
                    Barcode (Auto if blank)
                  </label>
                  <input
                    type="text"
                    placeholder="Auto 4-digit"
                    value={newSkuForm.barcode}
                    onChange={(e) => setNewSkuForm({ ...newSkuForm, barcode: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-black uppercase text-slate-600 mb-1">
                    Cost Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 120"
                    value={newSkuForm.costPrice}
                    onChange={(e) => setNewSkuForm({ ...newSkuForm, costPrice: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-black uppercase text-slate-600 mb-1">
                    Web/Off Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 499"
                    value={newSkuForm.price}
                    onChange={(e) => setNewSkuForm({ ...newSkuForm, price: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-black uppercase text-slate-600 mb-1">
                    Opening Stock *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="e.g. 20"
                    value={newSkuForm.stock}
                    onChange={(e) => setNewSkuForm({ ...newSkuForm, stock: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 font-bold"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-black uppercase tracking-wider cursor-pointer"
              >
                {saving ? 'Adding...' : 'Add Product to New Dec Stock'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Restock Existing SKU Modal */}
      {showRestockModal && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleRestock}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="text-sm font-extrabold uppercase tracking-wider">
                Add Stock to Existing SKU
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
              <div>
                <label className="block font-black uppercase text-slate-600 mb-1">Select SKU *</label>
                <select
                  required
                  value={restockForm.productId}
                  onChange={(e) => setRestockForm({ ...restockForm, productId: e.target.value })}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 font-bold bg-slate-50"
                >
                  <option value="">-- Choose SKU --</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.sku} ({p.barcode}) — Stock: {p.stock}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-black uppercase text-slate-600 mb-1">
                    Add Stock Qty *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="e.g. 50"
                    value={restockForm.addQty}
                    onChange={(e) => setRestockForm({ ...restockForm, addQty: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-black uppercase text-slate-600 mb-1">
                    Purchase Cost / Pc (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 120"
                    value={restockForm.costPrice}
                    onChange={(e) => setRestockForm({ ...restockForm, costPrice: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 font-bold"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={restockForm.moveToNewDec}
                  onChange={(e) =>
                    setRestockForm({ ...restockForm, moveToNewDec: e.target.checked })
                  }
                />
                Track this SKU in New Dec Stock (After Dec)
              </label>

              <button
                type="submit"
                disabled={saving}
                className="w-full bg-slate-900 hover:bg-slate-800 text-amber-300 py-3 rounded-xl font-black uppercase tracking-wider cursor-pointer"
              >
                {saving ? 'Updating...' : 'Confirm Restock'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Mark Defective Modal */}
      {showDefectiveModal && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleDefectiveSubmit}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div className="bg-orange-600 text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="text-sm font-extrabold uppercase tracking-wider">
                Mark Product as Defective
              </h3>
              <button
                type="button"
                onClick={() => setShowDefectiveModal(false)}
                className="text-xs font-bold bg-black/20 px-2.5 py-1 rounded cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-black uppercase text-slate-600 mb-1">Select SKU *</label>
                <select
                  required
                  value={defectiveForm.productId}
                  onChange={(e) =>
                    setDefectiveForm({ ...defectiveForm, productId: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 font-bold bg-slate-50"
                >
                  <option value="">-- Choose SKU --</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.sku} ({p.barcode}) — Stock: {p.stock}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-black uppercase text-slate-600 mb-1">
                    Defective Qty *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={defectiveForm.qty}
                    onChange={(e) => setDefectiveForm({ ...defectiveForm, qty: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-black uppercase text-slate-600 mb-1">
                    Reason (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Broken stone / Tarnished"
                    value={defectiveForm.reason}
                    onChange={(e) =>
                      setDefectiveForm({ ...defectiveForm, reason: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 font-bold"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-xl font-black uppercase tracking-wider cursor-pointer"
              >
                {saving ? 'Updating...' : 'Confirm Mark Defective'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default RevenueSalesDashboard;