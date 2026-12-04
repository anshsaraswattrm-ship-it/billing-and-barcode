// routes/carnivalBillingRoutes.js
const express = require('express');
const router = express.Router();
const {
  getProducts,
  addProduct,
  scanItem,
  createBill,
  getBills
} = require('../controllers/carnivalBillingController');

router.get('/products', getProducts);
router.post('/products', addProduct);
router.get('/scan/:code', scanItem);
router.post('/bill', createBill);
router.get('/bills', getBills);

module.exports = router;