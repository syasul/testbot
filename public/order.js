function getCustomerIdFromPath() {
  const path = window.location.pathname;
  const parts = path.split('/');
  return parts[2] || '';
}

async function loadOrder() {
  const customerId = getCustomerIdFromPath();
  const response = await fetch(`/api/order/${customerId}`);
  if (!response.ok) {
    document.getElementById('customerInfo').innerText = 'Pesanan tidak ditemukan.';
    return;
  }
  const data = await response.json();
  const { customer, order } = data;

  document.getElementById('customerInfo').innerHTML = `<p><strong>Untuk:</strong> ${customer.nama}</p>`;
  document.getElementById('statusBox').innerHTML = `<strong>Status:</strong> ${order.status} <br/><small>${order.message || ''}</small>`;
  document.getElementById('details').innerHTML = `
    <p><span class="label">Paket:</span> ${customer.paket}</p>
    <p><span class="label">Hari:</span> ${customer.day}</p>
    <p><span class="label">Jumlah:</span> ${customer.jumlahTiket} tiket</p>
    <p><span class="label">Metode:</span> ${customer.pembayaran}</p>
    ${order.screenshot ? `<p><span class="label">Screenshot pembayaran:</span></p>` : ''}
  `;

  const screenshotImg = document.getElementById('screenshotImg');
  if (order.screenshot) {
    screenshotImg.src = order.screenshot;
    screenshotImg.style.display = 'block';
  } else {
    screenshotImg.style.display = 'none';
  }
}

loadOrder();
setInterval(loadOrder, 8000);
