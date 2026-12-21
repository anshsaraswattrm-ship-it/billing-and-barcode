import React, { useEffect, useMemo, useState } from 'react';

const CHANNEL_COLORS = {
  Amazon: '#d97706',
  Flipkart: '#0284c7',
  Ajio: '#0f766e',
  Etsy: '#ea580c',
  Myntra: '#db2777',
  Website: '#9f1239',
  'Offline Store': '#059669',
  'Gifts / Influencer': '#7c3aed'
};

const CHANNEL_BADGES = {
  Amazon: 'bg-amber-50 text-amber-800 border-amber-200',
  Flipkart: 'bg-sky-50 text-sky-800 border-sky-200',
  Ajio: 'bg-teal-50 text-teal-800 border-teal-200',
  Etsy: 'bg-orange-50 text-orange-800 border-orange-200',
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

const parsePastedActuals = (rawText, baseItems = []) => {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return { items: [], totals: null };

  try {
    const parsed = JSON.parse(trimmed);
    const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.items) ? parsed.items : [];
    const items = list.map((row) => {
      const sku = String(row.sku || '').trim().toUpperCase();
      const base = baseItems.find((b) => b.sku === sku);
      const qty = Number(row.qty ?? base?.qty ?? 0) || 0;
      const websitePrice = Number(row.websitePrice ?? base?.websitePrice ?? 0) || 0;
      const grossAmount = Number(row.grossAmount ?? qty * websitePrice) || 0;
      const feesCommission = Number(row.feesCommission ?? row.fees ?? 0) || 0;
      const taxTcsTds = Number(row.taxTcsTds ?? row.tax ?? 0) || 0;
      const netPayout =
        row.netPayout !== undefined
          ? Number(row.netPayout) || 0
          : Math.max(0, grossAmount - feesCommission - taxTcsTds);
      const netProfit =
        row.netProfit !== undefined ? Number(row.netProfit) || 0 : netPayout;
      return { sku, qty, websitePrice, grossAmount, feesCommission, taxTcsTds, netPayout, netProfit };
    });
    return {
      items,
      totals: {
        gross: parsed.totalGrossAmount,
        fees: parsed.totalFeesCommission,
        tax: parsed.totalTaxTcsTds,
        payout: parsed.totalNetPayout,
        profit: parsed.totalNetProfit
      }
    };
  } catch {
    const items = [];
    for (const line of trimmed.split(/\r?\n/)) {
      const parts = line.split(/[,\t|]/).map((s) => s.trim());
      if (!parts[0] || /^sku$/i.test(parts[0])) continue;
      const sku = parts[0].toUpperCase();
      const base = baseItems.find((b) => b.sku === sku);
      const qty = Number(parts[1] ?? base?.qty ?? 0) || 0;
      const grossAmount = Number(parts[2] ?? qty * (base?.websitePrice || 0)) || 0;
      const feesCommission = Number(parts[3] ?? 0) || 0;
      const taxTcsTds = Number(parts[4] ?? 0) || 0;
      const netPayout =
        parts[5] !== undefined && parts[5] !== ''
          ? Number(parts[5]) || 0
          : Math.max(0, grossAmount - feesCommission - taxTcsTds);
      const netProfit =
        parts[6] !== undefined && parts[6] !== '' ? Number(parts[6]) || 0 : netPayout;
      items.push({
        sku,
        qty,
        websitePrice: base?.websitePrice || 0,
        grossAmount,
        feesCommission,
        taxTcsTds,
        netPayout,
        netProfit
      });
    }
    return { items, totals: null };
  }
};

const RevenueSalesDashboard = ({
  analytics,
  loading,
  selectedBatch,
  onBatchChange,
  billingMonth,
  onMonthChange,
  onGoToReturns,
  onUploadPurchasedBill,
  onSaveChannelSettlement
}) => {
  const [monthGateOpen, setMonthGateOpen] = useState(true);
  const [draftMonth, setDraftMonth] = useState(billingMonth || '2026-12');

  const [showBillTextModal, setShowBillTextModal] = useState(false);
  const [billTextForm, setBillTextForm] = useState({
    stockBatch: 'till_dec',
    amount: '',
    note: ''
  });
  const [savingBill, setSavingBill] = useState(false);

  const [activeChannelModal, setActiveChannelModal] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [copiedFlag, setCopiedFlag] = useState(false);
  const [savingSettlement, setSavingSettlement] = useState(false);

  useEffect(() => {
    if (billingMonth) setDraftMonth(billingMonth);
  }, [billingMonth]);

  const kpis = analytics?.kpis || {};
  const channels = analytics?.channels || [];
  const skuLedger = analytics?.skuLedger || [];
  const giftLogs = analytics?.giftLogs || [];
  const defectiveLogs = analytics?.defectiveLogs || [];
  const purchasedBills = analytics?.uploads?.purchasedBills || [];
  const channelDispatchDetails = analytics?.channelDispatchDetails || {};
  const settlements = analytics?.settlements || {};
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

  const activeChannelItems = useMemo(
    () => channelDispatchDetails[activeChannelModal] || [],
    [channelDispatchDetails, activeChannelModal]
  );

  const openChannelModal = (channelName) => {
    setActiveChannelModal(channelName);
    setCopiedFlag(false);
    const saved = settlements[channelName];
    setPasteText(saved?.rawPastedText || '');
  };

  const handleCopyForAi = async () => {
    const payload = {
      month: billingMonth,
      batch: selectedBatch,
      channel: activeChannelModal,
      items: activeChannelItems.map((it) => ({
        sku: it.sku,
        qty: it.qty,
        websitePrice: it.websitePrice,
        grossAmount: it.grossAmount
      }))
    };
    const text = JSON.stringify(payload, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFlag(true);
    } catch {
      setPasteText(text);
    }
  };

  const handleApplyActuals = async (e) => {
    e.preventDefault();
    if (!activeChannelModal) return;
    setSavingSettlement(true);
    try {
      const { items, totals } = parsePastedActuals(pasteText, activeChannelItems);
      await onSaveChannelSettlement({
        monthKey: billingMonth,
        stockBatch: selectedBatch,
        channel: activeChannelModal,
        items,
        rawPastedText: pasteText,
        totalGrossAmount: totals?.gross,
        totalFeesCommission: totals?.fees,
        totalTaxTcsTds: totals?.tax,
        totalNetPayout: totals?.payout,
        totalNetProfit: totals?.profit
      });
      setActiveChannelModal('');
    } catch (err) {
      alert(err.message || 'Failed to save actuals');
    } finally {
      setSavingSettlement(false);
    }
  };

  const handleSavePurchasedBillText = async (e) => {
    e.preventDefault();
    if (!billTextForm.note.trim() && billTextForm.amount === '') {
      return alert('Purchased bill details / text likho');
    }
    setSavingBill(true);
    try {
      await onUploadPurchasedBill({
        stockBatch: billTextForm.stockBatch,
        amount: billTextForm.amount,
        note: billTextForm.note.trim()
      });
      setBillTextForm({ stockBatch: 'till_dec', amount: '', note: '' });
      setShowBillTextModal(false);
    } catch (err) {
      alert(err.message || 'Failed to save purchased bill');
    } finally {
      setSavingBill(false);
    }
  };

  if (monthGateOpen) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-md mx-auto my-8 shadow-xs space-y-5 tabular-nums">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-black uppercase tracking-wider">
            Revenue &amp; Sales Period Lock
          </span>
          <h2 className="text-xl font-black text-slate-900 mt-2">
            Mahina aur Saal Select Karo
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Pehle Month-Year choose karo, uske baad dashboard khulega.
          </p>
        </div>

        <div>
          <label className="block text-[11px] font-black uppercase text-slate-600 mb-1.5">
            Month &amp; Year
          </label>
          <input
            type="month"
            value={draftMonth}
            onChange={(e) => setDraftMonth(e.target.value)}
            className="w-full bg-slate-50 border-2 border-slate-900 rounded-xl px-3.5 py-2.5 text-sm font-extrabold text-slate-950 outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            onMonthChange(draftMonth || '2026-12');
            setMonthGateOpen(false);
          }}
          className="w-full bg-slate-950 hover:bg-slate-800 text-amber-300 py-3 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer"
        >
          Open Revenue Dashboard →
        </button>
      </div>
    );
  }

  if (loading && !analytics) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm font-bold text-slate-500">
        Loading Revenue &amp; Sales Analytics ({billingMonth})...
      </div>
    );
  }

  return (
    <div className="space-y-4 tabular-nums">
      {/* Top Batch Switcher + Month Change + Purchased Bill Text */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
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

          <button
            type="button"
            onClick={() => setMonthGateOpen(true)}
            className="bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
          >
            Period: {billingMonth} (Change)
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowBillTextModal(true)}
          className="bg-slate-900 hover:bg-slate-800 text-amber-300 px-3.5 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider cursor-pointer"
        >
          + Add Purchased Bill Text
        </button>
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
            Revenue distribution across Amazon, Flipkart, Ajio, Etsy, Myntra, Website, Offline Store &amp; Gifts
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
            <div className="flex-1 w-full space-y-2 text-xs">
              {channels.map((c) => (
                <div key={c.channel} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: CHANNEL_COLORS[c.channel] || '#64748b' }}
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

      {/* Clickable Channel-Wise Cards */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              Channel-Wise Sales, Returns &amp; Revenue (Click to Copy / Paste Actuals)
            </h3>
            <p className="text-xs text-slate-500">
              Kisi bhi channel card pe click karke dispatched SKUs copy karo aur actual settlement paste karo
            </p>
          </div>
          <span className="text-xs font-bold bg-sky-50 border border-sky-200 px-3 py-1 rounded-lg text-sky-800">
            Auto Packaging Charge: ₹{pkgRate} / product
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {channels.map((c) => (
            <button
              key={c.channel}
              type="button"
              onClick={() => openChannelModal(c.channel)}
              className="text-left border border-slate-200 hover:border-slate-900 rounded-xl p-4 bg-slate-50/40 hover:bg-amber-50/30 flex flex-col justify-between cursor-pointer transition-all"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span
                  className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                    CHANNEL_BADGES[c.channel] || 'bg-slate-100 text-slate-700 border-slate-200'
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
                {c.reportedPayout !== null && c.reportedPayout !== undefined && (
                  <span className="ml-1.5 text-[10px] font-bold text-emerald-700">
                    (Actual)
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between text-xs mt-2 pt-2 border-t border-slate-200/80 w-full">
                <span className="font-bold text-slate-600">Net: {c.netUnits} pcs</span>
                <span className="font-bold text-slate-700">
                  S: {c.saleUnits} · <span className="text-rose-600">R: {c.returnUnits}</span>
                </span>
              </div>
            </button>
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
                    Is period/batch mein abhi koi entry record nahi hui hai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Purchased Bills Text Log + Gifts + Defective */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-extrabold text-slate-900">Purchased Bills Notes</h3>
          <span className="text-xs font-bold text-slate-500">{purchasedBills.length} Entries</span>
        </div>
        <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-60">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 uppercase text-[10px] font-black border-b border-slate-200">
                <th className="py-2 px-3">Date</th>
                <th className="py-2 px-3">Batch</th>
                <th className="py-2 px-3">Details</th>
                <th className="py-2 px-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {purchasedBills.map((doc) => (
                <tr key={doc._id} className="hover:bg-slate-50">
                  <td className="py-2 px-3 font-mono text-[11px] text-slate-500">
                    {new Date(doc.createdAt).toLocaleDateString('en-IN')}
                  </td>
                  <td className="py-2 px-3 font-bold text-slate-700">
                    {doc.stockBatch === 'new_dec' ? 'New Dec' : 'Till Dec'}
                  </td>
                  <td className="py-2 px-3 text-slate-800">{doc.note || doc.fileName || '—'}</td>
                  <td className="py-2 px-3 text-right font-extrabold text-slate-900">
                    {doc.finalAmount !== null && doc.finalAmount !== undefined
                      ? `₹${Math.round(doc.finalAmount).toLocaleString('en-IN')}`
                      : '—'}
                  </td>
                </tr>
              ))}
              {purchasedBills.length === 0 && (
                <tr>
                  <td colSpan="4" className="py-6 text-center text-slate-400">
                    Abhi koi purchased bill entry nahi hai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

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

      {/* Channel Drill-Down Modal (Copy for AI + Paste Actuals) */}
      {activeChannelModal && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleApplyActuals}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold uppercase tracking-wider">
                  {activeChannelModal} — {billingMonth} ({selectedBatch})
                </h3>
                <p className="text-[11px] text-slate-300">
                  Dispatched items website/barcode price par hain — copy karke actual paste karo
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveChannelModal('')}
                className="text-xs font-bold bg-slate-800 px-2.5 py-1 rounded cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto text-xs flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-slate-700">
                  Dispatched SKUs ({activeChannelItems.length})
                </span>
                <button
                  type="button"
                  onClick={handleCopyForAi}
                  className="bg-amber-400 hover:bg-amber-300 text-slate-950 px-3.5 py-1.5 rounded-lg font-black uppercase cursor-pointer"
                >
                  {copiedFlag ? '✓ Copied JSON' : 'Copy for AI'}
                </button>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-44 overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600 uppercase text-[10px] font-black border-b border-slate-200">
                      <th className="py-2 px-3">SKU</th>
                      <th className="py-2 px-3 text-center">Qty</th>
                      <th className="py-2 px-3 text-right">Website Price</th>
                      <th className="py-2 px-3 text-right">Gross</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeChannelItems.map((it) => (
                      <tr key={it.sku}>
                        <td className="py-2 px-3 font-extrabold text-slate-900">{it.sku}</td>
                        <td className="py-2 px-3 text-center font-bold">{it.qty}</td>
                        <td className="py-2 px-3 text-right font-bold">₹{it.websitePrice}</td>
                        <td className="py-2 px-3 text-right font-extrabold">₹{it.grossAmount}</td>
                      </tr>
                    ))}
                    {activeChannelItems.length === 0 && (
                      <tr>
                        <td colSpan="4" className="py-5 text-center text-slate-400">
                          Is month/batch mein koi scan dispatch nahi mila.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div>
                <label className="block font-black uppercase text-slate-600 mb-1.5">
                  Paste Actual Settlement (JSON or SKU,Qty,Gross,Fees,Tax,Payout,Profit)
                </label>
                <textarea
                  rows={6}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder='{"totalNetPayout": 12450, "totalFeesCommission": 1800, "totalTaxTcsTds": 210, "totalNetProfit": 6200, "items": []}'
                  className="w-full border border-slate-300 rounded-xl p-3 font-mono text-[11px] outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveChannelModal('')}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingSettlement}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {savingSettlement ? 'Saving...' : 'Apply Actuals'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Purchased Bill Text Modal */}
      {showBillTextModal && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePurchasedBillText}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="text-sm font-extrabold uppercase tracking-wider">
                Add Purchased Bill Text
              </h3>
              <button
                type="button"
                onClick={() => setShowBillTextModal(false)}
                className="text-xs font-bold bg-slate-800 px-2.5 py-1 rounded cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-black uppercase text-slate-600 mb-1">
                    Stock Batch
                  </label>
                  <select
                    value={billTextForm.stockBatch}
                    onChange={(e) =>
                      setBillTextForm({ ...billTextForm, stockBatch: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 font-bold bg-slate-50"
                  >
                    <option value="till_dec">Till December Stock</option>
                    <option value="new_dec">New Dec Stock</option>
                  </select>
                </div>
                <div>
                  <label className="block font-black uppercase text-slate-600 mb-1">
                    Total Bill Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Optional"
                    value={billTextForm.amount}
                    onChange={(e) =>
                      setBillTextForm({ ...billTextForm, amount: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 font-bold"
                  />
                </div>
              </div>
              <div>
                <label className="block font-black uppercase text-slate-600 mb-1">
                  Bill Summary / Items Text
                </label>
                <textarea
                  rows={4}
                  value={billTextForm.note}
                  onChange={(e) => setBillTextForm({ ...billTextForm, note: e.target.value })}
                  placeholder="Supplier name, invoice no., SKUs, rates..."
                  className="w-full border border-slate-300 rounded-xl p-3 font-semibold outline-none focus:border-slate-900"
                />
              </div>
              <button
                type="submit"
                disabled={savingBill}
                className="w-full bg-slate-900 hover:bg-slate-800 text-amber-300 py-3 rounded-xl font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {savingBill ? 'Saving...' : 'Save Purchased Bill'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default RevenueSalesDashboard;