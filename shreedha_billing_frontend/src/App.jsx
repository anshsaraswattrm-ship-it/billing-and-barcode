import React, { useState, useEffect, useRef, useMemo } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import LoginGate from './components/LoginGate';
import AddProductDashboard from './components/AddProductDashboard';
import PreviousBillsModal from './components/PreviousBillsModal';
import RevenueSalesDashboard from './components/RevenueSalesDashboard';
import SalesReturnDashboard from './components/SalesReturnDashboard';

const API =
  (import.meta.env.VITE_API_URL && import.meta.env.VITE_API_URL.replace(/\/+$/, '')) ||
  'http://localhost:5050/api/pos';

const SALE_CHANNELS = [
  'Offline Store',
  'Flipkart',
  'Amazon',
  'Myntra',
  'Website',
  'Gifts / Influencer'
];

function App() {
  const scannerRef = useRef(null);

  const [panelUser, setPanelUser] = useState(() => {
    try {
      const saved = localStorage.getItem('shreedha_panel_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState('billing');
  const [selectedSaleChannel, setSelectedSaleChannel] = useState('Offline Store');

  const [products, setProducts] = useState([]);
  const [totalOfflineUnitsSold, setTotalOfflineUnitsSold] = useState(0);
  const [totalOfflineRevenue, setTotalOfflineRevenue] = useState(0);

  const [analytics, setAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  const [barcode, setBarcode] = useState('');
  const [scanMsg, setScanMsg] = useState('');
  const [cart, setCart] = useState([]);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [discount, setDiscount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [billSentBanner, setBillSentBanner] = useState('');

  const [showPrevBills, setShowPrevBills] = useState(false);
  const [previousBills, setPreviousBills] = useState([]);
  const [loadingBills, setLoadingBills] = useState(false);

  const [nowClock, setNowClock] = useState(() => new Date());

  const isSuperUser = panelUser?.channel === 'Admin' || panelUser?.channel === 'IT';

  useEffect(() => {
    const timer = setInterval(() => setNowClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (panelUser) {
      setSelectedSaleChannel(isSuperUser ? 'Offline Store' : panelUser.channel);
      if (!isSuperUser && (activeTab === 'products' || activeTab === 'revenue')) {
        setActiveTab('billing');
      }
    }
  }, [panelUser, isSuperUser]);

  const handleLoginSuccess = (user) => {
    localStorage.setItem('shreedha_panel_user', JSON.stringify(user));
    setPanelUser(user);
    setActiveTab('billing');
  };

  const handleLogout = () => {
    localStorage.removeItem('shreedha_panel_user');
    setPanelUser(null);
    setCart([]);
    setBillSentBanner('');
    setActiveTab('billing');
  };

  const handleTabChange = (tabId) => {
    if (!isSuperUser && (tabId === 'products' || tabId === 'revenue')) {
      return;
    }
    setActiveTab(tabId);
  };

  const loadProducts = async () => {
    try {
      const res = await fetch(`${API}/products`);
      const data = await res.json();
      if (res.ok) {
        setProducts(data.products || []);
        setTotalOfflineUnitsSold(data.totalOfflineUnitsSold || 0);
        setTotalOfflineRevenue(data.totalOfflineRevenue || 0);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadAnalytics = async () => {
    setLoadingAnalytics(true);
    try {
      const res = await fetch(`${API}/analytics`);
      const data = await res.json();
      if (res.ok) {
        setAnalytics(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingAnalytics(false);
    }
  };

  const handleRecordTransaction = async (payload) => {
    try {
      const res = await fetch(`${API}/transaction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Transaction failed');
        return;
      }
      await Promise.all([loadProducts(), loadAnalytics()]);
    } catch {
      alert('Backend server not reachable');
    }
  };

  const openPreviousBills = async () => {
    setShowPrevBills(true);
    setLoadingBills(true);
    try {
      const res = await fetch(`${API}/bills`);
      const data = await res.json();
      if (res.ok) {
        setPreviousBills(data.bills || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingBills(false);
    }
  };

  useEffect(() => {
    if (panelUser) {
      loadProducts();
      loadAnalytics();
    }
  }, [panelUser]);

  useEffect(() => {
    if (!panelUser) return;
    if (activeTab === 'billing') {
      scannerRef.current?.focus();
    } else if (activeTab === 'revenue' || activeTab === 'returns') {
      loadAnalytics();
    }
  }, [activeTab, panelUser]);

  const headerStats = useMemo(() => {
    if (!panelUser) return null;

    if (isSuperUser) {
      return {
        label: 'Total Sales',
        units: analytics?.kpis?.totalNetUnits ?? totalOfflineUnitsSold,
        revenue: analytics?.kpis?.totalRevenue ?? totalOfflineRevenue
      };
    }

    const chStat = analytics?.channels?.find((c) => c.channel === panelUser.channel);
    if (chStat) {
      return {
        label: panelUser.channel,
        units: chStat.netUnits ?? 0,
        revenue: chStat.netRevenue ?? 0
      };
    }

    if (panelUser.channel === 'Offline Store') {
      return {
        label: 'Offline Store',
        units: totalOfflineUnitsSold,
        revenue: totalOfflineRevenue
      };
    }

    return {
      label: panelUser.channel,
      units: 0,
      revenue: 0
    };
  }, [panelUser, isSuperUser, analytics, totalOfflineUnitsSold, totalOfflineRevenue]);

  if (!panelUser) {
    return <LoginGate apiBase={API} onLoginSuccess={handleLoginSuccess} />;
  }

  const isOfflineMode = selectedSaleChannel === 'Offline Store';
  const isGiftMode = selectedSaleChannel === 'Gifts / Influencer';

  const handleScan = async (e) => {
    e.preventDefault();
    const code = barcode.replace(/[\r\n]/g, '').trim();
    if (!code) return;

    try {
      const res = await fetch(`${API}/scan/${encodeURIComponent(code)}`);
      const item = await res.json();
      if (!res.ok) {
        setScanMsg(item.message || `Barcode "${code}" not found`);
        setBarcode('');
        scannerRef.current?.focus();
        return;
      }

      setCart((prev) => {
        const idx = prev.findIndex((c) => c.productId === item._id);
        if (idx > -1) {
          return prev.map((c, i) => (i === idx ? { ...c, qty: c.qty + 1 } : c));
        }
        return [
          ...prev,
          {
            productId: item._id,
            sku: item.sku,
            barcode: item.barcode,
            price: isGiftMode ? 0 : item.price,
            stock: item.stock,
            qty: 1
          }
        ];
      });

      setScanMsg(
        `SCANNED (${selectedSaleChannel}): ${item.sku} | ${item.barcode} | ₹${
          isGiftMode ? 0 : item.price
        }`
      );
      setBarcode('');
    } catch {
      setScanMsg('Backend server not reachable');
    } finally {
      scannerRef.current?.focus();
    }
  };

  const updateCartField = (productId, field, value) => {
    setCart((prev) =>
      prev.map((c) => {
        if (c.productId !== productId) return c;
        if (field === 'qty') {
          return { ...c, qty: Math.max(1, parseInt(value, 10) || 1) };
        }
        if (field === 'price') {
          return { ...c, price: isGiftMode ? 0 : Math.max(0, parseFloat(value) || 0) };
        }
        return { ...c, [field]: value };
      })
    );
  };

  const removeItem = (productId) => {
    setCart((prev) => prev.filter((c) => c.productId !== productId));
  };

  const handleClearCart = () => {
    setCart([]);
    setDiscount('');
    setScanMsg('Cart cleared');
    scannerRef.current?.focus();
  };

  const subtotal = isGiftMode
    ? 0
    : cart.reduce((sum, i) => sum + (Number(i.price) || 0) * i.qty, 0);
  const discNum = Math.max(0, parseFloat(discount) || 0);
  const grandTotal = Math.max(0, subtotal - (isOfflineMode ? discNum : 0));
  const totalQtyInCart = cart.reduce((sum, i) => sum + i.qty, 0);

  const handleSubmitSale = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return alert('Scan at least 1 item');

    setSubmitting(true);
    try {
      if (isOfflineMode) {
        if (!customerPhone.trim()) {
          setSubmitting(false);
          return alert('WhatsApp number is required for Offline Bill');
        }

        const res = await fetch(`${API}/bill`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: customerName.trim() || 'Walk-in Customer',
            customerPhone: customerPhone.trim(),
            paymentMode,
            discount: discNum,
            items: cart
          })
        });
        const data = await res.json();
        if (!res.ok) return alert(data.message || 'Bill error');

        setProducts(data.products || []);
        setTotalOfflineUnitsSold(data.totalOfflineUnitsSold || 0);
        setTotalOfflineRevenue(data.totalOfflineRevenue || 0);
        if (data.bill) {
          setPreviousBills((prev) => [data.bill, ...prev]);
        }
        setBillSentBanner(
          data.bill?.billNo ? `Offline Bill Sent (#${data.bill.billNo})` : 'Offline Bill Sent'
        );
      } else {
        const res = await fetch(`${API}/channel-sale`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            channel: selectedSaleChannel,
            items: cart.map((c) => ({ ...c, price: isGiftMode ? 0 : c.price }))
          })
        });
        const data = await res.json();
        if (!res.ok) return alert(data.message || 'Sale recording failed');

        await loadProducts();
        setBillSentBanner(
          `${selectedSaleChannel} Saved (${totalQtyInCart} pcs · ₹${grandTotal.toLocaleString('en-IN')})`
        );
      }

      await loadAnalytics();
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setDiscount('');
      setPaymentMode('Cash');
      setScanMsg('');
    } catch {
      alert('Backend server not reachable');
    } finally {
      setSubmitting(false);
      scannerRef.current?.focus();
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#eef1f5] text-slate-900 font-sans">
      <Navbar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        headerStats={headerStats}
        panelUser={panelUser}
        onLogout={handleLogout}
      />

      <main className="flex-1 p-4 md:p-5 max-w-[1640px] w-full mx-auto space-y-4 tabular-nums">
        {isSuperUser && activeTab === 'products' ? (
          <AddProductDashboard
            products={products}
            onGoToBilling={() => setActiveTab('billing')}
          />
        ) : isSuperUser && activeTab === 'revenue' ? (
          <RevenueSalesDashboard
            analytics={analytics}
            loading={loadingAnalytics}
            onGoToReturns={() => setActiveTab('returns')}
          />
        ) : activeTab === 'returns' ? (
          <SalesReturnDashboard
            products={products}
            recentTransactions={analytics?.recentTransactions || []}
            panelUser={panelUser}
            onRecordTransaction={handleRecordTransaction}
          />
        ) : (
          <>
            {/* Top Counter Command Strip */}
            <div className="bg-white border border-slate-300 rounded-xl p-3.5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <form onSubmit={handleScan} className="flex-1 flex items-center gap-2.5">
                <div className="bg-amber-400 text-slate-950 font-black text-xs uppercase px-3.5 py-2.5 rounded-lg tracking-wider shrink-0">
                  BARCODE / SCAN
                </div>
                <input
                  ref={scannerRef}
                  type="text"
                  autoComplete="off"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder={`Scan for ${selectedSaleChannel} & hit Enter...`}
                  className="flex-1 min-w-0 bg-slate-50 focus:bg-amber-50/40 border-2 border-slate-900 rounded-lg px-3.5 py-2 text-[15px] font-extrabold text-slate-950 outline-none"
                />
                <button
                  type="submit"
                  className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 rounded-lg text-xs font-extrabold uppercase tracking-wider cursor-pointer shrink-0"
                >
                  Enter Item
                </button>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearCart}
                    className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-2.5 rounded-lg text-xs font-bold uppercase cursor-pointer shrink-0"
                  >
                    Clear
                  </button>
                )}
              </form>

              <div className="flex flex-wrap items-center gap-2.5 text-xs shrink-0">
                <div className="bg-slate-900 text-slate-200 px-3 py-2 rounded-lg font-mono text-xs">
                  {nowClock.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                </div>
                {isOfflineMode && (
                  <button
                    type="button"
                    onClick={openPreviousBills}
                    className="bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 px-3.5 py-2 rounded-lg font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
                  >
                    Previous Bills
                  </button>
                )}
                <div className="bg-slate-100 border border-slate-200 px-3 py-2 rounded-lg font-bold text-slate-700 text-xs">
                  Qty: <span className="text-slate-950 font-extrabold">{totalQtyInCart}</span>
                </div>
              </div>
            </div>

            {billSentBanner && (
              <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-2.5 rounded-xl text-sm font-extrabold flex items-center justify-between">
                <span>{billSentBanner}</span>
                {isOfflineMode && (
                  <button
                    type="button"
                    onClick={openPreviousBills}
                    className="underline text-emerald-800 hover:text-emerald-950 font-bold cursor-pointer"
                  >
                    Open Previous Bills
                  </button>
                )}
              </div>
            )}

            {scanMsg && (
              <div className="bg-emerald-950 text-emerald-200 px-4 py-2.5 rounded-lg text-sm font-bold tracking-wide flex items-center justify-between">
                <span>{scanMsg}</span>
                <span className="text-[11px] uppercase text-emerald-400">Ready for next scan</span>
              </div>
            )}

            {/* Main Counter Split — Equal Height Boxes */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* Left Itemised Sheet */}
              <div className="lg:col-span-8 bg-white border border-slate-300 rounded-xl shadow-2xs overflow-hidden flex flex-col">
                <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between gap-2 text-xs sm:text-[13px] font-extrabold uppercase tracking-wider">
                  <span>{selectedSaleChannel} — Itemised Sale Sheet</span>
                  <span className="text-amber-300 text-[11px] sm:text-xs">
                    {isGiftMode ? 'Free Dispatch (₹0)' : 'Qty & Rate Editable'} • Auto ₹45/pc Packaging
                  </span>
                </div>

                <div className="overflow-x-auto flex-1 min-h-[340px]">
                  <table className="w-full text-[13px] text-left border-collapse min-w-[600px]">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 uppercase text-[11px] font-black tracking-wider border-b border-slate-300">
                        <th className="py-2.5 px-3 w-10">Sr</th>
                        <th className="py-2.5 px-3">SKU Code</th>
                        <th className="py-2.5 px-3">Barcode</th>
                        <th className="py-2.5 px-3 text-center">Avail</th>
                        <th className="py-2.5 px-3 text-center">Qty</th>
                        <th className="py-2.5 px-3 text-right">Rate (₹)</th>
                        <th className="py-2.5 px-3 text-right">Amount (₹)</th>
                        <th className="py-2.5 px-3 text-center w-12">Del</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {cart.map((c, idx) => {
                        const effectivePrice = isGiftMode ? 0 : Number(c.price) || 0;
                        const lineTotal = effectivePrice * c.qty;
                        return (
                          <tr key={c.productId} className="hover:bg-amber-50/40 transition-colors">
                            <td className="py-2.5 px-3 font-bold text-slate-500">{idx + 1}</td>
                            <td className="py-2.5 px-3">
                              <input
                                type="text"
                                value={c.sku}
                                onChange={(e) =>
                                  updateCartField(c.productId, 'sku', e.target.value)
                                }
                                className="w-28 font-extrabold text-[13px] text-slate-900 bg-white border border-slate-300 rounded px-2 py-1 outline-none focus:border-slate-900"
                              />
                            </td>
                            <td className="py-2.5 px-3 font-mono text-xs text-slate-600">
                              {c.barcode}
                            </td>
                            <td className="py-2.5 px-3 text-center font-bold text-sky-800">
                              {c.stock}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <input
                                type="number"
                                min="1"
                                value={c.qty}
                                onChange={(e) =>
                                  updateCartField(c.productId, 'qty', e.target.value)
                                }
                                className="w-16 text-center font-black text-[13px] text-slate-950 bg-amber-50/60 border border-slate-300 rounded px-1.5 py-1 outline-none focus:border-slate-900"
                              />
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                disabled={isGiftMode}
                                value={effectivePrice}
                                onChange={(e) =>
                                  updateCartField(c.productId, 'price', e.target.value)
                                }
                                className="w-24 text-right font-extrabold text-[13px] text-slate-900 bg-white border border-slate-300 rounded px-2 py-1 outline-none focus:border-slate-900 disabled:bg-slate-100 disabled:text-slate-500"
                              />
                            </td>
                            <td className="py-2.5 px-3 text-right font-black text-slate-950">
                              ₹{lineTotal.toLocaleString('en-IN')}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <button
                                type="button"
                                onClick={() => removeItem(c.productId)}
                                className="text-rose-600 hover:bg-rose-50 px-2 py-1 rounded font-black cursor-pointer"
                              >
                                ✕
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {cart.length === 0 && (
                        <tr>
                          <td colSpan="8" className="py-20 text-center text-slate-400">
                            <div className="text-[15px] font-bold text-slate-500">
                              No items scanned for {selectedSaleChannel}
                            </div>
                            <div className="text-xs mt-1">
                              Scan barcode to add SKU rows
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="bg-slate-100 border-t border-slate-300 px-4 py-3 flex flex-wrap items-center justify-between gap-4 text-[13px]">
                  <div className="font-bold text-slate-600">
                    Units: <span className="text-slate-950 font-black">{totalQtyInCart}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-6">
                    <div className="font-bold text-slate-600">
                      Subtotal:{' '}
                      <span className="text-slate-950 font-black">
                        ₹{subtotal.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="text-[17px] font-black text-slate-950">
                      Total: ₹{grandTotal.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Checkout / Channel Panel */}
              <div className="lg:col-span-4 flex flex-col">
                <form
                  onSubmit={handleSubmitSale}
                  className="bg-white border border-slate-300 rounded-xl shadow-2xs overflow-hidden flex-1 flex flex-col"
                >
                  <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between gap-2 text-xs sm:text-[13px] font-extrabold uppercase tracking-wider">
                    <span className="truncate">
                      {isOfflineMode
                        ? 'Bill & Payment Details'
                        : `${selectedSaleChannel} Dispatch`}
                    </span>
                    {isOfflineMode && (
                      <button
                        type="button"
                        onClick={openPreviousBills}
                        className="text-[11px] bg-amber-400 hover:bg-amber-300 text-slate-950 px-2.5 py-1 rounded font-black cursor-pointer shrink-0 transition-colors"
                      >
                        Previous Bills
                      </button>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-4 text-[13px]">
                    <div className="space-y-3.5">
                      {/* Channel Indicator / Super User Switcher */}
                      <div>
                        <label className="block text-[11px] font-black uppercase text-slate-600 mb-1.5">
                          Active Sale Channel{' '}
                          {isSuperUser ? `(${panelUser.channel} Switch)` : '(Locked by Login)'}
                        </label>
                        {isSuperUser ? (
                          <select
                            value={selectedSaleChannel}
                            onChange={(e) => setSelectedSaleChannel(e.target.value)}
                            className="w-full bg-amber-50 border-2 border-slate-900 rounded-lg px-3 py-2 text-[13px] font-black text-slate-950 outline-none cursor-pointer"
                          >
                            {SALE_CHANNELS.map((ch) => (
                              <option key={ch} value={ch}>
                                {ch}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <div className="w-full bg-slate-900 text-amber-300 rounded-lg px-3.5 py-2.5 text-center font-black uppercase tracking-wider">
                            {selectedSaleChannel}
                          </div>
                        )}
                      </div>

                      {isOfflineMode ? (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                            <div className="min-w-0">
                              <label className="block text-[11px] font-black uppercase text-slate-600 mb-1.5 whitespace-nowrap">
                                Customer Name
                              </label>
                              <input
                                type="text"
                                placeholder="Walk-in (Optional)"
                                value={customerName}
                                onChange={(e) => setCustomerName(e.target.value)}
                                className="w-full bg-slate-50 focus:bg-white border border-slate-300 focus:border-slate-900 rounded-lg px-3 py-2.5 text-[13px] font-semibold outline-none"
                              />
                            </div>

                            <div className="min-w-0">
                              <label className="block text-[11px] font-black uppercase text-slate-600 mb-1.5 whitespace-nowrap">
                                WhatsApp No. *
                              </label>
                              <input
                                type="tel"
                                required
                                placeholder="9876543210"
                                value={customerPhone}
                                onChange={(e) => setCustomerPhone(e.target.value)}
                                className="w-full bg-slate-50 focus:bg-white border border-slate-300 focus:border-slate-900 rounded-lg px-3 py-2.5 text-[13px] font-semibold outline-none"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3 items-end">
                            <div className="min-w-0">
                              <label className="block text-[11px] font-black uppercase text-slate-600 mb-1.5 whitespace-nowrap">
                                Payment Mode
                              </label>
                              <select
                                value={paymentMode}
                                onChange={(e) => setPaymentMode(e.target.value)}
                                className="w-full bg-slate-50 focus:bg-white border border-slate-300 focus:border-slate-900 rounded-lg px-3 py-2.5 text-[13px] font-extrabold text-slate-900 outline-none cursor-pointer"
                              >
                                <option value="Cash">Cash</option>
                                <option value="UPI">UPI</option>
                              </select>
                            </div>

                            <div className="min-w-0">
                              <label className="block text-[11px] font-black uppercase text-slate-600 mb-1.5 whitespace-nowrap">
                                Discount (₹)
                              </label>
                              <input
                                type="number"
                                min="0"
                                placeholder="0"
                                value={discount}
                                onChange={(e) => setDiscount(e.target.value)}
                                className="w-full bg-slate-50 focus:bg-white border border-slate-300 focus:border-slate-900 rounded-lg px-3 py-2.5 text-[13px] font-bold outline-none"
                              />
                            </div>
                          </div>
                        </>
                      ) : isGiftMode ? (
                        <div className="bg-purple-50 border border-purple-200 rounded-xl p-3.5 text-xs text-purple-900 space-y-1">
                          <div className="font-extrabold">Gifts / Influencer Mode (₹0 Revenue)</div>
                          <p className="text-purple-800">
                            Free gifting ke liye items scan karein — revenue <strong>₹0</strong> rahega, stock deduct hoga, aur ₹45/pc packaging charge dashboard mein automatically count hoga.
                          </p>
                        </div>
                      ) : (
                        <div className="bg-sky-50 border border-sky-200 rounded-xl p-3.5 text-xs text-sky-900 space-y-1">
                          <div className="font-extrabold">Auto-Sync Mode Active</div>
                          <p className="text-sky-800">
                            Scan kiye hue items seedha <strong>{selectedSaleChannel}</strong> ki sale mein save honge, stock deduct hoga, aur ₹45/pc packaging charge dashboard mein judega.
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-3.5">
                      <div className="bg-slate-950 text-white rounded-xl p-4 space-y-2 text-[13px]">
                        <div className="flex justify-between text-slate-300">
                          <span>Subtotal</span>
                          <span className="font-bold text-white">
                            ₹{subtotal.toLocaleString('en-IN')}
                          </span>
                        </div>
                        {isOfflineMode && (
                          <div className="flex justify-between text-slate-300">
                            <span>Discount</span>
                            <span className="font-bold text-rose-400">
                              -₹{discNum.toLocaleString('en-IN')}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between text-slate-400 text-xs">
                          <span>Auto Packaging (₹45 × {totalQtyInCart})</span>
                          <span className="font-bold text-sky-300">
                            ₹{(totalQtyInCart * 45).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="flex justify-between items-baseline pt-2.5 border-t border-slate-800">
                          <span className="text-[13px] font-black uppercase text-amber-300">
                            {isOfflineMode
                              ? `Grand Total (${paymentMode})`
                              : `${selectedSaleChannel} Total`}
                          </span>
                          <span className="text-2xl font-black text-amber-300">
                            ₹{grandTotal.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting || cart.length === 0}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-xl text-[13px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-45 transition-colors"
                      >
                        {submitting
                          ? 'Saving...'
                          : isOfflineMode
                            ? 'Generate & Send PDF'
                            : isGiftMode
                              ? 'Record Gift / Influencer Dispatch'
                              : `Record ${selectedSaleChannel} Sale`}
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>

            {/* Bottom Stock Register */}
            <div className="bg-white border border-slate-300 rounded-xl shadow-2xs overflow-hidden">
              <div className="bg-slate-100 border-b border-slate-300 px-4 py-3 flex items-center justify-between text-[13px]">
                <span className="font-black uppercase tracking-wider text-slate-800">
                  Stock Register ({products.length} SKUs)
                </span>
                {headerStats && (
                  <span className="font-extrabold text-emerald-700">
                    {headerStats.label}: {headerStats.units} pcs | ₹
                    {Math.round(headerStats.revenue || 0).toLocaleString('en-IN')}
                  </span>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-[13px] text-left border-collapse min-w-[540px]">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 uppercase text-[11px] font-bold border-b border-slate-200">
                      <th className="py-2.5 px-4">SKU</th>
                      <th className="py-2.5 px-4">Barcode</th>
                      <th className="py-2.5 px-4 text-right">Rate (₹)</th>
                      <th className="py-2.5 px-4 text-center">Stock</th>
                      {(isSuperUser || isOfflineMode) && (
                        <th className="py-2.5 px-4 text-center">Offline Sold</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.map((p) => (
                      <tr key={p._id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-extrabold text-slate-900">{p.sku}</td>
                        <td className="py-2.5 px-4 font-mono text-xs text-slate-500">
                          {p.barcode}
                        </td>
                        <td className="py-2.5 px-4 text-right font-bold text-slate-900">
                          ₹{p.price}
                        </td>
                        <td className="py-2.5 px-4 text-center font-extrabold text-sky-800">
                          {p.stock}
                        </td>
                        {(isSuperUser || isOfflineMode) && (
                          <td className="py-2.5 px-4 text-center font-extrabold text-emerald-700">
                            {p.offlineSold}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>

      <PreviousBillsModal
        isOpen={showPrevBills}
        onClose={() => setShowPrevBills(false)}
        bills={previousBills}
        loading={loadingBills}
      />

      <Footer />
    </div>
  );
}

export default App;