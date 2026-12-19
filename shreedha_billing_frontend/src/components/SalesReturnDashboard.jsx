import React, { useMemo, useState } from 'react';

const ONLINE_CHANNELS = ['Amazon', 'Flipkart', 'Myntra', 'Website'];

const SalesReturnDashboard = ({ products, recentTransactions = [], onRecordTransaction }) => {
  const [search, setSearch] = useState('');
  const [modalState, setModalState] = useState(null); // { product, type: 'Sale' | 'Return' }
  const [channel, setChannel] = useState('Amazon');
  const [qty, setQty] = useState(1);
  const [unitPrice, setUnitPrice] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        String(p.sku || '').toLowerCase().includes(q) ||
        String(p.barcode || '').toLowerCase().includes(q) ||
        String(p.name || '').toLowerCase().includes(q)
    );
  }, [products, search]);

  const openActionModal = (product, type) => {
    setModalState({ product, type });
    setChannel('Amazon');
    setQty(1);
    setUnitPrice(type === 'Sale' ? String(product.price || '') : '');
    setNote('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!modalState) return;
    setSaving(true);
    try {
      await onRecordTransaction({
        productId: modalState.product._id,
        channel,
        type: modalState.type,
        qty: Math.max(1, parseInt(qty, 10) || 1),
        unitPrice: Math.max(0, Number(unitPrice) || 0),
        note
      });
      setModalState(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 tabular-nums">
      {/* Header + Search */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Sales &amp; Return Entry (Amazon · Flipkart · Myntra · Website)
          </h2>
          <p className="text-xs text-slate-500">
            Products &amp; stock locked — sirf Sale aur Return record karein (har entry ka exact price / return loss save hota hai)
          </p>
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search SKU or Barcode..."
          className="w-full sm:w-64 bg-slate-50 border border-slate-300 focus:border-slate-900 rounded-xl px-3.5 py-2 text-xs font-bold outline-none"
        />
      </div>

      {/* Simple Locked Products Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] text-left border-collapse min-w-[660px]">
            <thead>
              <tr className="bg-slate-900 text-white uppercase text-[11px] font-black tracking-wider">
                <th className="py-3 px-4 w-12">#</th>
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">Barcode</th>
                <th className="py-3 px-4 text-right">Base Price (₹)</th>
                <th className="py-3 px-4 text-center">Current Stock</th>
                <th className="py-3 px-4 text-center">Record Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredProducts.map((p, idx) => (
                <tr key={p._id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-2.5 px-4 font-bold text-slate-400">{idx + 1}</td>
                  <td className="py-2.5 px-4 font-extrabold text-slate-900">{p.sku}</td>
                  <td className="py-2.5 px-4 font-mono text-xs text-slate-500">{p.barcode}</td>
                  <td className="py-2.5 px-4 text-right font-bold text-slate-800">
                    ₹{Number(p.price || 0).toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 px-4 text-center">
                    <span className="inline-block px-2.5 py-0.5 rounded-lg bg-sky-50 text-sky-800 font-extrabold text-xs">
                      {p.stock}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-center">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openActionModal(p, 'Sale')}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-3.5 py-1.5 rounded-lg cursor-pointer transition-colors"
                      >
                        + Sale
                      </button>
                      <button
                        type="button"
                        onClick={() => openActionModal(p, 'Return')}
                        className="bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs px-3.5 py-1.5 rounded-lg cursor-pointer transition-colors"
                      >
                        ↩ Return
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan="6" className="py-10 text-center text-slate-400 font-semibold">
                    No matching products found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Sales & Returns Log */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-3">
          Recent Online Sales &amp; Returns ({recentTransactions.length})
        </h3>
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-xs text-left border-collapse min-w-[620px]">
            <thead>
              <tr className="bg-slate-100 text-slate-600 uppercase text-[10px] font-black border-b border-slate-200">
                <th className="py-2 px-3">Date &amp; Time</th>
                <th className="py-2 px-3">SKU</th>
                <th className="py-2 px-3">Channel</th>
                <th className="py-2 px-3 text-center">Type</th>
                <th className="py-2 px-3 text-center">Qty</th>
                <th className="py-2 px-3 text-right">Rate / Loss (₹)</th>
                <th className="py-2 px-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentTransactions.map((tx) => (
                <tr key={tx._id} className="hover:bg-slate-50">
                  <td className="py-2 px-3 text-slate-500 font-mono text-[11px]">
                    {new Date(tx.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                  </td>
                  <td className="py-2 px-3 font-extrabold text-slate-900">{tx.sku}</td>
                  <td className="py-2 px-3 font-bold text-slate-700">{tx.channel}</td>
                  <td className="py-2 px-3 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        tx.type === 'Sale'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {tx.type}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-center font-extrabold">{tx.qty}</td>
                  <td className="py-2 px-3 text-right font-bold">
                    {tx.type === 'Return' ? `Loss ₹${tx.unitPrice}` : `₹${tx.unitPrice}`}
                  </td>
                  <td
                    className={`py-2 px-3 text-right font-black ${
                      tx.type === 'Return' ? 'text-rose-700' : 'text-slate-900'
                    }`}
                  >
                    {tx.type === 'Return' ? `-₹${tx.totalAmount}` : `₹${tx.totalAmount}`}
                  </td>
                </tr>
              ))}
              {recentTransactions.length === 0 && (
                <tr>
                  <td colSpan="7" className="py-6 text-center text-slate-400">
                    No online entries recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sale / Return Entry Modal */}
      {modalState && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div
              className={`px-5 py-3.5 text-white flex items-center justify-between ${
                modalState.type === 'Sale' ? 'bg-emerald-700' : 'bg-rose-700'
              }`}
            >
              <div>
                <h3 className="text-sm font-extrabold uppercase tracking-wider">
                  Record {modalState.type} — {modalState.product.sku}
                </h3>
                <p className="text-[11px] opacity-90">
                  Available Stock: {modalState.product.stock} pcs
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalState(null)}
                className="text-xs font-bold bg-black/20 px-2.5 py-1 rounded cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-black uppercase text-slate-600 mb-1.5">
                  Select Channel
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {ONLINE_CHANNELS.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setChannel(ch)}
                      className={`py-2 rounded-xl font-extrabold border cursor-pointer transition-colors ${
                        channel === ch
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-black uppercase text-slate-600 mb-1">
                    Quantity (Pcs)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 focus:border-slate-900 rounded-xl px-3 py-2.5 text-sm font-extrabold outline-none"
                  />
                </div>
                <div>
                  <label className="block font-black uppercase text-slate-600 mb-1">
                    {modalState.type === 'Sale'
                      ? 'Selling Price / Pc (₹)'
                      : 'Return Loss / Delivery Fee (₹ / Pc)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    placeholder={modalState.type === 'Sale' ? '0' : 'e.g. 120'}
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 focus:border-slate-900 rounded-xl px-3 py-2.5 text-sm font-extrabold outline-none"
                  />
                </div>
              </div>

              <div
                className={`rounded-xl px-4 py-2.5 flex items-center justify-between font-extrabold ${
                  modalState.type === 'Sale'
                    ? 'bg-slate-100 text-slate-800'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                <span>
                  {modalState.type === 'Sale' ? 'Total Sale Amount' : 'Total Return Loss'}
                </span>
                <span className="text-base">
                  ₹{((Number(qty) || 0) * (Number(unitPrice) || 0)).toLocaleString('en-IN')}
                </span>
              </div>

              <button
                type="submit"
                disabled={saving}
                className={`w-full py-3 rounded-xl text-white font-black uppercase tracking-wider cursor-pointer ${
                  modalState.type === 'Sale'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {saving ? 'Saving...' : `Confirm ${modalState.type}`}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default SalesReturnDashboard;