import React, { useState, useEffect, useRef, useMemo } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import LoginGate from './components/LoginGate';
import AddProductDashboard from './components/AddProductDashboard';
import PreviousBillsModal from './components/PreviousBillsModal';
import RevenueSalesDashboard from './components/RevenueSalesDashboard';
import SalesReturnDashboard from './components/SalesReturnDashboard';
import StockManagerDashboard from './components/StockManagerDashboard';

const API =
  (import.meta.env.VITE_API_URL && import.meta.env.VITE_API_URL.replace(/\/+$/, '')) ||
  'http://localhost:5050/api/pos';

const SALE_CHANNELS = [
  'Offline Store',
  'Website',
  'Amazon',
  'Flipkart',
  'Ajio',
  'Etsy',
  'Myntra',
  'Gifts / Influencer'
];

const MARKETPLACES = ['Amazon', 'Flipkart', 'Ajio', 'Etsy', 'Myntra'];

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

  const [activeTab, setActiveTab] = useState(() => {
    try {
      const saved = localStorage.getItem('shreedha_panel_user');
      const u = saved ? JSON.parse(saved) : null;
      return u?.channel === 'Admin' ? 'revenue' : 'billing';
    } catch {
      return 'billing';
    }
  });

  const [selectedSaleChannel, setSelectedSaleChannel] = useState('Offline Store');
  const [selectedBatch, setSelectedBatch] = useState('all');
  const [billingMonth, setBillingMonth] = useState('2026-12');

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

  const [giftType, setGiftType] = useState('Gift');
  const [giftRecipientName, setGiftRecipientName] = useState('');
  const [returningPhotoshootId, setReturningPhotoshootId] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [billSentBanner, setBillSentBanner] = useState('');

  const [showPrevBills, setShowPrevBills] = useState(false);
  const [previousBills, setPreviousBills] = useState([]);
  const [loadingBills, setLoadingBills] = useState(false);

  const [nowClock, setNowClock] = useState(() => new Date());

  const role = panelUser?.channel;
  const canViewRevenue = role === 'Admin' || role === 'IT' || role === 'Ecom';
  const canUseOps = role === 'IT' || role === 'Ecom' || role === 'Admin';

  useEffect(() => {
    const timer = setInterval(() => setNowClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLoginSuccess = (user) => {
    localStorage.setItem('shreedha_panel_user', JSON.stringify(user));
    setPanelUser(user);
    setActiveTab(user.channel === 'Admin' ? 'revenue' : 'billing');
  };

  const handleLogout = () => {
    localStorage.removeItem('shreedha_panel_user');
    setPanelUser(null);
    setCart([]);
    setBillSentBanner('');
    setActiveTab('billing');
  };

  const handleTabChange = (tabId) => {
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

  const loadAnalytics = async (batchOverride, monthOverride) => {
    const activeBatch = batchOverride || selectedBatch;
    const activeMonth = monthOverride || billingMonth;
    setLoadingAnalytics(true);
    try {
      const res = await fetch(
        `${API}/analytics?batch=${encodeURIComponent(activeBatch)}&month=${encodeURIComponent(activeMonth)}`
      );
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

  const handleBatchChange = (batchId) => {
    setSelectedBatch(batchId);
    loadAnalytics(batchId, billingMonth);
  };

  const handleMonthChange = (monthKey) => {
    setBillingMonth(monthKey);
    loadAnalytics(selectedBatch, monthKey);
  };

  const handleAddProduct = async (payload) => {
    const fd = new FormData();
    fd.append('sku', payload.sku);
    fd.append('productCode', payload.productCode || '');
    fd.append('barcode', payload.barcode || '');
    fd.append('costPrice', payload.costPrice);
    fd.append('price', payload.price);
    fd.append('stock', payload.stock);
    if (payload.imageFile) {
      fd.append('image', payload.imageFile);
    }

    const res = await fetch(`${API}/product/add`, {
      method: 'POST',
      body: fd
    });
    const data = await res.json();
    if (!res.ok) return alert(data.message || 'Failed to add product');
    await Promise.all([loadProducts(), loadAnalytics(selectedBatch, billingMonth)]);
  };

  const handleUpdateProductImage = async (product, file) => {
    const fd = new FormData();
    fd.append('image', file);
    fd.append('sku', product.sku || '');
    fd.append('barcode', String(product.barcode || ''));

    const res = await fetch(`${API}/product/${product._id}/image`, {
      method: 'PATCH',
      body: fd
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Failed to upload image');
    }

    const nextUrl = data?.imageUrl || data?.product?.imageUrl || '';
    if (nextUrl) {
      setProducts((prev) =>
        prev.map((item) =>
          item._id === product._id ? { ...item, imageUrl: nextUrl } : item
        )
      );
    }
    return data;
  };

  const handleAdjustStock = async (productId, payload) => {
    const res = await fetch(`${API}/product/${encodeURIComponent(productId)}/stock`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Failed to adjust stock');
    }
    if (data.product) {
      setProducts((prev) =>
        prev.map((item) =>
          item._id === productId ? { ...item, stock: data.product.stock } : item
        )
      );
    } else {
      await loadProducts();
    }
    await loadAnalytics(selectedBatch, billingMonth);
    return data;
  };

  const handleDeleteBill = async (billId) => {
    const res = await fetch(`${API}/bills/${encodeURIComponent(billId)}`, {
      method: 'DELETE'
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.message || 'Failed to delete bill');
      return;
    }

    setPreviousBills((prev) => prev.filter((b) => b._id !== billId));
    setProducts(data.products || []);
    setTotalOfflineUnitsSold(data.totalOfflineUnitsSold || 0);
    setTotalOfflineRevenue(data.totalOfflineRevenue || 0);
    setBillSentBanner(data.message || 'Bill deleted & stock restored');
    await loadAnalytics(selectedBatch, billingMonth);
  };

  const handleRestockProduct = async (payload) => {
    const res = await fetch(`${API}/product/restock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) return alert(data.message || 'Failed to restock');
    await Promise.all([loadProducts(), loadAnalytics(selectedBatch, billingMonth)]);
  };

  const handleMarkDefective = async (payload) => {
    const res = await fetch(`${API}/product/defective`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) return alert(data.message || 'Failed to mark defective');
    await Promise.all([loadProducts(), loadAnalytics(selectedBatch, billingMonth)]);
  };

  const handleUploadPurchasedBill = async ({ file, stockBatch, amount, note }) => {
    const fd = new FormData();
    if (file) fd.append('file', file);
    fd.append('stockBatch', stockBatch);
    if (amount !== undefined && amount !== '') fd.append('amount', amount);
    if (note) fd.append('note', note);
    fd.append('uploadedBy', panelUser?.username || panelUser?.channel || '');

    const res = await fetch(`${API}/uploads/purchased-bill`, {
      method: 'POST',
      body: fd
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Purchased bill save failed');
    await loadAnalytics(selectedBatch, billingMonth);
    return data;
  };

  const handleSaveChannelSettlement = async (payload) => {
    const res = await fetch(`${API}/settlement`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        updatedBy: panelUser?.username || panelUser?.channel || ''
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to save actuals');
    await loadAnalytics(selectedBatch, billingMonth);
    return data;
  };

  const handleReturnPhotoshoot = async (transactionId) => {
    setReturningPhotoshootId(transactionId);
    try {
      const res = await fetch(`${API}/photoshoot/return`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Failed to mark returned');
        return;
      }
      setBillSentBanner(data.message || 'Photoshoot item wapas stock mein add ho gaya');
      await Promise.all([loadProducts(), loadAnalytics(selectedBatch, billingMonth)]);
    } catch {
      alert('Backend server not reachable');
    } finally {
      setReturningPhotoshootId(null);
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
      await Promise.all([loadProducts(), loadAnalytics(selectedBatch, billingMonth)]);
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
      loadAnalytics(selectedBatch, billingMonth);
    }
  }, [panelUser]);

  useEffect(() => {
    if (!panelUser) return;
    if (activeTab === 'billing') {
      scannerRef.current?.focus();
    } else if (activeTab === 'revenue' || activeTab === 'returns') {
      loadAnalytics(selectedBatch, billingMonth);
    }
  }, [activeTab, panelUser]);

  const headerStats = useMemo(() => {
    if (!panelUser) return null;

    if (canViewRevenue) {
      return {
        label: 'Total Sales',
        units: analytics?.kpis?.totalSaleUnits ?? totalOfflineUnitsSold,
        revenue: analytics?.kpis?.totalRevenue ?? totalOfflineRevenue
      };
    }

    const chStat = analytics?.channels?.find((c) => c.channel === selectedSaleChannel);
    return {
      label: selectedSaleChannel,
      units: chStat?.saleUnits ?? 0,
      revenue: chStat?.netRevenue ?? 0
    };
  }, [panelUser, canViewRevenue, analytics, selectedSaleChannel, totalOfflineUnitsSold, totalOfflineRevenue]);

  if (!panelUser) {
    return <LoginGate apiBase={API} onLoginSuccess={handleLoginSuccess} />;
  }

  const isOfflineMode = selectedSaleChannel === 'Offline Store';
  const isGiftMode = selectedSaleChannel === 'Gifts / Influencer';
  const isPhotoshootSelected = isGiftMode && giftType === 'Photoshoot';
  const isMarketplaceMode = MARKETPLACES.includes(selectedSaleChannel);

  const photoshootLogs = analytics?.photoshootLogs || [];
  const giftLogs = analytics?.giftLogs || [];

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
            basePrice: item.price,
            price: isGiftMode ? 0 : item.price,
            stock: item.stock,
            qty: 1
          }
        ];
      });

      setScanMsg(
        `SCANNED (${selectedSaleChannel}): ${item.sku} | ${item.barcode} | Website Price ₹${item.price}`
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
          if (isGiftMode) return { ...c, price: 0 };
          return { ...c, price: value === '' ? '' : Math.max(0, parseFloat(value) || 0) };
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

    if (isGiftMode && !giftRecipientName.trim()) {
      return alert(`Please enter ${giftType} Recipient / Studio Name`);
    }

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
            recipientName: isGiftMode ? giftRecipientName.trim() : '',
            giftType: isGiftMode ? giftType : '',
            items: cart.map((c) => ({
              ...c,
              price: isGiftMode ? 0 : c.price === '' ? Number(c.basePrice) || 0 : Number(c.price) || 0
            }))
          })
        });
        const data = await res.json();
        if (!res.ok) return alert(data.message || 'Sale recording failed');

        await loadProducts();
        setBillSentBanner(
          isGiftMode
            ? `${giftType} Dispatched to ${giftRecipientName.trim()} (${totalQtyInCart} pcs)`
            : `${selectedSaleChannel} Saved (${totalQtyInCart} pcs · ₹${grandTotal.toLocaleString('en-IN')})`
        );
      }

      await loadAnalytics(selectedBatch, billingMonth);
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setDiscount('');
      setPaymentMode('Cash');
      setGiftRecipientName('');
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
        {canUseOps && activeTab === 'products' ? (
          <AddProductDashboard
            products={products}
            onGoToBilling={() => setActiveTab('billing')}
          />
        ) : canUseOps && activeTab === 'stock' ? (
          <StockManagerDashboard
            products={products}
            onAddProduct={handleAddProduct}
            onRestockProduct={handleRestockProduct}
            onMarkDefective={handleMarkDefective}
            onUpdateProductImage={handleUpdateProductImage}
            onAdjustStock={handleAdjustStock}
          />
        ) : canViewRevenue && activeTab === 'revenue' ? (
          <RevenueSalesDashboard
            analytics={analytics}
            loading={loadingAnalytics}
            selectedBatch={selectedBatch}
            onBatchChange={handleBatchChange}
            billingMonth={billingMonth}
            onMonthChange={handleMonthChange}
            onGoToReturns={() => setActiveTab('returns')}
            onUploadPurchasedBill={handleUploadPurchasedBill}
            onSaveChannelSettlement={handleSaveChannelSettlement}
          />
        ) : canUseOps && activeTab === 'returns' ? (
          <SalesReturnDashboard
            products={products}
            recentTransactions={analytics?.recentTransactions || []}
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
                  <span>{selectedSaleChannel} — Itemised Sheet</span>
                  <span className="text-amber-300 text-[11px] sm:text-xs">
                    {isPhotoshootSelected
                      ? 'Temporary Photoshoot (No Pkg Charge)'
                      : isGiftMode
                        ? 'Free Dispatch (₹0) • Auto ₹45/pc Packaging'
                        : isMarketplaceMode
                          ? 'Auto Website Price (Editable) • Auto ₹45/pc Packaging'
                          : 'Qty & Rate Editable • Auto ₹45/pc Packaging'}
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
                        <th className="py-2.5 px-3 text-right">
                          {isMarketplaceMode ? 'Website Price (₹)' : 'Rate (₹)'}
                        </th>
                        <th className="py-2.5 px-3 text-right">Amount (₹)</th>
                        <th className="py-2.5 px-3 text-center w-12">Del</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {cart.map((c, idx) => {
                        const numericPrice = isGiftMode ? 0 : Number(c.price) || 0;
                        const lineTotal = numericPrice * c.qty;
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
                              {isMarketplaceMode && (
                                <div className="text-[10px] font-bold text-slate-400 mb-0.5">
                                  Barcode: ₹{c.basePrice ?? 0}
                                </div>
                              )}
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                required
                                disabled={isGiftMode}
                                placeholder="0"
                                value={isGiftMode ? 0 : c.price}
                                onChange={(e) =>
                                  updateCartField(c.productId, 'price', e.target.value)
                                }
                                className={`w-24 text-right font-extrabold text-[13px] rounded px-2 py-1 outline-none ${
                                  isMarketplaceMode
                                    ? 'bg-amber-50 border-2 border-amber-500 text-slate-950 focus:border-slate-900'
                                    : 'bg-white border border-slate-300 text-slate-900 focus:border-slate-900'
                                } disabled:bg-slate-100 disabled:text-slate-500`}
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
                      {/* Channel Switcher */}
                      <div>
                        <label className="block text-[11px] font-black uppercase text-slate-600 mb-1.5">
                          Select Sale Channel
                        </label>
                        <select
                          value={selectedSaleChannel}
                          onChange={(e) => {
                            setSelectedSaleChannel(e.target.value);
                            setCart([]);
                          }}
                          className="w-full bg-amber-50 border-2 border-slate-900 rounded-lg px-3 py-2 text-[13px] font-black text-slate-950 outline-none cursor-pointer"
                        >
                          {SALE_CHANNELS.map((ch) => (
                            <option key={ch} value={ch}>
                              {ch}
                            </option>
                          ))}
                        </select>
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
                        <div className="space-y-3 bg-purple-50 border border-purple-200 rounded-xl p-3.5">
                          <div>
                            <label className="block text-[11px] font-black uppercase text-purple-900 mb-1.5">
                              Dispatch Type *
                            </label>
                            <div className="grid grid-cols-3 gap-2">
                              {['Gift', 'Influencer', 'Photoshoot'].map((t) => (
                                <button
                                  key={t}
                                  type="button"
                                  onClick={() => setGiftType(t)}
                                  className={`py-2 rounded-lg text-xs font-extrabold border cursor-pointer transition-colors ${
                                    giftType === t
                                      ? t === 'Photoshoot'
                                        ? 'bg-amber-600 text-white border-amber-600'
                                        : 'bg-purple-700 text-white border-purple-700'
                                      : 'bg-white text-purple-800 border-purple-300 hover:bg-purple-100'
                                  }`}
                                >
                                  {t}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-black uppercase text-purple-900 mb-1.5">
                              {giftType === 'Photoshoot'
                                ? 'Photoshoot Given To (Studio / Model) *'
                                : giftType === 'Influencer'
                                  ? 'Influencer Name *'
                                  : 'Gift Given To (Name) *'}
                            </label>
                            <input
                              type="text"
                              required
                              placeholder={
                                giftType === 'Photoshoot'
                                  ? 'e.g. Studio XYZ / Photographer Name'
                                  : giftType === 'Influencer'
                                    ? 'e.g. @riya_fashion / Riya Sharma'
                                    : 'e.g. Rahul Verma / Client Name'
                              }
                              value={giftRecipientName}
                              onChange={(e) => setGiftRecipientName(e.target.value)}
                              className="w-full bg-white border border-purple-300 focus:border-purple-700 rounded-lg px-3 py-2.5 text-[13px] font-bold outline-none"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="bg-sky-50 border border-sky-200 rounded-xl p-3.5 text-xs text-sky-900 space-y-1">
                          <div className="font-extrabold">
                            {isMarketplaceMode
                              ? `${selectedSaleChannel} Auto Website Price Mode`
                              : 'Website Auto-Sync Mode'}
                          </div>
                          <p className="text-sky-800">
                            {isMarketplaceMode
                              ? `Scan karte hi website/barcode price auto-fill hoga. Actual payout baad mein Revenue & Sales tab mein channel card pe click karke paste kar sakte ho.`
                              : 'Scan kiye hue items seedha Website ki sale mein save honge, stock deduct hoga, aur ₹45/pc packaging charge dashboard mein judega.'}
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
                          <span>
                            {isPhotoshootSelected
                              ? 'Temporary Photoshoot (No Pkg Charge)'
                              : `Auto Packaging (₹45 × ${totalQtyInCart})`}
                          </span>
                          <span className="font-bold text-sky-300">
                            ₹{isPhotoshootSelected ? 0 : (totalQtyInCart * 45).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="flex justify-between items-baseline pt-2.5 border-t border-slate-800">
                          <span className="text-[13px] font-black uppercase text-amber-300">
                            {isOfflineMode
                              ? `Grand Total (${paymentMode})`
                              : isPhotoshootSelected
                                ? 'Photoshoot Units'
                                : `${selectedSaleChannel} Total`}
                          </span>
                          <span className="text-2xl font-black text-amber-300">
                            {isPhotoshootSelected
                              ? `${totalQtyInCart} pcs`
                              : `₹${grandTotal.toLocaleString('en-IN')}`}
                          </span>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting || cart.length === 0}
                        className={`w-full text-white py-3.5 rounded-xl text-[13px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-45 transition-colors ${
                          isPhotoshootSelected
                            ? 'bg-amber-600 hover:bg-amber-700'
                            : 'bg-emerald-600 hover:bg-emerald-700'
                        }`}
                      >
                        {submitting
                          ? 'Saving...'
                          : isOfflineMode
                            ? 'Generate & Send PDF'
                            : isGiftMode
                              ? `Record ${giftType} Dispatch`
                              : `Record ${selectedSaleChannel} Sale`}
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>

            {/* Bottom Section: Photoshoot & Gift Tracker (in Gift/Influencer mode) OR Stock Register */}
            {isGiftMode ? (
              <div className="space-y-4">
                <div className="bg-white border border-amber-300 rounded-xl shadow-2xs overflow-hidden">
                  <div className="bg-amber-50 border-b border-amber-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                    <span className="font-black uppercase tracking-wider text-amber-950">
                      Photoshoot Tracker (Temporary Out — Click &quot;Aa Gaya&quot; to Add Back to Stock)
                    </span>
                    <span className="font-extrabold text-amber-800">
                      Out Now:{' '}
                      {photoshootLogs
                        .filter((tx) => !tx.photoshootReturned)
                        .reduce((s, tx) => s + (Number(tx.qty) || 0), 0)}{' '}
                      pcs
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-[13px] text-left border-collapse min-w-[680px]">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 uppercase text-[11px] font-bold border-b border-slate-200">
                          <th className="py-2.5 px-4">Date</th>
                          <th className="py-2.5 px-4">Given To (Studio / Name)</th>
                          <th className="py-2.5 px-4">SKU</th>
                          <th className="py-2.5 px-4">Barcode</th>
                          <th className="py-2.5 px-4 text-center">Qty</th>
                          <th className="py-2.5 px-4 text-center">Status</th>
                          <th className="py-2.5 px-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {photoshootLogs.map((tx) => (
                          <tr key={tx._id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-4 font-mono text-xs text-slate-500">
                              {new Date(tx.createdAt).toLocaleDateString('en-IN')}
                            </td>
                            <td className="py-2.5 px-4 font-extrabold text-slate-900">
                              {tx.recipientName || tx.note || '—'}
                            </td>
                            <td className="py-2.5 px-4 font-extrabold text-slate-800">{tx.sku}</td>
                            <td className="py-2.5 px-4 font-mono text-xs text-slate-500">
                              {tx.barcode}
                            </td>
                            <td className="py-2.5 px-4 text-center font-black text-slate-900">
                              {tx.qty}
                            </td>
                            <td className="py-2.5 px-4 text-center">
                              {tx.photoshootReturned ? (
                                <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-extrabold">
                                  ✓ Wapas Aa Gaya
                                </span>
                              ) : (
                                <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-extrabold">
                                  Out for Photoshoot
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              {tx.photoshootReturned ? (
                                <span className="text-xs font-bold text-slate-400">
                                  Returned{' '}
                                  {tx.returnedAt
                                    ? new Date(tx.returnedAt).toLocaleDateString('en-IN')
                                    : ''}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={returningPhotoshootId === tx._id}
                                  onClick={() => handleReturnPhotoshoot(tx._id)}
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-3.5 py-1.5 rounded-lg cursor-pointer disabled:opacity-50 transition-colors"
                                >
                                  {returningPhotoshootId === tx._id
                                    ? 'Adding...'
                                    : '✓ Aa Gaya (Add to Stock)'}
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                        {photoshootLogs.length === 0 && (
                          <tr>
                            <td colSpan="7" className="py-8 text-center text-slate-400 font-semibold">
                              Abhi koi item photoshoot ke liye bahar nahi hai.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="bg-white border border-slate-300 rounded-xl shadow-2xs overflow-hidden">
                  <div className="bg-purple-50 border-b border-purple-200 px-4 py-3 flex items-center justify-between text-[13px]">
                    <span className="font-black uppercase tracking-wider text-purple-950">
                      Recent Gifts &amp; Influencer Dispatches ({giftLogs.length})
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-[13px] text-left border-collapse min-w-[540px]">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 uppercase text-[11px] font-bold border-b border-slate-200">
                          <th className="py-2.5 px-4">Date</th>
                          <th className="py-2.5 px-4">Type</th>
                          <th className="py-2.5 px-4">Given To</th>
                          <th className="py-2.5 px-4">SKU</th>
                          <th className="py-2.5 px-4 text-center">Qty</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {giftLogs.map((tx) => (
                          <tr key={tx._id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-4 font-mono text-xs text-slate-500">
                              {new Date(tx.createdAt).toLocaleDateString('en-IN')}
                            </td>
                            <td className="py-2.5 px-4">
                              <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[11px] font-extrabold">
                                {tx.giftType || 'Gift'}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 font-extrabold text-slate-900">
                              {tx.recipientName || tx.note || '—'}
                            </td>
                            <td className="py-2.5 px-4 font-bold text-slate-800">{tx.sku}</td>
                            <td className="py-2.5 px-4 text-center font-black text-slate-900">
                              {tx.qty}
                            </td>
                          </tr>
                        ))}
                        {giftLogs.length === 0 && (
                          <tr>
                            <td colSpan="5" className="py-6 text-center text-slate-400">
                              No Gift / Influencer entries yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : (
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
                        {(canViewRevenue || isOfflineMode) && (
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
                          {(canViewRevenue || isOfflineMode) && (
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
            )}
          </>
        )}
      </main>

      <PreviousBillsModal
        isOpen={showPrevBills}
        onClose={() => setShowPrevBills(false)}
        bills={previousBills}
        loading={loadingBills}
        onDeleteBill={handleDeleteBill}
        canDeleteBill={role === 'IT' || role === 'Admin'}
      />

      <Footer />
    </div>
  );
}

export default App;