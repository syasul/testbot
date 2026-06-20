const path = require('path');

const EVENT_URL = 'https://queue.tiket.com/?c=tiket&e=btsgosday333&ver=javascript-4.4.4&cver=405&man=%5BProduction%5D%20Waiting%20Room%20%281%29&t=https%3A%2F%2Fwww.tiket.com%2Fid-id%2Fto-do%2Fbts-jakarta-3rdshowday%3Futm_logic%3D0F140273D7D3AB3F4857FBBEC47FDC5A%26utm_section%3DpageModule%253B6a2645dbf8124c456408e7be&kupver=cloudflare-4.4.3';

function waitForSelector(page, selector, options = {}) {
  return page.waitForSelector(selector, { timeout: 30000, ...options });
}

async function login(page, customer) {
  if (!customer.password) {
    return;
  }

  await page.goto('https://www.tiket.com/en-id/login', { waitUntil: 'networkidle2' });
  await page.waitForTimeout(1200);

  const emailInput = await page.$('input[name="email"], input[type="email"]');
  if (emailInput) {
    await emailInput.click({ delay: 100 });
    await emailInput.type(customer.email, { delay: 80 });
  }

  const passwordInput = await page.$('input[name="password"]');
  if (passwordInput) {
    await passwordInput.click({ delay: 100 });
    await passwordInput.type(customer.password, { delay: 80 });
  }

  const submitButton = await page.$('button[type="submit"], button.login');
  if (submitButton) {
    await submitButton.click({ delay: 100 });
  }

  await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => { });
}

async function runTicketFlow(page, customer, updateOrder) {
  await page.goto(EVENT_URL, { waitUntil: 'networkidle2' });
  await page.waitForTimeout(2000);

  await waitForBuyButton(page, customer, updateOrder);
  await selectPackageAndQuantity(page, customer, updateOrder);
  await enterMembership(page, customer, updateOrder);
  await proceedToCheckout(page, customer, updateOrder);
}

async function waitForBuyButton(page, customer, updateOrder) {
  updateOrder(customer.id, { status: 'In Queue', message: 'Waiting for buy button' });
  const patterns = ['Beli Tiket', 'Buy ticket now', 'Beli Tiket Sekarang'];
  let button = null;

  for (let i = 0; i < 60; i += 1) {
    for (const pattern of patterns) {
      button = await page.$x(`//button[contains(normalize-space(.), '${pattern}')] | //a[contains(normalize-space(.), '${pattern}')]`);
      if (button && button.length) break;
    }
    if (button && button.length) break;
    await page.waitForTimeout(3000);
    await page.reload({ waitUntil: 'networkidle2' }).catch(() => { });
  }

  if (!button || !button.length) {
    throw new Error('Buy ticket button did not appear in time');
  }

  await button[0].click({ delay: 100 });
  await page.waitForTimeout(1500);
}

async function selectPackageAndQuantity(page, customer, updateOrder) {
  updateOrder(customer.id, { status: 'Processing', message: 'Selecting package' });
  const target = customer.paket;
  const xpath = `//*[contains(normalize-space(.), '${target}')]`;
  const packageOption = await page.$x(xpath);
  if (packageOption.length) {
    await packageOption[0].click({ delay: 100 });
  }
  await page.waitForTimeout(1200);

  const qtySelector = await page.$('select[name="quantity"], input[type="number"]');
  if (qtySelector) {
    const quantity = String(customer.jumlahTiket);
    await qtySelector.focus();
    await page.evaluate((el, value) => { el.value = value; el.dispatchEvent(new Event('change', { bubbles: true })); }, qtySelector, quantity);
  }
  await page.waitForTimeout(800);
}

async function enterMembership(page, customer, updateOrder) {
  updateOrder(customer.id, { status: 'Processing', message: 'Entering membership code' });
  const codeInput = await page.$('input[name*="code"], input[id*="code"], input[placeholder*="membership"]');
  if (codeInput) {
    await codeInput.click({ delay: 100 });
    await codeInput.type(customer.membership, { delay: 100 });
  }
  const verifyButton = await page.$x('//button[contains(normalize-space(.), "Verify") or contains(normalize-space(.), "Verifikasi") or contains(normalize-space(.), "Lanjut")]');
  if (verifyButton.length) {
    await verifyButton[0].click({ delay: 100 });
  }
  await page.waitForTimeout(1500);
}

async function proceedToCheckout(page, customer, updateOrder) {
  updateOrder(customer.id, { status: 'Processing', message: 'Proceeding to checkout' });
  const checkoutButton = await page.$x('//button[contains(normalize-space(.), "Checkout") or contains(normalize-space(.), "Bayar") or contains(normalize-space(.), "Continue")]');
  if (checkoutButton.length) {
    await checkoutButton[0].click({ delay: 100 });
  }
  await page.waitForTimeout(2000);

  const screenshotPath = path.join(__dirname, '..', 'public', 'screenshots', `${customer.id}.png`);
  await page.screenshot({ path: screenshotPath, fullPage: true });
  updateOrder(customer.id, { screenshot: `/screenshots/${customer.id}.png` });
}

module.exports = { login, runTicketFlow };
