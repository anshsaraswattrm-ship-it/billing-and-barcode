import React, { useEffect, useMemo, useRef, useState } from 'react';
import JsBarcode from 'jsbarcode';

const BRAND_NAME = 'SHREEDHA';
const WEBSITE_TEXT = 'www.shreedha.co';
const COLLECTION_OPTIONS = [
  'Anti-tarnish gold platted',
  'White Rhodium AD collection'
];

const BarcodePreviewCard = ({ value, sku, collectionLabel }) => {
  const svgRef = useRef(null);

  useEffect(() => {
    if (!svgRef.current || !value) return;
    try {
      JsBarcode(svgRef.current, String(value), {
        format: 'CODE128',
        width: 1.8,
        height: 32,
        displayValue: true,
        fontSize: 10,
        textMargin: 0,
        margin: 1,
        marginBottom: 0
      });
    } catch (err) {
      console.error('Barcode render error:', err);
    }
  }, [value]);

  return (
    <div className="border border-stone-200 rounded-xl p-2.5 bg-white flex flex-col justify-between shadow-2xs">
      <div className="w-full">
        <div className="text-center text-xs font-extrabold text-stone-900 tracking-wide uppercase">
          {BRAND_NAME}
        </div>
        <div className="flex items-center justify-between gap-2 mt-0.5 text-[9px]">
          <span className="font-semibold text-stone-700 truncate">{collectionLabel}</span>
          <span className="font-extrabold text-stone-900 shrink-0">{sku}</span>
        </div>
      </div>

      <div className="my-0.5 flex justify-center w-full overflow-hidden">
        <svg ref={svgRef} className="w-full max-w-[180px]" />
      </div>

      <div className="text-center text-[9px] font-semibold text-stone-700 tracking-tight truncate -mt-0.5">
        {WEBSITE_TEXT}
      </div>
    </div>
  );
};

const AddProductDashboard = ({ products, onGoToBilling }) => {
  const [printProduct, setPrintProduct] = useState(null);
  const [copies, setCopies] = useState(2);
  const [selectedCollection, setSelectedCollection] = useState(COLLECTION_OPTIONS[0]);

  const openPrintModal = (prod) => {
    setPrintProduct(prod);
    setCopies(2);
    setSelectedCollection(COLLECTION_OPTIONS[0]);
  };

  const stickerCount = Math.max(1, Math.min(50, parseInt(copies, 10) || 2));

  const catalogStats = useMemo(() => {
    const totalStock = products.reduce((sum, p) => sum + (Number(p.stock) || 0), 0);
    const totalSold = products.reduce((sum, p) => sum + (Number(p.offlineSold) || 0), 0);
    return {
      skuCount: products.length,
      totalStock,
      totalSold
    };
  }, [products]);

  const handleDirectPrint = () => {
    if (!printProduct) return;

    const printWin = window.open('', '_blank', 'width=480,height=680');
    if (!printWin) {
      return alert('Pop-up blocked! Browser mein pop-ups allow karke dobara try karo.');
    }

    const safeBarcode = JSON.stringify(String(printProduct.barcode));

    const stickersHtml = Array.from({ length: stickerCount })
      .map(
        (_, i) => `
        <div class="label">
          <div class="brand">${BRAND_NAME}</div>
          <div class="meta-row">
            <span class="collection">${selectedCollection}</span>
            <span class="sku">${printProduct.sku}</span>
          </div>
          <svg id="bc-${i}"></svg>
          <div class="website">${WEBSITE_TEXT}</div>
        </div>
      `
      )
      .join('');

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Print Barcodes - ${printProduct.sku}</title>
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            @page {
              size: 4in 6in;
              margin: 2mm;
            }
            body {
              width: 96mm;
              margin: 0 auto;
              background: #fff;
              font-family: Arial, sans-serif;
              padding: 2mm 0;
              display: flex;
              flex-wrap: wrap;
              justify-content: center;
              align-content: flex-start;
              gap: 3mm;
            }
            .label {
              width: 35mm;
              padding: 1.5mm;
              border: 1px dashed #999;
              display: flex;
              flex-direction: column;
              align-items: stretch;
              justify-content: space-between;
              break-inside: avoid;
            }
            .brand {
              text-align: center;
              font-size: 9px;
              font-weight: 800;
              color: #111;
              text-transform: uppercase;
              line-height: 1.1;
            }
            .meta-row {
              display: flex;
              justify-content: space-between;
              align-items: baseline;
              gap: 1.5mm;
              margin-top: 0.5mm;
              margin-bottom: 0.5mm;
            }
            .collection {
              font-size: 5.5px;
              font-weight: 600;
              color: #222;
              line-height: 1.1;
            }
            .sku {
              font-size: 6px;
              font-weight: 800;
              color: #111;
              white-space: nowrap;
            }
            svg {
              width: 100% !important;
              max-width: 26mm !important;
              height: auto !important;
              display: block;
              margin: 0 auto;
            }
            .website {
              text-align: center;
              font-size: 6.5px;
              font-weight: 700;
              color: #111;
              margin-top: 0;
              line-height: 1.1;
            }
            @media print {
              body {
                width: 96mm;
                margin: 0 auto;
              }
              .label {
                border: none;
              }
            }
          </style>
        </head>
        <body>
          ${stickersHtml}
          <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js"></script>
          <script>
            window.onload = function () {
              for (let i = 0; i < ${stickerCount}; i++) {
                try {
                  JsBarcode("#bc-" + i, ${safeBarcode}, {
                    format: "CODE128",
                    width: 1.25,
                    height: 22,
                    displayValue: true,
                    fontSize: 8,
                    textMargin: 0,
                    margin: 1,
                    marginTop: 1,
                    marginBottom: 0
                  });
                } catch (e) {}
              }
              setTimeout(function () {
                window.print();
              }, 250);
            };
          </script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  return (
    <div className="space-y-5 tabular-nums">
      {/* Clean Light Studio Header & Summary Strip */}
      <div className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-stone-100">
          <div>
            <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-extrabold uppercase tracking-wider mb-1">
              4×6 Label Layout • 2-Up Centered
            </div>
            <h2 className="text-lg font-extrabold text-stone-900">
              Barcode Label Studio
            </h2>
            <p className="text-xs text-stone-500">
              Select product &amp; collection to print 2-up centered tags
            </p>
          </div>

          <button
            type="button"
            onClick={onGoToBilling}
            className="bg-stone-900 hover:bg-stone-800 text-white px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
          >
            Back to Billing App →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 text-xs">
          <div className="bg-stone-50 border border-stone-200/80 rounded-xl px-4 py-3 flex items-center justify-between">
            <span className="text-stone-500 font-bold uppercase text-[10px] tracking-wider">
              Total SKUs
            </span>
            <span className="text-base font-extrabold text-stone-900">{catalogStats.skuCount}</span>
          </div>

          <div className="bg-stone-50 border border-stone-200/80 rounded-xl px-4 py-3 flex items-center justify-between">
            <span className="text-stone-500 font-bold uppercase text-[10px] tracking-wider">
              Available Stock
            </span>
            <span className="text-base font-extrabold text-sky-800">{catalogStats.totalStock}</span>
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

      {/* Clean Products Table Card */}
      <div className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-700">
            Products ({products.length})
          </h3>
          <span className="text-[11px] font-semibold text-stone-400">CODE128</span>
        </div>

        <div className="overflow-x-auto border border-stone-200 rounded-xl">
          <table className="w-full text-xs text-left border-collapse min-w-[660px]">
            <thead>
              <tr className="bg-stone-100 text-stone-600 uppercase text-[10px] font-bold border-b border-stone-200">
                <th className="py-2.5 px-3.5">#</th>
                <th className="py-2.5 px-3.5">Barcode</th>
                <th className="py-2.5 px-3.5">SKU</th>
                <th className="py-2.5 px-3.5 text-center">Stock</th>
                <th className="py-2.5 px-3.5 text-right">Price (₹)</th>
                <th className="py-2.5 px-3.5 text-center">Sold</th>
                <th className="py-2.5 px-3.5 text-center">Print</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 bg-white">
              {products.map((p, idx) => (
                <tr key={p._id} className="hover:bg-stone-50/80 transition-colors">
                  <td className="py-2.5 px-3.5 font-bold text-stone-400">{idx + 1}</td>
                  <td className="py-2.5 px-3.5 font-mono text-[11px] font-semibold text-stone-700">
                    {p.barcode}
                  </td>
                  <td className="py-2.5 px-3.5 font-extrabold text-stone-900">{p.sku}</td>
                  <td className="py-2.5 px-3.5 text-center font-bold text-sky-800">{p.stock}</td>
                  <td className="py-2.5 px-3.5 text-right font-extrabold text-stone-900">
                    ₹{Number(p.price).toLocaleString('en-IN')}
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
              {products.length === 0 && (
                <tr>
                  <td colSpan="7" className="py-10 text-center text-stone-400">
                    No products found. Run seed script in backend to load products.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Thermal Tag Print Modal */}
      {printProduct && (
        <div className="fixed inset-0 bg-stone-950/60 z-50 flex justify-center items-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl border border-stone-200 max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-stone-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-stone-900">
                  Print Tag — {BRAND_NAME} ({printProduct.sku})
                </h3>
                <p className="text-xs text-stone-500">
                  4×6 layout • 2 tags per row centered • {WEBSITE_TEXT}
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
                    Collection Line
                  </label>
                  <select
                    value={selectedCollection}
                    onChange={(e) => setSelectedCollection(e.target.value)}
                    className="bg-white border border-stone-300 rounded-lg px-3 py-1.5 font-bold text-stone-900 outline-none cursor-pointer"
                  >
                    {COLLECTION_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold uppercase text-stone-700 mb-1">
                    Tags Count
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={copies}
                    onChange={(e) => setCopies(e.target.value)}
                    className="w-24 bg-white border border-stone-300 rounded-lg px-3 py-1.5 font-bold text-stone-900"
                  />
                </div>

                <div className="flex items-center gap-1.5 pb-0.5">
                  {[2, 4, 6].map((preset) => (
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
                  <BarcodePreviewCard
                    key={`${printProduct._id}-${i}`}
                    value={printProduct.barcode}
                    sku={printProduct.sku}
                    collectionLabel={selectedCollection}
                  />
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