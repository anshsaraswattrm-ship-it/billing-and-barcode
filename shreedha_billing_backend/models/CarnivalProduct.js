const mongoose = require('mongoose');

const carnivalProductSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, trim: true },
    name: { type: String, default: '', trim: true },
    barcode: { type: String, required: true, unique: true, trim: true },
    price: { type: Number, required: true, default: 0 },
    stock: { type: Number, required: true, default: 0 },
    offlineSold: { type: Number, required: true, default: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('CarnivalProduct', carnivalProductSchema);