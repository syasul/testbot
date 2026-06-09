const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const { login, runTicketFlow } = require('./actions');

puppeteer.use(StealthPlugin());

const DATA_DIR = path.join(__dirname, '..', 'data');
const CUSTOMERS_FILE = path.join(DATA_DIR, 'customers.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const BOT_DIR = path.join(__dirname, '..', '.puppeteer');

if (!fs.existsSync(BOT_DIR)) {
  fs.mkdirSync(BOT_DIR, { recursive: true });
}

const runningBots = {};

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function updateOrder(id, patch) {
  const orders = readJson(ORDERS_FILE);
  const index = orders.findIndex(order => order.id === id);
  if (index === -1) return;
  orders[index] = { ...orders[index], ...patch, updatedAt: new Date().toISOString() };
  writeJson(ORDERS_FILE, orders);
}

async function startBotForCustomer(customerId) {
  if (runningBots[customerId]) {
    throw new Error('Bot already running for this customer');
  }

  const customers = readJson(CUSTOMERS_FILE);
  const customer = customers.find(item => item.id === customerId);
  if (!customer) throw new Error('Customer not found');

  updateOrder(customerId, { status: 'Processing', message: 'Bot launched' });

  const browser = await puppeteer.launch({
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
  });
  const page = await browser.newPage();
  runningBots[customerId] = { browser, page };

  try {
    await page.setViewport({ width: 1366, height: 768 });
    await login(page, customer);
    await runTicketFlow(page, customer, updateOrder);
    updateOrder(customerId, { status: 'Payment Pending', message: 'Reached payment page' });
  } catch (error) {
    updateOrder(customerId, { status: 'Error', message: error.message });
    throw error;
  } finally {
    runningBots[customerId] = null;
  }

  return { status: 'started' };
}

function stopBotForCustomer(customerId) {
  const entry = runningBots[customerId];
  if (entry && entry.browser) {
    entry.browser.close().catch(() => {});
  }
  delete runningBots[customerId];
  updateOrder(customerId, { status: 'Stopped', message: 'Stopped by admin' });
}

function getRunningBots() {
  return Object.keys(runningBots).reduce((acc, id) => {
    if (runningBots[id]) acc[id] = true;
    return acc;
  }, {});
}

module.exports = { startBotForCustomer, stopBotForCustomer, getRunningBots };
