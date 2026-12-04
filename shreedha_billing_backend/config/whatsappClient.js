// config/whatsappClient.js
const path = require('path');
const qrcodeTerminal = require('qrcode-terminal');
const { Client, LocalAuth } = require('whatsapp-web.js');

const authDataPath = path.resolve(process.env.WWEBJS_AUTH_PATH || './.wwebjs_auth');

let isReady = false;
let latestQr = null;

const whatsappClient = new Client({
  authStrategy: new LocalAuth({
    dataPath: authDataPath
  }),
  puppeteer: {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--no-first-run',
      '--no-zygote'
    ]
  }
});

whatsappClient.on('qr', (qr) => {
  latestQr = qr;
  isReady = false;
  console.log('\n=== SCAN THIS WHATSAPP QR CODE (ONE TIME) ===');
  qrcodeTerminal.generate(qr, { small: true });
});

whatsappClient.on('authenticated', () => {
  latestQr = null;
  console.log('WhatsApp session authenticated & saved to:', authDataPath);
});

whatsappClient.on('ready', () => {
  latestQr = null;
  isReady = true;
  console.log('WhatsApp client is READY for automatic PDF bill delivery!');
});

whatsappClient.on('auth_failure', (msg) => {
  isReady = false;
  console.error('WhatsApp auth failure:', msg);
});

whatsappClient.on('disconnected', (reason) => {
  isReady = false;
  console.warn('WhatsApp disconnected:', reason);
});

const initWhatsApp = () => {
  whatsappClient.initialize().catch((err) => {
    console.error('Failed to initialize WhatsApp client:', err);
  });
};

module.exports = {
  whatsappClient,
  initWhatsApp,
  isWhatsAppReady: () => isReady,
  getLatestQr: () => latestQr
};