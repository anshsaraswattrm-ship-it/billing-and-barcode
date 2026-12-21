import React, { useEffect, useMemo, useRef, useState } from 'react';
import JsBarcode from 'jsbarcode';

const BRAND_NAME = 'SHREEDHA';
const WEBSITE_TEXT = 'www.shreedha.co';
const EXCLUDED_MASTER_BARCODES = new Set(['1001']);
const LABELS_PER_SHEET = 21; // 3 cols x 7 rows on 4in x 6in

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatCodedPrice = (price) => {
  const num = Math.max(0, Math.round(Number(price) || 0));
  return `27${num}00`;
};

const chunkItems = (arr, size) => {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
};

const BarcodePreviewCard = ({ product }) => {
  const svgRef = useRef(null);

  useEffect(() => {
    if (!svgRef.current || !product?.barcode) return;
    try {
      JsBarcode(svgRef.current, String(product.barcode), {
        format: 'CODE128',
        width: 1.8,
        height: 34,
        displayValue: true,
        fontSize: 10,
        textMargin: 0,
        margin: 1,
        marginBottom: 0
      });
    } catch (err) {
      console.error('Barcode render error:', err);
    }
  }, [product?.barcode]);

  const codedPrice = formatCodedPrice(product?.price);

  return (
    <div className="border border-stone-200 rounded-xl p-2.5 bg-white flex flex-col justify-between shadow-2xs">
      <div className="w-full text-center">
        <div className="text-xs font-extrabold text-stone-900 tracking-wide uppercase">
          {BRAND_NAME}
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-2 mt-1 mb-0.5 w-full">
        <span className="text-[10px] font-bold text-stone-900 truncate text-left">
          {WEBSITE_TEXT}
        </span>
        <span className="text-[10px] font-bold text-stone-900 shrink-0 text-right">
          {codedPrice}
        </span>
      </div>

      <div className="my-0.5 flex justify-center w-full overflow-hidden">
        <svg ref={svgRef} className="w-full max-w-[180px]" />
      </div>
    </div>
  );
};

const AddProductDashboard = ({ products = [], onGoToBilling }) => {
  const [batchFilter, setBatchFilter] = useState('all'); // 'all' | 'new_dec' | 'till_dec'
  const [search, setSearch] = useState('');
  const [printProduct, setPrintProduct] = useState(null);
  const [copies, setCopies] = useState(1);

  const openPrintModal = (prod) => {
    setPrintProduct(prod);
    setCopies(Math.max(1, parseInt(prod?.stock, 10) || 1));
  };

  const stickerCount = Math.max(1, Math.min(200, parseInt(copies, 10) || 1));

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const batch = p.stockBatch || 'till_dec';
      if (batchFilter !== 'all' && batch !== batchFilter) return false;
      if (!q) return true;
      return (
        String(p.sku || '').toLowerCase().includes(q) ||
        String(p.barcode || '').toLowerCase().includes(q) ||
        String(p.productCode || '').toLowerCase().includes(q)
      );
    });
  }, [products, batchFilter, search]);

  const masterLabelItems = useMemo(() => {
    const items = [];
    for (const p of filteredProducts) {
      if (EXCLUDED_MASTER_BARCODES.has(String(p.barcode || '').trim())) continue;
      const qty = Math.max(0, parseInt(p.stock, 10) || 0);
      for (let i = 0; i < qty; i++) {
        items.push(p);
      }
    }
    return items;
  }, [filteredProducts]);

  const catalogStats = useMemo(() => {
    const totalSold = filteredProducts.reduce((sum, p) => sum + (Number(p.offlineSold) || 0), 0);
    return {
      skuCount: filteredProducts.length,
      totalLabels: masterLabelItems.length,
      totalSold
    };
  }, [filteredProducts, masterLabelItems.length]);

  const openPrintWindow = (title, items) => {
    if (!items.length) {
      return alert('Is batch/filter mein stock > 0 wale koi items nahi hain.');
    }

    const printWin = window.open('', '_blank', 'width=900,height=720');
    if (!printWin) {
      return alert('Pop-up blocked! Browser mein pop-ups allow karke dobara try karo.');
    }

    const sheets = chunkItems(items, LABELS_PER_SHEET);
    let globalIndex = 0;

    const sheetsHtml = sheets
      .map((sheetItems) => {
        const labelsHtml = sheetItems
          .map((prod) => {
            const idx = globalIndex++;
            const codedPrice = formatCodedPrice(prod.price);
            return `
              <div class="label">
                <div class="brand">${BRAND_NAME}</div>
                <div class="meta">
                  <span class="website">${WEBSITE_TEXT}</span>
                  <span class="price">${escapeHtml(codedPrice)}</span>
                </div>
                <svg id="bc-${idx}"></svg>
              </div>
            `;
          })
          .join('');
        return `<div class="sheet">${labelsHtml}</div>`;
      })
      .join('');

    const barcodesJson = JSON.stringify(items.map((p) => String(p.barcode || '')));

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${escapeHtml(title)}</title>
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            @page {
              size: 4in 6in;
              margin: 0;
            }
            html, body {
              width: 4in;
              margin: 0;
              padding: 0;
              background: #fff;
              font-family: Arial, sans-serif;
            }
            .sheet {
              width: 4in;
              height: 6in;
              padding: 3mm 2.8mm;
              display: flex;
              flex-wrap: wrap;
              justify-content: center;
              align-content: center;
              gap: 0;
              break-after: page;
              page-break-after: always;
              overflow: hidden;
            }
            .sheet:last-child {
              break-after: auto;
              page-break-after: auto;
            }
            .label {
              width: 32mm;
              height: 20.6mm;
              padding: 1.2mm 1.5mm;
              border: 1px dashed #bbb;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              break-inside: avoid;
              page-break-inside: avoid;
            }
            .brand {
              width: 100%;
              text-align: center;
              font-size: 7.5px;
              font-weight: 800;
              color: #111;
              letter-spacing: 1.2px;
              text-transform: uppercase;
              line-height: 1.1;
              margin-bottom: 0.4mm;
            }
            .meta {
              width: 100%;
              display: flex;
              align-items: baseline;
              justify-content: space-between;
              gap: 1mm;
              margin-bottom: 0.5mm;
            }
            .website,
            .price {
              font-size: 6px;
              font-weight: 700;
              color: #111;
              line-height: 1.1;
              white-space: nowrap;
            }
            .website {
              text-align: left;
              overflow: hidden;
              text-overflow: ellipsis;
              max-width: 18mm;
            }
            .price {
              text-align: right;
              flex-shrink: 0;
            }
            svg {
              width: 100% !important;
              max-width: 29mm !important;
              height: auto !important;
              display: block;
              margin: 0 auto;
            }
            @media print {
              html, body {
                width: 4in;
              }
              .label {
                border: none;
              }
            }
          </style>
        </head>
        <body>
          ${sheetsHtml}
          <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js"></script>
          <script>
            window.onload = function () {
              var codes = ${barcodesJson};
              for (var i = 0; i < codes.length; i++) {
                if (!codes[i]) continue;
                try {
                  JsBarcode("#bc-" + i, codes[i], {
                    format: "CODE128",
                    width: 1.25,
                    height: 22,
                    displayValue: true,
                    fontSize: 7.5,
                    textMargin: 0,
                    margin: 0,
                    marginBottom: 0
                  });
                } catch (e) {}
              }
              setTimeout(function () {
                window.print();
              }, 350);
            };
          </script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  const handleDirectPrint = () => {
    if (!printProduct) return;
    const singleList = Array.from({ length: stickerCount }, () => printProduct);
    openPrintWindow(`Barcodes - ${printProduct.barcode}`, singleList);
  };

  const handleMasterPrint = () => {
    const label =
      batchFilter === 'new_dec'
        ? 'New Dec Stock'
        : batchFilter === 'till_dec'
          ? 'Till Dec Stock'
          : 'All Combined Stock';
    openPrintWindow(`Master Barcodes - ${label} (${masterLabelItems.length} pcs)`, masterLabelItems);
  };

  return (
    <div className="space-y-5 tabular-nums">
      {/* Studio Header & Master Print Strip */}
      <div className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-stone-100">
          <div>
            <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-extrabold uppercase tracking-wider mb-1">
              4×6 Continuous Label Sheet • Exact Stock Qty
            </div>
            <h2 className="text-lg font-extrabold text-stone-900">
              Barcode Label Studio
            </h2>
            <p className="text-xs text-stone-500">
              Master Print se 1001 (GIFT-BOX-01) skip karke baaki stock &gt; 0 items ke exact qty-wise labels nikalo
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleMasterPrint}
              disabled={masterLabelItems.length === 0}
              className="bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 border border-amber-500 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer transition-colors"
            >
              🖨 Master Print Barcode ({masterLabelItems.length} pcs)
            </button>
            <button
              type="button"
              onClick={onGoToBilling}
              className="bg-stone-900 hover:bg-stone-800 text-white px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
            >
              Back to Billing App →
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'All Combined' },
              { id: 'new_dec', label: 'New Dec Stock' },
              { id: 'till_dec', label: 'Till Dec Stock' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBatchFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer border ${
                  batchFilter === tab.id
                    ? 'bg-stone-900 text-amber-300 border-stone-900'
                    : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU or Barcode..."
            className="w-full sm:w-64 bg-stone-50 border border-stone-300 focus:border-stone-900 rounded-xl px-3.5 py-1.5 text-xs font-bold outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 text-xs">
          <div className="bg-stone-50 border border-stone-200/80 rounded-xl px-4 py-3 flex items-center justify-between">
            <span className="text-stone-500 font-bold uppercase text-[10px] tracking-wider">
              Filtered SKUs
            </span>
            <span className="text-base font-extrabold text-stone-900">{catalogStats.skuCount}</span>
          </div>

          <div className="bg-stone-50 border border-stone-200/80 rounded-xl px-4 py-3 flex items-center justify-between">
            <span className="text-stone-500 font-bold uppercase text-[10px] tracking-wider">
              Master Labels (Excl. 1001)
            </span>
            <span className="text-base font-extrabold text-sky-800">{catalogStats.totalLabels}</span>
          </div>

          <div className="bg-stone-50 border border-stone-200/80 rounded-xl px-4 py-3 flex items-center justify-between">
            <span className="text-stone-500 font-bold uppercase text-[10px] tracking-wider">
              Units Sold
            </span>
            <span className="text-base font-extrabold text-emerald-700">
              {catalogStats.totalSold}
            </span>
          </div>
        </div>
      </div>

      {/* Products Table Card */}
      <div className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-700">
            Products ({filteredProducts.length})
          </h3>
          <span className="text-[11px] font-semibold text-stone-400">CODE128</span>
        </div>

        <div className="overflow-x-auto border border-stone-200 rounded-xl">
          <table className="w-full text-xs text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-stone-100 text-stone-600 uppercase text-[10px] font-bold border-b border-stone-200">
                <th className="py-2.5 px-3.5">#</th>
                <th className="py-2.5 px-3.5">Barcode</th>
                <th className="py-2.5 px-3.5">SKU</th>
                <th className="py-2.5 px-3.5">Batch</th>
                <th className="py-2.5 px-3.5 text-center">Stock</th>
                <th className="py-2.5 px-3.5 text-right">Price (₹)</th>
                <th className="py-2.5 px-3.5 text-center">Sold</th>
                <th className="py-2.5 px-3.5 text-center">Print</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 bg-white">
              {filteredProducts.map((p, idx) => (
                <tr key={p._id} className="hover:bg-stone-50/80 transition-colors">
                  <td className="py-2.5 px-3.5 font-bold text-stone-400">{idx + 1}</td>
                  <td className="py-2.5 px-3.5 font-mono text-[11px] font-semibold text-stone-700">
                    {p.barcode}
                  </td>
                  <td className="py-2.5 px-3.5 font-extrabold text-stone-900">{p.sku}</td>
                  <td className="py-2.5 px-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        p.stockBatch === 'new_dec'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {p.stockBatch === 'new_dec' ? 'New Dec' : 'Till Dec'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3.5 text-center font-bold text-sky-800">{p.stock}</td>
                  <td className="py-2.5 px-3.5 text-right font-extrabold text-stone-900">
                    ₹{Number(p.price || 0).toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 px-3.5 text-center font-extrabold text-emerald-700">
                    {p.offlineSold || 0}
                  </td>
                  <td className="py-2.5 px-3.5 text-center">
                    <button
                      type="button"
                      onClick={() => openPrintModal(p)}
                      className="bg-amber-700 hover:bg-amber-800 text-white font-bold px-3 py-1 rounded-lg text-[11px] cursor-pointer transition-colors"
                    >
                      🖨 Barcode
                    </button>
                  </td>
                </tr>
              ))}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan="8" className="py-10 text-center text-stone-400">
                    No matching products found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Single SKU Tag Print Modal */}
      {printProduct && (
        <div className="fixed inset-0 bg-stone-950/60 z-50 flex justify-center items-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl border border-stone-200 max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-stone-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-stone-900">
                  Print Tag — {BRAND_NAME} ({printProduct.sku})
                </h3>
                <p className="text-xs text-stone-500">
                  Barcode: {printProduct.barcode} • Stock: {printProduct.stock} • Price: ₹
                  {Number(printProduct.price || 0).toLocaleString('en-IN')} (Tag:{' '}
                  {formatCodedPrice(printProduct.price)})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPrintProduct(null)}
                className="text-xs font-bold uppercase px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 cursor-pointer"
              >
                Close ✕
              </button>
            </div>

            <div className="p-4 bg-stone-50 border-b border-stone-200 flex flex-wrap items-end justify-between gap-4 text-xs">
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label className="block font-bold uppercase text-stone-700 mb-1">
                    Tags Count
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="200"
                    value={copies}
                    onChange={(e) => setCopies(e.target.value)}
                    className="w-24 bg-white border border-stone-300 rounded-lg px-3 py-1.5 font-bold text-stone-900"
                  />
                </div>

                <div className="flex items-center gap-1.5 pb-0.5">
                  {[1, 2, 4, 6].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCopies(preset)}
                      className={`px-2.5 py-1.5 rounded-lg font-bold text-[11px] cursor-pointer ${
                        stickerCount === preset
                          ? 'bg-stone-900 text-white'
                          : 'bg-white border border-stone-300 text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      {preset}x
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleDirectPrint}
                className="bg-emerald-700 hover:bg-emerald-800 text-white px-5 py-2 rounded-lg font-extrabold uppercase tracking-wider cursor-pointer"
              >
                🖨 Print Tags
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 bg-stone-100/60">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Array.from({ length: stickerCount }).map((_, i) => (
                  <BarcodePreviewCard key={`${printProduct._id}-${i}`} product={printProduct} />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AddProductDashboard;