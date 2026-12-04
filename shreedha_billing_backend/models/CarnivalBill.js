const mongoose = require('mongoose');

const carnivalBillSchema = new mongoose.Schema(
  {
    billNumber: { type: Number, required: true, unique: true },
    billNo: { type: String, required: true, unique: true },
    paymentMode: { type: String, enum: ['Cash', 'UPI'], default: 'Cash' },
    customerName: { type: String, default: 'Walk-in Customer', trim: true },
    customerPhone: { type: String, required: true, trim: true },
    items: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'CarnivalProduct' },
        sku: { type: String, required: true },
        barcode: { type: String, default: '' },
        price: { type: Number, required: true },
        qty: { type: Number, required: true },
        lineTotal: { type: Number, required: true }
      }
    ],
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    grandTotal: { type: Number, required: true },
    pdfUrl: { type: String, default: '' },
    whatsappUrl: { type: String, default: '' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('CarnivalBill', carnivalBillSchema);