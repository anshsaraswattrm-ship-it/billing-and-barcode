const dotenv = require('dotenv');
const connectDB = require('./config/db');
const CarnivalProduct = require('./models/CarnivalProduct');

dotenv.config();

const carnivalItems = [
  {
    sku: 'SHR-NK-001',
    name: 'Kundan Bridal Necklace Set',
    barcode: '8901000000011',
    price: 799,
    stock: 40
  },
  {
    sku: 'SHR-ER-002',
    name: ' Oxidised Jhumka Earrings',
    barcode: '8901000000028',
    price: 299,
    stock: 75
  },
  {
    sku: 'SHR-BG-003',
    name: 'Gold Plated Kada Bangles (Pair)',
    barcode: '8901000000035',
    price: 449,
    stock: 50
  }
];

const seedProducts = async () => {
  await connectDB();
  for (const item of carnivalItems) {
    await CarnivalProduct.findOneAndUpdate(
      { barcode: item.barcode },
      { $setOnInsert: item },
      { upsert: true, new: true }
    );
  }
  console.log('Carnival products seeded successfully!');
  process.exit(0);
};

seedProducts();