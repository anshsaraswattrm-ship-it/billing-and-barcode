const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const { MessageMedia } = require('whatsapp-web.js');
const { whatsappClient, isWhatsAppReady } = require('../config/whatsappClient');
const CarnivalProduct = require('../models/CarnivalProduct');
const CarnivalBill = require('../models/CarnivalBill');

const buildSummary = async () => {
  const products = await CarnivalProduct.find().sort({ createdAt: 1, _id: 1 }).lean();
  let totalOfflineUnitsSold = 0;
  let totalOfflineRevenue = 0;

  for (const p of products) {
    const sold = Number(p.offlineSold) || 0;
    const price = Number(p.price) || 0;
    totalOfflineUnitsSold += sold;
    totalOfflineRevenue += sold * price;
  }

  return { products, totalOfflineUnitsSold, totalOfflineRevenue };
};

const normalizePhone = (rawPhone) => {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  return digits;
};

const formatIstDateTime = (dateInput) => {
  const d = dateInput ? new Date(dateInput) : new Date();
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
};

const getNextBillNumber = async () => {
  const bills = await CarnivalBill.find({}, { billNumber: 1 }).lean();
  let maxNum = 1000;
  for (const b of bills) {
    const n = Number(b.billNumber);
    if (Number.isInteger(n) && n >= 1001 && n > maxNum) {
      maxNum = n;
    }
  }
  return maxNum + 1;
};

const generateBillPdf = (billDoc, formattedDateTime) => {
  return new Promise((resolve, reject) => {
    const billsDir = path.join(__dirname, '..', 'public', 'bills');
    fs.mkdirSync(billsDir, { recursive: true });

    const fileName = `Bill-${billDoc.billNumber}.pdf`;
    const filePath = path.join(billsDir, fileName);

    const doc = new PDFDocument({ size: 'A5', margin: 24 });
    const stream = fs.createWriteStream(filePath);

    doc.pipe(stream);

    doc.fontSize(16).font('Helvetica-Bold').text('SHREEDHA', { align: 'center' });
    doc.fontSize(9).font('Helvetica').text('BILL RECEIPT', { align: 'center' });
    doc.moveDown(0.8);

    doc.fontSize(9);
    doc.text(`Bill No: #${billDoc.billNo}`, { continued: true });
    doc.text(`Date & Time: ${formattedDateTime}`, { align: 'right' });

    doc.text(`Customer: ${billDoc.customerName}`, { continued: true });
    doc.text(`Payment: ${billDoc.paymentMode}`, { align: 'right' });

    doc.text(`Phone: ${billDoc.customerPhone}`);
    doc.moveDown(0.6);

    doc.moveTo(24, doc.y).lineTo(395, doc.y).stroke();
    doc.moveDown(0.4);

    doc.font('Helvetica-Bold').fontSize(9);
    doc.text('#', 24, doc.y, { continued: true });
    doc.text('SKU', 46, doc.y - 11, { continued: true });
    doc.text('Qty', 180, doc.y, { width: 45, align: 'right', continued: true });
    doc.text('Rate', 235, doc.y, { width: 70, align: 'right', continued: true });
    doc.text('Amount', 315, doc.y, { width: 80, align: 'right' });

    doc.moveDown(0.3);
    doc.moveTo(24, doc.y).lineTo(395, doc.y).stroke();
    doc.moveDown(0.4);

    doc.font('Helvetica').fontSize(9);
    billDoc.items.forEach((item, idx) => {
      const yPos = doc.y;
      doc.text(String(idx + 1), 24, yPos);
      doc.text(item.sku, 46, yPos);
      doc.text(String(item.qty), 180, yPos, { width: 45, align: 'right' });
      doc.text(`Rs.${Number(item.price).toFixed(2)}`, 235, yPos, { width: 70, align: 'right' });
      doc.text(`Rs.${Number(item.lineTotal).toFixed(2)}`, 315, yPos, {
        width: 80,
        align: 'right'
      });
      doc.moveDown(0.7);
    });

    doc.moveDown(0.2);
    doc.moveTo(24, doc.y).lineTo(395, doc.y).stroke();
    doc.moveDown(0.5);

    const addSummaryRow = (label, value, bold = false) => {
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(bold ? 10 : 9);
      const yPos = doc.y;
      doc.text(label, 210, yPos, { width: 100, align: 'left' });
      doc.text(value, 310, yPos, { width: 85, align: 'right' });
      doc.moveDown(0.65);
    };

    addSummaryRow('Subtotal:', `Rs.${Number(billDoc.subtotal).toFixed(2)}`);
    if (billDoc.discount > 0) {
      addSummaryRow('Discount:', `-Rs.${Number(billDoc.discount).toFixed(2)}`);
    }
    addSummaryRow('Grand Total:', `Rs.${Number(billDoc.grandTotal).toFixed(2)}`, true);

    doc.moveDown(1);
    doc.fontSize(8.5).font('Helvetica').text('Thank you for shopping with Shreedha!', {
      align: 'center'
    });

    doc.end();

    stream.on('finish', () => resolve({ relativePath: `/bills/${fileName}`, filePath, fileName }));
    stream.on('error', reject);
  });
};

const getProducts = async (req, res) => {
  try {
    const summary = await buildSummary();
    res.json(summary);
  } catch (err) {
    console.error('getProducts error:', err);
    res.status(500).json({ message: 'Failed to load products' });
  }
};

const addProduct = async (req, res) => {
  try {
    const { barcode, sku, stock = 0, price = 0 } = req.body;
    if (!barcode || !sku) {
      return res.status(400).json({ message: 'Barcode and SKU are required' });
    }

    const created = await CarnivalProduct.create({
      barcode: String(barcode).trim(),
      sku: String(sku).trim(),
      name: String(sku).trim(),
      stock: Number(stock) || 0,
      price: Number(price) || 0
    });

    res.status(201).json(created);
  } catch (err) {
    console.error('addProduct error:', err);
    res.status(500).json({ message: err.message || 'Failed to add product' });
  }
};

const scanItem = async (req, res) => {
  try {
    const code = String(req.params.code || '').trim();
    if (!code) {
      return res.status(400).json({ message: 'Barcode is required' });
    }

    const product = await CarnivalProduct.findOne({
      $or: [{ barcode: code }, { sku: code }]
    }).lean();

    if (!product) {
      return res.status(404).json({ message: `Item not found for barcode: ${code}` });
    }

    res.json(product);
  } catch (err) {
    console.error('scanItem error:', err);
    res.status(500).json({ message: 'Scan lookup failed' });
  }
};

const getBills = async (req, res) => {
  try {
    const bills = await CarnivalBill.find({ billNumber: { $gte: 1001 } })
      .sort({ billNumber: -1, createdAt: -1 })
      .lean();
    res.json({ bills });
  } catch (err) {
    console.error('getBills error:', err);
    res.status(500).json({ message: 'Failed to load previous bills' });
  }
};

const createBill = async (req, res) => {
  try {
    const {
      customerName,
      customerPhone,
      discount = 0,
      paymentMode = 'Cash',
      items = []
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Cart has no items' });
    }

    const cleanPhone = normalizePhone(customerPhone);
    if (!cleanPhone) {
      return res.status(400).json({ message: 'Valid WhatsApp number is required' });
    }

    const mode = paymentMode === 'UPI' ? 'UPI' : 'Cash';
    const finalCustomerName = (customerName || '').trim() || 'Walk-in Customer';
    const discNum = Math.max(0, Number(discount) || 0);

    let subtotal = 0;
    const normalizedItems = [];

    for (const item of items) {
      const qty = Math.max(1, parseInt(item.qty, 10) || 1);
      const price = Math.max(0, Number(item.price) || 0);
      const lineTotal = price * qty;
      subtotal += lineTotal;

      normalizedItems.push({
        productId: item.productId || null,
        sku: String(item.sku || '').trim(),
        barcode: String(item.barcode || '').trim(),
        price,
        qty,
        lineTotal
      });

      const filter = item.productId
        ? { _id: item.productId }
        : { $or: [{ barcode: item.barcode }, { sku: item.sku }] };

      const updated = await CarnivalProduct.findOneAndUpdate(
        filter,
        {
          $inc: {
            stock: -qty,
            offlineSold: qty
          }
        },
        { returnDocument: 'after' }
      );

      if (updated && updated.stock < 0) {
        await CarnivalProduct.updateOne({ _id: updated._id }, { $set: { stock: 0 } });
      }
    }

    const grandTotal = Math.max(0, subtotal - discNum);

    const billNumber = await getNextBillNumber();
    const billNo = String(billNumber);

    const nowFormatted = formatIstDateTime(new Date());
    const baseUrl = (process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get('host')}`).replace(
      /\/+$/,
      ''
    );

    const tempBillData = {
      billNumber,
      billNo,
      paymentMode: mode,
      customerName: finalCustomerName,
      customerPhone: String(customerPhone).trim(),
      items: normalizedItems,
      subtotal,
      discount: discNum,
      grandTotal
    };

    const { relativePath, filePath, fileName } = await generateBillPdf(tempBillData, nowFormatted);
    const fullPdfUrl = `${baseUrl}${relativePath}`;

    let whatsappSent = false;
    try {
      if (isWhatsAppReady()) {
        const chatId = `${cleanPhone}@c.us`;
        const media = MessageMedia.fromFilePath(filePath);
        media.filename = fileName;
        // Send PDF file only (no caption/text)
        await whatsappClient.sendMessage(chatId, media);
        whatsappSent = true;
      }
    } catch (waErr) {
      console.error('WhatsApp PDF send error:', waErr);
    }

    const savedBill = await CarnivalBill.create({
      ...tempBillData,
      pdfUrl: fullPdfUrl,
      whatsappUrl: ''
    });

    const summary = await buildSummary();

    res.status(201).json({
      bill: savedBill,
      pdfUrl: fullPdfUrl,
      whatsappSent,
      statusMessage: 'Bill Sent',
      ...summary
    });
  } catch (err) {
    console.error('createBill error:', err);
    res.status(500).json({ message: 'Failed to generate and save bill' });
  }
};

module.exports = {
  getProducts,
  addProduct,
  scanItem,
  getBills,
  createBill
};