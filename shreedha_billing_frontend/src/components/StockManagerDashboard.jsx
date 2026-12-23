import React, { useMemo, useRef, useState } from 'react';

const IMAGE_UPLOAD_ENDPOINT = '/api/pos/product'; // backend route match kar lena

const StockManagerDashboard = ({
  products = [],
  onAddProduct,
  onRestockProduct,
  onMarkDefective,
  onUpdateProductImage,
  onAdjustStock
}) => {
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRestockModal, setShowRestockModal] = useState(false);
  const [showDefectiveModal, setShowDefectiveModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState(null);
  const [adjustingId, setAdjustingId] = useState(null);
  const [localImages, setLocalImages] = useState({});
  const rowFileInputRef = useRef(null);
  const pendingProductRef = useRef(null);

  const [newSkuForm, setNewSkuForm] = useState({
    sku: '',
    productCode: '',
    barcode: '',
    costPrice: '',
    price: '',
    stock: '',
    imageFile: null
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

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        String(p.sku || '').toLowerCase().includes(q) ||
        String(p.productCode || '').toLowerCase().includes(q) ||
        String(p.barcode || '').toLowerCase().includes(q)
    );
  }, [products, search]);

  const triggerRowImagePick = (product) => {
    if (uploadingId) return;
    pendingProductRef.current = product;
    rowFileInputRef.current?.click();
  };

  const handleRowImageChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const product = pendingProductRef.current;
    pendingProductRef.current = null;
    if (!file || !product?._id) return;

    setUploadingId(product._id);
    try {
      let nextUrl = '';

      if (typeof onUpdateProductImage === 'function') {
        const result = await onUpdateProductImage(product, file);
        nextUrl = result?.imageUrl || result?.product?.imageUrl || '';
      } else {
        const formData = new FormData();
        formData.append('image', file);
        formData.append('sku', product.sku || '');
        formData.append('barcode', String(product.barcode || ''));

        const res = await fetch(`${IMAGE_UPLOAD_ENDPOINT}/${product._id}/image`, {
          method: 'PATCH',
          body: formData
        });
        if (!res.ok) throw new Error('Image upload failed');
        const data = await res.json();
        nextUrl = data?.imageUrl || data?.product?.imageUrl || '';
      }

      if (nextUrl) {
        setLocalImages((prev) => ({ ...prev, [product._id]: nextUrl }));
      } else {
        setLocalImages((prev) => ({ ...prev, [product._id]: URL.createObjectURL(file) }));
      }
    } catch (err) {
      console.error('Row image upload failed:', err);
      alert('Image upload nahi ho payi, backend route/auth check kar le.');
    } finally {
      setUploadingId(null);
    }
  };

  const handleQuickStockAdjust = async (product, delta) => {
    if (!onAdjustStock || adjustingId) return;
    if (delta < 0 && (Number(product.stock) || 0) <= 0) return;
    setAdjustingId(product._id);
    try {
      await onAdjustStock(product._id, { delta });
    } catch (err) {
      console.error('Quick stock adjust failed:', err);
      alert(err.message || 'Stock update nahi ho paya');
    } finally {
      setAdjustingId(null);
    }
  };

  const handleExactStockEdit = async (product) => {
    if (!onAdjustStock || adjustingId) return;
    const raw = window.prompt(
      `${product.sku} ka exact stock set karo (Current: ${product.stock}):`,
      String(product.stock ?? 0)
    );
    if (raw === null) return;
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed) || parsed < 0) {
      return alert('Valid non-negative number daalo');
    }
    setAdjustingId(product._id);
    try {
      await onAdjustStock(product._id, { newStock: parsed });
    } catch (err) {
      console.error('Exact stock update failed:', err);
      alert(err.message || 'Stock update nahi ho paya');
    } finally {
      setAdjustingId(null);
    }
  };

  const handleCreateSku = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onAddProduct(newSkuForm);
      setNewSkuForm({
        sku: '',
        productCode: '',
        barcode: '',
        costPrice: '',
        price: '',
        stock: '',
        imageFile: null
      });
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

  return (
    <div className="space-y-4 tabular-nums">
      <input
        ref={rowFileInputRef}
        type="file"
        accept="image/*"
        onChange={handleRowImageChange}
        className="hidden"
      />

      {/* Top Action Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Stock Manager — Add SKU, Restock &amp; Defective
          </h2>
          <p className="text-xs text-slate-500">
            Naye SKUs image &amp; product code ke saath add karein (Cloudflare R2 storage)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider cursor-pointer"
          >
            + Add New SKU
          </button>
          <button
            type="button"
            onClick={() => setShowRestockModal(true)}
            className="bg-slate-900 hover:bg-slate-800 text-amber-300 px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider cursor-pointer"
          >
            + Restock SKU
          </button>
          <button
            type="button"
            onClick={() => setShowDefectiveModal(true)}
            className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider cursor-pointer"
          >
            ⚠ Mark Defective
          </button>
        </div>
      </div>

      {/* Product Catalog Table */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            All SKUs ({filteredProducts.length})
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU, Product Code or Barcode..."
            className="w-full sm:w-72 bg-slate-50 border border-slate-300 focus:border-slate-900 rounded-xl px-3.5 py-2 text-xs font-bold outline-none"
          />
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-[13px] text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-slate-900 text-white uppercase text-[11px] font-black tracking-wider">
                <th className="py-2.5 px-3.5 w-16">Img</th>
                <th className="py-2.5 px-3.5">SKU</th>
                <th className="py-2.5 px-3.5">Product Code</th>
                <th className="py-2.5 px-3.5">Barcode</th>
                <th className="py-2.5 px-3.5">Batch</th>
                <th className="py-2.5 px-3.5 text-right">Web/Off Price</th>
                <th className="py-2.5 px-3.5 text-center">Stock</th>
                <th className="py-2.5 px-3.5 text-center">Defective</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredProducts.map((p) => {
                const activeImg = localImages[p._id] || p.imageUrl;
                const isUploading = uploadingId === p._id;
                const isAdjusting = adjustingId === p._id;
                return (
                  <tr key={p._id} className="hover:bg-slate-50">
                    <td className="py-2 px-3.5">
                      <button
                        type="button"
                        onClick={() => triggerRowImagePick(p)}
                        disabled={isUploading}
                        title="Click karke image upload/change karo"
                        className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 hover:border-emerald-600 overflow-hidden flex items-center justify-center text-[10px] font-bold text-slate-400 cursor-pointer transition-colors disabled:opacity-60"
                      >
                        {isUploading ? (
                          <span className="text-emerald-700">...</span>
                        ) : activeImg ? (
                          <img
                            src={activeImg}
                            alt={p.sku}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          'N/A'
                        )}
                      </button>
                    </td>
                    <td className="py-2.5 px-3.5 font-extrabold text-slate-900">{p.sku}</td>
                    <td className="py-2.5 px-3.5 font-bold text-slate-700">
                      {p.productCode || '—'}
                    </td>
                    <td className="py-2.5 px-3.5 font-mono text-xs text-slate-500">{p.barcode}</td>
                    <td className="py-2.5 px-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          p.stockBatch === 'new_dec'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {p.stockBatch === 'new_dec' ? 'New Dec' : 'Till Dec'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-bold text-slate-900">
                      ₹{Number(p.price || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3.5 text-center">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isAdjusting || (Number(p.stock) || 0) <= 0}
                          onClick={() => handleQuickStockAdjust(p, -1)}
                          title="Stock -1"
                          className="w-6 h-6 rounded-md bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-black text-xs flex items-center justify-center cursor-pointer disabled:opacity-40"
                        >
                          −
                        </button>
                        <button
                          type="button"
                          disabled={isAdjusting}
                          onClick={() => handleExactStockEdit(p)}
                          title="Click karke exact stock number set karo"
                          className="min-w-[32px] px-1.5 py-0.5 rounded-md hover:bg-sky-50 font-extrabold text-sky-800 cursor-pointer"
                        >
                          {isAdjusting ? '...' : p.stock}
                        </button>
                        <button
                          type="button"
                          disabled={isAdjusting}
                          onClick={() => handleQuickStockAdjust(p, 1)}
                          title="Stock +1"
                          className="w-6 h-6 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 font-black text-xs flex items-center justify-center cursor-pointer disabled:opacity-40"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5 px-3.5 text-center font-extrabold text-orange-600">
                      {p.defectiveCount || 0}
                    </td>
                  </tr>
                );
              })}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan="8" className="py-10 text-center text-slate-400 font-semibold">
                    No matching products found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add New SKU Modal (with Product Code + R2 Image) */}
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
                  <label className="block font-black uppercase text-slate-600 mb-1">
                    SKU Code *
                  </label>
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
                    Product Code *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. PC-101"
                    value={newSkuForm.productCode}
                    onChange={(e) => setNewSkuForm({ ...newSkuForm, productCode: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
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
                <div>
                  <label className="block font-black uppercase text-slate-600 mb-1">
                    Product Image (R2)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      setNewSkuForm({ ...newSkuForm, imageFile: e.target.files?.[0] || null })
                    }
                    className="w-full border border-slate-300 rounded-xl px-2.5 py-1.5 font-semibold bg-slate-50"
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
                {saving ? 'Uploading & Saving...' : 'Add Product to New Dec Stock'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Restock Modal */}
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
                    placeholder="e.g. Broken stone"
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

export default StockManagerDashboard;