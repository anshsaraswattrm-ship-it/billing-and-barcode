import React, { useState } from 'react';

const PreviousBillsModal = ({
  isOpen,
  onClose,
  bills,
  loading,
  onDeleteBill,
  canDeleteBill = true
}) => {
  const [deleteModal, setDeleteModal] = useState(null); // { bill, step: 1|2 }
  const [deletingId, setDeletingId] = useState(null);

  if (!isOpen) return null;

  const handleConfirmDelete = async () => {
    if (!deleteModal || !onDeleteBill || deletingId) return;
    const targetId = deleteModal.bill._id;
    setDeletingId(targetId);
    try {
      await onDeleteBill(targetId);
      setDeleteModal(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/65 z-50 flex justify-center items-center p-4 tabular-nums">
      <div className="bg-white rounded-2xl border border-slate-300 shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold uppercase tracking-wider">
              Previous Bills ({bills.length})
            </h2>
            <p className="text-[11px] text-slate-300">
              Saved bills starting from #1001
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer"
          >
            Close ✕
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-3 bg-slate-50">
          {loading && (
            <div className="text-center py-10 text-xs font-bold text-slate-500">
              Loading previous bills...
            </div>
          )}

          {!loading && bills.length === 0 && (
            <div className="text-center py-12 text-xs font-medium text-slate-400 bg-white rounded-xl border border-slate-200">
              No bills generated yet. Next bill will start from #1001.
            </div>
          )}

          {!loading &&
            bills.map((b) => {
              const totalUnits = (b.items || []).reduce((acc, item) => acc + (item.qty || 0), 0);
              const isDeleting = deletingId === b._id;
              return (
                <div
                  key={b._id}
                  className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="bg-slate-900 text-amber-300 font-black px-2.5 py-1 rounded-md text-[11px]">
                        #{b.billNo}
                      </span>
                      <span className="bg-sky-50 text-sky-800 border border-sky-200 font-extrabold px-2 py-0.5 rounded text-[10px] uppercase">
                        {b.paymentMode || 'Cash'}
                      </span>
                      <span className="font-extrabold text-slate-900">
                        {b.customerName || 'Walk-in Customer'}
                      </span>
                      <span className="text-slate-500 font-mono text-[11px]">
                        - {b.customerPhone}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] text-slate-500">
                        {b.createdAt
                          ? new Date(b.createdAt).toLocaleString('en-IN', {
                              timeZone: 'Asia/Kolkata'
                            })
                          : ''}
                      </span>
                      {b.pdfUrl && (
                        <a
                          href={b.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={`Bill-${b.billNo}.pdf`}
                          className="bg-slate-900 hover:bg-slate-800 text-amber-300 px-3 py-1 rounded-md font-bold text-[11px]"
                        >
                          Download PDF ⬇
                        </a>
                      )}
                      {canDeleteBill && typeof onDeleteBill === 'function' && (
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => setDeleteModal({ bill: b, step: 1 })}
                          className="bg-rose-600 hover:bg-rose-700 text-white px-3 py-1 rounded-md font-bold text-[11px] cursor-pointer disabled:opacity-50"
                        >
                          {isDeleting ? 'Deleting...' : 'Delete & Restore'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(b.items || []).map((item, idx) => (
                      <span
                        key={idx}
                        className="bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md text-[11px] font-semibold text-slate-700"
                      >
                        <strong className="text-slate-900">{item.sku}</strong> × {item.qty} (₹
                        {item.lineTotal})
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    <span className="text-slate-500 font-semibold">
                      Qty: <strong className="text-slate-800">{totalUnits}</strong>
                      {b.discount > 0 && (
                        <span className="ml-2.5 text-rose-600">• Disc: -₹{b.discount}</span>
                      )}
                    </span>
                    <span className="text-sm font-black text-slate-950">
                      Grand Total: ₹{(b.grandTotal || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* 2-Step Custom Delete & Restore Confirmation Modal */}
      {deleteModal && (
        <div className="fixed inset-0 bg-slate-950/70 z-60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-rose-700 text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="text-sm font-extrabold uppercase tracking-wider">
                Delete Bill #{deleteModal.bill.billNo || deleteModal.bill.billNumber}
              </h3>
              <button
                type="button"
                onClick={() => setDeleteModal(null)}
                className="text-xs font-bold bg-black/20 px-2.5 py-1 rounded cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {deleteModal.step === 1 ? (
                <>
                  <p className="text-sm font-extrabold text-slate-900">
                    Are you sure you want to delete Bill #{deleteModal.bill.billNo || deleteModal.bill.billNumber}?
                  </p>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setDeleteModal(null)}
                      className="px-4 py-2 rounded-xl border border-slate-300 font-bold text-slate-700 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteModal((prev) => ({ ...prev, step: 2 }))}
                      className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black uppercase cursor-pointer"
                    >
                      Yes, Continue
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm font-extrabold text-slate-900">
                    Final confirmation: Bill #{deleteModal.bill.billNo || deleteModal.bill.billNumber} delete karke{' '}
                    {(deleteModal.bill.items || []).reduce((s, it) => s + (Number(it.qty) || 0), 0)}{' '}
                    pcs stock wapas restore karein?
                  </p>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setDeleteModal((prev) => ({ ...prev, step: 1 }))}
                      className="px-4 py-2 rounded-xl border border-slate-300 font-bold text-slate-700 cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === deleteModal.bill._id}
                      onClick={handleConfirmDelete}
                      className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black uppercase cursor-pointer disabled:opacity-50"
                    >
                      {deletingId === deleteModal.bill._id ? 'Deleting...' : 'Confirm Delete & Restore'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PreviousBillsModal;