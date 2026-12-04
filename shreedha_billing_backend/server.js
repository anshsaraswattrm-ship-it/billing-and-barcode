// server.js
const express = require('express');
const path = require('path');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const { initWhatsApp } = require('./config/whatsappClient');

dotenv.config();
connectDB();
initWhatsApp();

const app = express();
app.use(cors());
app.use(express.json());

app.use('/bills', express.static(path.join(__dirname, 'public', 'bills')));
app.use('/api/pos', require('./routes/carnivalBillingRoutes'));

app.get('/', (req, res) => res.send('Billing API running'));

const PORT = process.env.PORT || 5050;
app.listen(PORT, () => console.log(`Server running on ${PORT}`));