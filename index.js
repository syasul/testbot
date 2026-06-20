const express = require('express');
const path = require('path');
const fs = require('fs');
const { startBotForCustomer, stopBotForCustomer, getRunningBots } = require('./bot/runner');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/extension-test', express.static(path.join(__dirname, '../extension-test')));

const DATA_DIR = path.join(__dirname, 'data');
const CUSTOMERS_FILE = path.join(DATA_DIR, 'customers.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

app.get('/api/customers', (req, res) => {
  const customers = readJson(CUSTOMERS_FILE);
  const orders = readJson(ORDERS_FILE);
  const merged = customers.map(customer => ({
    ...customer,
    order: orders.find(o => o.id === customer.id) || { status: 'Waiting', message: 'Belum dimulai' }
  }));
  res.json(merged);
});

app.post('/api/admin/start/:id', async (req, res) => {
  const customerId = req.params.id;
  try {
    const result = await startBotForCustomer(customerId);
    res.json({ success: true, result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/admin/stop/:id', (req, res) => {
  const customerId = req.params.id;
  try {
    stopBotForCustomer(customerId);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/order/:id', (req, res) => {
  const customerId = req.params.id;
  const customers = readJson(CUSTOMERS_FILE);
  const orders = readJson(ORDERS_FILE);
  const customer = customers.find(c => c.id === customerId);
  const order = orders.find(o => o.id === customerId);
  if (!customer || !order) {
    return res.status(404).json({ error: 'Customer not found' });
  }
  res.json({ customer, order, running: getRunningBots()[customerId] || false });
});

app.get('/api/status', (req, res) => {
  const orders = readJson(ORDERS_FILE);
  res.json({ orders, running: getRunningBots() });
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/order/:id', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'order.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
